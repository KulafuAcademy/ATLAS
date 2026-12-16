"use client";

import { useCallback, useRef, useState } from "react";

import { recordingPreRollMs } from "@/components/pronunciation/useVoiceRecorder";

import { playCountdownGo, playCountdownTick } from "../feedbackSounds";
import { prepareSeconds, type AssessmentKind, type CountdownState } from "./copy";

/**
 * The two-phase countdown shared by the pronunciation and tongue-twister
 * steps, plus the wait for the microphone that comes before it:
 *
 *   waitForMic() -> start(): "prepare" (get ready ticks) -> begin() ->
 *   "answer" (speak window) -> endAnswer()
 *
 * Every start and clear bumps an attempt counter, so a mic request answered
 * after a cancel can tell it is stale (isCurrent). All functions only touch
 * refs and state setters, so they are stable across renders.
 */
export function useAnswerCountdown() {
  const [countdown, setCountdown] = useState<CountdownState>(null);
  const countdownRef = useRef<CountdownState>(null);
  const timerRef = useRef<number | null>(null);
  const preRollTimerRef = useRef<number | null>(null);
  // True from the tap until the mic is ready and the countdown starts.
  const [awaitingMic, setAwaitingMic] = useState(false);
  const awaitingMicRef = useRef(false);
  const micHintTimerRef = useRef<number | null>(null);
  const attemptRef = useRef(0);
  // The running countdown's endAnswer, so "Stop" can end the answer early.
  const endAnswerRef = useRef<(() => void) | null>(null);

  const updateCountdown = useCallback((next: CountdownState) => {
    countdownRef.current = next;
    setCountdown(next);
  }, []);

  const updateAwaitingMic = useCallback((next: boolean) => {
    awaitingMicRef.current = next;
    setAwaitingMic(next);
  }, []);

  const stopWaitingForMic = useCallback(() => {
    if (micHintTimerRef.current !== null) {
      window.clearTimeout(micHintTimerRef.current);
      micHintTimerRef.current = null;
    }
    updateAwaitingMic(false);
  }, [updateAwaitingMic]);

  const clear = useCallback(() => {
    attemptRef.current += 1;
    stopWaitingForMic();

    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (preRollTimerRef.current !== null) {
      window.clearTimeout(preRollTimerRef.current);
      preRollTimerRef.current = null;
    }

    endAnswerRef.current = null;
    updateCountdown(null);
  }, [stopWaitingForMic, updateCountdown]);

  /**
   * Cancels anything running and starts waiting for the mic. `onSlow` runs
   * after `hintDelayMs` if the mic still isn't ready (the permission prompt
   * is probably open). Returns the attempt id to check with isCurrent().
   */
  const waitForMic = useCallback(
    (hintDelayMs: number, onSlow: () => void) => {
      clear();
      updateAwaitingMic(true);
      micHintTimerRef.current = window.setTimeout(() => {
        micHintTimerRef.current = null;
        onSlow();
      }, hintDelayMs);

      return attemptRef.current;
    },
    [clear, updateAwaitingMic],
  );

  const isCurrent = useCallback(
    (attempt: number) => attempt === attemptRef.current,
    [],
  );

  /** True while a "get ready" countdown or a wait for the mic is running. */
  const isPending = useCallback(
    () => countdownRef.current?.phase === "prepare" || awaitingMicRef.current,
    [],
  );

  // preRoll(), if given, runs recordingPreRollMs before "speak now" (begin()
  // still runs on the cue). Any countdown already running is cancelled first.
  const start = useCallback(
    (
      kind: AssessmentKind,
      answerSeconds: number,
      begin: () => void,
      endAnswer: () => void,
      preRoll?: () => void,
    ) => {
      clear();

      let phase: "prepare" | "answer" = "prepare";
      let remaining = prepareSeconds;

      endAnswerRef.current = endAnswer;
      updateCountdown({ kind, phase, remaining });
      playCountdownTick();

      if (preRoll) {
        preRollTimerRef.current = window.setTimeout(() => {
          preRollTimerRef.current = null;
          preRoll();
        }, prepareSeconds * 1000 - recordingPreRollMs);
      }

      timerRef.current = window.setInterval(() => {
        remaining -= 1;

        if (remaining > 0) {
          updateCountdown({ kind, phase, remaining });

          if (phase === "prepare") {
            playCountdownTick();
          }

          return;
        }

        if (phase === "prepare") {
          phase = "answer";
          remaining = answerSeconds;
          updateCountdown({ kind, phase, remaining });
          playCountdownGo();
          begin();
          return;
        }

        clear();
        endAnswer();
      }, 1000);
    },
    [clear, updateCountdown],
  );

  // "Stop" during the answer window: judge what was said so far instead of
  // waiting for the countdown to run out.
  const endEarly = useCallback(() => {
    const endAnswer = endAnswerRef.current;

    if (countdownRef.current?.phase !== "answer" || !endAnswer) return;

    clear();
    endAnswer();
  }, [clear]);

  return {
    countdown,
    awaitingMic,
    start,
    clear,
    endEarly,
    waitForMic,
    stopWaitingForMic,
    isCurrent,
    isPending,
  };
}
