"use client";

import { useCallback, useRef } from "react";

import { getSpeechUrl } from "../audio";
import { slowPlaybackRate, type FeedbackType } from "./copy";

/**
 * Plays text with the ElevenLabs voice when there's a recorded MP3 path to
 * fall back to, then browser speech synthesis when neither can play.
 * Without a path it uses speech synthesis. Starting a new sound stops the
 * previous one.
 *
 * `onPlaying` runs when playback starts; `onUnsupported` runs when the
 * browser has no speech synthesis to fall back to. Both get the `type` the
 * sound was played for, so the message shows under the right step.
 */
export function usePairAudio({
  onPlaying,
  onUnsupported,
}: {
  onPlaying: (type: FeedbackType, text: string) => void;
  onUnsupported: (type: FeedbackType) => void;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  function speakWithTts(
    text: string,
    type: FeedbackType,
    notify: boolean,
    slow: boolean,
  ) {
    if (!("speechSynthesis" in window)) {
      onUnsupported(type);
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = slow ? 0.85 * slowPlaybackRate : 0.85;
    utterance.pitch = 1;

    window.speechSynthesis.speak(utterance);

    if (notify) {
      onPlaying(type, text);
    }
  }

  async function speak(
    text: string,
    type: FeedbackType,
    { audioPath, notify = true, slow = false }: {
      audioPath?: string;
      notify?: boolean;
      slow?: boolean;
    } = {},
  ) {
    stop();

    if (!audioPath) {
      speakWithTts(text, type, notify, slow);
      return;
    }

    // The ElevenLabs voice, with the recorded MP3 as its fallback.
    const audio = new Audio(getSpeechUrl(text, audioPath));
    let fellBack = false;

    // Skip the fallback when this clip was stopped or replaced by a newer one:
    // pausing it rejects play() and that isn't a failure to play.
    const fallbackToTts = () => {
      if (fellBack || audioRef.current !== audio) return;
      fellBack = true;
      audioRef.current = null;

      speakWithTts(text, type, notify, slow);
    };

    // MP3 files in the public folder are recorded at normal speed.
    audio.playbackRate = slow ? slowPlaybackRate : 1;
    audioRef.current = audio;

    audio.onended = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
    };
    audio.onerror = fallbackToTts;

    if (notify) {
      onPlaying(type, text);
    }

    try {
      await audio.play();
    } catch {
      fallbackToTts();
    }
  }

  return { speak, stop };
}
