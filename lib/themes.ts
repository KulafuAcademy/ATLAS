import type { LocalizedText } from "@/lib/i18n";

/**
 * UI colour themes. Each theme is three colours: a background, a text colour
 * and an accent for the main buttons. Everything else (greys, borders) is the
 * text colour at lower opacity, as the black-and-white default already does.
 *
 * Tailwind's `white` and `black` are mapped to the theme's text and
 * background colours in globals.css, so the existing `text-white`,
 * `bg-black`, `border-white/10`... classes follow the theme.
 */
export type Theme = {
  id: string;
  name: LocalizedText;
  background: string;
  text: string;
  accent: string;
  /**
   * How strongly the spoken-word highlight tints the accent over the page
   * (0-100). Defaults to 35. Themes where that looks heavy use less: Mizu
   * 30, ATLAS, Hiyoko and Sakura 25, Mikan and Kokuban 20, Anzu, Kawa and Sora 15.
   */
  spokenTint?: number;
};

export const defaultSpokenTint = 35;

export const defaultThemeId = "atlas";

export const themeStorageKey = "atlas-theme";

/**
 * The picker lists the themes in this order: the default, then the best
 * choices for learners aged 4 to 12 first. Light themes with warm, calm
 * backgrounds and no gender cue lead; the pink themes are there for children
 * who want them, and Kokuban is the one dark theme.
 *
 * Mizu, Anzu, Kawa and Momo are colours sampled from A Dictionary of Color
 * Combinations (Sanzo Wada). Each keeps the book's hue; only its lightness was
 * changed so faded text still reads. Their ids are the old ones so saved
 * choices still load.
 *
 * The faintest text on the site is text-white/70, which reads at 4.5:1 or
 * better on every theme here; keep new text at /70 or above. Only disabled
 * controls go fainter.
 *
 * Every accent is dark or light enough for its button text to read at 4.5:1;
 * Sora's is darker than the original #4A97DB for that reason.
 */
export const themes: Theme[] = [
  { id: "atlas", name: { en: "ATLAS (default)", ja: "ATLAS（標準）" }, background: "#000000", text: "#FFFFFF", accent: "#FFFFFF", spokenTint: 25 },
  { id: "mikan", name: { en: "Mikan", ja: "みかん" }, background: "#FFF7EC", text: "#3A2918", accent: "#F28C28", spokenTint: 20 },
  { id: "ai", name: { en: "Ai & Kiiro", ja: "あいときいろ" }, background: "#FFFFFF", text: "#22305C", accent: "#F6C445" },
  { id: "hiyoko", name: { en: "Hiyoko", ja: "ひよこ" }, background: "#FFFBEA", text: "#3A3220", accent: "#F2B705", spokenTint: 25 },
  { id: "book-178", name: { en: "Mizu", ja: "みず" }, background: "#F4F1EA", text: "#04252F", accent: "#97B5CE", spokenTint: 30 },
  { id: "book-172", name: { en: "Anzu", ja: "あんず" }, background: "#FBF3ED", text: "#2A1A12", accent: "#074C7D", spokenTint: 15 },
  { id: "book-208", name: { en: "Kawa", ja: "かわ" }, background: "#F4F3EF", text: "#04253C", accent: "#216D7A", spokenTint: 15 },
  { id: "sora", name: { en: "Sora", ja: "そら" }, background: "#F1F7FC", text: "#1D3452", accent: "#3974A9", spokenTint: 15 },
  { id: "book-nikuiro", name: { en: "Momo", ja: "もも" }, background: "#F6F3E6", text: "#20201F", accent: "#C9A0B3" },
  { id: "sakura", name: { en: "Sakura", ja: "さくら" }, background: "#FFF6F7", text: "#3B2B33", accent: "#E9798F", spokenTint: 25 },
  { id: "kokuban", name: { en: "Kokuban", ja: "こくばん" }, background: "#1F3A30", text: "#F1F5EC", accent: "#F7E27A", spokenTint: 20 },
];

export function findTheme(id: string | null | undefined) {
  return themes.find((theme) => theme.id === id);
}

function channels(hex: string) {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** WCAG relative luminance of a #RRGGBB colour. */
export function luminance(hex: string) {
  const [r, g, b] = channels(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two #RRGGBB colours, 1 to 21. */
export function contrastRatio(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Light themes need darker score colours than the black default. */
export function isLightTheme(theme: Theme) {
  return luminance(theme.background) > 0.35;
}

/** Button text on the accent: whichever theme colour reads better on it. */
export function onAccentColor(theme: Theme) {
  return contrastRatio(theme.accent, theme.background) >=
    contrastRatio(theme.accent, theme.text)
    ? theme.background
    : theme.text;
}

/**
 * The CSS variables a theme sets, on <html> for the whole site or on one
 * element for a preview. globals.css holds the default (black) values.
 */
export function themeVariables(theme: Theme): Record<string, string> {
  const light = isLightTheme(theme);

  return {
    "--theme-background": theme.background,
    "--theme-text": theme.text,
    "--theme-accent": theme.accent,
    "--theme-on-accent": onAccentColor(theme),
    "--theme-spoken-tint": `${theme.spokenTint ?? defaultSpokenTint}%`,
    // Score colours (lib/pronunciation/grades.ts) were made for black.
    "--score-text-lightness": light ? "28%" : "65%",
    "--practice-color": light ? "#b45309" : "#fbbf24",
    "--petal-color": light ? "#f28cb1" : "#ffb3cf",
  };
}

/** Applies a theme to the whole page. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;

  for (const [name, value] of Object.entries(themeVariables(theme))) {
    root.style.setProperty(name, value);
  }
  root.style.colorScheme = isLightTheme(theme) ? "light" : "dark";
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme.background);
}

/**
 * Runs in <head> before the page paints, so a saved theme shows at once
 * instead of flashing the black default first.
 */
export function themeBootScript() {
  const variables = Object.fromEntries(
    themes.map((theme) => [
      theme.id,
      {
        variables: themeVariables(theme),
        scheme: isLightTheme(theme) ? "light" : "dark",
      },
    ]),
  );

  return `(function(){try{var t=${JSON.stringify(variables)}[localStorage.getItem(${JSON.stringify(themeStorageKey)})];if(!t)return;var r=document.documentElement;for(var k in t.variables)r.style.setProperty(k,t.variables[k]);r.style.colorScheme=t.scheme;}catch(e){}})();`;
}
