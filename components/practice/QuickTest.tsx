"use client";

import { useState } from "react";

import { useLanguage } from "@/components/language/LanguageProvider";
import { SpeakerIcon } from "@/components/sounds/SpeakerIcon";
import {
  getPublicAudioPath,
  useExclusiveAudio,
} from "@/components/training/audio";
import {
  playCorrectSound,
  playIncorrectSound,
} from "@/components/training/feedbackSounds";
import type { MinimalPair } from "@/types/training";

const primaryButtonClassName =
  "inline-flex h-11 shrink-0 items-center justify-center border border-accent bg-accent px-4 text-sm font-semibold text-on-accent transition hover:bg-black hover:text-white focus:outline-none";

const quickTestCopy = {
  en: {
    question: "Which word did you hear?",
    play: "Play the word",
    correct: "Correct!",
    answer: (word: string) => `Answer: ${word}`,
    next: "Next",
    finish: "Show score",
    perfect: "Perfect! Move to the next sound.",
    missed: "Now practice the sounds you missed.",
    study: "Open speaking practice",
    restart: "Try again",
  },
  ja: {
    question: "聞こえた単語はどっち？",
    play: "単語を再生",
    correct: "正解！",
    answer: (word: string) => `正解: ${word}`,
    next: "次へ",
    finish: "スコアを見る",
    perfect: "全問正解！次の音へ進もう。",
    missed: "間違えた音だけ、深く練習しましょう。",
    study: "スピーキング練習を開く",
    restart: "もう一度",
  },
};

type QuizTarget = "A" | "B";

function buildQuiz(pairs: MinimalPair[]) {
  return pairs.map((pair) => ({
    pair,
    target: (Math.random() < 0.5 ? "A" : "B") as QuizTarget,
  }));
}

// Goes through every pair: play the word, then pick which one was heard.
// `index` is owned by the parent so the word pair list can jump to a pair.
export function QuickTest({
  pairs,
  index,
  onIndexChange,
  onComplete,
  onStudy,
}: {
  pairs: MinimalPair[];
  index: number;
  onIndexChange: (index: number) => void;
  onComplete: (score: number, total: number) => void;
  onStudy: () => void;
}) {
  const { language } = useLanguage();
  const copy = quickTestCopy[language];
  const { activeId, busy, play } = useExclusiveAudio();
  const [quiz, setQuiz] = useState(() => buildQuiz(pairs));
  const [played, setPlayed] = useState(false);
  const [answer, setAnswer] = useState<QuizTarget | null>(null);
  const [score, setScore] = useState(0);
  const [shownIndex, setShownIndex] = useState(index);
  const current = quiz[index];

  // Start the question fresh whenever the index changes (next or a jump).
  if (shownIndex !== index) {
    setShownIndex(index);
    setPlayed(false);
    setAnswer(null);
  }

  if (!current) {
    return (
      <section className="space-y-4 border border-white/10 bg-white/[0.02] p-8 text-center">
        <p className="text-4xl font-semibold text-white">
          {score} / {quiz.length}
        </p>
        <p className="text-white/75">
          {score === quiz.length ? copy.perfect : copy.missed}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {score < quiz.length ? (
            <button
              type="button"
              onClick={onStudy}
              className={primaryButtonClassName}
            >
              {copy.study}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setQuiz(buildQuiz(pairs));
              onIndexChange(0);
              setScore(0);
            }}
            className="inline-flex h-11 items-center justify-center border border-white/10 px-4 text-sm font-semibold text-white transition hover:border-white/35 focus:outline-none"
          >
            {copy.restart}
          </button>
        </div>
      </section>
    );
  }

  const { pair, target } = current;
  const targetWord = target === "A" ? pair.wordA : pair.wordB;
  const isLast = index === quiz.length - 1;
  const playing = activeId === `question:${index}`;
  const locked = busy && !playing;

  function playTarget() {
    // Each question has its own clip id, so a clip still playing from the
    // previous question doesn't show on this one's button.
    const started = play(
      `question:${index}`,
      getPublicAudioPath("words", pair.soundFocus, targetWord),
      targetWord,
    );
    if (started) setPlayed(true);
  }

  function choose(value: QuizTarget) {
    if (!played || answer) return;
    setAnswer(value);
    if (value === target) {
      playCorrectSound();
      setScore((value) => value + 1);
    } else {
      playIncorrectSound();
    }
  }

  function next() {
    if (isLast) onComplete(score, quiz.length);
    onIndexChange(index + 1);
  }

  return (
    <section className="space-y-6 border border-white/10 bg-white/[0.02] p-5 sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <p className="font-semibold text-white">{copy.question}</p>
        <span className="text-sm text-white/75">
          {index + 1} / {quiz.length}
        </span>
      </div>
      <button
        type="button"
        aria-label={copy.play}
        disabled={locked}
        aria-pressed={playing}
        onClick={playTarget}
        className={`mx-auto grid h-20 w-20 place-items-center rounded-full border border-accent transition focus:outline-none ${
          playing
            ? "bg-black text-white"
            : `bg-accent text-on-accent ${locked ? "" : "hover:bg-black hover:text-white"}`
        }`}
      >
        <SpeakerIcon className={`h-8 w-8 ${playing ? "animate-pulse" : ""}`} />
      </button>
      <div className="grid grid-cols-2 gap-3">
        {(["A", "B"] as const).map((value) => {
          const isTarget = answer !== null && value === target;
          const isWrongPick = answer === value && value !== target;

          return (
            <button
              key={value}
              type="button"
              disabled={!played || answer !== null}
              onClick={() => choose(value)}
              className={`flex min-h-16 flex-col items-center justify-center gap-0.5 border py-2 text-xl font-semibold transition focus:outline-none disabled:cursor-not-allowed ${
                isTarget
                  ? "border-accent bg-accent text-on-accent"
                  : isWrongPick
                    ? "border-white/35 text-white/70 line-through"
                    : played && answer === null
                      ? "border-white/10 bg-black text-white hover:border-white/35"
                      : "border-white/10 bg-black text-white/70"
              }`}
            >
              <span>{value === "A" ? pair.wordA : pair.wordB}</span>
              {(value === "A" ? pair.ipaA : pair.ipaB) ? (
                <span className="text-sm font-normal opacity-70">
                  {value === "A" ? pair.ipaA : pair.ipaB}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {answer ? (
        <div className="flex items-center justify-between gap-4 border border-white/10 bg-white/[0.03] p-4">
          <p className="font-semibold text-white">
            {answer === target ? copy.correct : copy.answer(targetWord)}
          </p>
          <button
            type="button"
            onClick={next}
            className={primaryButtonClassName}
          >
            {isLast ? copy.finish : copy.next}
          </button>
        </div>
      ) : null}
    </section>
  );
}
