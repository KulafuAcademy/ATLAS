/**
 * Text, timings and shared types for the single-pair practice card
 * (SinglePairPractice).
 */

export type QuizTarget = "A" | "B";

export type AssessmentKind = "pronunciation" | "tongueTwister";

export type FeedbackType =
  | "listen"
  | "listening"
  | AssessmentKind
  | "tongueTwisterPlayback";
// "pending": work in progress (e.g. the AI check), shown with animated dots.
export type FeedbackTone = "neutral" | "pending" | "success" | "error";

export type CardFeedback = {
  pairId: string;
  type: FeedbackType;
  tone: FeedbackTone;
  text: string;
  language: "en" | "ja";
} | null;

export type CountdownState = {
  kind: AssessmentKind;
  phase: "prepare" | "answer";
  remaining: number;
} | null;

export const prepareSeconds = 3;
export const pronunciationAnswerSeconds = 3;
export const tongueTwisterAnswerSeconds = 10;
export const slowPlaybackRate = 0.75;

/**
 * Playback speeds for the speed toggle: `playbackRate` for recorded MP3s
 * (recorded at normal speed) and `rate` for the speech synthesis fallback.
 */
export function playbackSpeed(slow: boolean) {
  return {
    rate: slow ? 0.85 * slowPlaybackRate : 0.85,
    playbackRate: slow ? slowPlaybackRate : 1,
  };
}

export function answerSecondsFor(kind: AssessmentKind) {
  return kind === "pronunciation"
    ? pronunciationAnswerSeconds
    : tongueTwisterAnswerSeconds;
}

export type TrainerCopy = typeof trainerCopy.en;

export const trainerCopy = {
  en: {
    listenTitle: "Check the sounds",
    listenDescription: (wordA: string, wordB: string) =>
      `Start by listening to the difference between ${wordA} and ${wordB}`,
    listen: (word: string) => `Listen to ${word}`,
    listeningTitle: "Listening test",
    listeningDescription: "Play the audio and pick the correct option below.",
    playQuiz: "Play quiz",
    answer: (word: string) => `I hear ${word}`,
    pronunciationTitle: "Pronunciation test",
    pronunciationDescription: "Say the target word and let Atlas check it.",
    speak: (word: string) => `Say ${word}`,
    tongueTwisterTitle: "Tongue twister",
    tongueTwisterDescription:
      "Practice both sounds together inside one short sentence.",
    listenTongueTwister: "Listen to the sentence",
    saySentence: "Say the sentence",
    speechPlaybackUnsupported:
      "Speech playback is not supported in this browser.",
    speedLabel: "Playback speed",
    speedNormal: "Normal",
    speedSlow: "Slow (0.75x)",
    playing: (word: string) => `Playing: ${word}`,
    whichWord: "Which word did you hear?",
    correct: "Correct.",
    listeningIncorrect: (word: string) =>
      `Not quite. The answer was "${word}".`,
    getReady: "Get ready...",
    speakNow: "Speak now",
    stopSpeaking: "■ Stop, I'm done",
    secondsLeft: (seconds: number) => `${seconds}s`,
    sayAfterCountdown: (word: string) => `Say "${word}" after countdown ends.`,
    saySentenceAfterCountdown: "Say the whole sentence after countdown ends.",
    aiChecking: "Checking your pronunciation…",
    aiResult: (verdict: string) => `${verdict} · See the details below.`,
    aiFailed: "Couldn't check that one. See below and try again.",
    micUnavailable: "The microphone isn't available. See below.",
    allowMic: "Allow the microphone to start.",
    sayThis: "Say this",
    readThis: "Read this",
  },
  ja: {
    listenTitle: "音を確認",
    listenDescription: (wordA: string, wordB: string) =>
      `まずは${wordA}と${wordB}の違いを耳で確認します。`,
    listen: (word: string) => `${word}を聞く`,
    listeningTitle: "聞き取りテスト",
    listeningDescription: "音声を聞いて、下の正しい答えを選びましょう。",
    playQuiz: "クイズ再生",
    answer: (word: string) => `${word}だと思う`,
    pronunciationTitle: "発音テスト",
    pronunciationDescription:
      "ターゲットの単語を発音して、Atlasにチェックしてもらいましょう。",
    speak: (word: string) => `${word}を発音する`,

    tongueTwisterTitle: "Tongue Twister",
    tongueTwisterDescription:
      "学んだ2つの音を、ひとつの短い文の中で練習します。",
    listenTongueTwister: "文を聞く",
    saySentence: "文を発音する",
    speechPlaybackUnsupported: "このブラウザでは音声再生に対応していません。",
    speedLabel: "再生速度",
    speedNormal: "通常",
    speedSlow: "ゆっくり (0.75倍)",
    playing: (word: string) => `再生中: ${word}`,
    whichWord: "どちらの単語に聞こえましたか？",
    correct: "正解です。",
    listeningIncorrect: (word: string) =>
      `惜しいです。正解は「${word}」でした。`,
    getReady: "準備してください...",
    speakNow: "今話してください",
    stopSpeaking: "■ ストップ（言えたよ）",
    secondsLeft: (seconds: number) => `${seconds}秒`,
    sayAfterCountdown: (word: string) =>
      `カウントダウン後に「${word}」を発音してください。`,
    saySentenceAfterCountdown: "カウントダウン後に文全体を発音してください。",
    aiChecking: "発音をチェックしています…",
    aiResult: (verdict: string) => `${verdict}・くわしくは下を見てね。`,
    aiFailed: "チェックできませんでした。下を見て、もう一度ためしてね。",
    micUnavailable: "マイクが使えません。下を見てください。",
    allowMic: "マイクを許可すると始まります。",
    sayThis: "これを言おう",
    readThis: "これを読もう",
  },
};
