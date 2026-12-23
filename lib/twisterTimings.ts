// When each word of a recorded tongue twister is spoken, so the word being
// said can be highlighted during playback.
//
// The times come from audio/twister-timestamps.json, made by forced alignment
// of each clip against the text in audio/manifest.json. It is keyed by the
// clip's path under public/. The file is about 100 KB, so it is loaded the
// first time a twister needs it rather than bundled with every page.

/** Seconds into the clip. */
export type WordTiming = { start: number; end: number };

type TimestampFile = Record<
  string,
  { text: string; words: { text: string; start: number; end: number }[] }
>;

let file: Promise<TimestampFile> | null = null;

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
  file ??= import("@/audio/twister-timestamps.json").then(
    (module) => module.default as TimestampFile,
  );
  try {
    return matchTimings(text, (await file)[`public${audioPath}`]);
  } catch {
    file = null;
    return null;
  }
}
