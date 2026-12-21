"use client";

import { useLanguage } from "@/components/language/LanguageProvider";
import { Celebration } from "@/components/pronunciation/Celebration";
import { IpaComparison } from "@/components/pronunciation/IpaComparison";
import {
  panelCopy,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "@/components/pronunciation/panelCopy";
import type { PronunciationWord } from "@/lib/pronunciation/api";
import { scoreToColor } from "@/lib/pronunciation/grades";
import { themeVariables, type Theme } from "@/lib/themes";

// A made-up result for the preview: "right" said perfectly.
const sampleWord: PronunciationWord = {
  word: "right",
  score: 98,
  phonemes: ["ɹ", "aɪ", "t"],
  soundsLike: "r-eye-t",
  phonemeScores: [
    { phoneme: "ɹ", score: 99 },
    { phoneme: "aɪ", score: 97 },
    { phoneme: "t", score: 98 },
  ],
  status: "great",
};

const previewCopy = {
  en: {
    eyebrow: "R vs L · Pair 1 / 15",
    stepTitle: "Pronunciation test",
    stepDescription: "Say the target word and let Atlas check it.",
    speak: (word: string) => `Say ${word}`,
    feedback:
      "Excellent! Every sound in “right” was clear. Your R was strong, with rounded lips.",
  },
  ja: {
    eyebrow: "R vs L · 1 / 15 ペア",
    stepTitle: "発音テスト",
    stepDescription:
      "ターゲットの単語を発音して、Atlasにチェックしてもらいましょう。",
    speak: (word: string) => `${word}を発音する`,
    feedback:
      "すばらしい！「right」の音がすべてはっきり言えました。Rも唇を丸めて、しっかり言えています。",
  },
};

/**
 * The pair test page with a sample perfect result, drawn in `theme` without
 * changing the rest of the site: the theme's variables are set on this
 * element only (see globals.css). Remount it (key) to replay the confetti.
 */
export function ThemePreview({ theme }: { theme: Theme }) {
  const { language } = useLanguage();
  const copy = previewCopy[language];
  const resultCopy = panelCopy[language];
  const chip = scoreToColor(sampleWord.score);

  return (
    <div
      style={themeVariables(theme)}
      className="space-y-4 bg-black p-4 text-white sm:p-6"
    >
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
          {copy.eyebrow}
        </p>
        <p className="text-3xl font-semibold leading-tight text-white">
          right / light
        </p>
      </div>

      <div className="grid gap-4 border border-white/10 bg-white/[0.02] p-4 sm:grid-cols-[3rem_1fr]">
        <div className="flex h-9 w-9 items-center justify-center border border-white/15 text-sm font-semibold text-white">
          3
        </div>
        <div className="space-y-3">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-white">{copy.stepTitle}</p>
            <p className="text-sm leading-6 text-white/75">
              {copy.stepDescription}
            </p>
          </div>
          {/* Pictures of buttons: the preview isn't interactive. */}
          <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2">
            <span className={primaryButtonClassName}>{copy.speak("right")}</span>
            <span className={primaryButtonClassName}>{copy.speak("light")}</span>
          </div>
        </div>
      </div>

      <section className="border border-white/10 bg-white/[0.02]">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-white">
            {resultCopy.title}
          </p>
          <p className="text-xs text-white/75">{resultCopy.attempts(1)}</p>
        </div>
        <div className="space-y-5 p-4">
          <Celebration
            effect="perfect"
            target={sampleWord.word}
            verdict={resultCopy.perfect}
          />
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
              {resultCopy.aiAssessment}
            </p>
            <p className="mt-2 text-sm leading-6 text-white">{copy.feedback}</p>
          </div>
          <div className="space-y-3 border-t border-white/10 pt-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
              {resultCopy.wordByWord}
            </p>
            <span
              aria-hidden="true"
              className="inline-flex min-h-11 items-center border border-b-4 bg-black px-3 text-xl font-semibold"
              style={{ color: chip.text, borderColor: chip.border }}
            >
              {sampleWord.word}
            </span>
          </div>
          <div className="border-t border-white/10 pt-5">
            <IpaComparison words={[sampleWord]} copy={resultCopy} />
          </div>
          <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2">
            <span className={secondaryButtonClassName}>{resultCopy.listen}</span>
            <span className={primaryButtonClassName}>{resultCopy.tryAgain}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
