"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { loadTwisterTimings, type WordTiming } from "@/lib/wordTimings";

/**
 * The word being spoken: a light tint of the theme's accent behind the usual
 * text colour. Its strength is each theme's spokenTint in lib/themes.ts
 * (35% by default, less on themes where that looks heavy). At 35% the text
 * reads at 4.5:1 or better on every theme; check again before raising one.
 * The ring widens the tint a little past the letters without moving them.
 */
export const spokenWordClassName =
  "bg-spoken text-white ring-[0.08em] ring-spoken";

/**
 * Follows recorded clips and tells which word of which clip is being spoken.
 * A page can follow several sentences (one plays at a time):
 *
 *   const spoken = useSpokenWord();
 *   play(id, path, text, { onStart: spoken.follow(path, timings) });
 *   <SpokenText text={text} activeWord={spoken.activeWord(path)} />
 *
 * activeWord counts words only (sentenceWords in lib/wordTimings.ts) and is
 * null between words, when the clip isn't playing, and without timings.
 * Speech synthesis, used when an MP3 fails, has no timings, so nothing is
 * highlighted then.
 */
export function useSpokenWord() {
  const [spoken, setSpoken] = useState<{ clip: string; word: number } | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  // Leaving the page ends any highlight that is running.
  useEffect(() => () => stopRef.current?.(), []);

  const follow = useCallback(
    (clip: string, timings: WordTiming[] | null | undefined) =>
      (audio: HTMLAudioElement) => {
        stopRef.current?.();
        if (!timings) return;

        let frame = 0;
        const tick = () => {
          const time = audio.currentTime;
          const word = timings.findIndex(({ start, end }) => time >= start && time < end);
          setSpoken((current) =>
            word < 0
              ? null
              : current?.clip === clip && current.word === word
                ? current
                : { clip, word },
          );
          frame = requestAnimationFrame(tick);
        };
        const events = ["pause", "ended", "error", "emptied"] as const;
        const stop = () => {
          cancelAnimationFrame(frame);
          events.forEach((name) => audio.removeEventListener(name, stop));
          if (stopRef.current === stop) stopRef.current = null;
          setSpoken(null);
        };

        events.forEach((name) => audio.addEventListener(name, stop));
        stopRef.current = stop;
        tick();
      },
    [],
  );

  const activeWord = (clip: string) => (spoken?.clip === clip ? spoken.word : null);

  return { activeWord, follow };
}

/**
 * A tongue twister's word timings, loaded with its lesson category's file the
 * first time it is shown; null until then and for clips without timings.
 */
export function useTwisterTimings(audioPath: string, text: string) {
  const key = `${audioPath}\n${text}`;
  // Kept with the clip they were loaded for, so a new twister has none until
  // its own have loaded.
  const [loaded, setLoaded] = useState<{ key: string; timings: WordTiming[] | null } | null>(null);

  useEffect(() => {
    let current = true;
    void loadTwisterTimings(audioPath, text).then((timings) => {
      if (current) setLoaded({ key: `${audioPath}\n${text}`, timings });
    });
    return () => {
      current = false;
    };
  }, [audioPath, text]);

  return loaded?.key === key ? loaded.timings : null;
}
