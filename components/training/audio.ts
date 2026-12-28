import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
} from "react";

import { speakWord } from "@/components/sounds/speak";

export { audioUrl } from "@/lib/audioPaths";

type PlayOptions = {
  // Speech synthesis rate for the spoken fallback.
  rate?: number;
  // MP3 playback rate; recorded files are at normal speed.
  playbackRate?: number;
  // Runs when the clip and its spoken fallback both finish or fail.
  onEnd?: () => void;
  // Runs when the MP3 failed and the browser has no speech synthesis.
  onUnsupported?: () => void;
  // Runs once the MP3 starts playing (not the spoken fallback), with its
  // audio element, so the page can follow its playback position.
  onStart?: (audio: HTMLAudioElement) => void;
};

// Plays a recorded MP3, falling back to speech synthesis when the file is
// missing or fails to play. An empty fallbackText skips the fallback.
// Only one clip plays at a time per component.
export function useRecordedAudio() {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => audioRef.current?.pause(), []);

  return function play(
    path: string | null,
    fallbackText: string,
    { rate = 0.72, playbackRate = 1, onEnd, onUnsupported, onStart }: PlayOptions = {},
  ) {
    audioRef.current?.pause();
    audioRef.current = null;

    let ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      onEnd?.();
    };

    const speak = () => {
      if (!fallbackText) {
        finish();
        return;
      }
      if (!speakWord(fallbackText, rate, finish)) onUnsupported?.();
    };

    if (!path) {
      speak();
      return;
    }

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    const audio = new Audio(path);
    audio.playbackRate = playbackRate;
    let fellBack = false;

    // Skip the fallback when this clip was already replaced by a newer one.
    const fallbackToTts = () => {
      if (fellBack || audioRef.current !== audio) return;
      fellBack = true;
      audioRef.current = null;
      speak();
    };

    audioRef.current = audio;
    audio.onended = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
      finish();
    };
    audio.onerror = fallbackToTts;
    audio.play().then(() => {
      if (audioRef.current === audio) onStart?.(audio);
    }, fallbackToTts);
  };
}

// One clip plays at a time across the whole page, whichever component
// started it. `owner` is the hook instance holding the lock.
type ActiveClip = { owner: string; id: string };

let activeClip: ActiveClip | null = null;
const listeners = new Set<() => void>();

function setActiveClip(clip: ActiveClip | null) {
  activeClip = clip;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Unlocks a clip that never reports its end (e.g. a stalled download).
// Speech synthesis also has its own watchdog in speakWord.
const maxPlaybackMs = 15000;

// The audio button behaviour from the /sounds page, for every audio button:
// one clip plays at a time on the page and other clicks are ignored until it
// finishes. activeId names this component's clip that's playing, so its
// button can look active; busy is true while any clip on the page plays, so
// the other buttons can look locked.
export function useExclusiveAudio() {
  const play = useRecordedAudio();
  const owner = useId();
  const clip = useSyncExternalStore(
    subscribe,
    () => activeClip,
    () => null,
  );
  const timeoutRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // useRecordedAudio pauses the clip on unmount, so hand the lock back too.
  useEffect(
    () => () => {
      clearTimer();
      if (activeClip?.owner === owner) setActiveClip(null);
    },
    [owner, clearTimer],
  );

  // Returns false when another clip is already playing. onEnd runs once the
  // clip finishes and the other buttons unlock.
  function playExclusive(
    id: string,
    path: string | null,
    fallbackText: string,
    { onEnd, ...options }: PlayOptions = {},
  ) {
    if (activeClip) return false;

    const mine = { owner, id };
    const release = () => {
      if (activeClip !== mine) return;
      clearTimer();
      setActiveClip(null);
      onEnd?.();
    };

    setActiveClip(mine);
    timeoutRef.current = window.setTimeout(release, maxPlaybackMs);
    play(path, fallbackText, { ...options, onEnd: release });
    return true;
  }

  return {
    activeId: clip?.owner === owner ? clip.id : null,
    busy: clip !== null,
    play: playExclusive,
  };
}
