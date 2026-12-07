import type { AnalyzeSuccess, WordStatus } from "@/lib/pronunciationApi";

/**
 * Grade bands for pronunciation scores. These match the bands the
 * pronunciation server uses, so a word scored here and the overall grade
 * returned by the server always agree.
 *
 * These colours are the only colours outside the black-and-white theme,
 * apart from the result celebrations (Celebration.tsx).
 * Use them only on score-related elements (score badge, word highlights,
 * issue score indicators).
 */
export const pronunciationGrades = [
  {
    letter: "A",
    minScore: 90,
    verdict: { en: "Excellent!", ja: "すばらしい！" },
    color: "#16a34a",
  },
  {
    letter: "B",
    minScore: 75,
    verdict: { en: "Good", ja: "いいね" },
    color: "#65a30d",
  },
  {
    letter: "C",
    minScore: 55,
    verdict: { en: "Needs some work", ja: "もう少し" },
    color: "#d97706",
  },
  {
    letter: "D",
    minScore: 0,
    verdict: { en: "Try again", ja: "もう一度" },
    color: "#dc2626",
  },
] as const;

export type PronunciationGradeBand = (typeof pronunciationGrades)[number];

/** The A colour, also used for the perfect-result celebration. */
export const excellentColor = pronunciationGrades[0].color;

/** Maps a 0–100 score to its grade band. */
export function gradeFor(score: number): PronunciationGradeBand {
  return (
    pronunciationGrades.find((grade) => score >= grade.minScore) ??
    pronunciationGrades[pronunciationGrades.length - 1]
  );
}

/** Looks up a band by letter, e.g. to translate the server's verdict. */
export function gradeByLetter(letter: string) {
  return pronunciationGrades.find((grade) => grade.letter === letter);
}

/**
 * Whether a result gets the full celebration. `allWordsCorrect` alone isn't
 * enough: it can be true below an A, where the server's feedback isn't "perfect".
 */
export function isPerfectResult(
  result: Pick<AnalyzeSuccess, "allWordsCorrect" | "grade">,
) {
  return result.allWordsCorrect && result.grade.letter === "A";
}

export type CelebrationEffect = "perfect" | "petals" | "sparkles" | "bounce";

/**
 * Which animation a result gets (Celebration.tsx): confetti for a perfect
 * result, cherry petals for B, sparkles for C and a bouncing word for D.
 * An A that isn't perfect gets none.
 */
export function celebrationFor(
  result: Pick<AnalyzeSuccess, "allWordsCorrect" | "grade">,
): CelebrationEffect | null {
  if (isPerfectResult(result)) return "perfect";

  switch (result.grade.letter) {
    case "B":
      return "petals";
    case "C":
      return "sparkles";
    case "D":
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
  great: excellentColor,
  ok: "var(--theme-text)",
  practice: "var(--practice-color)",
  skipped: "var(--theme-text)",
};

/** The amber used for anything the child should practise. */
export const practiceColor = wordStatusColors.practice;

/**
 * A word's colour, from its server `status` only (never its score). A
 * missing or unknown status falls back to the theme text colour.
 */
export function wordStatusColor(status: string | undefined): string {
  return status && Object.hasOwn(wordStatusColors, status)
    ? wordStatusColors[status as WordStatus]
    : wordStatusColors.ok;
}

/** The verdict colour for children: A/B keep their green, C/D turn amber. */
export function childVerdictColor(letter: string, color: string) {
  return letter === "A" || letter === "B" ? color : practiceColor;
}

/**
 * Colours for one sound tile from its 0–100 `phonemeScores[].score`, on a
 * smooth yellow (0) to green (100) hue scale. Out-of-range scores are clamped.
 * The text is darker on light UI themes (`--score-text-lightness`).
 */
export function scoreToColor(score: number) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(score) ? score : 0));
  const hue = 50 + (clamped / 100) * 100;

  return {
    text: `hsl(${hue}, 75%, var(--score-text-lightness))`,
    border: `hsl(${hue}, 60%, 45%)`,
    background: `hsl(${hue}, 60%, 45%, 0.18)`,
  };
}
