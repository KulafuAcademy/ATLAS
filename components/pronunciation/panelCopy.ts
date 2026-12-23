import type { Language } from "@/lib/i18n";
import type { AnalyzeSuccess, PronunciationWord, WordStatus } from "@/lib/pronunciation/api";
import { gradeLabel } from "@/lib/pronunciation/grades";

import type { PronunciationAssessmentState } from "./usePronunciationAssessment";
import type { ServerStatus } from "./useServerStatus";
import type { RecorderError } from "./useVoiceRecorder";

// Text, shared class names and small helpers for the pronunciation results
// (PronunciationPanel, WordAssessmentModal, ThemePreview).

export const panelCopy = {
  en: {
    title: "Results",
    attempts: (count: number) => (count === 1 ? "1 attempt" : `${count} attempts`),
    empty:
      "Press a “Say …” button. Your results and tips will show up here.",
    practicing: "Practicing",
    listening: "Listening…",
    listen: "Listen to me",
    checking: "Checking… this can take a few seconds.",
    everyCorrect: "Every sound was correct",
    perfect: "You did it!",
    score: (score: number) => `Score: ${Math.round(score)}`,
    target: (target: string) => `Target: “${target}”`,
    aiAssessment: "ATLAS Assessment",
    wordByWord: "Word by word",
    tapWord: "Tap a word to see how it should sound.",
    tapWordToHear: "Tap a word to hear it and see how it should sound.",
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
    checking: "チェック中… 数秒かかることがあります。",
    everyCorrect: "すべての音が正しく言えました",
    perfect: "やったー！",
    score: (score: number) => `スコア：${Math.round(score)}`,
    target: (target: string) => `目標：「${target}」`,
    aiAssessment: "ATLAS評価",
    wordByWord: "単語ごと",
    tapWord: "単語をタップすると、正しい音が見られます。",
    tapWordToHear: "単語をタップすると、正しい音が聞けて、見られます。",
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
