"use client";

import { useLanguage } from "@/components/language/LanguageProvider";
import { SpeakerIcon } from "@/components/sounds/SpeakerIcon";
import type { LessonPractice as LessonPracticeData } from "@/data/lessonPractice";
import type { WordTiming } from "@/lib/wordTimings";

import {
  audioUrl,
  useExclusiveAudio,
} from "./audio";
import { GlossedSentence } from "@/components/words/GlossedSentence";
import { useSpokenWord } from "./useSpokenWord";

const practiceCopy = {
  en: {
    compareTitle: "Listen and compare",
    pairs: (count: number) => `${count} pairs`,
    sentencesTitle: "Three finishing sentences",
    sentencesDescription: "Say each sentence slowly, then at a natural speed.",
    wordHint: "Hover over or tap a dotted word to see its meaning.",
    play: "Play",
  },
  ja: {
    compareTitle: "聞き比べよう",
    pairs: (count: number) => `${count}ペア`,
    sentencesTitle: "仕上げの3文",
    sentencesDescription: "最初はゆっくり、次は自然な速さで言いましょう。",
    wordHint: "点線の単語にカーソルを合わせるかタップすると、意味が表示されます。",
    play: "再生",
  },
};

export function LessonPractice({
  practice,
  sentenceTimings,
}: {
  practice: LessonPracticeData;
  /** Word timings of the sentences, by clip URL (lib/sentenceTimings.ts). */
  sentenceTimings: Record<string, WordTiming[]>;
}) {
  const { language, text } = useLanguage();
  const copy = practiceCopy[language];
  const { activeId, busy, play } = useExclusiveAudio();
  const spoken = useSpokenWord();

  // A word can be in more than one pair, so the clip id is the word itself:
  // every button for that word shows it playing.
  function playWord(word: string) {
    play(`word:${word}`, audioUrl.lessonWord(word), word);
  }

  function playSentence(sentence: string) {
    const path = audioUrl.lessonSentence(sentence);
    play(`sentence:${sentence}`, path, sentence, {
      onStart: spoken.follow(path, sentenceTimings[path]),
    });
  }

  return (
    <section className="space-y-6">
      <article className="space-y-5 border border-white/10 bg-white/[0.02] p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <h3 className="text-xl font-semibold text-white">{copy.compareTitle}</h3>
            <p className="mt-1 text-sm leading-6 text-white/75">
              {text(practice.compare.description)}
            </p>
          </div>
          <span className="self-start border border-white/10 px-3 py-1 text-xs font-semibold text-white/75">
            {copy.pairs(practice.compare.pairs.length)}
          </span>
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          {practice.compare.pairs.map((pair) => (
            <div
              key={`${pair.left}-${pair.right}`}
              className="flex min-w-0 items-center gap-2 border border-white/10 bg-white/[0.03] p-2 sm:p-3"
            >
              <PlayWordButton
                word={pair.left}
                hint={text(pair.leftHint)}
                playing={activeId === `word:${pair.left}`}
                busy={busy}
                onPlay={playWord}
              />
              <span aria-hidden className="shrink-0 text-white/70">
                →
              </span>
              <PlayWordButton
                word={pair.right}
                hint={text(pair.rightHint)}
                playing={activeId === `word:${pair.right}`}
                busy={busy}
                onPlay={playWord}
              />
            </div>
          ))}
        </div>
      </article>

      <article className="space-y-5 border border-white/10 bg-white/[0.02] p-5">
        <div>
          <h3 className="text-xl font-semibold text-white">{copy.sentencesTitle}</h3>
          <p className="mt-1 text-sm leading-6 text-white/75">{copy.sentencesDescription}</p>
          <p className="text-sm leading-6 text-white/75">{copy.wordHint}</p>
        </div>

        <ol className="space-y-3">
          {practice.sentences.map((sentence, index) => {
            const playing = activeId === `sentence:${sentence}`;
            const locked = busy && !playing;

            return (
              <li
                key={sentence}
                className="flex items-center gap-3 border border-white/10 bg-white/[0.03] p-3"
              >
                <span className="text-sm font-semibold text-white/75">{index + 1}</span>
                <p className="flex-1 text-white">
                  <GlossedSentence
                    sentence={sentence}
                    activeWord={spoken.activeWord(audioUrl.lessonSentence(sentence))}
                  />
                </p>
                <button
                  type="button"
                  aria-label={`${copy.play}: ${sentence}`}
                  disabled={locked}
                  aria-pressed={playing}
                  onClick={() => playSentence(sentence)}
                  className={`grid h-10 w-10 shrink-0 place-items-center border transition focus:outline-none ${
                    playing
                      ? "border-accent bg-accent text-on-accent"
                      : `border-white/10 ${locked ? "" : "hover:border-white/35"}`
                  }`}
                >
                  <SpeakerIcon
                    className={`h-4 w-4 ${playing ? "animate-pulse" : "text-white/75"}`}
                  />
                </button>
              </li>
            );
          })}
        </ol>
      </article>
    </section>
  );
}

function PlayWordButton({
  word,
  hint,
  playing,
  busy,
  onPlay,
}: {
  word: string;
  hint: string;
  playing: boolean;
  busy: boolean;
  onPlay: (word: string) => void;
}) {
  const locked = busy && !playing;

  return (
    <button
      type="button"
      disabled={locked}
      aria-pressed={playing}
      onClick={() => onPlay(word)}
      className={`flex h-11 min-w-0 flex-1 items-center justify-center gap-2 border px-2 transition focus:outline-none sm:px-3 ${
        playing
          ? "border-accent bg-accent text-on-accent"
          : `border-white/10 bg-black text-white ${locked ? "" : "hover:border-white/35"}`
      }`}
    >
      <SpeakerIcon
        className={`h-4 w-4 shrink-0 ${playing ? "animate-pulse" : "text-white/75"}`}
      />
      <span className="shrink-0 font-semibold">{word}</span>
      <span
        className={`min-w-0 truncate text-xs ${playing ? "opacity-75" : "text-white/75"}`}
      >
        {hint}
      </span>
    </button>
  );
}
