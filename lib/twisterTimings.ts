// When each word of a recorded tongue twister is spoken, so the word being
// said can be highlighted during playback.
//
// The times come from audio/timestamps/twisters/(lesson category id).json,
// made by forced alignment of each clip against the text in
// audio/manifest.json (see scripts/split-twister-timestamps.ts). Each file is
// keyed by the clip's path under public/ and is loaded the first time one of
// its twisters is shown, rather than bundled with every page.

import { trainingSections } from "@/data/trainingSections";

import { audioUrl } from "./audioPaths";

/** Seconds into the clip. */
export type WordTiming = { start: number; end: number };

type TimestampFile = Record<
  string,
  { text: string; words: { text: string; start: number; end: number }[] }
>;

// One entry per lesson category. Written out so the bundler can split each
// file into its own chunk.
const categoryFiles: Record<string, () => Promise<{ default: unknown }>> = {
  "r-vs-l": () => import("@/audio/timestamps/twisters/r-vs-l.json"),
  "b-v": () => import("@/audio/timestamps/twisters/b-v.json"),
  "s-sh": () => import("@/audio/timestamps/twisters/s-sh.json"),
  "short-i-long-e": () => import("@/audio/timestamps/twisters/short-i-long-e.json"),
  th: () => import("@/audio/timestamps/twisters/th.json"),
  "final-consonants": () => import("@/audio/timestamps/twisters/final-consonants.json"),
};

// Which category file holds each twister clip, by its URL.
const categoryOfClip = new Map(
  trainingSections.flatMap((section) =>
    section.pairs.flatMap((pair) =>
      pair.tongueTwister
        ? [[audioUrl.twister(pair, pair.tongueTwister.text), section.id] as const]
        : [],
    ),
  ),
);

const loaded = new Map<string, Promise<TimestampFile>>();

/** The words of a sentence as the page shows them, punctuation left out. */
export function sentenceWords(text: string) {
  return text.match(/[A-Za-z']+/g) ?? [];
}

const normalize = (word: string) => word.toLowerCase().replace(/[^a-z']/g, "");

/**
 * One timing per word of `text`, in order, or null when the clip has no
 * timings or they were made for different words. Matching word by word
 * (not by character offset) keeps a punctuation-only edit from breaking it.
 */
export function matchTimings(
  text: string,
  entry: TimestampFile[string] | undefined,
): WordTiming[] | null {
  if (!entry) return null;
  const shown = sentenceWords(text).map(normalize);
  const timed = entry.words.map((word) => normalize(word.text));
  if (shown.join(" ") !== timed.join(" ")) return null;
  return entry.words.map(({ start, end }) => ({ start, end }));
}

/** Loads the timings for a clip; resolves to null if there are none. */
export async function loadTwisterTimings(audioPath: string, text: string) {
  const category = categoryOfClip.get(audioPath);
  const load = category ? categoryFiles[category] : undefined;
  if (!category || !load) return null;

  let file = loaded.get(category);
  if (!file) {
    file = load().then((module) => module.default as TimestampFile);
    loaded.set(category, file);
  }
  try {
    return matchTimings(text, (await file)[`public${audioPath}`]);
  } catch {
    loaded.delete(category);
    return null;
  }
}
