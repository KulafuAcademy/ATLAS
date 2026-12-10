// Per-sound accuracy from the `sound_stats` view (one row per day ×
// sound_focus × phoneme). The view is built only from attempts that have
// `phoneme_scores`, so it is empty for seeded rows and older data.

import type { SoundFocus } from "@/lib/dashboard/aggregate";

/** `most_heard_as` when the sound was left out instead of replaced. */
export const LEFT_OUT = "(left out)";

export type SoundStatRow = {
  day: string;
  sound_focus: string;
  phoneme: string;
  times: number;
  wrong: number;
  avg_score: number | null;
  /** The sound said most often instead that day, `LEFT_OUT`, or null if never wrong. */
  most_heard_as: string | null;
};

export function toSoundStatRow(raw: Record<string, unknown>): SoundStatRow {
  return {
    day: String(raw.day),
    sound_focus: String(raw.sound_focus),
    phoneme: String(raw.phoneme),
    times: Number(raw.times) || 0,
    wrong: Number(raw.wrong) || 0,
    avg_score: raw.avg_score == null ? null : Number(raw.avg_score),
    most_heard_as: raw.most_heard_as == null || raw.most_heard_as === "" ? null : String(raw.most_heard_as),
  };
}

export type SoundStats = {
  phoneme: string;
  /** The sound focuses this sound was practiced in, in curriculum order of first appearance. */
  focuses: string[];
  times: number;
  wrong: number;
  /** Percent said right; null when never practiced. */
  correctRate: number | null;
  avgScore: number | null;
  /**
   * What it was most often said as instead. Over several days this is the
   * daily answer with the most wrong tries behind it: the view keeps only each
   * day's top answer, so it can differ from an exact count across the range.
   */
  mostHeardAs: string | null;
};

/**
 * One entry per sound (merged across sound focuses unless `focus` is given)
 * with at least `minTimes` tries, lowest correct rate first.
 */
export function hardestSounds(
  rows: SoundStatRow[],
  opts: { start: string | null; end: string; focus: SoundFocus | null; minTimes: number },
): SoundStats[] {
  type Acc = { focuses: string[]; times: number; wrong: number; scoreSum: number; scoreWeight: number; heard: Map<string, number> };
  const groups = new Map<string, Acc>();
  for (const row of rows) {
    if ((opts.start !== null && row.day < opts.start) || row.day > opts.end) continue;
    if (opts.focus !== null && row.sound_focus !== opts.focus) continue;
    let acc = groups.get(row.phoneme);
    if (!acc) {
      acc = { focuses: [], times: 0, wrong: 0, scoreSum: 0, scoreWeight: 0, heard: new Map() };
      groups.set(row.phoneme, acc);
    }
    if (!acc.focuses.includes(row.sound_focus)) acc.focuses.push(row.sound_focus);
    acc.times += row.times;
    acc.wrong += row.wrong;
    if (row.avg_score !== null && row.times > 0) {
      acc.scoreSum += row.avg_score * row.times;
      acc.scoreWeight += row.times;
    }
    if (row.most_heard_as && row.wrong > 0) acc.heard.set(row.most_heard_as, (acc.heard.get(row.most_heard_as) ?? 0) + row.wrong);
  }
  return [...groups]
    .map(([phoneme, acc]) => ({
      phoneme,
      focuses: acc.focuses,
      times: acc.times,
      wrong: acc.wrong,
      correctRate: acc.times > 0 ? ((acc.times - acc.wrong) / acc.times) * 100 : null,
      avgScore: acc.scoreWeight > 0 ? acc.scoreSum / acc.scoreWeight : null,
      mostHeardAs: [...acc.heard].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null,
    }))
    .filter((s) => s.times >= opts.minTimes && s.correctRate !== null)
    .sort((a, b) => a.correctRate! - b.correctRate! || b.times - a.times || a.phoneme.localeCompare(b.phoneme));
}
