"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { loadTwisterTimings, type WordTiming } from "@/lib/twisterTimings";

/**
 * The word being spoken: a light tint of the theme's accent behind the usual
 * text colour. At 35% the text reads at 4.5:1 or better on every theme in
 * lib/themes.ts (Kokuban is the lowest); check it again before raising it.
 * The ring widens the tint a little past the letters without moving them.
 */
export const spokenWordClassName =
  "bg-accent/35 text-white ring-[0.08em] ring-accent/35";

/**
 * Follows a recorded twister clip and returns the index of the word being
 * spoken (counting only words, as sentenceWords does), or null between words,
 * when nothing plays, and for clips without timings. Speech synthesis, used
 * when the MP3 fails, has no timings, so nothing is highlighted then.
 *
 * Pass `follow` as the clip's onStart, so it gets the playing audio element.
 */
export function useSpokenWord(audioPath: string, text: string) {
  const key = `${audioPath}\n${text}`;
  // Timings are kept with the clip they were loaded for, so a new twister
  // shows none until its own have loaded.
  const [loaded, setLoaded] = useState<{
    key: string;
    timings: WordTiming[] | null;
  } | null>(null);
  const timings = loaded?.key === key ? loaded.timings : null;
  const [activeWord, setActiveWord] = useState<number | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let current = true;
    void loadTwisterTimings(audioPath, text).then((result) => {
      if (current) setLoaded({ key: `${audioPath}\n${text}`, timings: result });
    });
    return () => {
      current = false;
    };
  }, [audioPath, text]);

  // A new twister or leaving the page ends any highlight that is running.
  useEffect(() => () => stopRef.current?.(), [audioPath, text]);

  const follow = useCallback(
    (audio: HTMLAudioElement) => {
      stopRef.current?.();
      if (!timings) return;

      let frame = 0;
      const tick = () => {
        const time = audio.currentTime;
        const index = timings.findIndex(
          ({ start, end }) => time >= start && time < end,
        );
        setActiveWord(index < 0 ? null : index);
        frame = requestAnimationFrame(tick);
      };
      const events = ["pause", "ended", "error", "emptied"] as const;
      const stop = () => {
        cancelAnimationFrame(frame);
        events.forEach((name) => audio.removeEventListener(name, stop));
        if (stopRef.current === stop) stopRef.current = null;
        setActiveWord(null);
      };

      events.forEach((name) => audio.addEventListener(name, stop));
      stopRef.current = stop;
      tick();
    },
    [timings],
  );

  return { activeWord, follow };
}
