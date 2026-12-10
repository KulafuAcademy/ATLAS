// Single attempts (one saved result each) and what can be worked out from
// them: recent tries, the most common mistakes for an item, and per-sound
// accuracy for an item from `phoneme_scores`.
//
// Seeded rows have `result` and `score` but no `heard_ipa` or
// `phoneme_scores`; every field below that comes from those is nullable.

import { addDays, manilaDay } from "@/lib/dashboard/dates";
import { isTarget, type Target } from "@/lib/dashboard/aggregate";
import { isResultKey, type ResultKey } from "@/lib/dashboard/results";

/** The `attempts` columns the anon key may read. Never use `select=*`: it fails. */
export const ATTEMPT_COLUMNS = "id,created_at,sound_focus,text,pair_id,target,score,result,heard_ipa,phoneme_scores";

export type SoundScore = {
  phoneme: string;
  score: number | null;
  /**
   * undefined: said right. A string: said as this sound instead.
   * null: left out.
   */
  heard?: string | null;
};

export type ExtraSound = {
  sound: string;
  /** How many expected sounds come before it, counted across the whole text. */
  before: number;
};

export type WordScore = { word: string; sounds: SoundScore[]; extras: ExtraSound[] };

export type AttemptRow = {
  id: number;
  createdAt: string;
  /** Manila day of `createdAt`. */
  day: string;
  soundFocus: string | null;
  text: string;
  pairId: number | null;
  target: Target | null;
  score: number | null;
  result: ResultKey | null;
  heardIpa: string | null;
  phonemeScores: WordScore[] | null;
};

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const numberOrNull = (value: unknown) => (value == null || value === "" || !Number.isFinite(Number(value)) ? null : Number(value));

