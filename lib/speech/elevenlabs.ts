/**
 * Server-side ElevenLabs text-to-speech. Only imported by app/api/tts: the
 * browser calls that route, and the API key never reaches the browser (no
 * NEXT_PUBLIC_ prefix).
 */

import "server-only";
import { createHash } from "node:crypto";

// "Jessica": a clear American English voice from the ElevenLabs defaults.
const defaultVoiceId = "cgSgspJ2msm6clMCkdW9";
// English-only, so short words aren't read as another language ("lice" came
// out as "laisa" on the multilingual model). Words are sent as plain
// spelling: IPA phoneme tags garbled them (1 of 20 test words heard right,
// against 18 of 20 for plain spelling).
const defaultModelId = "eleven_turbo_v2";

const voiceSettings = { stability: 0.75, similarity_boost: 0.75 };

// Speech the voice treats as coming just before a single word. It isn't
// spoken, but every word then ends the same sentence, so both words of a
// pair get the same falling tone instead of each guessing its own.
const singleWordContext = "The word is";

// Bump when the request changes in a way the voice, model and text don't
// show (voice settings, context), so browsers fetch new clips.
const speechVersion = "4";

const requestTimeoutMs = 8000;

/** Longest text the route will send, so a bad request can't burn credits. */
export const maxSpeechTextLength = 300;

// Every generation costs credits, so keep recent clips in memory. Clips are
// small (a word is ~10-40 KB), so a few hundred stay well under 20 MB.
const maxCachedClips = 400;
const clipCache = new Map<string, ArrayBuffer>();

export type SpeechConfig = { key: string; voiceId: string; modelId: string };

/** The ElevenLabs settings, or null when no API key is set. */
export function speechConfig(): SpeechConfig | null {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return null;
  return {
    key,
    voiceId: process.env.ELEVENLABS_VOICE_ID || defaultVoiceId,
    modelId: process.env.ELEVENLABS_MODEL_ID || defaultModelId,
  };
}

/**
 * The text sent to ElevenLabs: the plain spelling, ending with a full stop.
 * Without one, a bare word often comes out with a rising, question-like tone.
 */
export function buildSpeechText(text: string) {
  const tidy = text.replace(/\s+/g, " ").trim();
  return /[.!?]$/.test(tidy) ? tidy : `${tidy}.`;
}

/** Changes whenever the clip would sound different, for browser caching. */
export function speechEtag(spokenText: string, config: SpeechConfig) {
  const hash = createHash("sha1")
    .update(
      [speechVersion, config.voiceId, config.modelId, spokenText].join("|"),
    )
    .digest("base64url");
  return `"${hash}"`;
}

/**
 * Returns the MP3 bytes for the text from buildSpeechText, or null when
 * ElevenLabs fails or takes too long. Callers fall back to recorded audio.
 */
export async function synthesizeSpeech(
  spokenText: string,
  config: SpeechConfig,
  signal?: AbortSignal,
) {
  const cacheKey = `${speechVersion}|${config.voiceId}|${config.modelId}|${spokenText}`;
  // Tongue twisters and sentences have spaces; a single word has none.
  const isSingleWord = !/\s/.test(spokenText);
  const cached = clipCache.get(cacheKey);
  if (cached) {
    // Re-insert so the most recently used clips are evicted last.
    clipCache.delete(cacheKey);
    clipCache.set(cacheKey, cached);
    return cached;
  }

  const timeout = AbortSignal.timeout(requestTimeoutMs);
  let response: Response;
  try {
    response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${config.voiceId}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": config.key,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: spokenText,
          ...(isSingleWord ? { previous_text: singleWordContext } : {}),
          model_id: config.modelId,
          // Higher stability keeps single words steady from one play to the next.
          voice_settings: voiceSettings,
        }),
        cache: "no-store",
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      },
    );
  } catch {
    // Timed out, cancelled by the browser, or the network failed.
    return null;
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(
      `ElevenLabs text-to-speech failed (${response.status}). Check ELEVENLABS_API_KEY, its permissions and the account's credits.`,
      detail.slice(0, 300),
    );
    return null;
  }

  const audio = await response.arrayBuffer().catch(() => null);
  if (!audio || audio.byteLength === 0) return null;

  clipCache.set(cacheKey, audio);
  if (clipCache.size > maxCachedClips) {
    const oldest = clipCache.keys().next().value;
    if (oldest !== undefined) clipCache.delete(oldest);
  }
  return audio;
}
