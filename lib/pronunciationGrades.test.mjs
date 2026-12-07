// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";

import { wordStatusColor, wordStatusColors } from "./pronunciationGrades.ts";

const green = wordStatusColors.great;
const white = "var(--theme-text)";
const amber = wordStatusColors.practice;

test("chip colours follow the server status", () => {
  // "Green grass grows near a clear glass": "Green grass" skipped, and
  // "grows" said with s instead of z.
  const words = [
    { word: "Green", status: "skipped" },
    { word: "grass", status: "skipped" },
    { word: "grows", status: "practice" },
    { word: "near", status: "great" },
    { word: "a", status: "great" },
    { word: "clear", status: "great" },
    { word: "glass", status: "great" },
  ];

  assert.deepEqual(
    words.map((word) => wordStatusColor(word.status)),
    [white, white, amber, green, green, green, green],
  );
});

test("old, missing and unknown statuses are white", () => {
  assert.equal(wordStatusColor("ok"), white);
  assert.equal(wordStatusColor(undefined), white);
  assert.equal(wordStatusColor("something-new"), white);
  assert.equal(wordStatusColor("constructor"), white);
});

test("sound tiles go from yellow at 0 to green at 100", async () => {
  const { scoreToColor } = await import("./pronunciationGrades.ts");

  assert.deepEqual(scoreToColor(0), {
    text: "hsl(50, 75%, var(--score-text-lightness))",
    border: "hsl(50, 60%, 45%)",
    background: "hsl(50, 60%, 45%, 0.18)",
  });
  assert.equal(scoreToColor(100).text, "hsl(110, 75%, var(--score-text-lightness))");
  assert.equal(scoreToColor(42).border, "hsl(75, 60%, 45%)");
  // Out-of-range scores are clamped.
  assert.equal(scoreToColor(140).text, scoreToColor(100).text);
  assert.equal(scoreToColor(-5).text, scoreToColor(0).text);
});

test("grades come from grade.key, and old or missing grades are unknown", async () => {
  const { celebrationFor, gradeColor, gradeKeyOf, gradeLabel, isPerfectResult } =
    await import("./pronunciationGrades.ts");

  const perfect = { key: "perfect", label: "Perfect!", labelJa: "かんぺき！" };
  const good = { key: "good", label: "Good", labelJa: "いいね！" };
  const tryAgain = { key: "tryAgain", label: "Try again", labelJa: "もう いちど！" };
  const oldGrade = { letter: "A", verdict: "Excellent!" };

  assert.equal(gradeKeyOf(perfect), "perfect");
  assert.equal(gradeLabel(good, "en"), "Good");
  assert.equal(gradeLabel(tryAgain, "ja"), "もう いちど！");
  assert.equal(gradeLabel({ ...good, labelJa: "" }, "ja"), "Good");

  assert.equal(gradeColor(perfect), "#16a34a");
  assert.equal(gradeColor(good), "#65a30d");
  assert.equal(gradeColor(tryAgain), "var(--practice-color)");

  assert.equal(celebrationFor({ grade: perfect }), "perfect");
  assert.equal(celebrationFor({ grade: good }), "petals");
  assert.equal(celebrationFor({ grade: tryAgain }), "bounce");

  // allWordsCorrect never decides "perfect".
  assert.equal(isPerfectResult({ grade: good, allWordsCorrect: true }), false);
  assert.equal(isPerfectResult({ grade: perfect, allWordsCorrect: false }), true);

  for (const grade of [oldGrade, undefined, null, { key: "A" }, "perfect"]) {
    assert.equal(gradeKeyOf(grade), null);
    assert.equal(gradeLabel(grade, "en"), null);
    assert.equal(gradeColor(grade), white);
    assert.equal(celebrationFor({ grade }), null);
    assert.equal(isPerfectResult({ grade }), false);
  }
});
