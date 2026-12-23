import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { lessonPractice } from "../data/lessonPractice";
import { wordDetails } from "../data/words/details";
import { audioUrl, toAudioSlug } from "../lib/audioPaths";
import { matchTimings, sentenceWords } from "../lib/wordTimings";

const dir = "audio/timestamps/word-sentence-examples";

// Recorded by hand in the ElevenLabs app, with no text in audio/manifest.json to align against.
const noTimings = new Set(["Grandma gave me a fiver."]);

test("every word page example sentence has word timings that match its words", () => {
  const unmatched = wordDetails.flatMap((detail) => {
    const file = `${dir}/${toAudioSlug(detail.word)}.json`;
    const entries = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
    return detail.senses
      .flatMap((sense) => sense.examples.map((example) => example.en))
      .filter((sentence) => !noTimings.has(sentence))
      .filter((sentence) => {
        const timings = matchTimings(sentence, entries[`public${audioUrl.wordExample(detail.word, sentence)}`]);
        return timings?.length !== sentenceWords(sentence).length;
      })
      .map((sentence) => `${detail.word}: ${sentence}`);
  });
  assert.deepEqual(unmatched, []);
});

test("each timings file is named after a word page's clip folder", () => {
  const folders = new Set(wordDetails.map((detail) => toAudioSlug(detail.word)));
  const strays = readdirSync(dir).filter((name) => !folders.has(name.replace(/\.json$/, "")));
  assert.deepEqual(strays, []);
});

test("every lesson's finishing sentences have word timings in that lesson's file", () => {
  const unmatched = Object.entries(lessonPractice).flatMap(([lessonId, practice]) => {
    const file = `audio/timestamps/lesson-sentences/${lessonId}.json`;
    const entries = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
    return practice.sentences
      .filter((sentence) => {
        const timings = matchTimings(sentence, entries[`public${audioUrl.lessonSentence(sentence)}`]);
        return timings?.length !== sentenceWords(sentence).length;
      })
      .map((sentence) => `${lessonId}: ${sentence}`);
  });
  assert.deepEqual(unmatched, []);
});
