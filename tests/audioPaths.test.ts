import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { getTongueTwister } from "../components/training/pairPractice/tongueTwister";
import { lessonGuides } from "../data/lessonGuides";
import { lessonPractice } from "../data/lessonPractice";
import { trainingSections } from "../data/trainingSections";
import { wordDetails } from "../data/words/details";
import { VOICES, audioUrl, pairVoice, toAudioSlug } from "../lib/audioPaths";

const pairs = trainingSections.flatMap((section) => section.pairs);
const missing = (urls: string[]) => urls.filter((url) => !existsSync(`public${url}`));

test("pair ids are unique, so each pair has one voice", () => {
  const ids = pairs.map((pair) => pair.id);
  assert.deepEqual(ids.filter((id, index) => ids.indexOf(id) !== index), []);
});

test("pairs alternate voices through each lesson, starting with the odd-pair voice", () => {
  for (const section of trainingSections) {
    section.pairs.forEach((pair, index) => {
      assert.equal(pairVoice(pair), index % 2 === 0 ? VOICES.oddPairs : VOICES.evenPairs, pair.id);
    });
  }
});

test("long text gets a short, distinct file name", () => {
  const a = toAudioSlug("The quick brown fox jumps over the lazy dog near the river bank today.");
  const b = toAudioSlug("The quick brown fox jumps over the lazy dog near the river bank tonight.");
  assert.ok(a.length <= 65);
  assert.notEqual(a, b);
  assert.equal(toAudioSlug("Sit on the ship's seat."), "sit-on-the-ship-s-seat");
});

test("every pair word and tongue twister has a clip in its pair's voice", () => {
  const urls = pairs.flatMap((pair) => [
    audioUrl.pairWord(pair, pair.wordA),
    audioUrl.pairWord(pair, pair.wordB),
    audioUrl.twister(pair, getTongueTwister(pair).text),
  ]);
  assert.deepEqual(missing(urls), []);
});

test("every lesson page word and sentence has a clip", () => {
  const urls = [
    ...Object.values(lessonGuides).flatMap((guide) =>
      guide.sounds.flatMap((sound) => sound.words.map(audioUrl.lessonWord)),
    ),
    ...Object.values(lessonPractice).flatMap((practice) => [
      ...practice.compare.pairs.flatMap((pair) => [
        audioUrl.lessonWord(pair.left),
        audioUrl.lessonWord(pair.right),
      ]),
      ...practice.sentences.map(audioUrl.lessonSentence),
    ]),
  ];
  assert.deepEqual(missing(urls), []);
});

test("every word page word has a clip", () => {
  assert.deepEqual(missing(wordDetails.map((detail) => audioUrl.wordPageWord(detail.word))), []);
});

test("every word page example sentence has a clip", () => {
  const urls = wordDetails.flatMap((detail) =>
    detail.senses.flatMap((sense) => sense.examples.map((example) => audioUrl.wordExample(detail.word, example.en))),
  );
  assert.deepEqual(missing(urls), []);
});
