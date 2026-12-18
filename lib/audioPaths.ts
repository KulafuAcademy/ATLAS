// Where recorded TTS audio lives. Kept free of React so scripts can import it.
//
// Files are stored once per spoken text, not per lesson:
//   /public/audio/tts/(version)/(kind)/(slug).mp3
// Example: audioUrl("words", "alive") -> /audio/tts/v1/words/alive.mp3
//
// To switch to a new batch of recordings, generate it into a new version
// folder (v2, ...) and change AUDIO_VERSION. The new URLs also bypass any
// cached copies of the old files.

export const AUDIO_VERSION = "v1";

/** words: single words. twisters: tongue twisters. sentences: lesson sentences. */
export type AudioKind = "words" | "twisters" | "sentences";

/**
 * Turns spoken text into its audio file name.
 * Apostrophes become hyphens so "she'll" (she-ll) and "shell" stay apart.
 * Example: "Sit on the ship's seat." -> "sit-on-the-ship-s-seat"
 */
export function toAudioSlug(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Public URL of the recorded audio for a piece of text. */
export function audioUrl(kind: AudioKind, text: string) {
  return `/audio/tts/${AUDIO_VERSION}/${kind}/${toAudioSlug(text)}.mp3`;
}
