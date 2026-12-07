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
  assert.equal(scoreToColor(100).text, "hsl(150, 75%, var(--score-text-lightness))");
  assert.equal(scoreToColor(42).border, "hsl(92, 60%, 45%)");
  // Out-of-range scores are clamped.
  assert.equal(scoreToColor(140).text, scoreToColor(100).text);
  assert.equal(scoreToColor(-5).text, scoreToColor(0).text);
});
