import { trainingSections } from "@/data/trainingSections";
import type { MinimalPair } from "@/types/training";

/** Lowercase, straight apostrophes, no punctuation around the word. */
export function normalizeWord(word: string) {
  return word
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/^[^\p{L}\p{N}_]+|[^\p{L}\p{N}_]+$/gu, "");
}

function pairEntries(pair: MinimalPair) {
  const entries: [word: string, ipa: string][] = [];
  if (pair.ipaA) entries.push([normalizeWord(pair.wordA), pair.ipaA]);
  if (pair.ipaB) entries.push([normalizeWord(pair.wordB), pair.ipaB]);
  return entries;
}

// Every pair word's IPA. Words in several pairs must agree (checked in tests).
const globalIpa = new Map(
  trainingSections.flatMap((section) => section.pairs.flatMap(pairEntries)),
);

/**
 * The IPA we teach for each word of `text`, sent with the recording so the
 * server scores against it. Words without IPA are left out; the server then
 * uses its own dictionary.
 */
export function getPronunciations(
  text: string,
  pair: MinimalPair,
  kind: "word" | "tongueTwister",
) {
  const twisterIpa = new Map(
    kind === "tongueTwister"
      ? Object.entries(pair.tongueTwister?.pronunciations ?? {})
      : [],
  );
  const pairIpa = new Map(pairEntries(pair));
  const pronunciations: Record<string, string> = {};

  for (const word of text.split(/\s+/).map(normalizeWord)) {
    const ipa =
      twisterIpa.get(word) ?? pairIpa.get(word) ?? globalIpa.get(word);
    if (ipa) pronunciations[word] = ipa;
  }

  return pronunciations;
}
