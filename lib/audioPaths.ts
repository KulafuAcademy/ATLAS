// Where recorded TTS audio lives. Kept free of React so scripts can import it.
//
// Files are grouped by the ElevenLabs voice that spoke them, then by kind:
//   /public/audio/tts/(version)/(voice id)/words/(word).mp3
//   /public/audio/tts/(version)/(voice id)/twisters/(twister).mp3
//   /public/audio/tts/(version)/(voice id)/twister-words/(word).mp3
//   /public/audio/tts/(version)/(voice id)/word-page-words/(word).mp3
//   /public/audio/tts/(version)/(voice id)/word-examples/(word)/(sentence).mp3
//   /public/audio/tts/(version)/(voice id)/lesson-words/(word).mp3
//   /public/audio/tts/(version)/(voice id)/lesson-sentences/(sentence).mp3
//   /public/audio/tts/(version)/(voice id)/sound-examples/(vowel|consonant)/(word).mp3
// audio/manifest.json records the voice, model, settings and text of every clip.
//
// Names come from the text, so editing a sentence or twister points it at a new
// file: until that file is recorded, the old clip can't play for the new text and
// the browser speaks it instead.
//
// To switch to a new batch of recordings, generate it into a new version folder
// (v2, ...) and change AUDIO_VERSION. The new URLs also bypass cached copies.

import { trainingSections } from "@/data/trainingSections";
import type { MinimalPair } from "@/types/training";

export const AUDIO_VERSION = "v1";

/** ElevenLabs voice ids, which are also the folder names. */
export const VOICES = {
  /** ATLAS Sample Voice 1: sounds pages, the lesson page (words and sentences) and word pages (words and example sentences). */
  sample: "CnZQyXA32iJumppXxZqn",
  /** Odd-numbered pairs in each lesson (1, 3, 5...): words and twisters. */
  oddPairs: "bogMFSxAKjeEosUPiisN",
  /** Even-numbered pairs in each lesson (2, 4, 6...): words and twisters. */
  evenPairs: "XkY1xtFlFYLoanDtqiJm",
} as const;

// Pair ids are unique across lessons (checked in tests). Numbers start at 1.
const pairNumbers = new Map(
  trainingSections.flatMap((section) =>
    section.pairs.map((pair, index) => [pair.id, index + 1] as const),
  ),
);

/** The voice of a pair's words and twister: it alternates through each lesson. */
export function pairVoice(pair: Pick<MinimalPair, "id">) {
  const number = pairNumbers.get(pair.id) ?? 1;
  return number % 2 === 1 ? VOICES.oddPairs : VOICES.evenPairs;
}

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

const file = (voice: string, folder: string, text: string) =>
  `/audio/tts/${AUDIO_VERSION}/${voice}/${folder}/${toAudioSlug(text)}.mp3`;

/** Public URLs of the recorded audio. */
export const audioUrl = {
  /** A word of a minimal pair, in that pair's voice. */
  pairWord: (pair: Pick<MinimalPair, "id">, word: string) =>
    file(pairVoice(pair), "words", word),
  /** A pair's tongue twister, in that pair's voice. */
  twister: (pair: Pick<MinimalPair, "id">, text: string) =>
    file(pairVoice(pair), "twisters", text),
  /**
   * One word of a pair's tongue twister, said on its own in that pair's
   * voice, for playing the words one at a time ("Word by word" in a
   * pronunciation result). Each voice's twister-words/ holds every word its
   * twisters need, shared between twisters ("the"); a word already recorded
   * as a pair word in that voice was copied in rather than recorded again.
   */
  twisterWord: (pair: Pick<MinimalPair, "id">, word: string) =>
    file(pairVoice(pair), "twister-words", word),
  /** The word at the top of its word page. */
  wordPageWord: (word: string) => file(VOICES.sample, "word-page-words", word),
  /** An example sentence on a word page. */
  wordExample: (word: string, sentence: string) =>
    file(VOICES.sample, `word-examples/${toAudioSlug(word)}`, sentence),
  /** A word in a lesson's guide or compare section. */
  lessonWord: (word: string) => file(VOICES.sample, "lesson-words", word),
  /** A sample sentence in a lesson's practice section. */
  lessonSentence: (sentence: string) => file(VOICES.sample, "lesson-sentences", sentence),
  /** An example word on the sounds pages, recorded separately for vowels and consonants. */
  soundExample: (category: "vowel" | "consonant", word: string) =>
    file(VOICES.sample, `sound-examples/${category}`, word),
};
