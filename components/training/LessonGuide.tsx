"use client";

import Image from "next/image";

import { useLanguage } from "@/components/language/LanguageProvider";
import { SpeakerIcon } from "@/components/sounds/SpeakerIcon";
import type { LessonGuide as LessonGuideData, SoundGuide } from "@/data/lessonGuides";

import { getPublicAudioPath, useExclusiveAudio } from "./audio";

const lessonSteps = [
  {
    title: { en: "Know the mouth shape", ja: "口の形を知る" },
    detail: {
      en: "Notice the tongue position and form each sound slowly.",
      ja: "舌の位置を見て、ゆっくり音を作ります。",
    },
  },
  {
    title: { en: "Listen for the difference", ja: "聞き分ける" },
    detail: {
      en: "Hear similar words side by side.",
      ja: "似ている単語を交互に聞きます。",
    },
  },
  {
    title: { en: "Say it aloud", ja: "声に出す" },
    detail: {
      en: "Speak the sound, then the word, then a short sentence.",
      ja: "音、単語、短い文の順で発音します。",
    },
  },
];

const guideCopy = {
  en: {
    eyebrow: "Learn when you need help",
    description:
      "If the challenge feels difficult, review the mouth shapes and sound differences.",
    steps: "Lesson steps",
  },
  ja: {
    eyebrow: "困ったときの学び方",
    description: "テストで迷ったときは、口の形と音の違いを確認しましょう。",
    steps: "レッスンの流れ",
  },
};

export function LessonGuide({
  guide,
  soundFocus,
}: {
  guide: LessonGuideData;
  soundFocus?: string;
}) {
  const { language, text } = useLanguage();
  const copy = guideCopy[language];

  return (
    <section className="space-y-6 border-t border-white/10 pt-10">
      <div className="max-w-3xl space-y-3">
        <p className="text-sm uppercase tracking-[0.28em] text-white/70">
          {copy.eyebrow}
        </p>
        <h2 className="text-3xl font-semibold text-white md:text-4xl">
          {text(guide.title)}
        </h2>
        <p className="leading-7 text-white/75">{copy.description}</p>
      </div>

      {/* Pixel sizes, so the step cards keep their text size when the root font size grows on wide screens. */}
      <ol aria-label={copy.steps} className="grid gap-[16px] md:grid-cols-3">
        {lessonSteps.map((step, index) => (
          <li
            key={step.title.en}
            className="flex gap-[12px] border border-white/10 bg-white/[0.02] p-[16px]"
          >
            <span className="grid h-[32px] w-[32px] shrink-0 place-items-center bg-white text-[14px] font-semibold text-black">
              {index + 1}
            </span>
            <div>
              <p className="text-[16px] leading-[24px] font-semibold text-white">
                {text(step.title)}
              </p>
              <p className="mt-[4px] text-[14px] leading-[24px] text-white/75">
                {text(step.detail)}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div className="grid gap-4 lg:grid-cols-2">
        {guide.sounds.map((sound, index) => (
          <SoundCard
            key={sound.title.en}
            image={guide.image}
            side={index === 0 ? "left" : "right"}
            sound={sound}
            soundFocus={soundFocus}
          />
        ))}
      </div>
    </section>
  );
}

function SoundCard({
  image,
  side,
  sound,
  soundFocus,
}: {
  image: string;
  side: "left" | "right";
  sound: SoundGuide;
  soundFocus?: string;
}) {
  const { text } = useLanguage();
  const { activeId, busy, play } = useExclusiveAudio();

  // Plays the recorded word when one exists, otherwise speech synthesis.
  function playWord(word: string) {
    play(word, soundFocus ? getPublicAudioPath("words", soundFocus, word) : null, word);
  }

  return (
    <article className="border border-white/10 bg-white/[0.02]">
      <div className="space-y-4 border-b border-white/10 p-5">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-xl font-semibold text-white">{text(sound.title)}</h3>
          {sound.label ? (
            <span className="text-4xl leading-none font-semibold whitespace-nowrap text-white">
              {sound.label}
            </span>
          ) : null}
        </div>
        <div className="relative aspect-square overflow-hidden border border-white/10">
          {/* The image holds both sounds side by side; show only this card's half. */}
          <Image
            src={image}
            alt={text(sound.title)}
            width={1774}
            height={887}
            className={`absolute top-0 h-full w-[200%] max-w-none ${
              side === "left" ? "left-0" : "right-0"
            }`}
            sizes="(min-width: 1024px) 696px, 100vw"
          />
        </div>
      </div>

      <div className="space-y-5 p-5">
        <ol className="space-y-3 text-sm leading-6 text-white/75">
          {sound.steps.map((step, index) => (
            <li key={step.en}>
              <span className="font-semibold text-white">{index + 1}.</span>{" "}
              {text(step)}
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          {sound.words.map((word) => {
            const playing = activeId === word;
            const locked = busy && !playing;

            return (
              <button
                key={word}
                type="button"
                disabled={locked}
                aria-pressed={playing}
                onClick={() => playWord(word)}
                className={`flex h-10 items-center gap-2 border px-3 text-sm font-semibold transition focus:outline-none ${
                  playing
                    ? "border-accent bg-accent text-on-accent"
                    : `border-white/10 text-white ${locked ? "" : "hover:border-white/35"}`
                }`}
              >
                <SpeakerIcon
                  className={`h-4 w-4 ${playing ? "animate-pulse" : "text-white/75"}`}
                />
                {word}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}
