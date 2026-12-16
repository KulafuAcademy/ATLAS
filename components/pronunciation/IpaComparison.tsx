"use client";

import type { PronunciationWord } from "@/lib/pronunciation/api";
import { scoreToColor, wordStatusColor } from "@/lib/pronunciation/grades";

import { formatIpa, labelClassName, type PanelCopy } from "./panelCopy";

/** The IPA comparison, folded away by default so children aren't faced with it. */
export function IpaDetails({
  words,
  copy,
}: {
  words: PronunciationWord[];
  copy: PanelCopy;
}) {
  return (
    <details className="group">
      <summary
        className={`${labelClassName} flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden`}
      >
        <span aria-hidden="true" className="transition group-open:rotate-90">
          ▸
        </span>
        {copy.ipaDetails}
      </summary>
      <div className="mt-3">
        <IpaComparison words={words} copy={copy} />
      </div>
    </details>
  );
}

/**
 * The server's per-sound scores for a word, or null when it sent none or
 * they don't line up one-to-one with `phonemes`.
 */
export function phonemeScoresFor(word: PronunciationWord) {
  const scores = word.phonemeScores;
  return scores?.length && scores.length === word.phonemes?.length
    ? scores
    : null;
}

export type TileColors = { text: string; border: string; background: string };

/**
 * A skipped word's tiles are drawn white like its word chip: its scores are
 * all near 0 only because it wasn't said, so a yellow scale would mislead.
 */
export const skippedTileColors: TileColors = {
  text: wordStatusColor("skipped"),
  border: wordStatusColor("skipped"),
  background: "var(--theme-background)",
};

/**
 * One box per word with a tile per expected sound. Each tile is coloured
 * from the server's `phonemeScores[i].score` (`scoreToColor()`); skipped
 * words are white, and words without scores keep the neutral tiles. No
 * number is shown on a tile.
 */
export function IpaComparison({
  words,
  copy,
}: {
  words: PronunciationWord[];
  copy: PanelCopy;
}) {
  const hasScores = words.some(
    (word) => word.status !== "skipped" && phonemeScoresFor(word),
  );
  const legendExtra = words.flatMap(extrasFor)[0]?.sound;

  return (
    <div className="space-y-3">
      {hasScores ? <p className="text-sm text-white/75">{copy.ipaHint}</p> : null}
      <div className="flex flex-wrap gap-2">
        {words.map((word, index) => {
          const scores = phonemeScoresFor(word);
          const skipped = word.status === "skipped";
          const extras = extrasFor(word);

          return (
            <div
              key={`${word.word}-${index}`}
              className="min-w-16 border border-white/10 bg-black px-3 py-2"
            >
              <p className="text-xs text-white/75">{word.word}</p>
              <p className="sr-only">
                {copy.shouldBe}: {formatIpa(word.ipa, word.phonemes)}
                {extras.length
                  ? `. ${copy.addedSound}: ${extras.map((extra) => extra.sound).join(", ")}`
                  : null}
              </p>
              <div aria-hidden="true" className="mt-1 flex flex-wrap gap-1">
                {word.phonemes?.map((phoneme, phonemeIndex) => {
                  const score = scores?.[phonemeIndex]?.score;

                  return (
                    <span
                      key={phonemeIndex}
                      className="flex flex-col items-center gap-0.5"
                    >
                      <SoundTile
                        phoneme={phoneme}
                        colors={tileColors(skipped, score)}
                      />
                      {/* TEMPORARY: per-sound score for checking the server. */}
                      {showSoundScores && typeof score === "number" ? (
                        <span className="font-mono text-[0.625rem] leading-none text-white/75">
                          {Math.round(score)}
                        </span>
                      ) : null}
                    </span>
                  );
                })}
                {extras.map((extra, extraIndex) => (
                  <AddedSoundTile key={`extra-${extraIndex}`} sound={extra.sound} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {hasScores || legendExtra ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {hasScores ? <SoundScaleLegend copy={copy} /> : null}
          {legendExtra ? (
            <div className="flex items-center gap-2 text-xs text-white/75">
              <span aria-hidden="true">
                <AddedSoundTile sound={legendExtra} small />
              </span>
              <span>{copy.addedSound}</span>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The sounds the server says the child added to a word. The server only
 * adds them at the end of a word, so they are always drawn after its last
 * sound; `before` is ignored because it counts sounds across the whole
 * text, not within the word. Skipped words never show any.
 */
function extrasFor(word: PronunciationWord) {
  if (word.status === "skipped" || !word.extras?.length) return [];
  return word.extras.filter(
    (extra) => typeof extra?.sound === "string" && extra.sound.length > 0,
  );
}

/**
 * A sound the child added: a gray dashed "+ʊ" chip. No colour, so it can't
 * be read as a score on the yellow-to-green scale.
 */
function AddedSoundTile({ sound, small = false }: { sound: string; small?: boolean }) {
  return (
    <span
      className={`grid place-items-center border border-dashed border-white/50 bg-black font-mono font-semibold text-white/75 ${
        small ? "h-5 min-w-5 px-1 text-xs" : "h-9 min-w-9 px-1.5 text-lg"
      }`}
    >
      +{sound}
    </span>
  );
}

/**
 * TEMPORARY: shows each sound's 0–100 score under its tile while the
 * server's phoneme scoring is being checked. Set to false (or delete it and
 * its use above) to go back to colour only.
 */
const showSoundScores = false;

/** White for a skipped word, the score colour otherwise, null for neutral. */
function tileColors(skipped: boolean, score: number | undefined) {
  if (skipped) return skippedTileColors;
  return typeof score === "number" ? scoreToColor(score) : null;
}

function SoundTile({
  phoneme,
  colors,
}: {
  phoneme: string;
  colors: TileColors | null;
}) {

  return (
    <span
      className={`grid h-9 min-w-9 place-items-center border px-1.5 font-mono text-lg font-semibold ${
        colors ? "" : "border-white/10 bg-black text-white"
      }`}
      style={
        colors
          ? {
              color: colors.text,
              borderColor: colors.border,
              backgroundColor: colors.background,
            }
          : undefined
      }
    >
      {phoneme}
    </span>
  );
}

/** The tiles' continuous colour scale: yellow ("Needs work") to green ("Clear"). */
function SoundScaleLegend({ copy }: { copy: PanelCopy }) {
  return (
    <div className="flex items-center gap-2 text-xs text-white/75">
      <span>{copy.soundScale.low}</span>
      <span
        aria-hidden="true"
        className="h-2 w-24 rounded-full"
        style={{
          background: `linear-gradient(to right, ${scoreToColor(0).border}, ${scoreToColor(50).border}, ${scoreToColor(100).border})`,
        }}
      />
      <span>{copy.soundScale.high}</span>
    </div>
  );
}