/** Reads `phoneme_scores` defensively; null if it is missing or not the expected shape. */
export function parsePhonemeScores(raw: unknown): WordScore[] | null {
  const value = typeof raw === "string" ? safeJson(raw) : raw;
  if (!Array.isArray(value)) return null;
  const words: WordScore[] = [];
  for (const entry of value) {
    if (!isObject(entry)) continue;
    const sounds: SoundScore[] = [];
    for (const s of Array.isArray(entry.sounds) ? entry.sounds : []) {
      if (!isObject(s) || typeof s.phoneme !== "string") continue;
      const sound: SoundScore = { phoneme: s.phoneme, score: numberOrNull(s.score) };
      if ("heard" in s) sound.heard = typeof s.heard === "string" ? s.heard : null;
      sounds.push(sound);
    }
    const extras: ExtraSound[] = [];
    for (const x of Array.isArray(entry.extras) ? entry.extras : []) {
      if (isObject(x) && typeof x.sound === "string") extras.push({ sound: x.sound, before: Number(x.before) || 0 });
    }
    words.push({ word: typeof entry.word === "string" ? entry.word : "", sounds, extras });
  }
  return words;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Converts a raw `attempts` row into an AttemptRow. */
export function toAttemptRow(raw: Record<string, unknown>): AttemptRow {
  const createdAt = String(raw.created_at);
  const heard = typeof raw.heard_ipa === "string" && raw.heard_ipa.trim() ? raw.heard_ipa : null;
  return {
    id: Number(raw.id),
    createdAt,
    day: manilaDay(createdAt),
    soundFocus: raw.sound_focus == null ? null : String(raw.sound_focus),
    text: String(raw.text ?? ""),
    pairId: numberOrNull(raw.pair_id),
    target: isTarget(raw.target) ? raw.target : null,
    score: numberOrNull(raw.score),
    result: isResultKey(raw.result) ? raw.result : null,
    heardIpa: heard,
    phonemeScores: parsePhonemeScores(raw.phoneme_scores),
  };
}

/** A sound was wrong when it was replaced or left out. */
export const isWrong = (sound: SoundScore) => sound.heard !== undefined;

// ── Top common mistakes ────────────────────────────────────────────────────

export type Mistake = {
  /** What was heard, normalized (see `normalizeIpa`). */
  heard: string;
  count: number;
  /** Percent of the counted mistakes; 0–100. */
  share: number;
  avgScore: number | null;
  /** Most recent Manila day this was heard. */
  lastDay: string;
};

export type MistakeSummary = {
  /** Mistakes counted (after dropping any that matched the expected IPA). */
  total: number;
  top: Mistake[];
};

/** Drops surrounding slashes/brackets and collapses whitespace, so "/ɹaɪt/" and "ɹaɪt" match. */
export function normalizeIpa(ipa: string) {
  return ipa
    .trim()
    .replace(/^[/[]+|[/\]]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Groups the attempts that weren't perfect by what was heard, most frequent
 * first (ties: most recent, then alphabetical). Attempts without a heard IPA,
 * and any heard exactly as `expectedIpa`, are left out.
 */
export function topMistakes(rows: AttemptRow[], expectedIpa: string | null, limit = 5): MistakeSummary {
  const expected = expectedIpa ? normalizeIpa(expectedIpa) : null;
  const groups = new Map<string, { count: number; scoreSum: number; scored: number; lastDay: string }>();
  let total = 0;
  for (const row of rows) {
    if (row.result === "perfect" || !row.heardIpa) continue;
    const heard = normalizeIpa(row.heardIpa);
    if (!heard || heard === expected) continue;
    total += 1;
    const group = groups.get(heard) ?? { count: 0, scoreSum: 0, scored: 0, lastDay: row.day };
    group.count += 1;
    if (row.score !== null) {
      group.scoreSum += row.score;
      group.scored += 1;
    }
    if (row.day > group.lastDay) group.lastDay = row.day;
    groups.set(heard, group);
  }
  const top = [...groups]
    .map(([heard, g]) => ({
      heard,
      count: g.count,
      share: (g.count / total) * 100,
      avgScore: g.scored > 0 ? g.scoreSum / g.scored : null,
      lastDay: g.lastDay,
    }))
    .sort((a, b) => b.count - a.count || b.lastDay.localeCompare(a.lastDay) || a.heard.localeCompare(b.heard))
    .slice(0, limit);
  return { total, top };
}

// ── Sounds of one item ─────────────────────────────────────────────────────

export type ItemSound = {
  phoneme: string;
  times: number;
  wrong: number;
  /** Percent said right. */
  correctRate: number;
  avgScore: number | null;
  /** What it was said as instead, most often first; `null` heard = left out. */
  heardAs: { heard: string | null; count: number }[];
};

export type ItemSoundSummary = {
  /** Attempts that had `phoneme_scores`. */
  scored: number;
  /** In the order the sounds first appear in the text. */
  sounds: ItemSound[];
  /** Sounds added that shouldn't be there, most often first. */
  extras: { sound: string; count: number }[];
};

/** Per-sound accuracy across the attempts of one item that have `phoneme_scores`. */
export function itemSounds(rows: AttemptRow[]): ItemSoundSummary {
  type Acc = { times: number; wrong: number; scoreSum: number; scored: number; heard: Map<string | null, number> };
  const sounds = new Map<string, Acc>();
  const extras = new Map<string, number>();
  let scored = 0;
  for (const row of rows) {
    if (!row.phonemeScores) continue;
    scored += 1;
    for (const word of row.phonemeScores) {
      for (const sound of word.sounds) {
        let acc = sounds.get(sound.phoneme);
        if (!acc) {
          acc = { times: 0, wrong: 0, scoreSum: 0, scored: 0, heard: new Map() };
          sounds.set(sound.phoneme, acc);
        }
        acc.times += 1;
        if (sound.score !== null) {
          acc.scoreSum += sound.score;
          acc.scored += 1;
        }
        if (isWrong(sound)) {
          acc.wrong += 1;
          const heard = sound.heard ?? null;
          acc.heard.set(heard, (acc.heard.get(heard) ?? 0) + 1);
        }
      }
      for (const extra of word.extras) extras.set(extra.sound, (extras.get(extra.sound) ?? 0) + 1);
    }
  }
  return {
    scored,
    sounds: [...sounds].map(([phoneme, acc]) => ({
      phoneme,
      times: acc.times,
      wrong: acc.wrong,
      correctRate: ((acc.times - acc.wrong) / acc.times) * 100,
      avgScore: acc.scored > 0 ? acc.scoreSum / acc.scored : null,
      heardAs: [...acc.heard]
        .map(([heard, count]) => ({ heard, count }))
        .sort((a, b) => b.count - a.count || String(a.heard).localeCompare(String(b.heard))),
    })),
    extras: [...extras].map(([sound, count]) => ({ sound, count })).sort((a, b) => b.count - a.count || a.sound.localeCompare(b.sound)),
  };
}

// ── Date bounds ────────────────────────────────────────────────────────────

// Manila (SCHOOL_TIME_ZONE) has no daylight saving time, so its offset is always +08:00.
const MANILA_OFFSET = "+08:00";

/** Timestamp bounds for Manila days `start`..`end` (inclusive): created_at >= from and < to. */
export function manilaDayBounds(start: string | null, end: string) {
  return {
    from: start ? `${start}T00:00:00${MANILA_OFFSET}` : null,
    to: `${addDays(end, 1)}T00:00:00${MANILA_OFFSET}`,
  };
}

/** "09:29" in Manila time. */
export function manilaTime(instant: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(instant));
}
