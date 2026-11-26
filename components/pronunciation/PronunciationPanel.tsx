"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { useLanguage } from "@/components/language/LanguageProvider";
import { SpeakerIcon } from "@/components/sounds/SpeakerIcon";
import type { Language } from "@/lib/i18n";
import type {
  AnalyzeSuccess,
  PronunciationFocus,
  PronunciationIssue,
  PronunciationWord,
  WordStatus,
} from "@/lib/pronunciationApi";
import {
  childVerdictColor,
  gradeByLetter,
  practiceColor,
  soundLevel,
  wordStatusColor,
} from "@/lib/pronunciationGrades";

import type { PronunciationAssessmentState } from "./usePronunciationAssessment";
import type { ServerStatus } from "./useServerStatus";
import type { RecorderError } from "./useVoiceRecorder";

export const panelCopy = {
  en: {
    title: "Results",
    attempts: (count: number) => (count === 1 ? "1 attempt" : `${count} attempts`),
    empty:
      "Press a “Say …” button. Your results and tips will show up here.",
    practicing: "Practicing",
    listening: "Listening…",
    listen: "Listen to me",
    stopListening: "Stop",
    checking: "Checking… this can take a few seconds.",
    everyCorrect: "Every sound was correct",
    target: (target: string) => `Target: “${target}”`,
    aiAssessment: "ATLAS Assessment",
    wordByWord: "Word by word",
    tapWord: "Tap a word to see how it should sound.",
    wordStatusLabels: {
      great: "said perfectly",
      ok: "okay",
      practice: "needs practice",
      skipped: "skipped",
    } satisfies Record<WordStatus, string>,
    sayItLike: "Say it like",
    ipa: "IPA",
    ipaDetails: "Details (IPA)",
    shouldBe: "Should be",
    ipaHint: "Each box is one sound. Practice the white ones with a dot.",
    soundMarks: {
      fix: "Practice this sound",
      skipped: "Not said",
    } satisfies Record<TileMark, string>,
    whatToFix: "What to fix",
    nothingToFix: "Nothing to fix. Try it again at normal speed to lock it in.",
    tip: "Tip",
    tryAgain: "Try again",
    tooQuiet: "Didn't catch that - the recording was too short or too quiet.",
    recorderErrors: {
      insecure:
        "The microphone only works on a secure page (https or localhost).",
      unsupported:
        "This browser can't record sound. Try Chrome, Edge, Firefox or Safari.",
      denied:
        "We need your microphone to hear you! Please allow the microphone in your browser settings, then try again.",
      noMicrophone: "We couldn't find a microphone. Plug one in and try again.",
      failed: "The microphone didn't start. Please try again.",
    } satisfies Record<RecorderError, string>,
    apiError: (status: number) => {
      switch (status) {
        case 0:
          return "We couldn't reach the checker. Check your internet and try again.";
        case 400:
          return "There was nothing to check. Please try again.";
        case 401:
          return "Server authentication failed (API key). Please tell your teacher.";
        case 413:
          return "That recording is too long. Try a shorter one!";
        case 415:
          return "We couldn't play that recording. Please record again.";
        default:
          return "Something went wrong. Please try again.";
      }
    },
    server: {
      checking: "Connecting…",
      online: "Checker is ready",
      offline: "Checker is offline",
    } satisfies Record<ServerStatus, string>,
  },
  ja: {
    title: "結果",
    attempts: (count: number) => `${count}回目`,
    empty: "「〜を発音する」ボタンを押すと、ここに結果とコツが表示されます。",
    practicing: "練習中",
    listening: "聞いています…",
    listen: "自分の声を聞く",
    stopListening: "とめる",
    checking: "チェック中… 数秒かかることがあります。",
    everyCorrect: "すべての音が正しく言えました",
    target: (target: string) => `目標：「${target}」`,
    aiAssessment: "ATLAS評価",
    wordByWord: "単語ごと",
    tapWord: "単語をタップすると、正しい音が見られます。",
    wordStatusLabels: {
      great: "かんぺき",
      ok: "OK",
      practice: "れんしゅうしよう",
      skipped: "言えていない",
    } satisfies Record<WordStatus, string>,
    sayItLike: "こう言おう",
    ipa: "IPA",
    ipaDetails: "くわしく（IPA）",
    shouldBe: "正しい発音",
    ipaHint: "1つの箱が1つの音です。点のついた白い箱の音を練習しよう。",
    soundMarks: {
      fix: "この音を練習しよう",
      skipped: "言えていない",
    } satisfies Record<TileMark, string>,
    whatToFix: "直すところ",
    nothingToFix: "直すところはありません。普通の速さでもう一度言って、身につけよう。",
    tip: "コツ",
    tryAgain: "もう一度",
    tooQuiet: "うまく聞き取れませんでした。録音が短すぎるか、声が小さすぎます。",
    recorderErrors: {
      insecure:
        "マイクは安全なページ（https または localhost）でのみ使えます。",
      unsupported:
        "このブラウザでは録音できません。Chrome / Edge / Firefox / Safari をお試しください。",
      denied:
        "声を聞くにはマイクが必要です。ブラウザの設定でマイクを許可してから、もう一度ためしてね。",
      noMicrophone: "マイクが見つかりません。マイクをつないで、もう一度ためしてね。",
      failed: "マイクが起動しませんでした。もう一度ためしてね。",
    } satisfies Record<RecorderError, string>,
    apiError: (status: number) => {
      switch (status) {
        case 0:
          return "チェッカーにつながりませんでした。インターネットを確認して、もう一度ためしてね。";
        case 400:
          return "チェックする内容がありませんでした。もう一度ためしてね。";
        case 401:
          return "サーバーの認証に失敗しました（APIキー）。先生に伝えてください。";
        case 413:
          return "録音が長すぎます。短くしてみよう！";
        case 415:
          return "録音を再生できませんでした。もう一度録音してね。";
        default:
          return "うまくいきませんでした。もう一度ためしてね。";
      }
    },
    server: {
      checking: "接続中…",
      online: "チェッカー準備OK",
      offline: "チェッカーはオフラインです",
    } satisfies Record<ServerStatus, string>,
  },
};

