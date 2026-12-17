import { requireStaff } from "@/lib/staff-auth";
import {
  buildSpeechText,
  maxSpeechTextLength,
  speechConfig,
  speechEtag,
  speechKind,
  synthesizeSpeech,
} from "@/lib/speech/elevenlabs";

// Recorded clips the route may fall back to: same-site MP3s in /public only,
// so the redirect can't send the browser anywhere else.
const fallbackPattern =
  /^\/(words|twisters|sentences|sound-examples)\/[A-Za-z0-9%._~!'()*\-/]+\.mp3$/;

function safeFallback(value: string | null) {
  if (!value || !fallbackPattern.test(value)) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }
  return decoded.includes("..") ? null : value;
}

/**
 * GET /api/tts?text=ship&fallback=/words/...mp3
 *
 * Speaks the text with ElevenLabs. When that isn't possible, redirects to the
 * recorded fallback MP3, or returns 503 so the browser uses its own voice.
 * proxy.ts already requires a staff session; checking again here keeps the
 * paid API protected even if that layer's matcher changes.
 */
export async function GET(request: Request) {
  const { response: denied } = await requireStaff();
  if (denied) return denied;

  const params = new URL(request.url).searchParams;
  const rawText = params.get("text")?.trim() ?? "";
  const fallback = safeFallback(params.get("fallback"));

  const fallbackResponse = () =>
    fallback
      ? // Relative Location, so it works behind tunnels and proxies.
        new Response(null, { status: 302, headers: { Location: fallback } })
      : Response.json({ error: "Speech is unavailable." }, { status: 503 });

  const config = speechConfig(speechKind(rawText, fallback));
  if (!config || !rawText || rawText.length > maxSpeechTextLength) {
    return fallbackResponse();
  }

  const spokenText = buildSpeechText(rawText, config);
  const etag = speechEtag(spokenText, config);
  // The browser checks back on every play ("no-cache"), so a new voice or
  // model takes effect at once. When nothing changed it answers from its own
  // copy: no download and no credits.
  const cacheHeaders = { ETag: etag, "Cache-Control": "private, no-cache" };

  if (request.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers: cacheHeaders });
  }

  const audio = await synthesizeSpeech(spokenText, config, request.signal);
  if (!audio) return fallbackResponse();

  return new Response(audio, {
    headers: {
      ...cacheHeaders,
      "Content-Type": "audio/mpeg",
      "Content-Length": String(audio.byteLength),
    },
  });
}
