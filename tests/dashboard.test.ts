import test from "node:test";
import assert from "node:assert/strict";

import { byDay, byFocus, byWeekAndFocus, daysPracticed, hardest, pairGaps, toDailyRow, totals, type DailyRow } from "../lib/dashboard/aggregate";
import { itemSounds, manilaDayBounds, parsePhonemeScores, toAttemptRow, topMistakes, type AttemptRow } from "../lib/dashboard/attempts";
import { addDays, formatDay, formatWeek, manilaDay, resolveRange, weekStart } from "../lib/dashboard/dates";
import { parseAttemptsQuery, parseDashboardQuery } from "../lib/dashboard/query";
import { hardestSounds, toSoundStatRow, type SoundStatRow } from "../lib/dashboard/sounds";
import { buildSummary } from "../lib/dashboard/summary";

function row(partial: Partial<DailyRow>): DailyRow {
  return {
    day: "2026-11-10",
    sound_focus: "R vs L",
    pair_no: 1,
    pair_id: 1,
    target: "word_a",
    text: "right",
    pair_word: "light",
    attempts: 10,
    perfect: 5,
    good: 3,
    try_again: 2,
    avg_score: 80,
    ...partial,
  };
}

function attempt(partial: Partial<AttemptRow>): AttemptRow {
  return {
    id: 1,
    createdAt: "2026-11-10T01:00:00+00:00",
    day: "2026-11-10",
    soundFocus: "B vs V",
    text: "vile",
    pairId: 21,
    target: "word_b",
    score: 50,
    result: "good",
    heardIpa: null,
    phonemeScores: null,
    ...partial,
  };
}

test("date helpers never shift a plain date", () => {
  assert.equal(formatDay("2026-11-01"), "Nov 1");
  assert.equal(addDays("2026-10-31", 1), "2026-11-01");
  assert.equal(weekStart("2026-11-13"), "2026-11-09");
  assert.equal(weekStart("2026-11-15"), "2026-11-09");
  assert.equal(formatWeek("2026-10-26"), "Oct 26 – Nov 1");
  // 23:30 UTC is already the next day in Manila.
  assert.equal(manilaDay("2026-11-12T23:30:00Z"), "2026-11-13");
});

test("ranges compare with the same days before", () => {
  assert.deepEqual(resolveRange("today", "2026-11-09").previous, { start: "2026-11-08", end: "2026-11-08" });
  assert.deepEqual(resolveRange("week", "2026-11-13").previous, { start: "2026-11-02", end: "2026-11-06" });
  assert.deepEqual(resolveRange("month", "2026-03-31").previous, { start: "2026-02-01", end: "2026-02-28" });
  assert.equal(resolveRange("all", "2026-11-13").previous, null);
});

test("dashboard API only accepts plain dates", () => {
  const base = "http://x/api/dashboard/daily-stats";
  assert.deepEqual(parseDashboardQuery(`${base}?end=2026-11-13&start=2026-10-19`), { start: "2026-10-19", end: "2026-11-13" });
  assert.deepEqual(parseDashboardQuery(`${base}?end=2026-11-13`), { start: null, end: "2026-11-13" });
  assert.equal(parseDashboardQuery(`${base}?start=2026-10-19`), null);
  assert.equal(parseDashboardQuery(`${base}?end=2026-11-13&start=2026-10-19);drop`), null);
});

test("attempts query validates item, focus and limit", () => {
  const base = "http://x/api/dashboard/attempts?end=2026-11-16";
  assert.deepEqual(parseAttemptsQuery(`${base}&start=2026-11-01&pairId=3&target=word_b`), {
    start: "2026-11-01",
    end: "2026-11-16",
    item: { pairId: 3, target: "word_b" },
    focus: null,
    limit: 5000,
  });
  assert.deepEqual(parseAttemptsQuery(`${base}&focus=TH+sounds&limit=20`)?.focus, "TH sounds");
  assert.equal(parseAttemptsQuery(`${base}&pairId=3`), null); // target missing
  assert.equal(parseAttemptsQuery(`${base}&pairId=0&target=word_b`), null);
  assert.equal(parseAttemptsQuery(`${base}&focus=Klingon`), null);
  assert.equal(parseAttemptsQuery(`${base}&limit=0`), null);
  assert.equal(parseAttemptsQuery(`${base}&limit=99999`), null);
  assert.equal(parseAttemptsQuery("http://x/api/dashboard/attempts?pairId=3&target=word_a"), null);
});

