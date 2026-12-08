import assert from "node:assert/strict";
import { test } from "node:test";
import { trainingSections } from "../data/trainingSections";
import { analyzePronunciation } from "../lib/pronunciation/api";
import { getPronunciations, normalizeWord } from "../lib/pronunciations";

const pairs = trainingSections.flatMap((section) => section.pairs);

function findPair(id: string) {
  const pair = pairs.find((entry) => entry.id === id);
  assert.ok(pair, `No pair ${id}`);
  return pair;
}

function twister(id: string) {
  const pair = findPair(id);
  return getPronunciations(pair.tongueTwister!.text, pair, "tongueTwister");
}

function assertKeys(value: Record<string, string>, keys: string[]) {
  assert.deepEqual(Object.keys(value).sort(), [...keys].sort());
}

test("a single word gets the current pair's IPA", () => {
  assert.deepEqual(getPronunciations("live", findPair("live-leave"), "word"), {
    live: "/lɪv/",
  });
  assert.deepEqual(getPronunciations("than", findPair("than-dan"), "word"), {
    than: "/ðæn/",
  });
});

test("tongue twisters get IPA from the pair, other pairs and their own list", () => {
  assertKeys(twister("live-leave"), ["leave", "place", "live"]);

  const right = twister("right-light");
  assertKeys(right, ["right", "light", "read", "it"]);
  assert.equal(right.read, "/ɹid/");

  const thumb = twister("thumb-sum");
  assertKeys(thumb, ["use", "thumb", "sum"]);
  assert.equal(thumb.use, "/juz/");

  assertKeys(twister("rebel-revel"), ["rebels", "revel"]);

  const than = twister("than-dan");
  assertKeys(than, ["dan", "than", "red", "van"]);
  assert.equal(than.than, "/ðæn/");

  assertKeys(twister("seal-she'll"), ["she'll", "see", "seal", "then", "save"]);
});

test("lookup order: twister list (twisters only), then the pair, then other pairs", () => {
  const pair = {
    id: "x",
    soundFocus: "x",
    wordA: "live",
    wordB: "zzz",
    ipaA: "/pair/",
    tongueTwister: {
      text: "live",
      note: { en: "", ja: "" },
      pronunciations: { live: "/twister/" },
    },
  };

  assert.deepEqual(getPronunciations("live", pair, "tongueTwister"), {
    live: "/twister/",
  });
  assert.deepEqual(getPronunciations("live", pair, "word"), { live: "/pair/" });
  assert.deepEqual(getPronunciations("leave zzz", pair, "word"), {
    leave: "/liv/",
  });
});

test("keys are lowercase with straight apostrophes and no outer punctuation", () => {
  assert.equal(normalizeWord("“She’ll,”"), "she'll");
  assert.equal(normalizeWord("well-known!"), "well-known");
});

test("no word has two different IPAs across the pairs", () => {
  const seen = new Map<string, string>();
  const conflicts: string[] = [];

  for (const pair of pairs) {
    for (const [rawWord, ipa] of [
      [pair.wordA, pair.ipaA],
      [pair.wordB, pair.ipaB],
    ]) {
      if (!rawWord || !ipa) continue;

      const word = normalizeWord(rawWord);
      const known = seen.get(word);
      if (known && known !== ipa) {
        conflicts.push(`${word}: ${known} and ${ipa} (${pair.id})`);
      }
      seen.set(word, ipa);
    }
  }

  assert.deepEqual(conflicts, [], `Conflicting IPA: ${conflicts.join(", ")}`);
});

test("/analyze gets the field as JSON, or not at all when empty", async () => {
  const realFetch = globalThis.fetch;
  const forms: FormData[] = [];
  globalThis.fetch = (async (_input: unknown, init?: RequestInit) => {
    forms.push(init?.body as FormData);
    return Response.json({ ok: false, message: "" });
  }) as typeof fetch;

  try {
    const values: Record<string, string>[] = [{ live: "/lɪv/" }, {}];
    for (const pronunciations of values) {
      await analyzePronunciation({
        audio: new Blob(["x"]),
        fileName: "recording.webm",
        text: "live",
        soundFocus: "x",
        pronunciations,
      });
    }
  } finally {
    globalThis.fetch = realFetch;
  }

  assert.equal(forms[0].get("pronunciations"), '{"live":"/lɪv/"}');
  assert.equal(forms[1].has("pronunciations"), false);
});
