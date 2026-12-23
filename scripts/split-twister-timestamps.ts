// Splits the aligner's twister timestamps into one file per lesson category:
//   audio/timestamps/twisters/(category id).json
// so each lesson page loads only its own twisters' timings.
//
// The aligner (word-timestamp-ailgnment, --kinds twister) writes all twisters
// to one file. Pass that file's path:
//   npx tsx scripts/split-twister-timestamps.ts path/to/twister-timestamps.json
// Existing category files are replaced. It stops without writing anything if
// a clip in the file belongs to no lesson.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { trainingSections } from "../data/trainingSections";
import { audioUrl } from "../lib/audioPaths";

const input = process.argv[2];
if (!input) {
  console.error("Usage: npx tsx scripts/split-twister-timestamps.ts <twister-timestamps.json>");
  process.exit(1);
}

type Entry = { text: string; duration: number; words: Record<string, unknown>[] };
const all: Record<string, Entry> = JSON.parse(readFileSync(input, "utf8"));

const sectionOf = new Map<string, string>();
for (const section of trainingSections) {
  for (const pair of section.pairs) {
    if (pair.tongueTwister) {
      sectionOf.set(`public${audioUrl.twister(pair, pair.tongueTwister.text)}`, section.id);
    }
  }
}

const orphans = Object.keys(all).filter((path) => !sectionOf.has(path));
if (orphans.length) {
  console.error(`No lesson has these twisters:\n${orphans.join("\n")}`);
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

const outDir = "audio/timestamps/twisters";
mkdirSync(outDir, { recursive: true });
for (const section of trainingSections) {
  const entries = Object.entries(all)
    .filter(([path]) => sectionOf.get(path) === section.id)
    .sort(([a], [b]) => a.localeCompare(b));
  if (!entries.length) continue;
  writeFileSync(`${outDir}/${section.id}.json`, format(entries));
  console.log(`${section.id}: ${entries.length} twisters`);
}