export type PanelCopy = (typeof panelCopy)[Language];

export const primaryButtonClassName =
  "inline-flex h-11 items-center justify-center gap-2 border border-white bg-white px-4 text-sm font-semibold text-black transition hover:bg-black hover:text-white focus:outline-none disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/10 disabled:text-white/25 disabled:hover:bg-white/10 disabled:hover:text-white/25";

export const secondaryButtonClassName =
  "inline-flex h-11 items-center justify-center gap-2 border border-white/10 bg-black px-4 text-sm font-semibold text-white transition hover:border-white/35 focus:outline-none disabled:cursor-not-allowed disabled:text-white/30 disabled:hover:border-white/10";

export const labelClassName =
  "text-xs font-semibold uppercase tracking-[0.2em] text-white/40";

/** The learner-facing text for a mic or server problem, or null if none. */
export function assessmentNoticeText(
  assessment: PronunciationAssessmentState,
  copy: PanelCopy,
  language: Language,
) {
  const { recorder, notice } = assessment;

  if (recorder.error) return copy.recorderErrors[recorder.error];
  if (notice?.kind === "tooQuiet") {
    return language === "en" ? notice.message || copy.tooQuiet : copy.tooQuiet;
  }
  if (notice?.kind === "api") return copy.apiError(notice.status);
  return null;
}

/**
 * Shows the AI pronunciation assessment for the pair card's "Say …" checks:
 * live recording state, "Checking…", errors, playback and the scored result.
 * Recording itself is started by the card (steps 3 and 4).
 */
export function PronunciationPanel({
  assessment,
  onTryAgain,
  tryAgainDisabled = false,
}: {
  assessment: PronunciationAssessmentState;
  /** Re-runs the same check (same word or sentence). */
  onTryAgain: () => void;
  tryAgainDisabled?: boolean;
}) {
  const { language } = useLanguage();
  const copy = panelCopy[language];
  const { recorder, result, target, isChecking } = assessment;
  const isIdle = recorder.status === "idle" && !isChecking;
  const noticeText = assessmentNoticeText(assessment, copy, language);

  return (
    <section
      aria-label={copy.title}
      className="border border-white/10 bg-white/[0.02]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-white">
          {copy.title}
        </p>
        {result && assessment.attempts > 0 ? (
          <p className="text-xs text-white/50">{copy.attempts(assessment.attempts)}</p>
        ) : (
          <ServerStatusBadge status={assessment.serverStatus} copy={copy} />
        )}
      </div>

      <div className="space-y-4 p-5">
      {result ? null : target ? (
        <div className="border border-white/10 bg-black px-4 py-3">
          <p className={labelClassName}>{copy.practicing}</p>
          <p className="mt-1 text-lg font-semibold leading-7 text-white">
            {target}
          </p>
        </div>
      ) : (
        <p className="border border-white/10 bg-black px-4 py-6 text-center text-sm leading-6 text-white/50">
          {copy.empty}
        </p>
      )}

      {recorder.isRecording ? <ListeningIndicator label={copy.listening} /> : null}

      {isChecking ? <CheckingIndicator label={copy.checking} /> : null}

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
          <AssessmentResults
            key={recorder.recording?.url}
            result={result}
            target={target}
            copy={copy}
            language={language}
          />
        </div>
      ) : null}

      {target && isIdle && (result || noticeText || recorder.recording) ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {recorder.recording ? (
            <PlaybackButton
              key={recorder.recording.url}
              url={recorder.recording.url}
              copy={copy}
            />
          ) : null}
          <button
            type="button"
            onClick={onTryAgain}
            disabled={tryAgainDisabled}
            className={`${primaryButtonClassName} ${
              recorder.recording ? "" : "sm:col-span-2"
            }`}
          >
            {copy.tryAgain}
          </button>
        </div>
      ) : null}
      </div>
    </section>
  );
}

