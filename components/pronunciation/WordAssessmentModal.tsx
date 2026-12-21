"use client";

import { useEffect, useRef, useState } from "react";

import { useLanguage } from "@/components/language/LanguageProvider";
import { SpeakerIcon } from "@/components/sounds/SpeakerIcon";
import { useExclusiveAudio } from "@/components/training/audio";
import {
  playCountdownGo,
  playCountdownTick,
  playIncorrectSound,
  playResultSound,
} from "@/components/training/feedbackSounds";
import { stopPronunciationCheckEvent } from "@/components/training/pronunciationCheckEvent";
import type { Language } from "@/lib/i18n";
import type { AnalyzeSuccess } from "@/lib/pronunciation/api";
import { celebrationFor, isPerfectResult } from "@/lib/pronunciation/grades";

import { Celebration } from "./Celebration";
import { LevelMeter } from "./LevelMeter";
import { IpaDetails } from "./IpaComparison";
import {
  assessmentNoticeText,
  findWord,
  formatIpa,
  isPerfect,
  labelClassName,
  panelCopy,
  primaryButtonClassName,
  type PanelCopy,
} from "./panelCopy";
import {
  CheckingIndicator,
  FocusTip,
  IssueItem,
  PlaybackButton,
  ResultHeadline,
} from "./results";
import { usePronunciationAssessment } from "./usePronunciationAssessment";
import { micHintDelayMs, recordingPreRollMs } from "./useVoiceRecorder";

const prepareSeconds = 3;
// Same answer windows as the pair page (SinglePairPractice).
const answerSeconds = { word: 3, sentence: 10 };

const modalCopy = {
  en: {
    title: "Pronunciation check",
    listenModel: "Listen",
    close: "Close",
    allowMic: "Allow the microphone to start.",
    getReady: "Get ready...",
    speakNow: "Speak now",
    stopSpeaking: "■ Stop, I'm done",
    secondsLeft: (seconds: number) => `${seconds}s`,
  },
  ja: {
    title: "発音チェック",
    listenModel: "お手本を聞く",
    close: "閉じる",
    allowMic: "マイクを許可すると始まります。",
    getReady: "準備してください...",
    speakNow: "今話してください",
    stopSpeaking: "■ ストップ（言えたよ）",
    secondsLeft: (seconds: number) => `${seconds}秒`,
  },
};

type WordTarget = {
  /** A single word, or a whole sentence such as the tongue twister. */
  kind: "word" | "sentence";
  word: string;
  /** Optional IPA transcription shown under the word, e.g. "/laɪt/". */
  ipa?: string;
  /** The sound being practiced, sent to the server with the clip. */
  soundFocus: string;
  /** Word -> IPA, sent to the server with the clip. */
  pronunciations: Record<string, string>;
  /** Recorded model pronunciation, played by the "Listen" button. */
  audioPath: string;
};

type CountdownState = {
  phase: "prepare" | "answer";
  remaining: number;
} | null;

/**
 * Before the countdown: "waiting" while the mic is being requested, "slow"
 * once that takes longer than micHintDelayMs (the permission prompt is
 * probably open), so the "allow the microphone" hint doesn't flash when
 * access was already granted.
 */
type MicWait = "none" | "waiting" | "slow";

/**
 * AI check for a word or sentence on the practice page: "Get ready" 3-2-1,
 * record for `answerSeconds`, then send the clip. `start()` must run from the tap
 * so the mic is requested inside the gesture (see usePronunciationAssessment).
 */
