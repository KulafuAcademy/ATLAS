// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";

import { wordStatusColor, wordStatusColors } from "./pronunciationGrades.ts";

const green = wordStatusColors.great;
const white = "#ffffff";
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

test("sound scores fall into clear, almost and needs-work bands", async () => {
  const { soundLevel } = await import("./pronunciationGrades.ts");

  assert.equal(soundLevel(100), "clear");
  assert.equal(soundLevel(80), "clear");
  assert.equal(soundLevel(79.9), "almost");
  assert.equal(soundLevel(50), "almost");
  assert.equal(soundLevel(49), "practice");
  assert.equal(soundLevel(0), "practice");
  // Out-of-range and missing scores land in the outer bands.
  assert.equal(soundLevel(140), "clear");
  assert.equal(soundLevel(-5), "practice");
  assert.equal(soundLevel(Number.NaN), "practice");
});
