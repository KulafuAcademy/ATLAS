"use client";

import { useExclusiveAudio } from "../audio";

import { playbackSpeed } from "./copy";

/**
 * Audio for the "Word by word" chips of a pronunciation result: tapping a
 * chip plays that word, stopping whatever else is playing on the page.
 *
 * For a single-word check every chip plays the word's own clip (`audioPath`,
 * with `word` as the spoken fallback).
 */
export function useWordByWordAudio({
  audioPath,
  word,
  slow,
}: {
  /** The word's clip; null plays nothing. */
  audioPath: string | null;
  word: string;
  slow: boolean;
}) {
  const { play } = useExclusiveAudio();

  return {
    play(index: number) {
      if (!audioPath) return;
      play(`word-by-word:${index}`, audioPath, word, {
        ...playbackSpeed(slow),
        interrupt: true,
      });
    },
  };
}