test("rates are recomputed from sums and good / try again are counted", () => {
  // Row rates are 100% (1/1) and 0% (0/99): the mean would be 50%, the true rate is 1%.
  const stats = totals([
    row({ attempts: 1, perfect: 1, good: 0, try_again: 0, avg_score: 100 }),
    row({ attempts: 99, perfect: 0, good: 40, try_again: 59, avg_score: 0 }),
  ]);
  assert.equal(stats.rate, 1);
  assert.equal(stats.avgScore, 1);
  assert.deepEqual([stats.perfect, stats.good, stats.tryAgain], [1, 40, 59]);
  assert.equal(totals([row({ attempts: 0, perfect: 0, good: 0, try_again: 0, avg_score: null })]).rate, null);
});

test("numeric strings from Supabase are converted", () => {
  const r = toDailyRow({ day: "2026-11-10", sound_focus: "R vs L", pair_no: "1", pair_id: "1", target: "word_a", text: "right", pair_word: null, attempts: "6", perfect: "1", good: "3", try_again: "2", avg_score: "72.5" });
  assert.deepEqual([r.attempts, r.perfect, r.good, r.try_again, r.avg_score], [6, 1, 3, 2, 72.5]);
});

test("weekend practice counts and joins its Monday–Sunday week", () => {
  const rows = [row({ day: "2026-11-13" }), row({ day: "2026-11-14" }), row({ day: "2026-11-15" }), row({ day: "2026-11-16" })];
  assert.equal(daysPracticed(rows), 4);
  assert.deepEqual(byDay(rows).map((d) => [d.day, d.good]), [["2026-11-13", 3], ["2026-11-14", 3], ["2026-11-15", 3], ["2026-11-16", 3]]);
  assert.deepEqual(byWeekAndFocus(rows).map((w) => [w.week, w["R vs L"]?.attempts]), [["2026-11-09", 30], ["2026-11-16", 10]]);
});

test("byFocus puts the hardest first; pair gaps and hardest words", () => {
  const focusRows = [row({ day: "2026-11-11" }), row({ sound_focus: "TH sounds", perfect: 1 })];
  assert.deepEqual(byFocus(focusRows).map((f) => f.focus), ["TH sounds", "R vs L"]);
  const rows = [
    row({ target: "word_a", text: "right", perfect: 4 }),
    row({ target: "word_b", text: "light", pair_word: "right", perfect: 9 }),
    row({ target: "tongue_twister", text: "Right by the light", pair_word: null, perfect: 2 }),
    row({ pair_id: 2, target: "word_a", text: "rock", attempts: 5, perfect: 0 }),
  ];
  assert.equal(pairGaps(rows)[0].gap, 50);
  assert.deepEqual(hardest(rows, "words", 10).map((w) => w.text), ["right", "light"]);
  assert.deepEqual(hardest(rows, "tongue_twisters", 10).map((w) => w.text), ["Right by the light"]);
});

test("summary sentence reports change in points and the hardest sound", () => {
  const summary = buildSummary({
    range: "month",
    focus: null,
    current: { attempts: 3480, perfect: 1740, good: 1000, tryAgain: 740, rate: 58, avgScore: 70 },
    previous: { attempts: 2500, perfect: 1225, good: 700, tryAgain: 575, rate: 49, avgScore: 65 },
    hardestFocus: "TH sounds",
    hardestWord: null,
  });
  assert.equal(
    typeof summary === "object" && summary?.en,
    "This month kids made 3,480 attempts; 58% were perfect, up 9 points from last month. TH sounds is the hardest sound.",
  );
});

test("phoneme_scores: right, replaced, left out and added sounds", () => {
  const words = parsePhonemeScores([
    {
      word: "vile",
      sounds: [
        { phoneme: "v", score: 12, heard: "b" },
        { phoneme: "aɪ", score: 97 },
        { phoneme: "l", score: "5", heard: null },
      ],
      extras: [{ sound: "ə", before: 3 }],
    },
    "junk",
  ]);
  assert.deepEqual(words, [
    {
      word: "vile",
      sounds: [
        { phoneme: "v", score: 12, heard: "b" },
        { phoneme: "aɪ", score: 97 },
        { phoneme: "l", score: 5, heard: null },
      ],
      extras: [{ sound: "ə", before: 3 }],
    },
  ]);
  assert.equal("heard" in words![0].sounds[1], false);
  assert.equal(parsePhonemeScores(null), null);
  assert.equal(parsePhonemeScores('[{"word":"a","sounds":[],"extras":[]}]')?.length, 1);
});

test("attempt rows handle seeded rows without heard IPA or sound scores", () => {
  const r = toAttemptRow({ id: 7, created_at: "2026-11-15T17:30:00+00:00", sound_focus: "B vs V", text: "vile", pair_id: 21, target: "word_b", score: "40", result: "tryAgain", heard_ipa: null, phoneme_scores: null });
  assert.equal(r.day, "2026-11-16"); // 01:30 in Manila
  assert.equal(r.score, 40);
  assert.equal(r.result, "tryAgain");
  assert.equal(r.heardIpa, null);
  assert.equal(r.phonemeScores, null);
  assert.equal(toAttemptRow({ id: 8, created_at: "2026-11-15T00:00:00Z", text: "x", result: "A" }).result, null);
});