function ServerStatusBadge({
  status,
  copy,
}: {
  status: ServerStatus;
  copy: PanelCopy;
}) {
  const dotClassName =
    status === "online"
      ? "bg-white"
      : status === "offline"
        ? "border border-white/40 bg-transparent"
        : "bg-white/40 motion-safe:animate-pulse";

  return (
    <p
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2 border px-3 py-1.5 text-xs ${
        status === "online"
          ? "border-white/20 text-white/80"
          : "border-white/10 text-white/50"
      }`}
    >
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dotClassName}`} />
      {copy.server[status]}
    </p>
  );
}

// The live mic meter sits in the step under "Speak now"; here we only say
// that the recording is running.
function ListeningIndicator({ label }: { label: string }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 border border-white/10 bg-black px-4 py-3 text-sm text-white/70"
    >
      <span
        aria-hidden="true"
        className="h-2.5 w-2.5 rounded-full bg-white motion-safe:animate-pulse"
      />
      {label}
    </p>
  );
}

export function PlaybackButton({ url, copy }: { url: string; copy: PanelCopy }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    return () => audio?.pause();
  }, []);

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      audio.currentTime = 0;
      void audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  }

  return (
    <>
      <audio
        ref={audioRef}
        src={url}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        className="hidden"
      />
      <button type="button" onClick={toggle} className={secondaryButtonClassName}>
        <SpeakerIcon className="h-4 w-4 shrink-0 text-white/50" />
        {playing ? copy.stopListening : copy.listen}
      </button>
    </>
  );
}

export function CheckingIndicator({ label }: { label: string }) {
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
      <span className="text-sm font-medium text-white/70">{label}</span>
    </div>
  );
}

/**
 * IPA for display, wrapped in exactly one pair of slashes. Uses `ipa` when
 * the server sends it, otherwise joins the IPA `phonemes`. Null if neither.
 */
export function formatIpa(ipa?: string | null, phonemes?: string[]) {
  const raw = ipa?.trim() || phonemes?.join("") || "";
  const bare = raw.replace(/^\/+|\/+$/g, "");

  return bare ? `/${bare}/` : null;
}

export function isPerfect(word: PronunciationWord | undefined) {
  return word !== undefined && word.score >= 100;
}

export function findWord(words: PronunciationWord[], text: string) {
  return words.find((word) => word.word.toLowerCase() === text.toLowerCase());
}

