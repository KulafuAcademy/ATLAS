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
} from "@/lib/pronunciation/api";
import {
  celebrationFor,
  gradeColor,
  gradeKeyOf,
  gradeLabel,
  practiceColor,
  scoreToColor,
  wordStatusColor,
} from "@/lib/pronunciation/grades";

import { Celebration } from "./Celebration";
import { HoppingWord } from "./HoppingWord";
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
    perfect: "You did it!",
    score: (score: number) => `Score: ${Math.round(score)}`,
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
    ipaHint: "Each box is one sound. The greener it is, the clearer you said it.",
    soundScale: { low: "Needs work", high: "Clear" },
    addedSound: "Added sound",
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
    perfect: "やったー！",
    score: (score: number) => `スコア：${Math.round(score)}`,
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
    ipaHint: "1つの箱が1つの音です。緑に近いほど、はっきり言えています。",
    soundScale: { low: "れんしゅうしよう", high: "はっきり" },
    addedSound: "よけいな音",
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
  "inline-flex h-11 items-center justify-center gap-2 border border-accent bg-accent px-4 text-sm font-semibold text-on-accent transition hover:bg-black hover:text-white focus:outline-none disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/10 disabled:text-white/25 disabled:hover:bg-white/10 disabled:hover:text-white/25";

export const secondaryButtonClassName =
  "inline-flex h-11 items-center justify-center gap-2 border border-white/10 bg-black px-4 text-sm font-semibold text-white transition hover:border-white/35 focus:outline-none disabled:cursor-not-allowed disabled:text-white/30 disabled:hover:border-white/10";

