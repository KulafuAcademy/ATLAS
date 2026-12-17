/**
 * Server-side ElevenLabs text-to-speech. Only imported by app/api/tts: the
 * browser calls that route, and the API key never reaches the browser (no
 * NEXT_PUBLIC_ prefix).
 */

import "server-only";
import { createHash } from "node:crypto";

// "Jessica": a clear American English voice from the ElevenLabs defaults.
const defaultVoiceId = "cgSgspJ2msm6clMCkdW9";
// ElevenLabs' newest model. Words are sent as plain spelling, and the
// language is pinned to English so short words aren't read as another
// language ("lice" came out as "laisa" on the multilingual model).
const defaultModelId = "eleven_v4";
const languageCode = "en";

// Stability at its maximum ("Robust") keeps every word's delivery the same;
// in testing, plain "light." came out identical in 4 of 4 takes.
const voiceSettings = { stability: 1, similarity_boost: 0.75 };

// Only v3 and v4 understand audio tags like "[precise articulation]"; older
// models read them aloud.
const tagModels = /^eleven_v[34]/;

// Bump when the request changes in a way the voice, model and text don't
// show (voice settings, language), so browsers fetch new clips.
const speechVersion = "6";

const requestTimeoutMs = 8000;

/** Longest text the route will send, so a bad request can't burn credits. */
export const maxSpeechTextLength = 300;

// Every generation costs credits, so keep recent clips in memory. Clips are
// small (a word is ~10-40 KB), so a few hundred stay well under 20 MB.
const maxCachedClips = 400;
const clipCache = new Map<string, ArrayBuffer>();

export type SpeechConfig = {
  key: string;
  voiceId: string;
  modelId: string;
  /** Audio tag put before single words, e.g. "[precise articulation]". */
  wordTag: string;
};

/** What is being spoken; each kind can have its own voice. */
export type SpeechKind = "word" | "twister" | "sentence";

/**
 * A single word is a "word"; text whose recorded fallback lives under
 * /twisters/ is a "twister"; anything else is a "sentence".
 */
export function speechKind(text: string, fallbackPath: string | null): SpeechKind {
  if (!/\s/.test(text.trim())) return "word";
  if (fallbackPath?.startsWith("/twisters/")) return "twister";
  return "sentence";
}

// The voice for each kind. Unset ones use ELEVENLABS_VOICE_ID, then the default.
function voiceFor(kind: SpeechKind) {
  const specific =
    kind === "word"
      ? process.env.ELEVENLABS_WORD_VOICE_ID
      : kind === "twister"
        ? process.env.ELEVENLABS_TWISTER_VOICE_ID
        : undefined;
  return specific?.trim() || process.env.ELEVENLABS_VOICE_ID || defaultVoiceId;
}

/** The ElevenLabs settings for that kind of text, or null when no API key is set. */
export function speechConfig(kind: SpeechKind = "sentence"): SpeechConfig | null {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return null;
  const modelId = process.env.ELEVENLABS_MODEL_ID || defaultModelId;
  return {
    key,
    voiceId: voiceFor(kind),
    modelId,
    wordTag: tagModels.test(modelId)
      ? (process.env.ELEVENLABS_WORD_TAG ?? "").trim()
      : "",
  };
}

/**
 * The text sent to ElevenLabs: the plain spelling, ending with a full stop.
 * Without one, a bare word often comes out with a rising, question-like tone.
 * A single word gets the optional ELEVENLABS_WORD_TAG in front; tongue
 * twisters and sentences never do.
 */
export function buildSpeechText(text: string, config: SpeechConfig) {
  const tidy = text.replace(/\s+/g, " ").trim();
  const spoken = /[.!?]$/.test(tidy) ? tidy : `${tidy}.`;
  const isSingleWord = !/\s/.test(tidy);
  return isSingleWord && config.wordTag ? `${config.wordTag} ${spoken}` : spoken;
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
          model_id: config.modelId,
          language_code: languageCode,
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
