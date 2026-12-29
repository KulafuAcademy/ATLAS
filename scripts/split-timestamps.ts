// Splits the aligner's word timestamps for one kind of clip into one file per
// lesson category, so each lesson page loads only its own clips' timings:
//   audio/timestamps/twisters/(category id).json
//   audio/timestamps/lesson-sentences/(category id).json
//
// The aligner (word-timestamp-ailgnment) writes every clip of a kind to one
// file. Pass the kind and that file's path:
//   npx tsx scripts/split-timestamps.ts twisters path/to/twister-timestamps.json
//   npx tsx scripts/split-timestamps.ts lesson-sentences path/to/lesson-sentence-timestamps.json
// Existing category files are replaced. It stops without writing anything if
// a clip in the file belongs to no lesson.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { lessonPractice } from "../data/lessonPractice";
import { trainingSections } from "../data/trainingSections";
import { audioUrl } from "../lib/audioPaths";

// For each kind: the clip URLs of each lesson category.
const kinds: Record<string, (categoryId: string) => string[]> = {
  twisters: (id) =>
    trainingSections
      .find((section) => section.id === id)!
      .pairs.flatMap((pair) => (pair.tongueTwister ? [audioUrl.twister(pair, pair.tongueTwister.text)] : [])),
  "lesson-sentences": (id) => (lessonPractice[id]?.sentences ?? []).map(audioUrl.lessonSentence),
};

const [kind, input] = process.argv.slice(2);
const clipsOf = kinds[kind];
if (!clipsOf || !input) {
  console.error(`Usage: npx tsx scripts/split-timestamps.ts <${Object.keys(kinds).join("|")}> <timestamps.json>`);
  process.exit(1);
}

type Entry = { text: string; duration: number; words: Record<string, unknown>[] };
const all: Record<string, Entry> = JSON.parse(readFileSync(input, "utf8"));

const categoryOf = new Map<string, string>();
for (const section of trainingSections) {
  for (const url of clipsOf(section.id)) categoryOf.set(`public${url}`, section.id);
}

const orphans = Object.keys(all).filter((path) => !categoryOf.has(path));
if (orphans.length) {
  console.error(`No lesson has these clips:\n${orphans.join("\n")}`);
  process.exit(1);
}

// The aligner's layout: one word object per line.
function format(entries: [string, Entry][]) {
  const clips = entries.map(([path, { words, ...rest }]) => {
    const head = Object.entries(rest)
      .map(([key, value]) => `    ${JSON.stringify(key)}: ${JSON.stringify(value)},`)
      .join("\n");
    const rows = words
      .map((word) => {
        const fields = Object.entries(word).map(([key, value]) => `${JSON.stringify(key)}: ${JSON.stringify(value)}`);
        return `      { ${fields.join(", ")} }`;
      })
      .join(",\n");
    return `  ${JSON.stringify(path)}: {\n${head}\n    "words": [\n${rows}\n    ]\n  }`;
  });
  return `{\n${clips.join(",\n")}\n}\n`;
}

const outDir = `audio/timestamps/${kind}`;
mkdirSync(outDir, { recursive: true });
for (const section of trainingSections) {
  const entries = Object.entries(all)
    .filter(([path]) => categoryOf.get(path) === section.id)
    .sort(([a], [b]) => a.localeCompare(b));
  if (!entries.length) continue;
  writeFileSync(`${outDir}/${section.id}.json`, format(entries));
  console.log(`${section.id}: ${entries.length}`);
}