export const labelClassName =
  "text-xs font-semibold uppercase tracking-[0.2em] text-white/70";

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
  preRolling = false,
}: {
  assessment: PronunciationAssessmentState;
  /** Re-runs the same check (same word or sentence). */
  onTryAgain: () => void;
  tryAgainDisabled?: boolean;
  /**
   * True while recording has started but the countdown hasn't said "speak
   * now" yet (the pre-roll), so "Listening" waits for the cue.
   */
  preRolling?: boolean;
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
          <p className="text-xs text-white/75">{copy.attempts(assessment.attempts)}</p>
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
        <p className="border border-white/10 bg-black px-4 py-6 text-center text-sm leading-6 text-white/75">
          {copy.empty}
        </p>
      )}

      {recorder.isRecording && !preRolling ? (
        <ListeningIndicator label={copy.listening} />
      ) : null}

      {isChecking ? (
        <CheckingIndicator label={copy.checking} word={target} />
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
          ? "border-white/20 text-white/90"
          : "border-white/10 text-white/75"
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
      className="flex items-center gap-2 border border-white/10 bg-black px-4 py-3 text-sm text-white/80"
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
        <SpeakerIcon className="h-4 w-4 shrink-0 text-white/75" />
        {playing ? copy.stopListening : copy.listen}
      </button>
    </>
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
        <p className="text-sm text-white/75">{copy.tapWord}</p>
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
 * The learner-facing grade text: the server's label in the page language,
 * or the score when the grade is unknown (e.g. an old lettered grade).
 */
export function gradeText(
  result: Pick<AnalyzeSuccess, "grade" | "score">,
  copy: PanelCopy,
  language: Language,
) {
  return gradeLabel(result.grade, language) ?? copy.score(result.score);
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

type TileColors = { text: string; border: string; background: string };

/**
 * A skipped word's tiles are drawn white like its word chip: its scores are
 * all near 0 only because it wasn't said, so a yellow scale would mislead.
 */
const skippedTileColors: TileColors = {
  text: wordStatusColor("skipped"),
  border: wordStatusColor("skipped"),
  background: "var(--theme-background)",
};

/**
 * One box per word with a tile per expected sound. Each tile is coloured
 * from the server's `phonemeScores[i].score` (`scoreToColor()`); skipped
 * words are white, and words without scores keep the neutral tiles. No
 * number is shown on a tile.
 */
export function IpaComparison({
  words,
  copy,
}: {
  words: PronunciationWord[];
  copy: PanelCopy;
}) {
  const hasScores = words.some(
    (word) => word.status !== "skipped" && phonemeScoresFor(word),
  );
  const legendExtra = words.flatMap(extrasFor)[0]?.sound;

  return (
    <div className="space-y-3">
      {hasScores ? <p className="text-sm text-white/75">{copy.ipaHint}</p> : null}
      <div className="flex flex-wrap gap-2">
        {words.map((word, index) => {
          const scores = phonemeScoresFor(word);
          const skipped = word.status === "skipped";
          const extras = extrasFor(word);

          return (
            <div
              key={`${word.word}-${index}`}
              className="min-w-16 border border-white/10 bg-black px-3 py-2"
            >
              <p className="text-xs text-white/75">{word.word}</p>
              <p className="sr-only">
                {copy.shouldBe}: {formatIpa(word.ipa, word.phonemes)}
                {extras.length
                  ? `. ${copy.addedSound}: ${extras.map((extra) => extra.sound).join(", ")}`
                  : null}
              </p>
              <div aria-hidden="true" className="mt-1 flex flex-wrap gap-1">
                {word.phonemes?.map((phoneme, phonemeIndex) => {
                  const score = scores?.[phonemeIndex]?.score;

                  return (
                    <span
                      key={phonemeIndex}
                      className="flex flex-col items-center gap-0.5"
                    >
                      <SoundTile
                        phoneme={phoneme}
                        colors={tileColors(skipped, score)}
                      />
                      {/* TEMPORARY: per-sound score for checking the server. */}
                      {showSoundScores && typeof score === "number" ? (
                        <span className="font-mono text-[0.625rem] leading-none text-white/75">
                          {Math.round(score)}
                        </span>
                      ) : null}
                    </span>
                  );
                })}
                {extras.map((extra, extraIndex) => (
                  <AddedSoundTile key={`extra-${extraIndex}`} sound={extra.sound} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {hasScores || legendExtra ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {hasScores ? <SoundScaleLegend copy={copy} /> : null}
          {legendExtra ? (
            <div className="flex items-center gap-2 text-xs text-white/75">
              <span aria-hidden="true">
                <AddedSoundTile sound={legendExtra} small />
              </span>
              <span>{copy.addedSound}</span>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The sounds the server says the child added to a word. The server only
 * adds them at the end of a word, so they are always drawn after its last
 * sound; `before` is ignored because it counts sounds across the whole
 * text, not within the word. Skipped words never show any.
 */
function extrasFor(word: PronunciationWord) {
  if (word.status === "skipped" || !word.extras?.length) return [];
  return word.extras.filter(
    (extra) => typeof extra?.sound === "string" && extra.sound.length > 0,
  );
}

/**
 * A sound the child added: a gray dashed "+ʊ" chip. No colour, so it can't
 * be read as a score on the yellow-to-green scale.
 */
function AddedSoundTile({ sound, small = false }: { sound: string; small?: boolean }) {
  return (
    <span
      className={`grid place-items-center border border-dashed border-white/50 bg-black font-mono font-semibold text-white/75 ${
        small ? "h-5 min-w-5 px-1 text-xs" : "h-9 min-w-9 px-1.5 text-lg"
      }`}
    >
      +{sound}
    </span>
  );
}

/**
 * TEMPORARY: shows each sound's 0–100 score under its tile while the
 * server's phoneme scoring is being checked. Set to false (or delete it and
 * its use above) to go back to colour only.
 */
const showSoundScores = false;

/** White for a skipped word, the score colour otherwise, null for neutral. */
function tileColors(skipped: boolean, score: number | undefined) {
  if (skipped) return skippedTileColors;
  return typeof score === "number" ? scoreToColor(score) : null;
}

function SoundTile({
  phoneme,
  colors,
}: {
  phoneme: string;
  colors: TileColors | null;
}) {

  return (
    <span
      className={`grid h-9 min-w-9 place-items-center border px-1.5 font-mono text-lg font-semibold ${
        colors ? "" : "border-white/10 bg-black text-white"
      }`}
      style={
        colors
          ? {
              color: colors.text,
              borderColor: colors.border,
              backgroundColor: colors.background,
            }
          : undefined
      }
    >
      {phoneme}
    </span>
  );
}

/** The tiles' continuous colour scale: yellow ("Needs work") to green ("Clear"). */
function SoundScaleLegend({ copy }: { copy: PanelCopy }) {
  return (
    <div className="flex items-center gap-2 text-xs text-white/75">
      <span>{copy.soundScale.low}</span>
      <span
        aria-hidden="true"
        className="h-2 w-24 rounded-full"
        style={{
          background: `linear-gradient(to right, ${scoreToColor(0).border}, ${scoreToColor(50).border}, ${scoreToColor(100).border})`,
        }}
      />
      <span>{copy.soundScale.high}</span>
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
  onClick,
}: {
  word: PronunciationWord;
  copy: PanelCopy;
  selected: boolean;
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
      onClick={onClick}
      className={`min-h-11 border border-b-4 px-3 text-xl font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
        selected ? "bg-white/[0.09]" : "bg-black hover:bg-white/[0.04]"
      }`}
      style={{ color: colors.text, borderColor: colors.border }}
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
