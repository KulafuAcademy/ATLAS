import "server-only";

import { audioUrl, toAudioSlug } from "@/lib/audioPaths";
import { matchTimings, type TimestampFile, type WordTiming } from "@/lib/wordTimings";

// Word timings for a page's recorded sentences, keyed by each clip's URL, for
// highlighting the word being spoken. Read on the server while the page is
// built, so the page gets only its own sentences' timings and the browser
// loads no extra file. A sentence with no matching timings (no file, no entry,
// or edited text) is left out and plays without a highlight.

async function readFile(load: () => Promise<{ default: unknown }>) {
  try {
    return (await load()).default as TimestampFile;
  } catch {
    return {};
  }
}

function timingsFor(file: TimestampFile, sentences: string[], urlOf: (sentence: string) => string) {
  const timings: Record<string, WordTiming[]> = {};
  for (const sentence of sentences) {
    const url = urlOf(sentence);
    const matched = matchTimings(sentence, file[`public${url}`]);
    if (matched) timings[url] = matched;
  }
  return timings;
}

/** A word page's example sentences: audio/timestamps/word-sentence-examples/(word).json. */
export async function getWordSentenceTimings(word: string, sentences: string[]) {
  const file = await readFile(
    () => import(`@/audio/timestamps/word-sentence-examples/${toAudioSlug(word)}.json`),
  );
  return timingsFor(file, sentences, (sentence) => audioUrl.wordExample(word, sentence));
}

/** A lesson's finishing sentences: audio/timestamps/lesson-sentences/(lesson id).json. */
export async function getLessonSentenceTimings(lessonId: string, sentences: string[]) {
  const file = await readFile(() => import(`@/audio/timestamps/lesson-sentences/${lessonId}.json`));
  return timingsFor(file, sentences, audioUrl.lessonSentence);
}