function AssessmentResults({
  result,
  target,
  copy,
  language,
}: {
  result: AnalyzeSuccess;
  target: string | null;
  copy: PanelCopy;
  language: Language;
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedWord =
    selectedIndex === null ? undefined : result.words[selectedIndex];
  // The ATLAS Assessment box is the only text feedback; praise, focus and
  // moreCount are not shown here.
  const feedback =
    language === "ja" ? result.feedbackJa || result.feedback : result.feedback;

  return (
    <div className="space-y-5">
      {target ? (
        <p className="min-w-0 break-words text-xs text-white/40">
          {copy.target(target)}
        </p>
      ) : null}

      {feedback ? (
        <AiAssessmentBox label={copy.aiAssessment} text={feedback} />
      ) : null}

      <ResultSection title={copy.wordByWord}>
        <p className="text-sm text-white/50">{copy.tapWord}</p>
        <div className="flex flex-wrap gap-2">
          {result.words.map((word, index) => (
            <WordChip
              key={`${word.word}-${index}`}
              word={word}
              copy={copy}
              selected={index === selectedIndex}
              onClick={() =>
                setSelectedIndex((current) => (current === index ? null : index))
              }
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
 * the verdict (amber, never red, for C and D).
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

  const verdict =
    language === "ja"
      ? (gradeByLetter(result.grade.letter)?.verdict.ja ?? result.grade.verdict)
      : result.grade.verdict;

  return (
    <div className="space-y-1">
      <Verdict
        text={verdict}
        color={childVerdictColor(result.grade.letter, result.grade.color)}
      />
      {result.allWordsCorrect ? (
        <p className="flex items-center gap-1.5 text-sm text-white/60">
          <span aria-hidden="true">🌟</span>
          {copy.everyCorrect}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Up to two sounds to practise, each with one tip. `moreCount` is
 * deliberately not shown: children only see what to work on now.
 */
export function FocusList({
  focus,
  copy,
  language,
}: {
  focus: PronunciationFocus[];
  copy: PanelCopy;
  language: Language;
}) {
  if (focus.length === 0) return null;

  return (
    <ul className="space-y-2">
      {focus.map((item, index) => (
        <FocusCard
          key={`${item.sound}-${index}`}
          item={item}
          copy={copy}
          language={language}
        />
      ))}
    </ul>
  );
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
    <li className="flex gap-3 border border-white/10 bg-black p-3">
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
          <p className="border-l-2 border-white/30 pl-3 text-sm leading-6 text-white/70">
            <span className="font-semibold text-white">{copy.tip}: </span>
            {tip}
          </p>
        ) : null}
      </div>
    </li>
  );
}

/** The IPA comparison, folded away by default so children aren't faced with it. */
export function IpaDetails({
  words,
  copy,
}: {
  words: PronunciationWord[];
  copy: PanelCopy;
}) {
  return (
    <details className="group">
      <summary
        className={`${labelClassName} flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden`}
      >
        <span aria-hidden="true" className="transition group-open:rotate-90">
          ▸
        </span>
        {copy.ipaDetails}
      </summary>
      <div className="mt-3">
        <IpaComparison words={words} copy={copy} />
      </div>
    </details>
  );
}

/**
 * The server's per-sound scores for a word, or null when it sent none or
 * they don't line up one-to-one with `phonemes`.
 */
function phonemeScoresFor(word: PronunciationWord) {
  const scores = word.phonemeScores;
  return scores?.length && scores.length === word.phonemes?.length
    ? scores
    : null;
}

/**
 * How a sound tile or word chip is marked. Only what needs work stands out:
 * "fix" for a sound scored in the needs-work band (`soundLevel()` is
 * "practice", below 50), "skipped" for a word that wasn't said (its scores
 * are all near 0 only because of that). Everything else stays plain.
 */
type TileMark = "fix" | "skipped";

/** Black, white and gray only: a sound to fix is an inverted white tile. */
const tileMarkClasses: Record<TileMark, string> = {
  fix: "border-white bg-white text-black",
  skipped: "border-dotted border-white/25 bg-black text-white/40",
};

const plainTileClasses = "border-white/10 bg-black text-white";

/** True when a 0-100 sound score is in the needs-work band. */
function needsWork(score: number | undefined) {
  return typeof score === "number" && soundLevel(score) === "practice";
}

/**
 * One box per word with a tile per expected sound. Sounds the server scored
 * in the needs-work band (`phonemeScores[i].score`) are inverted white tiles
 * with a dot above; skipped words get faint dotted tiles; every other sound
 * stays plain. No number is shown on a tile.
 */
export function IpaComparison({
  words,
  copy,
}: {
  words: PronunciationWord[];
  copy: PanelCopy;
}) {
  const hasFix = words.some(
    (word) =>
      word.status !== "skipped" &&
      phonemeScoresFor(word)?.some((entry) => needsWork(entry.score)),
  );
  const hasSkipped = words.some(
    (word) => word.status === "skipped" && word.phonemes?.length,
  );

  return (
    <div className="space-y-3">
      {hasFix ? <p className="text-sm text-white/50">{copy.ipaHint}</p> : null}
      <div className="flex flex-wrap gap-2">
        {words.map((word, index) => {
          const scores = phonemeScoresFor(word);
          const skipped = word.status === "skipped";

          return (
            <div
              key={`${word.word}-${index}`}
              className="min-w-16 border border-white/10 bg-black px-3 py-2"
            >
              <p className="text-xs text-white/50">{word.word}</p>
              <p className="sr-only">
                {copy.shouldBe}: {formatIpa(word.ipa, word.phonemes)}
              </p>
              <div aria-hidden="true" className="mt-1 flex flex-wrap gap-1 pt-2">
                {word.phonemes?.map((phoneme, phonemeIndex) => (
                  <SoundTile
                    key={phonemeIndex}
                    phoneme={phoneme}
                    mark={tileMark(skipped, scores?.[phonemeIndex]?.score)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {hasFix || hasSkipped ? (
        <SoundMarkLegend copy={copy} showFix={hasFix} showSkipped={hasSkipped} />
      ) : null}
    </div>
  );
}

/** Skipped for a skipped word, fix for a needs-work score, null for plain. */
function tileMark(skipped: boolean, score: number | undefined): TileMark | null {
  if (skipped) return "skipped";
  return needsWork(score) ? "fix" : null;
}

function SoundTile({
  phoneme,
  mark,
  small = false,
}: {
  phoneme: string;
  mark: TileMark | null;
  small?: boolean;
}) {
  return (
    <span
      className={`relative grid place-items-center border font-mono font-semibold ${
        small ? "h-5 min-w-5 px-1 text-xs" : "h-9 min-w-9 px-1.5 text-lg"
      } ${mark ? tileMarkClasses[mark] : plainTileClasses}`}
    >
      {mark === "fix" ? (
        <span
          className={`absolute left-1/2 -translate-x-1/2 rounded-full bg-white ${
            small ? "-top-1.5 size-1" : "-top-2 size-1.5"
          }`}
        />
      ) : null}
      {phoneme}
    </span>
  );
}

/** A small sample tile and label for each mark shown on the page. */
function SoundMarkLegend({
  copy,
  showFix,
  showSkipped,
}: {
  copy: PanelCopy;
  showFix: boolean;
  showSkipped: boolean;
}) {
  const marks = (["fix", "skipped"] as const).filter((mark) =>
    mark === "fix" ? showFix : showSkipped,
  );

  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-white/60">
      {marks.map((mark) => (
        <li key={mark} className="flex items-center gap-1.5">
          <span aria-hidden="true">
            <SoundTile phoneme="a" mark={mark} small />
          </span>
          {copy.soundMarks[mark]}
        </li>
      ))}
    </ul>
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

// The result headline. Children only see the verdict in the grade colour,
// never the score or grade letter.
export function Verdict({ text, color }: { text: string; color: string }) {
  return (
    <p className="text-2xl font-bold" style={{ color }}>
      {text}
    </p>
  );
}

/**
 * A word chip's mark, matching its sound tiles: skipped when skipped, fix
 * when any of its scored sounds needs work, otherwise plain. Older servers
 * send no per-sound scores, so their "practice" status marks the chip.
 */
function wordMark(word: PronunciationWord): TileMark | null {
  if (word.status === "skipped") return "skipped";
  const scores = phonemeScoresFor(word);
  if (scores) return scores.some((entry) => needsWork(entry.score)) ? "fix" : null;
  return word.status === "practice" ? "fix" : null;
}

function WordChip({
  word,
  copy,
  selected,
  onClick,
}: {
  word: PronunciationWord;
  copy: PanelCopy;
  selected: boolean;
  onClick: () => void;
}) {
  const mark = wordMark(word);
  // The style alone doesn't tell a screen reader anything, so name it. A
  // plain chip reads as the server's "great", or "okay" otherwise.
  const statusLabel =
    mark === "fix"
      ? copy.wordStatusLabels.practice
      : mark === "skipped"
        ? copy.wordStatusLabels.skipped
        : word.status === "great"
          ? copy.wordStatusLabels.great
          : copy.wordStatusLabels.ok;

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${word.word}: ${statusLabel}`}
      onClick={onClick}
      className={`min-h-11 border border-b-4 px-3 text-xl font-semibold transition hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
        mark ? tileMarkClasses[mark] : plainTileClasses
      } ${selected ? "ring-2 ring-white/70 ring-offset-2 ring-offset-black" : ""}`}
    >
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
  const expectedIpa = formatIpa(word.ipa, word.phonemes);

  return (
    <div className="grid gap-3 border border-white/10 bg-white/[0.02] p-3">
      <p className="text-xl font-semibold text-white">{word.word}</p>
      <div>
        <p className={labelClassName}>{copy.sayItLike}</p>
        <p className="mt-1 text-lg font-semibold text-white">{word.soundsLike}</p>
        {expectedIpa ? (
          <p className="font-mono text-sm text-white/50">{expectedIpa}</p>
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
      <p className="text-sm leading-6 text-white/70">{issue.message}</p>
      {issue.tip ? (
        <p className="border-l-2 border-white/30 pl-3 text-sm leading-6 text-white/70">
          <span className="font-semibold text-white">{copy.tip}: </span>
          {issue.tip}
        </p>
      ) : null}
    </li>
  );
}

// The AI coach's feedback, labelled so it's clear it comes from the AI.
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
