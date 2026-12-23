import "server-only";

import { audioUrl, toAudioSlug } from "@/lib/audioPaths";
import { matchTimings, type TimestampFile, type WordTiming } from "@/lib/wordTimings";

/**
 * Word timings for a word page's example sentences, keyed by each clip's URL,
 * for highlighting the word being spoken. Read on the server, so the page gets
 * only its own sentences' timings. A sentence with no matching timings (no
 * file, no entry, or edited text) is left out and plays without a highlight.
 */
export async function getSentenceTimings(word: string, sentences: string[]) {
  let file: TimestampFile;
  try {
    file = (await import(`@/audio/timestamps/word-sentence-examples/${toAudioSlug(word)}.json`))
      .default as TimestampFile;
  } catch {
    return {};
  }

  const timings: Record<string, WordTiming[]> = {};
  for (const sentence of sentences) {
    const url = audioUrl.wordExample(word, sentence);
    const matched = matchTimings(sentence, file[`public${url}`]);
    if (matched) timings[url] = matched;
  }
  return timings;
}