test("top mistakes skip perfect tries and the expected pronunciation", () => {
  const rows = [
    attempt({ heardIpa: "/baɪl/", score: 40, day: "2026-11-10" }),
    attempt({ heardIpa: "baɪl", score: 60, day: "2026-11-12", result: "tryAgain" }),
    attempt({ heardIpa: " [vaɪd] ", score: null, day: "2026-11-11" }),
    attempt({ heardIpa: "vaɪl", score: 90 }), // heard as expected → not a pronunciation to show
    attempt({ heardIpa: "baɪl", result: "perfect" }), // perfect tries are never mistakes
    attempt({ heardIpa: null }),
  ];
  const summary = topMistakes(rows, "/vaɪl/");
  assert.equal(summary.total, 3);
  assert.deepEqual(
    summary.top.map((m) => [m.heard, m.count, Math.round(m.share), m.avgScore, m.lastDay]),
    [
      ["baɪl", 2, 67, 50, "2026-11-12"],
      ["vaɪd", 1, 33, null, "2026-11-11"],
    ],
  );
});

test("item sounds count wrong sounds by what was heard instead", () => {
  const scores = (v: { score: number; heard?: string | null }, extras: { sound: string; before: number }[] = []) => [
    { word: "vile", sounds: [{ phoneme: "v", ...v }, { phoneme: "aɪ", score: 90 }, { phoneme: "l", score: 80 }], extras },
  ];
  const summary = itemSounds([
    attempt({ phonemeScores: scores({ score: 10, heard: "b" }, [{ sound: "ə", before: 3 }]) }),
    attempt({ phonemeScores: scores({ score: 20, heard: "b" }) }),
    attempt({ phonemeScores: scores({ score: 0, heard: null }) }),
    attempt({ phonemeScores: scores({ score: 90 }) }),
    attempt({ phonemeScores: null }), // seeded row: not counted
  ]);
  assert.equal(summary.scored, 4);
  assert.deepEqual(summary.sounds.map((s) => s.phoneme), ["v", "aɪ", "l"]);
  const v = summary.sounds[0];
  assert.deepEqual([v.times, v.wrong, v.correctRate, v.avgScore], [4, 3, 25, 30]);
  assert.deepEqual(v.heardAs, [{ heard: "b", count: 2 }, { heard: null, count: 1 }]);
  assert.deepEqual(summary.extras, [{ sound: "ə", count: 1 }]);
});

test("hardest sounds merge days and focuses, lowest correct rate first", () => {
  const s = (partial: Partial<SoundStatRow>): SoundStatRow => ({
    day: "2026-12-10",
    sound_focus: "B vs V",
    phoneme: "v",
    times: 10,
    wrong: 5,
    avg_score: 50,
    most_heard_as: "b",
    ...partial,
  });
  const rows = [
    s({}),
    s({ day: "2026-12-09", times: 10, wrong: 3, avg_score: 70, most_heard_as: "(left out)" }),
    s({ sound_focus: "TH sounds", phoneme: "θ", times: 4, wrong: 4, most_heard_as: "s" }), // under minTimes
    s({ phoneme: "b", times: 20, wrong: 1, avg_score: 90, most_heard_as: "v" }),
    s({ phoneme: "æ", times: 11, wrong: 0, avg_score: 89.5, most_heard_as: null }),
    s({ day: "2026-11-01", phoneme: "b", times: 100, wrong: 100 }), // outside the range
  ];
  const result = hardestSounds(rows, { start: "2026-12-01", end: "2026-12-10", focus: null, minTimes: 5 });
  assert.deepEqual(result.map((r) => r.phoneme), ["v", "b", "æ"]);
  assert.deepEqual([result[0].times, result[0].wrong, result[0].correctRate, result[0].avgScore, result[0].mostHeardAs], [20, 8, 60, 60, "b"]);
  assert.equal(result[2].mostHeardAs, null);
  assert.deepEqual(hardestSounds(rows, { start: null, end: "2026-12-10", focus: "TH sounds", minTimes: 1 }).map((r) => r.phoneme), ["θ"]);
  assert.equal(toSoundStatRow({ day: "2026-12-10", sound_focus: "B vs V", phoneme: "b", times: "9", wrong: "1", avg_score: "89.1", most_heard_as: "ð" }).times, 9);
});

test("day bounds use Manila days", () => {
  assert.deepEqual(manilaDayBounds("2026-11-01", "2026-11-30"), {
    from: "2026-11-01T00:00:00+08:00",
    to: "2026-12-01T00:00:00+08:00",
  });
  assert.equal(manilaDayBounds(null, "2026-11-16").from, null);
});
