import { formatTerm, type Language } from "@/lib/i18n";
import type {
  ConsonantManner,
  ConsonantPlace,
  IpaSymbol,
  VowelBackness,
  VowelHeight,
} from "@/types/ipa";

const vowelBacknessOrder: VowelBackness[] = ["front", "central", "back"];
const vowelHeightOrder: VowelHeight[] = [
  "close",
  "near-close",
  "close-mid",
  "mid",
  "open-mid",
  "near-open",
  "open",
];

const consonantPlaceOrder: ConsonantPlace[] = [
  "bilabial",
  "labiodental",
  "dental",
  "alveolar",
  "postalveolar",
  "palatal",
  "velar",
  "glottal",
];
const consonantMannerOrder: ConsonantManner[] = [
  "stop",
  "fricative",
  "affricate",
  "nasal",
  "approximant",
  "lateral approximant",
];

export type SoundGroup = {
  id: string;
  title: string;
  description: string;
  rows: { id: string; label: string; symbols: IpaSymbol[] }[];
};

/**
 * Vowels grouped by tongue position (front/central/back), then by height;
 * consonants grouped by place of articulation, then by manner. Empty groups
 * and rows are left out, so a search narrows the groups too.
 */
export function groupSounds(
  symbols: IpaSymbol[],
  category: "vowel" | "consonant",
  language: Language,
): SoundGroup[] {
  const groups =
    category === "vowel"
      ? vowelBacknessOrder.map((backness) => {
          const term = formatTerm(backness, language);

          return {
            id: backness,
            title: language === "ja" ? `${term}母音` : `${backness} vowels`,
            description:
              language === "ja"
                ? `${term}の範囲で、舌の高さごとに整理しています。`
                : `Grouped by tongue height within the ${backness} area.`,
            rows: vowelHeightOrder.map((height) => ({
              id: height,
              label: formatTerm(height, language),
              symbols: symbols.filter(
                (symbol) =>
                  symbol.category === "vowel" &&
                  symbol.backness === backness &&
                  symbol.height === height,
              ),
            })),
          };
        })
      : consonantPlaceOrder.map((place) => {
          const term = formatTerm(place, language);

          return {
            id: place,
            title: language === "ja" ? `${term}子音` : `${place} consonants`,
            description:
              language === "ja"
                ? `${term}で作る音を、調音方法ごとに整理しています。`
                : `Grouped by manner for sounds made at the ${place} place of articulation.`,
            rows: consonantMannerOrder.map((manner) => ({
              id: manner,
              label: formatTerm(manner, language),
              symbols: symbols.filter(
                (symbol) =>
                  symbol.category === "consonant" &&
                  symbol.place === place &&
                  symbol.manner === manner,
              ),
            })),
          };
        });

  return groups
    .map((group) => ({
      ...group,
      rows: group.rows.filter((row) => row.symbols.length > 0),
    }))
    .filter((group) => group.rows.length > 0);
}
