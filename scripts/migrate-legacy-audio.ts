// One-time copy of the old per-lesson MP3s into the versioned TTS layout.
// Usage: npx tsx scripts/migrate-legacy-audio.ts
//
// Old: public/words/(soundFocus)/(word).mp3, public/sound-examples/(category)/(word).mp3,
//      public/twisters/(soundFocus)/(pair id).mp3, public/sentences/(soundFocus)/(slug).mp3
// New: public/audio/tts/(AUDIO_VERSION)/(words|twisters|sentences)/(slug).mp3
//
// Files are copied, never moved or deleted. When two old files map to the same
// new name, the first one found wins and the rest are reported.
// Also writes manifest.json next to the audio: one entry per file.

import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

import { getTongueTwister } from "@/components/training/pairPractice/tongueTwister";
import { lessonPractice } from "@/data/lessonPractice";
import * as minimalPairs from "@/data/minimalPairs";
import { AUDIO_VERSION, type AudioKind, toAudioSlug } from "@/lib/audioPaths";
import type { MinimalPair } from "@/types/training";

const PUBLIC = "public";
const OUT = join(PUBLIC, "audio", "tts", AUDIO_VERSION);

type Entry = { kind: AudioKind; text: string; file: string; source: string };
const entries = new Map<string, Entry>();
const conflicts: string[] = [];
const missing: string[] = [];

const hash = (path: string) => createHash("sha1").update(readFileSync(path)).digest("hex");

function add(kind: AudioKind, text: string, source: string) {
  const file = `${kind}/${toAudioSlug(text)}.mp3`;
  const existing = entries.get(file);
  if (existing) {
    if (hash(existing.source) !== hash(source)) {
      conflicts.push(`${file}: kept ${existing.source}, skipped ${source}`);
    }
    return;
  }
  entries.set(file, { kind, text, file, source });
}

function mp3sUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return mp3sUnder(full);
    return entry.name.toLowerCase().endsWith(".mp3") ? [full] : [];
  });
}

// Words: the old file name is the word itself. Lesson clips come first so
// they win over sound-example clips of the same word.
for (const root of ["words", "sound-examples"]) {
  for (const path of mp3sUnder(join(PUBLIC, root)).sort()) {
    add("words", basename(path, ".mp3"), path);
  }
}

// Tongue twisters: the old file name is the pair id; the new one is the text.
const pairs = Object.values(minimalPairs).flat() as MinimalPair[];
for (const pair of pairs) {
  const source = join(PUBLIC, "twisters", pair.soundFocus, `${pair.id}.mp3`);
  const text = getTongueTwister(pair).text;
  if (existsSync(source)) add("twisters", text, source);
  else missing.push(`twister "${text}" (${source})`);
}

// Sentences: old names dropped apostrophes; find the lesson's folder by file name.
const oldSentenceName = (s: string) =>
  s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sentenceFiles = mp3sUnder(join(PUBLIC, "sentences"));
for (const practice of Object.values(lessonPractice)) {
  for (const sentence of practice.sentences) {
    const source = sentenceFiles.find((p) => basename(p, ".mp3") === oldSentenceName(sentence));
    if (source) add("sentences", sentence, source);
    else missing.push(`sentence "${sentence}"`);
  }
}

for (const entry of entries.values()) {
  const target = join(OUT, entry.file);
  mkdirSync(join(OUT, entry.kind), { recursive: true });
  copyFileSync(entry.source, target);
}

const manifest = {
  version: AUDIO_VERSION,
  generatedAt: new Date().toISOString(),
  voice: "legacy (copied from the old per-lesson folders)",
  files: [...entries.values()]
    .sort((a, b) => a.file.localeCompare(b.file))
    .map(({ kind, text, file, source }) => ({
      kind,
      text,
      file,
      source: source.replaceAll("\\", "/"),
    })),
};
writeFileSync(join(OUT, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

const counts = Object.groupBy(manifest.files, (f) => f.kind);
console.log(
  `Copied ${manifest.files.length} files to ${OUT}:`,
  Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, v?.length])),
);
if (conflicts.length) console.log(`\nSame name, different audio (${conflicts.length}):\n  ${conflicts.join("\n  ")}`);
if (missing.length) console.log(`\nNo old file found (${missing.length}):\n  ${missing.join("\n  ")}`);
