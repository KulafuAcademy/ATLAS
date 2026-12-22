// Where recorded TTS audio lives. Kept free of React so scripts can import it.
//
// Files are stored once per spoken text, not per lesson:
//   /public/audio/tts/(version)/words/(word).mp3
//   /public/audio/tts/(version)/word-examples/(word)/(sentence).mp3
//   /public/audio/tts/(version)/lesson-sentences/(sentence).mp3
//   /public/audio/tts/(version)/twisters/(twister).mp3
//   /public/audio/tts/(version)/sound-examples/(vowel|consonant)/(word).mp3
// Example: audioUrl.word("alive") -> /audio/tts/v1/words/alive.mp3
//
// Names come from the text, so editing a sentence or twister points it at a new
// file: until that file is recorded, the old clip can't play for the new text and
// the browser speaks it instead.
//
// To switch to a new batch of recordings, generate it into a new version folder
// (v2, ...) and change AUDIO_VERSION. The new URLs also bypass cached copies.

export const AUDIO_VERSION = "v1";

const ROOT = `/audio/tts/${AUDIO_VERSION}`;

// Long sentences are cut to this many characters, plus a hash of the full text
// so two sentences that start the same way still get different names.
const MAX_SLUG_LENGTH = 60;

// FNV-1a: a small, stable hash that runs the same in the browser and in scripts.
function shortHash(text: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36).padStart(7, "0").slice(0, 4);
}

/**
 * Turns spoken text into its audio file name, without ".mp3".
 * Apostrophes become hyphens so "she'll" (she-ll) and "shell" stay apart.
 * Example: "Sit on the ship's seat." -> "sit-on-the-ship-s-seat"
 */
export function toAudioSlug(text: string) {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (slug.length <= MAX_SLUG_LENGTH) return slug;
  return `${slug.slice(0, MAX_SLUG_LENGTH).replace(/-$/, "")}-${shortHash(slug)}`;
}

const file = (folder: string, text: string) => `${ROOT}/${folder}/${toAudioSlug(text)}.mp3`;

/** Public URLs of the recorded audio. */
export const audioUrl = {
  /** A single word, shared by every lesson and pair that uses it. */
  word: (word: string) => file("words", word),
  /** An example sentence on a word page, kept in a folder per word. */
  wordExample: (word: string, sentence: string) =>
    file(`word-examples/${toAudioSlug(word)}`, sentence),
  /** A sample sentence in a lesson's practice section. */
  lessonSentence: (sentence: string) => file("lesson-sentences", sentence),
  /** A tongue twister. */
  twister: (text: string) => file("twisters", text),
  /** An example word on the sounds pages, recorded separately for vowels and consonants. */
  soundExample: (category: "vowel" | "consonant", word: string) =>
    file(`sound-examples/${category}`, word),
};
