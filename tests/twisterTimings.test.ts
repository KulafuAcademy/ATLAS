import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { getTongueTwister } from "../components/training/pairPractice/tongueTwister";
import { trainingSections } from "../data/trainingSections";
import { audioUrl } from "../lib/audioPaths";
import { matchTimings, sentenceWords } from "../lib/twisterTimings";

const dir = "audio/timestamps/twisters";
const byCategory = Object.fromEntries(
  readdirSync(dir).map((name) => [name.replace(/\.json$/, ""), JSON.parse(readFileSync(`${dir}/${name}`, "utf8"))]),
);
const timestamps = Object.assign({}, ...Object.values(byCategory));

test("there is one twister timings file per lesson category, and the loader lists each", () => {
  const ids = trainingSections.map((section) => section.id).sort();
  assert.deepEqual(Object.keys(byCategory).sort(), ids);
  const loader = readFileSync("lib/twisterTimings.ts", "utf8");
  for (const id of ids) assert.ok(loader.includes(`twisters/${id}.json`), id);
});

test("every tongue twister has word timings in its lesson's file that match its words", () => {
  const unmatched = trainingSections.flatMap((section) =>
    section.pairs
      .map((pair) => {
        const { text } = getTongueTwister(pair);
        return { text, timings: matchTimings(text, byCategory[section.id]?.[`public${audioUrl.twister(pair, text)}`]) };
      })
      .filter(({ text, timings }) => timings?.length !== sentenceWords(text).length)
      .map(({ text }) => `${section.id}: ${text}`),
  );
  assert.deepEqual(unmatched, []);
});

test("word timings run in order without overlapping", () => {
  for (const [path, entry] of Object.entries<{ words: { start: number; end: number }[] }>(timestamps)) {
    entry.words.forEach(({ start, end }, index) => {
      assert.ok(start < end, path);
      if (index) assert.ok(entry.words[index - 1].end <= start, path);
    });
  }
});

test("timings are not used when the words differ", () => {
  const entry = { text: "A bug bit.", words: [{ text: "A", start: 0, end: 0.1 }, { text: "bug", start: 0.1, end: 0.3 }, { text: "bit.", start: 0.3, end: 0.5 }] };
  assert.equal(matchTimings("A bug bit.", entry)?.length, 3);
  assert.equal(matchTimings("A bug bit!", entry)?.length, 3);
  assert.equal(matchTimings("A big bug bit.", entry), null);
  assert.equal(matchTimings("A bug bit.", undefined), null);
});
