"use client";

import { useState } from "react";

import { useLanguage } from "@/components/language/LanguageProvider";
import type { TrainingSection } from "@/data/trainingSections";
import { saveTestResult } from "@/lib/trainingProgress";
import type { TrainingCategory } from "@/types/training";

import { ArticulationGuide } from "./ArticulationGuide";
import { QuickTest } from "./QuickTest";
import { SpeakingPairs } from "./SpeakingPairs";

type PracticeMode = "listening" | "speaking";

const libraryCopy = {
  en: {
    categories: "Sound categories",
    overview: "Training overview",
    listening: "Listening",
    listeningDescription: "Play each word and choose which one you heard.",
    listeningMeta: (count: number) => `${count} word pairs`,
    speaking: "Speaking",
    speakingDescription:
      "Listen, repeat, and check your pronunciation with the microphone.",
    speakingMeta: (count: number) => `${count} word pairs and tongue twisters`,
    included: "Included practice",
    wordPairs: "Word pairs",
    pairCount: (count: number) => `${count} pairs`,
  },
  ja: {
    categories: "音のカテゴリー",
    overview: "トレーニング内容",
    listening: "リスニング",
    listeningDescription: "単語を再生して、聞こえた方を選びます。",
    listeningMeta: (count: number) => `${count}組の聞き分け`,
    speaking: "スピーキング",
    speakingDescription: "単語を聞いてまねし、マイクで発音を確認します。",
    speakingMeta: (count: number) => `${count}組の単語・早口文`,
    included: "収録内容",
    wordPairs: "練習する単語",
    pairCount: (count: number) => `${count}組`,
  },
};

export function PracticeLibrary({
  categories,
  sections,
  initialCategory,
  initialMode,
}: {
  categories: TrainingCategory[];
  sections: TrainingSection[];
  initialCategory?: string;
  initialMode?: PracticeMode;
}) {
  const { language, text } = useLanguage();
  const copy = libraryCopy[language];
  const [activeId, setActiveId] = useState(
    sections.some((section) => section.id === initialCategory)
      ? initialCategory!
      : (sections[0]?.id ?? ""),
  );
  const [mode, setMode] = useState<PracticeMode>(initialMode ?? "listening");
  const [quizIndex, setQuizIndex] = useState(0);
  const [speakingIndex, setSpeakingIndex] = useState(0);
  const active =
    sections.find((section) => section.id === activeId) ?? sections[0];
  const category = categories.find((item) => item.id === activeId);
  const currentIndex = mode === "listening" ? quizIndex : speakingIndex;

  // Jump the current mode to the chosen pair and bring it into view.
  function practicePair(index: number) {
    if (mode === "listening") {
      setQuizIndex(index);
    } else {
      setSpeakingIndex(index);
    }
    requestAnimationFrame(() =>
      document
        .getElementById(mode === "listening" ? "listening" : "pronunciation")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }

  return (
    <div className="space-y-8">
      <nav
        className="-mx-1 -mt-1 flex gap-2 overflow-x-auto p-1"
        aria-label={copy.categories}
      >
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            onClick={() => {
              setActiveId(section.id);
              setMode("listening");
              setQuizIndex(0);
              setSpeakingIndex(0);
            }}
            className={`h-10 shrink-0 border px-4 text-sm font-semibold transition focus:outline-none ${
              activeId === section.id
                ? "border-accent bg-accent text-on-accent"
                : "border-white/10 text-white/75 hover:border-white/35 hover:text-white"
            }`}
          >
            {text(section.title)}
          </button>
        ))}
      </nav>

      <section className="space-y-6 border border-white/10 bg-white/[0.02] p-5 sm:p-7">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
            {copy.overview}
          </p>
          <h2 className="text-2xl font-semibold text-white">
            {text(category?.title ?? active.title)}
          </h2>
          <p className="max-w-2xl text-sm leading-6 text-white/75">
            {text(category?.description ?? active.description)}
          </p>
          {category ? (
            <p className="text-sm font-medium text-white/85">
              {category.examples.join(" · ")}
            </p>
          ) : null}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <ModeCard
            active={mode === "listening"}
            title={copy.listening}
            description={copy.listeningDescription}
            meta={copy.listeningMeta(active.pairs.length)}
            onClick={() => setMode("listening")}
          />
          <ModeCard
            active={mode === "speaking"}
            title={copy.speaking}
            description={copy.speakingDescription}
            meta={copy.speakingMeta(active.pairs.length)}
            onClick={() => setMode("speaking")}
          />
        </div>
      </section>

      {mode === "speaking" ? (
        <ArticulationGuide categoryId={active.id} />
      ) : null}

      <div
        id={mode === "listening" ? "listening" : "pronunciation"}
        className="scroll-mt-28"
        key={`${activeId}-${mode}`}
      >
        {mode === "listening" ? (
          <QuickTest
            pairs={active.pairs}
            index={quizIndex}
            onIndexChange={setQuizIndex}
            onComplete={(score, total) =>
              saveTestResult(active.id, score, total)
            }
            onStudy={() => setMode("speaking")}
          />
        ) : (
          <SpeakingPairs
            pairs={active.pairs}
            index={speakingIndex}
            onIndexChange={setSpeakingIndex}
          />
        )}
      </div>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
              {copy.included}
            </p>
            <h2 className="text-xl font-semibold text-white">
              {copy.wordPairs}
            </h2>
          </div>
          <span className="text-sm font-semibold text-white/75">
            {copy.pairCount(active.pairs.length)}
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {active.pairs.map((pair, index) => {
            const isCurrent = index === currentIndex;

            return (
              <button
                key={pair.id}
                type="button"
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => practicePair(index)}
                className={`border p-4 text-left transition focus:outline-none ${
                  isCurrent
                    ? "border-white/45 bg-white/[0.09]"
                    : "border-white/10 bg-white/[0.02] hover:border-white/35"
                }`}
              >
                <span
                  className={`text-xs font-semibold ${isCurrent ? "text-white/80" : "text-white/70"}`}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="mt-2 text-lg font-semibold text-white">
                  {pair.wordA}{" "}
                  <span className="font-normal text-white/70">/</span>{" "}
                  {pair.wordB}
                </p>
                {pair.tongueTwister ? (
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-white/75">
                    {pair.tongueTwister.text}
                  </p>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
function ModeCard({
  active,
  title,
  description,
  meta,
  onClick,
}: {
  active: boolean;
  title: string;
  description: string;
  meta: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`group border p-5 text-left transition focus:outline-none ${
        active
          ? "border-accent bg-accent text-on-accent"
          : "border-white/10 bg-black text-white hover:border-white/35"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        <span
          aria-hidden
          className={`transition-transform group-hover:translate-x-1 ${
            active ? "text-black/50" : "text-white/70"
          }`}
        >
          →
        </span>
      </div>
      <p
        className={`mt-2 text-sm leading-6 ${active ? "text-black/65" : "text-white/75"}`}
      >
        {description}
      </p>
      <p
        className={`mt-3 text-xs font-semibold ${active ? "text-black" : "text-white/85"}`}
      >
        {meta}
      </p>
    </button>
  );
}
