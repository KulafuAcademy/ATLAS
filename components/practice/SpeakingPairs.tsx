"use client";

import { useLanguage } from "@/components/language/LanguageProvider";
import {
  useWordCheck,
  WordAssessmentModal,
} from "@/components/pronunciation/WordAssessmentModal";
import type { WordCheckState } from "@/components/pronunciation/WordAssessmentModal";
import { SpeakerIcon } from "@/components/sounds/SpeakerIcon";
import {
  audioUrl,
  useExclusiveAudio,
} from "@/components/training/audio";
import { getTongueTwister } from "@/components/training/pairPractice/tongueTwister";
import { SpokenText } from "@/components/training/SpokenText";
import { useSpokenWord, useTwisterTimings } from "@/components/training/useSpokenWord";
import { getPronunciations } from "@/lib/pronunciations";
import type { MinimalPair } from "@/types/training";

// Shows one pair at a time, like the listening quiz; `index` is owned by the
// parent so the word pair list can jump to a pair. One AI check (and one
// /health poll) is shared for words and tongue twisters, shown in a modal.
export function SpeakingPairs({
  pairs,
  index,
  onIndexChange,
}: {
  pairs: MinimalPair[];
  index: number;
  onIndexChange: (index: number) => void;
}) {
  const { language } = useLanguage();
  const copy = pairCardCopy[language];
  const check = useWordCheck();
  const pair = pairs[index];

  if (!pair) return null;

  return (
    <>
      <section className="space-y-6 border border-white/10 bg-white/[0.02] p-5 sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <div className="flex gap-2">
            <button
              type="button"
              aria-label={copy.previous}
              disabled={index === 0}
              onClick={() => onIndexChange(index - 1)}
              className={navButtonClassName}
            >
              ‹
            </button>
            <button
              type="button"
              aria-label={copy.next}
              disabled={index === pairs.length - 1}
              onClick={() => onIndexChange(index + 1)}
              className={navButtonClassName}
            >
              ›
            </button>
          </div>
          <span className="text-sm text-white/75">
            {index + 1} / {pairs.length}
          </span>
        </div>
        <PairCard key={pair.id} pair={pair} onCheck={check.start} />
      </section>
      <WordAssessmentModal check={check} />
    </>
  );
}

const navButtonClassName =
  "grid h-10 w-10 place-items-center border border-white/10 text-xl text-white transition hover:border-white/35 focus:outline-none disabled:cursor-not-allowed disabled:text-white/20 disabled:hover:border-white/10";

const pairCardCopy = {
  en: {
    listen: "Listen",
    say: "Say",
    saySentence: "Say the sentence",
    listenTo: (word: string) => `Listen to ${word}`,
    sayWord: (word: string) => `Say ${word}`,
    previous: "Previous pair",
    next: "Next pair",
  },
  ja: {
    listen: "聞く",
    say: "発音",
    saySentence: "文を発音する",
    listenTo: (word: string) => `${word}を聞く`,
    sayWord: (word: string) => `${word}を発音する`,
    previous: "前のペア",
    next: "次のペア",
  },
};

function PairCard({
  pair,
  onCheck,
}: {
  pair: MinimalPair;
  onCheck: WordCheckState["start"];
}) {
  const { language } = useLanguage();
  const copy = pairCardCopy[language];
  const { activeId, busy, play } = useExclusiveAudio();
  const twisterPlaying = activeId === "twister";
  const twisterText = getTongueTwister(pair).text;
  const twisterAudioPath = audioUrl.twister(pair, twisterText);
  const twisterTimings = useTwisterTimings(twisterAudioPath, twisterText);
  const spoken = useSpokenWord();

  return (
    <article className="space-y-6">
      {/* Each word tile pairs listening and the AI check, like the sentence. */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { word: pair.wordA, ipa: pair.ipaA },
          { word: pair.wordB, ipa: pair.ipaB },
        ].map(({ word, ipa }) => {
          const audioPath = audioUrl.pairWord(pair, word);
          const playing = activeId === `word:${word}`;
          const locked = busy && !playing;

          return (
            <div
              key={word}
              className="space-y-4 border border-white/10 bg-black p-4 text-center sm:p-6"
            >
              <div className="space-y-1">
                <p className="text-3xl font-semibold text-white">{word}</p>
                {ipa ? <p className="text-base text-white/75">{ipa}</p> : null}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-label={copy.listenTo(word)}
                  disabled={locked}
                  aria-pressed={playing}
                  onClick={() => play(`word:${word}`, audioPath, word)}
                  className={`flex h-9 items-center justify-center gap-1.5 border px-2 text-xs font-semibold transition focus:outline-none ${
                    playing
                      ? "border-accent bg-accent text-on-accent"
                      : `border-white/10 bg-black text-white ${locked ? "" : "hover:border-white/35"}`
                  }`}
                >
                  <SpeakerIcon
                    className={`h-3.5 w-3.5 shrink-0 ${playing ? "animate-pulse" : "text-white/75"}`}
                  />
                  <span className="hidden sm:inline">{copy.listen}</span>
                </button>
                <button
                  type="button"
                  aria-label={copy.sayWord(word)}
                  // Recording while a clip plays would pick up the clip.
                  disabled={busy}
                  onClick={() =>
                    onCheck({
                      kind: "word",
                      word,
                      ipa,
                      soundFocus: pair.soundFocus,
                      pronunciations: getPronunciations(word, pair, "word"),
                      audioPath,
                    })
                  }
                  className={`flex h-9 items-center justify-center gap-1.5 border border-accent bg-accent px-2 text-xs font-semibold text-on-accent transition focus:outline-none ${
                    busy ? "" : "hover:bg-black hover:text-white"
                  }`}
                >
                  <MicIcon />
                  <span className="hidden sm:inline">{copy.say}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {pair.tongueTwister ? (
        <div className="space-y-3 border border-white/10 bg-white/[0.03] p-4">
          <p className="font-semibold text-white">
            <SpokenText
              text={pair.tongueTwister.text}
              activeWord={spoken.activeWord(twisterAudioPath)}
            />
          </p>
          <p className="text-sm leading-6 text-white/75">
            {pair.tongueTwister.note[language]}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy && !twisterPlaying}
              aria-pressed={twisterPlaying}
              onClick={() =>
                play("twister", twisterAudioPath, pair.tongueTwister!.text, {
                  onStart: spoken.follow(twisterAudioPath, twisterTimings),
                })
              }
              className={`flex h-10 items-center gap-2 border px-3 text-sm font-semibold transition focus:outline-none ${
                twisterPlaying
                  ? "border-accent bg-accent text-on-accent"
                  : `border-white/10 bg-black text-white ${busy ? "" : "hover:border-white/35"}`
              }`}
            >
              <SpeakerIcon
                className={`h-4 w-4 ${twisterPlaying ? "animate-pulse" : "text-white/75"}`}
              />
              {copy.listen}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onCheck({
                  kind: "sentence",
                  word: pair.tongueTwister!.text,
                  soundFocus: pair.soundFocus,
                  pronunciations: getPronunciations(
                    pair.tongueTwister!.text,
                    pair,
                    "tongueTwister",
                  ),
                  audioPath: twisterAudioPath,
                })
              }
              className={`flex h-10 items-center gap-2 border border-accent bg-accent px-3 text-sm font-semibold text-on-accent transition focus:outline-none ${
                busy ? "" : "hover:bg-black hover:text-white"
              }`}
            >
              <MicIcon />
              {copy.saySentence}
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

function MicIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-3.5 w-3.5"
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
      <path d="M12 18v4" />
    </svg>
  );
}
