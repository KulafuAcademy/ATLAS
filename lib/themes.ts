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
export type ThemeGroup = "default" | "book" | "light" | "dark";

export type Theme = {
  id: string;
  name: LocalizedText;
  group: ThemeGroup;
  background: string;
  text: string;
  accent: string;
};

export const defaultThemeId = "atlas";

export const themeStorageKey = "atlas-theme";

export const themeGroups: { id: ThemeGroup; label: LocalizedText }[] = [
  { id: "default", label: { en: "Default", ja: "標準" } },
  {
    id: "book",
    label: {
      en: "From A Dictionary of Color Combinations",
      ja: "『配色事典』より",
    },
  },
  { id: "light", label: { en: "Light", ja: "明るいテーマ" } },
  { id: "dark", label: { en: "Dark", ja: "暗いテーマ" } },
];

export const themes: Theme[] = [
  { id: "atlas", name: { en: "ATLAS (black & white)", ja: "ATLAS（白黒）" }, group: "default", background: "#000000", text: "#FFFFFF", accent: "#FFFFFF" },

  // Colours sampled from A Dictionary of Color Combinations (Sanzo Wada). Each
  // keeps the book's hue; only its lightness was changed. The text is deep
  // enough that the faded text-white/70 and /50 classes still read (4.5:1 and
  // 3:1 on the background), and the accent is dark or light enough for its
  // button text to read at 4.5:1.
  { id: "book-nikuiro", name: { en: "Theme 1", ja: "テーマ1" }, group: "book", background: "#EBE6CF", text: "#20201F", accent: "#C9A0B3" },
  { id: "book-172", name: { en: "Theme 2", ja: "テーマ2" }, group: "book", background: "#D6B19F", text: "#19091F", accent: "#074C7D" },
  { id: "book-174", name: { en: "Theme 3", ja: "テーマ3" }, group: "book", background: "#622946", text: "#DBD4DF", accent: "#C89BB3" },
  { id: "book-178", name: { en: "Theme 4", ja: "テーマ4" }, group: "book", background: "#E6DFD0", text: "#04252F", accent: "#97B5CE" },
  { id: "book-184", name: { en: "Theme 5", ja: "テーマ5" }, group: "book", background: "#E3DBCB", text: "#1C1C14", accent: "#9E415D" },
  { id: "book-188", name: { en: "Theme 6", ja: "テーマ6" }, group: "book", background: "#C5D9D0", text: "#191B13", accent: "#8193BA" },
  { id: "book-195", name: { en: "Theme 7", ja: "テーマ7" }, group: "book", background: "#EAE6D6", text: "#1F2124", accent: "#A74666" },
  { id: "book-beniiro", name: { en: "Theme 8", ja: "テーマ8" }, group: "book", background: "#D7D8CC", text: "#161C18", accent: "#811422" },
  { id: "book-202", name: { en: "Theme 9", ja: "テーマ9" }, group: "book", background: "#292B37", text: "#A4C5C2", accent: "#83B4A3" },
  { id: "book-208", name: { en: "Theme 10", ja: "テーマ10" }, group: "book", background: "#E6E5DB", text: "#04253C", accent: "#216D7A" },

  { id: "sakura", name: { en: "Sakura", ja: "さくら" }, group: "light", background: "#FFF6F7", text: "#3B2B33", accent: "#E9798F" },
  { id: "matcha", name: { en: "Matcha", ja: "まっちゃ" }, group: "light", background: "#F5F7EC", text: "#2C3726", accent: "#7FA650" },
  { id: "sora", name: { en: "Sora", ja: "そら" }, group: "light", background: "#F1F7FC", text: "#1D3452", accent: "#4A97DB" },
  { id: "mikan", name: { en: "Mikan", ja: "みかん" }, group: "light", background: "#FFF7EC", text: "#3A2918", accent: "#F28C28" },
  { id: "ai", name: { en: "Ai & Kiiro", ja: "あいときいろ" }, group: "light", background: "#FFFFFF", text: "#22305C", accent: "#F6C445" },
  { id: "fuji", name: { en: "Fuji", ja: "ふじ" }, group: "light", background: "#F6F4FC", text: "#2D2752", accent: "#8573D9" },
  { id: "umi", name: { en: "Umi", ja: "うみ" }, group: "light", background: "#EEF8F6", text: "#163D3A", accent: "#23A08F" },
  { id: "daruma", name: { en: "Daruma", ja: "だるま" }, group: "light", background: "#FFFCF7", text: "#2A2A2A", accent: "#D94A3F" },
  { id: "kumo", name: { en: "Kumo", ja: "くも" }, group: "light", background: "#FAF9F6", text: "#2E3338", accent: "#FF7F66" },
  { id: "hiyoko", name: { en: "Hiyoko", ja: "ひよこ" }, group: "light", background: "#FFFBEA", text: "#3A3220", accent: "#F2B705" },

  { id: "kon", name: { en: "Kon", ja: "こん" }, group: "dark", background: "#141B33", text: "#EEF0F7", accent: "#6FA8FF" },
  { id: "mori", name: { en: "Mori", ja: "もり" }, group: "dark", background: "#14261E", text: "#EAF2E6", accent: "#8BD17C" },
  { id: "sumi", name: { en: "Sumi", ja: "すみ" }, group: "dark", background: "#1E1E22", text: "#F2F0EA", accent: "#FF8A65" },
  { id: "shinkai", name: { en: "Shinkai", ja: "しんかい" }, group: "dark", background: "#0F2A33", text: "#E6F4F3", accent: "#4FD1C5" },
  { id: "budou", name: { en: "Budou", ja: "ぶどう" }, group: "dark", background: "#231A36", text: "#F1ECFA", accent: "#B79CFF" },
  { id: "kuri", name: { en: "Kuri", ja: "くり" }, group: "dark", background: "#2A1E17", text: "#F6EEE4", accent: "#F2B04A" },
  { id: "yuyake", name: { en: "Yuyake", ja: "ゆうやけ" }, group: "dark", background: "#2B1A24", text: "#FBEFF2", accent: "#FF8FA3" },
  { id: "uchuu", name: { en: "Uchuu", ja: "うちゅう" }, group: "dark", background: "#0E1020", text: "#EDEBFF", accent: "#5CE1E6" },
  { id: "kokuban", name: { en: "Kokuban", ja: "こくばん" }, group: "dark", background: "#1F3A30", text: "#F1F5EC", accent: "#F7E27A" },
  { id: "hanabi", name: { en: "Hanabi", ja: "はなび" }, group: "dark", background: "#10162B", text: "#F3F1FF", accent: "#FF5FA2" },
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
    // Score colours (lib/pronunciationGrades.ts) were made for black.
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
