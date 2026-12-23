"use client";

import { audioUrl } from "@/lib/audioPaths";
import { sentenceWords } from "@/lib/wordTimings";
import type { MinimalPair } from "@/types/training";

import { useExclusiveAudio } from "../audio";

import { playbackSpeed } from "./copy";

/** A recorded word to play, with the word itself as the spoken fallback. */
export type WordClip = { audioPath: string; word: string };

/**
 * The clip for each "Word by word" chip of a tongue twister result: the
 * word's own recording (audioUrl.twisterWord), or null for a word the
 * twister doesn't have (the server heard something else).
 */
export function twisterWordClips(
  pair: Pick<MinimalPair, "id">,
  twister: string,
  resultWords: string[],
): (WordClip | null)[] {
  const normalize = (word: string) => word.toLowerCase().replace(/[^a-z0-9']/g, "");
  const inTwister = new Set(sentenceWords(twister).map(normalize));
  return resultWords.map((word) =>
    inTwister.has(normalize(word))
      ? { audioPath: audioUrl.twisterWord(pair, word), word }
      : null,
  );
}

const clipId = "word-by-word:";

/**
 * Audio for the "Word by word" chips of a pronunciation result: tapping a
 * chip plays its clip (`clips[index]`) at the step's speed; a chip without a
 * clip plays nothing. Like every audio button, one clip plays at a time on
 * the page: `playing` is the chip whose clip is playing, and `busy` is true
 * while any clip on the page plays, so the chips can lock. Null when no chip
 * has a clip, so the chips only show how a word should sound.
 */
export function useWordByWordAudio(clips: (WordClip | null)[] | null, slow: boolean) {
  const { activeId, busy, play } = useExclusiveAudio();

  if (!clips?.some(Boolean)) return null;

  return {
    play(index: number) {
      const clip = clips[index];
      if (!clip) return;
      play(`${clipId}${index}`, clip.audioPath, clip.word, playbackSpeed(slow));
    },
    playing: activeId?.startsWith(clipId) ? Number(activeId.slice(clipId.length)) : null,
    busy,
  };
}
