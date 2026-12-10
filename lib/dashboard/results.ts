// The server's three grades for an attempt (`attempts.result`). The server
// decides them; the dashboard only counts and labels them.

export const RESULT_KEYS = ["perfect", "good", "tryAgain"] as const;

export type ResultKey = (typeof RESULT_KEYS)[number];

export function isResultKey(value: unknown): value is ResultKey {
  return typeof value === "string" && (RESULT_KEYS as readonly string[]).includes(value);
}

/** The labels children see for each grade. */
export const RESULT_LABELS: Record<ResultKey, { en: string; ja: string }> = {
  perfect: { en: "Perfect!", ja: "かんぺき！" },
  good: { en: "Good", ja: "いいね！" },
  tryAgain: { en: "Try again", ja: "もう いちど！" },
};

/**
 * Chart colours (CSS variables in globals.css). These are not the child UI's
 * two greens, which are too alike to tell apart in a stacked bar; this
 * green / blue / amber set passes the colour-vision checks on both the dark
 * and light themes. Always shown with the label, never colour alone.
 */
export const RESULT_COLOR_VARS: Record<ResultKey, string> = {
  perfect: "var(--result-perfect)",
  good: "var(--result-good)",
  tryAgain: "var(--result-try-again)",
};
