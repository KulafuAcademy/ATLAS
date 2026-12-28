"use client";

import { useExclusiveAudio } from "../audio";

import { slowPlaybackRate, type FeedbackType } from "./copy";

/**
 * Plays a recorded MP3 when there is one, otherwise falls back to browser
 * speech synthesis. Like every audio button, one clip plays at a time on the
 * page and other clicks are ignored until it finishes.
 *
 * `onPlaying` runs when playback starts and `onEnded` when it finishes, for
 * clips played with `notify`; `onUnsupported` runs when the browser has no
 * speech synthesis to fall back to. `onPlaying` and `onUnsupported` get the
 * `type` the sound was played for, so the message shows under the right step.
 */
export function usePairAudio({
  onPlaying,
  onEnded,
  onUnsupported,
}: {
  onPlaying: (type: FeedbackType, text: string) => void;
  onEnded: () => void;
  onUnsupported: (type: FeedbackType) => void;
}) {
  const { activeId, busy, play } = useExclusiveAudio();

  // Returns false when another clip is already playing.
  function speak(
    text: string,
    type: FeedbackType,
    { audioPath, notify = true, slow = false, onStart }: {
      audioPath?: string;
      notify?: boolean;
      slow?: boolean;
      onStart?: (audio: HTMLAudioElement) => void;
    } = {},
  ) {
    const started = play(`${type}:${text}`, audioPath ?? null, text, {
      rate: slow ? 0.85 * slowPlaybackRate : 0.85,
      // MP3 files in the public folder are recorded at normal speed.
      playbackRate: slow ? slowPlaybackRate : 1,
      onEnd: notify ? onEnded : undefined,
      onUnsupported: () => onUnsupported(type),
      onStart,
    });

    if (started && notify) {
      onPlaying(type, text);
    }

    return started;
  }

  // True while the clip played for this type and text is playing.
  function isPlaying(type: FeedbackType, text: string) {
    return activeId === `${type}:${text}`;
  }

  return { speak, busy, isPlaying };
}
