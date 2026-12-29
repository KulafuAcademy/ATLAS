"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import { SpeakerIcon } from "@/components/sounds/SpeakerIcon";
import { useExclusiveAudio } from "@/components/training/audio";
import type { Language } from "@/lib/i18n";
import type {
  AnalyzeSuccess,
  PronunciationFocus,
  PronunciationIssue,
  PronunciationWord,
} from "@/lib/pronunciation/api";
import {
  celebrationFor,
  gradeColor,
  gradeKeyOf,
  practiceColor,
  scoreToColor,
  wordStatusColor,
} from "@/lib/pronunciation/grades";

import { Celebration } from "./Celebration";
import { HoppingWord } from "./HoppingWord";
import {
  IpaDetails,
  phonemeScoresFor,
  skippedTileColors,
  type TileColors,
} from "./IpaComparison";
import {
  findWord,
  formatIpa,
  gradeText,
  labelClassName,
  type PanelCopy,
} from "./panelCopy";

// The pieces of a pronunciation result, shared by PronunciationPanel and
// WordAssessmentModal.

/**
 * Plays a word of the result when its "Word by word" chip is tapped.
 * `playing` is the chip whose word is playing; `busy` is true while any
 * clip on the page plays, when the other chips are locked.
 */
export type WordByWordAudio = {
  play: (index: number) => void;
  playing: number | null;
  busy: boolean;
};

// Plays the learner's own recording, locked like every other audio button.
// There is no spoken fallback: if the recording won't play, nothing does.
export function PlaybackButton({ url, copy }: { url: string; copy: PanelCopy }) {
  const { activeId, busy, play } = useExclusiveAudio();
  const playing = activeId !== null;
  const locked = busy && !playing;

  return (
    <button
      type="button"
      disabled={locked}
      aria-pressed={playing}
      onClick={() => play("recording", url, "")}
      className={`inline-flex h-11 items-center justify-center gap-2 border px-4 text-sm font-semibold transition focus:outline-none ${
        playing
          ? "border-accent bg-accent text-on-accent"
          : `border-white/10 bg-black text-white ${locked ? "" : "hover:border-white/35"}`
      }`}
    >
      <SpeakerIcon
        className={`h-4 w-4 shrink-0 ${playing ? "animate-pulse" : "text-white/75"}`}
      />
      {copy.listen}
    </button>
  );
}

/**
 * Shown while the server checks a recording: the target with a hopping ball
 * (HoppingWord), or pulsing dots when there is no target.
 */
export function CheckingIndicator({
  label,
  word,
}: {
  label: string;
  word?: string | null;
}) {
  const text = word?.trim();

  if (text) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="space-y-2 border border-white/10 bg-black px-4 pb-4 pt-2 text-center"
      >
        <HoppingWord text={text} />
        <p className="text-sm font-medium text-white/80">{label}</p>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 border border-white/10 bg-black px-4 py-4"
    >
      <span aria-hidden="true" className="flex gap-1.5">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="h-2 w-2 rounded-full bg-white motion-safe:animate-pulse"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
      <span className="text-sm font-medium text-white/80">{label}</span>
    </div>
  );
}

