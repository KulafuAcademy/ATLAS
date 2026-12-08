// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  contrastRatio,
  defaultThemeId,
  findTheme,
  onAccentColor,
  themeBootScript,
  themes,
  themeVariables,
} from "./themes.ts";

test("theme ids are unique and the default exists", () => {
  assert.equal(new Set(themes.map((theme) => theme.id)).size, themes.length);
  assert.ok(findTheme(defaultThemeId));
  assert.equal(findTheme("no-such-theme"), undefined);
});

test("the default theme is listed first", () => {
  assert.equal(themes[0].id, defaultThemeId);
});

test("text reads clearly on every theme's background", () => {
  for (const theme of themes) {
    assert.ok(
      contrastRatio(theme.text, theme.background) >= 4.5,
      `${theme.id}: ${contrastRatio(theme.text, theme.background).toFixed(2)}`,
    );
  }
});

test("the faintest text (text-white/70) reads at 4.5:1 on every theme", () => {
  const channels = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const faded = (theme) =>
    "#" +
    channels(theme.text)
      .map((value, i) => Math.round(value * 0.7 + channels(theme.background)[i] * 0.3))
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("");

  for (const theme of themes) {
    const ratio = contrastRatio(faded(theme), theme.background);
    assert.ok(ratio >= 4.5, `${theme.id}: ${ratio.toFixed(2)}`);
  }
});

test("button text uses whichever theme colour reads better on the accent", () => {
  const mikan = findTheme("mikan");
  assert.equal(onAccentColor(mikan), mikan.text);
  const sora = findTheme("sora");
  assert.equal(onAccentColor(sora), sora.background);
  const atlas = findTheme("atlas");
  assert.equal(onAccentColor(atlas), atlas.background);
});

test("light themes get darker score colours", () => {
  assert.equal(themeVariables(findTheme("sora"))["--score-text-lightness"], "28%");
  assert.equal(themeVariables(findTheme("kokuban"))["--score-text-lightness"], "65%");
});

test("the boot script is one statement with every theme", () => {
  const script = themeBootScript();
  assert.ok(script.startsWith("(function(){") && script.endsWith("})();"));
  for (const theme of themes) assert.ok(script.includes(`"${theme.id}"`), theme.id);
});