export function useWordCheck() {
  const assessment = usePronunciationAssessment();
  const [target, setTarget] = useState<WordTarget | null>(null);
  const [countdown, setCountdown] = useState<CountdownState>(null);
  const [micWait, setMicWait] = useState<MicWait>("none");
  const timerRef = useRef<number | null>(null);
  const preRollTimerRef = useRef<number | null>(null);
  const micHintTimerRef = useRef<number | null>(null);
  // Bumped on every start and cancel, so a mic request answered late (after
  // a close or a restart) doesn't start a countdown.
  const attemptRef = useRef(0);
  // Set only during the answer window, so "Stop" can end it early.
  const endAnswerRef = useRef<(() => void) | null>(null);

  function clearMicWait() {
    if (micHintTimerRef.current !== null) {
      window.clearTimeout(micHintTimerRef.current);
      micHintTimerRef.current = null;
    }
    setMicWait("none");
  }

  function clearCountdown() {
    attemptRef.current += 1;
    clearMicWait();
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (preRollTimerRef.current !== null) {
      window.clearTimeout(preRollTimerRef.current);
      preRollTimerRef.current = null;
    }
    endAnswerRef.current = null;
    setCountdown(null);
  }

  function endAnswer() {
    clearCountdown();
    assessment.finish((outcome) => {
      if (outcome.kind === "result") {
        playResultSound(outcome.result);
      } else {
        playIncorrectSound();
      }
    });
  }

  /** "Stop" during the answer window: check what was said so far. */
  function stopEarly() {
    endAnswerRef.current?.();
  }

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (preRollTimerRef.current !== null) {
        window.clearTimeout(preRollTimerRef.current);
      }
      if (micHintTimerRef.current !== null) {
        window.clearTimeout(micHintTimerRef.current);
      }
    },
    [],
  );

  // Asks for the mic from the tap (iOS Safari needs that) and starts the
  // countdown only once it's ready, so a slow answer to the permission prompt
  // can't eat into the answer window.
  function start(next: WordTarget) {
    window.speechSynthesis?.cancel();
    window.dispatchEvent(new Event(stopPronunciationCheckEvent));
    clearCountdown();
    setTarget(next);

    const attempt = attemptRef.current;
    setMicWait("waiting");
    micHintTimerRef.current = window.setTimeout(() => {
      micHintTimerRef.current = null;
      setMicWait("slow");
    }, micHintDelayMs);

    void assessment
      .prepare(next.word, next.soundFocus, next.pronunciations)
      .then((ready) => {
        if (attempt !== attemptRef.current) return;

        clearMicWait();

        if (!ready) {
          playIncorrectSound();
          return;
        }

        runCountdown(next);
      });
  }

  function runCountdown(next: WordTarget) {
    let phase: "prepare" | "answer" = "prepare";
    let remaining = prepareSeconds;

    setCountdown({ phase, remaining });
    playCountdownTick();

    // Start recording just before "speak now" so the first sound isn't cut.
    preRollTimerRef.current = window.setTimeout(() => {
      preRollTimerRef.current = null;
      assessment.startRecording();
    }, prepareSeconds * 1000 - recordingPreRollMs);

    timerRef.current = window.setInterval(() => {
      remaining -= 1;

      if (remaining > 0) {
        setCountdown({ phase, remaining });
        if (phase === "prepare") playCountdownTick();
        return;
      }

      if (phase === "prepare") {
        phase = "answer";
        remaining = answerSeconds[next.kind];
        setCountdown({ phase, remaining });
        playCountdownGo();
        // Normally already recording since the pre-roll; a no-op then.
        assessment.startRecording();
        endAnswerRef.current = endAnswer;
        return;
      }

      endAnswer();
    }, 1000);
  }

  /** Closes the check: stops the countdown, the mic and any request. */
  function close() {
    clearCountdown();
    assessment.cancel();
    setTarget(null);
  }

  return { assessment, target, countdown, micWait, start, stopEarly, close };
}

export type WordCheckState = ReturnType<typeof useWordCheck>;

/**
 * A simplified version of PronunciationPanel in a modal: countdown, live
 * mic meter, then the grade label, how the word should sound and one tip.
 */
