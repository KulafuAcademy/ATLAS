// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  contrastRatio,
  defaultThemeId,
  findTheme,
  onAccentColor,
  themeBootScript,
  themeGroups,
  themes,
  themeVariables,
} from "./themes.ts";

test("theme ids are unique and the default exists", () => {
  assert.equal(new Set(themes.map((theme) => theme.id)).size, themes.length);
  assert.ok(findTheme(defaultThemeId));
  assert.equal(findTheme("no-such-theme"), undefined);
});

test("every theme belongs to a listed group", () => {
  const groups = new Set(themeGroups.map((group) => group.id));
  for (const theme of themes) assert.ok(groups.has(theme.group), theme.id);
});

test("text reads clearly on every theme's background", () => {
  for (const theme of themes) {
    assert.ok(
      contrastRatio(theme.text, theme.background) >= 4.5,
      `${theme.id}: ${contrastRatio(theme.text, theme.background).toFixed(2)}`,
    );
  }
});

test("button text uses whichever theme colour reads better on the accent", () => {
  const sora = findTheme("sora");
  assert.equal(onAccentColor(sora), sora.text);
  const atlas = findTheme("atlas");
  assert.equal(onAccentColor(atlas), atlas.background);
});

test("light themes get darker score colours", () => {
  assert.equal(themeVariables(findTheme("sora"))["--score-text-lightness"], "28%");
  assert.equal(themeVariables(findTheme("kon"))["--score-text-lightness"], "65%");
});

test("the boot script is one statement with every theme", () => {
  const script = themeBootScript();
  assert.ok(script.startsWith("(function(){") && script.endsWith("})();"));
  for (const theme of themes) assert.ok(script.includes(`"${theme.id}"`), theme.id);
});
