import type {
  GradeKey,
  PronunciationGrade,
  WordStatus,
} from "@/lib/pronunciation/api";

/**
 * The three grades the server sends in `grade.key`. The server decides the
 * grade (perfect = no wrong, added, missing or skipped sound; good = a
 * mistake but score >= 65; tryAgain = a mistake and score < 65): never
 * recompute it here.
 */
export const gradeKeys = ["perfect", "good", "tryAgain"] as const satisfies readonly GradeKey[];

/** The green for a perfect result, also used for perfect words. */
export const greatColor = "#16a34a";

/**
 * The grade key of a result, or null for a grade this app doesn't know,
 * e.g. an old `{ letter, verdict }` grade or a missing one. Callers then show
 * the score without a grade label.
 */
export function gradeKeyOf(grade: unknown): GradeKey | null {
  const key = (grade as { key?: unknown } | null | undefined)?.key;
  return typeof key === "string" && (gradeKeys as readonly string[]).includes(key)
    ? (key as GradeKey)
    : null;
}

/**
 * The server's grade label in the page language (`labelJa` falls back to
 * `label`), or null for an unknown grade.
 */
export function gradeLabel(grade: unknown, language: "en" | "ja"): string | null {
  if (!gradeKeyOf(grade)) return null;

  const { label, labelJa } = grade as PronunciationGrade;
  const text = language === "ja" ? labelJa || label : label;
  return typeof text === "string" && text ? text : null;
}

/** Whether a result gets the full celebration: only the "perfect" grade. */
export function isPerfectResult(result: { grade?: unknown }) {
  return gradeKeyOf(result.grade) === "perfect";
}

export type CelebrationEffect = "perfect" | "petals" | "bounce";

/**
 * Which animation a result gets (Celebration.tsx): confetti for "perfect",
 * cherry petals for "good" and a bouncing word for "tryAgain". An unknown
 * (e.g. old lettered) grade gets none.
 */
export function celebrationFor(result: { grade?: unknown }): CelebrationEffect | null {
  switch (gradeKeyOf(result.grade)) {
    case "perfect":
      return "perfect";
    case "good":
      return "petals";
    case "tryAgain":
      return "bounce";
    default:
      return null;
  }
}

/**
 * Child-facing colours for `words[].status`. There is deliberately no red:
 * a word to practise is a soft amber, a skipped or "ok" word stays the theme
 * text colour. CSS variables, so they follow the UI theme (lib/themes.ts):
 * the amber is darker on light themes.
 */
export const wordStatusColors: Record<WordStatus, string> = {
  great: greatColor,
  ok: "var(--theme-text)",
  practice: "var(--practice-color)",
  skipped: "var(--theme-text)",
};

/** The amber used for anything the child should practise. */
export const practiceColor = wordStatusColors.practice;

/**
 * The colour for a word's server `status`. Word chips use it only for
 * skipped words and older servers without `phonemeScores`; otherwise they
 * use `scoreToColor()`. A missing or unknown status falls back to the theme
 * text colour.
 */
export function wordStatusColor(status: string | undefined): string {
  return status && Object.hasOwn(wordStatusColors, status)
    ? wordStatusColors[status as WordStatus]
    : wordStatusColors.ok;
}

/**
 * The grade label colour, keyed by `grade.key` only (never the score or the
 * label text). The server sends no colour. These keep the look of the old
 * lettered grades on the black background: perfect the A green, good the B
 * green, tryAgain amber (never red).
 */
export const gradeColors: Record<GradeKey, string> = {
  perfect: greatColor,
  good: "#65a30d",
  tryAgain: practiceColor,
};

/** The neutral colour for a grade this app doesn't know: the theme text. */
export const unknownGradeColor = "var(--theme-text)";

/** A grade's label colour, or the neutral fallback for an unknown grade. */
export function gradeColor(grade: unknown): string {
  const key = gradeKeyOf(grade);
  return key ? gradeColors[key] : unknownGradeColor;
}

/**
 * Colours for one sound tile from its 0–100 `phonemeScores[].score`, on a
 * smooth yellow (0) to soft green (100) hue scale. Out-of-range scores are
 * clamped. The text is darker on light UI themes (`--score-text-lightness`).
 */
const yellowHue = 50;
/** The hue for a score of 100; lower is less green. Every score scales to it. */
const greenHue = 110;

export function scoreToColor(score: number) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(score) ? score : 0));
  const hue = Math.round(yellowHue + (clamped / 100) * (greenHue - yellowHue));

  return {
    text: `hsl(${hue}, 75%, var(--score-text-lightness))`,
    border: `hsl(${hue}, 60%, 45%)`,
    background: `hsl(${hue}, 60%, 45%, 0.18)`,
  };
}
