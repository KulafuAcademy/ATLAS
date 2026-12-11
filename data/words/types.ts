export type Localized = { en: string; ja: string };

// Lesson sentences only use nouns, verbs and adjectives. Twisters and word pages also
// need the others, because some target words in the pairs (very, she, then, though...)
// are not nouns, verbs or adjectives.
export type WordType = "noun" | "verb" | "adjective" | "adverb" | "pronoun" | "conjunction";

export const wordTypeLabels: Record<WordType, Localized> = {
  noun: { en: "Noun", ja: "名詞" },
  verb: { en: "Verb", ja: "動詞" },
  adjective: { en: "Adjective", ja: "形容詞" },
  adverb: { en: "Adverb", ja: "副詞" },
  pronoun: { en: "Pronoun", ja: "代名詞" },
  conjunction: { en: "Conjunction", ja: "接続詞" },
};

// One word's popover in a lesson sentence or tongue twister.
export type GlossaryEntry = {
  type: WordType;
  // Only set where a picture helps; abstract words have none.
  image?: string;
  meaning: Localized;
};

export type WordSense = {
  type: WordType;
  meaning: Localized;
  // Only set where a picture helps; abstract senses have none.
  image?: string;
  // Each example uses the word in this sense, with a Japanese translation.
  examples: Localized[];
};

// A word page.
export type WordDetail = {
  // Lowercase, and the same spelling as wordA / wordB in minimalPairs.ts.
  word: string;
  // Other spellings that should open this page from a sentence (plural, past tense...).
  forms?: string[];
  senses: WordSense[];
};