export function AssessmentResults({
  result,
  target,
  copy,
  language,
  wordAudio,
}: {
  result: AnalyzeSuccess;
  target: string | null;
  copy: PanelCopy;
  language: Language;
  /** Without it, tapping a word only shows how it should sound. */
  wordAudio?: WordByWordAudio;
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedWord =
    selectedIndex === null ? undefined : result.words[selectedIndex];
  // The ATLAS Assessment box is the only text feedback (praise only for a
  // perfect result); praise, focus and moreCount are not shown here.
  const feedback =
    language === "ja" ? result.feedbackJa || result.feedback : result.feedback;
  const celebration = celebrationFor(result);

  return (
    <div className="space-y-5">
      {celebration && (celebration === "perfect" || target) ? (
        <Celebration
          effect={celebration}
          target={target}
          verdict={celebration === "perfect" ? copy.perfect : undefined}
        />
      ) : target ? (
        <p className="min-w-0 break-words text-xs text-white/70">
          {copy.target(target)}
        </p>
      ) : null}

      {feedback ? (
        <AiAssessmentBox label={copy.aiAssessment} text={feedback} />
      ) : null}

      <ResultSection title={copy.wordByWord}>
        <p className="text-sm text-white/75">
          {wordAudio ? copy.tapWordToHear : copy.tapWord}
        </p>
        <div className="flex flex-wrap gap-2">
          {result.words.map((word, index) => (
            <WordChip
              key={`${word.word}-${index}`}
              word={word}
              copy={copy}
              selected={index === selectedIndex}
              playing={index === wordAudio?.playing}
              locked={Boolean(wordAudio?.busy) && index !== wordAudio?.playing}
              onClick={() => {
                // Taps wait until the clip playing on the page ends.
                if (wordAudio?.busy) return;
                // Tapping the open word again only closes it.
                if (index === selectedIndex) {
                  setSelectedIndex(null);
                  return;
                }
                setSelectedIndex(index);
                wordAudio?.play(index);
              }}
            />
          ))}
        </div>
        {selectedWord ? <WordDetail word={selectedWord} copy={copy} /> : null}
      </ResultSection>

      {result.words.some((word) => word.phonemes?.length) ? (
        <div className="border-t border-white/10 pt-5">
          <IpaDetails words={result.words} copy={copy} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * The top of a result: the server's praise when it sends one, otherwise
 * the grade label (green perfect, white good, amber, never red, try again).
 * An unknown grade shows the score instead, in white.
 */
export function ResultHeadline({
  result,
  copy,
  language,
}: {
  result: AnalyzeSuccess;
  copy: PanelCopy;
  language: Language;
}) {
  if (result.praise) {
    const message =
      language === "ja"
        ? result.praise.messageJa || result.praise.message
        : result.praise.message;

    return (
      <p className="flex items-start gap-2 text-xl font-bold leading-8 text-white">
        <span aria-hidden="true">🌟</span>
        {message}
      </p>
    );
  }

  return (
    <div className="space-y-1">
      <Verdict
        text={gradeText(result, copy, language)}
        color={gradeColor(result.grade)}
      />
      {gradeKeyOf(result.grade) === "perfect" ? (
        <p className="flex items-center gap-1.5 text-sm text-white/75">
          <span aria-hidden="true">🌟</span>
          {copy.everyCorrect}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The one sound to practise, with its tip. The server sends at most one
 * `focus` item, and none for a perfect result. `moreCount` is deliberately
 * not shown: children only see what to work on now.
 */
export function FocusTip({
  result,
  copy,
  language,
}: {
  result: Pick<AnalyzeSuccess, "focus" | "grade">;
  copy: PanelCopy;
  language: Language;
}) {
  const item = result.focus?.[0];
  if (!item || gradeKeyOf(result.grade) === "perfect") return null;

  return <FocusCard item={item} copy={copy} language={language} />;
}

function FocusCard({
  item,
  copy,
  language,
}: {
  item: PronunciationFocus;
  copy: PanelCopy;
  language: Language;
}) {
  const message =
    language === "ja" ? item.messageJa || item.message : item.message;
  const tip = language === "ja" ? item.tipJa || item.tip : item.tip;

  return (
    <div className="flex gap-3 border border-white/10 bg-black p-3">
      {item.sound ? (
        <span
          aria-hidden="true"
          className="grid h-11 min-w-11 shrink-0 place-items-center border-2 px-2 font-mono text-xl font-bold"
          style={{ color: practiceColor, borderColor: practiceColor }}
        >
          {item.sound}
        </span>
      ) : null}
      <div className="min-w-0 space-y-2">
        <p className="font-semibold leading-6 text-white">{message}</p>
        {tip ? (
          <p className="border-l-2 border-white/30 pl-3 text-sm leading-6 text-white/80">
            <span className="font-semibold text-white">{copy.tip}: </span>
            {tip}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function ResultSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 border-t border-white/10 pt-5">
      <h3 className={labelClassName}>{title}</h3>
      {children}
    </section>
  );
}

// The result headline. Children see the grade label in its colour, never a
// grade letter; the score shows only when the grade is unknown.
export function Verdict({ text, color }: { text: string; color: string }) {
  return (
    <p className="text-2xl font-bold" style={{ color }}>
      {text}
    </p>
  );
}

/**
 * A word's chip colours, on the same scale as its sound tiles: white when
 * skipped, `scoreToColor(word.score)` when the server sent per-sound scores,
 * otherwise the older status colour (`wordStatusColor()`).
 */
function wordColors(word: PronunciationWord): TileColors {
  if (word.status === "skipped") return skippedTileColors;
  if (phonemeScoresFor(word)) return scoreToColor(word.score);
  const color = wordStatusColor(word.status);
  return { text: color, border: color, background: "var(--theme-background)" };
}

function WordChip({
  word,
  copy,
  selected,
  playing,
  locked,
  onClick,
}: {
  word: PronunciationWord;
  copy: PanelCopy;
  selected: boolean;
  /** Its word is playing: a pulsing speaker, like other audio buttons. */
  playing: boolean;
  /** Another clip is playing on the page, so it can't be tapped. */
  locked: boolean;
  onClick: () => void;
}) {
  const colors = wordColors(word);
  // Colour alone doesn't tell a screen reader anything, so name the status.
  const statusLabel =
    word.status && Object.hasOwn(copy.wordStatusLabels, word.status)
      ? copy.wordStatusLabels[word.status]
      : null;

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={statusLabel ? `${word.word}: ${statusLabel}` : undefined}
      disabled={locked}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center gap-2 border border-b-4 px-3 text-xl font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
        playing
          ? "bg-white/[0.16]"
          : selected
            ? "bg-white/[0.09]"
            : `bg-black ${locked ? "" : "hover:bg-white/[0.04]"}`
      }`}
      style={{ color: colors.text, borderColor: colors.border }}
    >
      {playing ? (
        <SpeakerIcon className="h-4 w-4 shrink-0 animate-pulse" />
      ) : null}
      {word.word}
    </button>
  );
}

function WordDetail({
  word,
  copy,
}: {
  word: PronunciationWord;
  copy: PanelCopy;
}) {
  const color = wordColors(word).text;
  const expectedIpa = formatIpa(word.ipa, word.phonemes);

  return (
    <div className="grid gap-3 border border-white/10 bg-white/[0.02] p-3">
      <p className="text-xl font-semibold" style={{ color }}>
        {word.word}
      </p>
      <div>
        <p className={labelClassName}>{copy.sayItLike}</p>
        <p className="mt-1 text-lg font-semibold text-white">{word.soundsLike}</p>
        {expectedIpa ? (
          <p className="font-mono text-sm text-white/75">{expectedIpa}</p>
        ) : null}
      </div>
    </div>
  );
}

export function IssueItem({
  issue,
  words,
  copy,
}: {
  issue: PronunciationIssue;
  words: PronunciationWord[];
  copy: PanelCopy;
}) {
  const match = findWord(words, issue.word);

  return (
    <li className="space-y-2 border border-white/10 bg-black p-3">
      <p
        className="font-semibold text-white"
        style={match ? { color: wordStatusColor(match.status) } : undefined}
      >
        {issue.word}
      </p>
      <p className="text-sm leading-6 text-white/80">{issue.message}</p>
      {issue.tip ? (
        <p className="border-l-2 border-white/30 pl-3 text-sm leading-6 text-white/80">
          <span className="font-semibold text-white">{copy.tip}: </span>
          {issue.tip}
        </p>
      ) : null}
    </li>
  );
}

// The server's `feedback` text, built from ready-made sentences (no AI coach).
function AiAssessmentBox({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
      <p className={labelClassName}>{label}</p>
      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-white">
        {text}
      </p>
    </div>
  );
}