export function WordAssessmentModal({ check }: { check: WordCheckState }) {
  const { language } = useLanguage();
  const copy = modalCopy[language];
  const resultCopy = panelCopy[language];
  const modelAudio = useExclusiveAudio();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const { assessment, target, countdown, micWait } = check;
  const { recorder, result, isChecking } = assessment;
  const isOpen = target !== null;
  const isBusy = countdown !== null || micWait !== "none" || assessment.isBusy;
  const noticeText = assessmentNoticeText(assessment, resultCopy, language);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Keep the page behind the modal from scrolling.
  useEffect(() => {
    if (!isOpen) return;

    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";

    return () => {
      root.style.overflow = previous;
    };
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={copy.title}
      onCancel={(event) => {
        event.preventDefault();
        check.close();
      }}
      onClose={() => {
        if (isOpen) check.close();
      }}
      onClick={(event) => {
        // A click on the dialog itself (not its content) is on the backdrop.
        if (event.target === event.currentTarget) check.close();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto sm:max-w-xl lg:max-w-2xl border border-white/10 bg-black p-0 text-white backdrop:bg-black/80"
    >
      {target ? (
        <div className="space-y-5 p-5 sm:space-y-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-white">
              {copy.title}
            </p>
            <button
              type="button"
              onClick={check.close}
              aria-label={copy.close}
              className="grid h-9 w-9 place-items-center border border-white/10 text-white/80 transition hover:border-white/35 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                ×
              </span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 border border-white/10 bg-white/[0.02] px-4 py-3">
            <div className="min-w-0 space-y-1">
              <p
                className={`break-words font-semibold text-white ${
                  target.kind === "sentence"
                    ? "text-xl leading-8 sm:text-2xl sm:leading-9"
                    : "text-3xl sm:text-4xl"
                }`}
              >
                {target.word}
              </p>
              {target.ipa ? (
                <p className="text-base text-white/75">{target.ipa}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() =>
                modelAudio.play("model", target.audioPath, target.word)
              }
              disabled={
                isBusy || (modelAudio.busy && modelAudio.activeId === null)
              }
              aria-pressed={modelAudio.activeId !== null}
              className={`inline-flex h-10 shrink-0 items-center gap-2 border px-3 text-sm font-semibold transition focus:outline-none disabled:cursor-not-allowed ${
                modelAudio.activeId !== null
                  ? "border-accent bg-accent text-on-accent"
                  : isBusy
                    ? "border-white/10 bg-black text-white/30"
                    : `border-white/10 bg-black text-white ${modelAudio.busy ? "" : "hover:border-white/35"}`
              }`}
            >
              <SpeakerIcon
                className={`h-4 w-4 ${modelAudio.activeId !== null ? "animate-pulse" : "text-white/75"}`}
              />
              {copy.listenModel}
            </button>
          </div>

          {micWait === "slow" ? (
            <p
              role="status"
              aria-live="polite"
              className="border border-white/10 bg-black px-4 py-5 text-center text-sm font-medium text-white"
            >
              {copy.allowMic}
            </p>
          ) : null}

          {countdown?.phase === "prepare" ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col items-center justify-center gap-2 border border-white/10 bg-black px-4 py-5"
            >
              <p className="text-xs uppercase tracking-[0.3em] text-white/75">
                {copy.getReady}
              </p>
              <p className="text-5xl font-bold leading-none tabular-nums text-white">
                {countdown.remaining}
              </p>
            </div>
          ) : null}

          {countdown?.phase === "answer" ? (
            <div className="space-y-2">
              <div
                role="status"
                aria-live="polite"
                className="flex items-center justify-between text-sm"
              >
                <span className="text-white/80">{copy.speakNow}</span>
                <span className="font-semibold tabular-nums text-white">
                  {copy.secondsLeft(countdown.remaining)}
                </span>
              </div>
              {recorder.stream ? <LevelMeter stream={recorder.stream} /> : null}
              {target.kind === "sentence" ? (
                <button
                  type="button"
                  onClick={check.stopEarly}
                  className="h-11 w-full border border-accent bg-accent px-3 text-sm font-semibold text-on-accent transition hover:bg-black hover:text-white focus:outline-none"
                >
                  {copy.stopSpeaking}
                </button>
              ) : null}
            </div>
          ) : null}

          {isChecking ? (
            <CheckingIndicator
              label={resultCopy.checking}
              word={target?.word}
            />
          ) : null}

          {noticeText ? (
            <p
              role="status"
              aria-live="polite"
              className="border border-white/20 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white"
            >
              {noticeText}
            </p>
          ) : null}

          {result ? (
            <div aria-live="polite">
              <WordResult
                result={result}
                target={target}
                copy={resultCopy}
                language={language}
              />
            </div>
          ) : null}

          {!isBusy && (result || noticeText || recorder.recording) ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {recorder.recording ? (
                <PlaybackButton
                  key={recorder.recording.url}
                  url={recorder.recording.url}
                  copy={resultCopy}
                />
              ) : null}
              <button
                type="button"
                // Recording while a clip plays would pick up the clip.
                disabled={modelAudio.busy}
                onClick={() => check.start(target)}
                className={`${primaryButtonClassName} ${
                  recorder.recording ? "" : "sm:col-span-2"
                }`}
              >
                {resultCopy.tryAgain}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}

function WordResult({
  result,
  target,
  copy,
  language,
}: {
  result: AnalyzeSuccess;
  target: WordTarget;
  copy: PanelCopy;
  language: Language;
}) {
  // "Say it like" only makes sense for a single word.
  const scored =
    target.kind === "word"
      ? (findWord(result.words, target.word) ?? result.words[0])
      : undefined;
  const expectedIpa = scored ? formatIpa(scored.ipa, scored.phonemes) : null;
  // Older servers send no `focus`: fall back to the first fixable issue.
  // A perfect result has nothing to fix, so it never shows a tip.
  const issue =
    result.focus || isPerfectResult(result)
      ? undefined
      : result.issues.find(
          (item) => !isPerfect(findWord(result.words, item.word)),
        );
  const celebration = celebrationFor(result);

  return (
    <div className="space-y-4">
      {celebration ? (
        <Celebration
          effect={celebration}
          target={target.word}
          verdict={celebration === "perfect" ? copy.perfect : undefined}
        />
      ) : null}
      <ResultHeadline result={result} copy={copy} language={language} />

      {scored?.soundsLike || expectedIpa ? (
        <div className="border border-white/10 bg-white/[0.02] p-3">
          <p className={labelClassName}>{copy.sayItLike}</p>
          {scored?.soundsLike ? (
            <p className="mt-1 text-lg font-semibold text-white">
              {scored.soundsLike}
            </p>
          ) : null}
          {expectedIpa ? (
            <p className="font-mono text-sm text-white/75">{expectedIpa}</p>
          ) : null}
        </div>
      ) : null}

      {/* One tip, for a word or a sentence. */}
      {result.focus ? (
        <FocusTip result={result} copy={copy} language={language} />
      ) : issue && target.kind === "sentence" ? (
        <ul>
          <IssueItem issue={issue} words={result.words} copy={copy} />
        </ul>
      ) : issue ? (
        <div className="space-y-2 border-l-2 border-white/30 pl-3 text-sm leading-6 text-white/80">
          <p>{issue.message}</p>
          {issue.tip ? (
            <p>
              <span className="font-semibold text-white">{copy.tip}: </span>
              {issue.tip}
            </p>
          ) : null}
        </div>
      ) : null}

      {result.words.some((item) => item.phonemes?.length) ? (
        <IpaDetails words={result.words} copy={copy} />
      ) : null}
    </div>
  );
}
