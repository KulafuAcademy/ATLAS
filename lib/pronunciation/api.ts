/**
 * Client for the pronunciation assessment server.
 * See docs/pronunciation-assessment.md for the full API contract.
 *
 * Requests go to this app's own /api/pronounce/* routes, which add the API
 * key and forward them to the real server (lib/pronunciation/proxy.ts). The
 * server address and key stay on the server and never reach the browser.
 * A wrong or missing key on the server side still comes back as HTTP 401.
 */

const pronunciationApiUrl = "/api/pronounce";

/**
 * The server accepts 10 MB, but Vercel functions reject request bodies over
 * 4.5 MB, so cap below that. Recordings are at most 15 s, far smaller.
 */
export const maxAudioBytes = 4 * 1024 * 1024;

const healthTimeoutMs = 8000;

/**
 * Decided by the server, never recomputed here:
 * - "perfect": no wrong, added, missing or skipped sound, whatever the score.
 * - "good": at least one mistake, score >= 65.
 * - "tryAgain": at least one mistake, score < 65.
 */
export type GradeKey = "perfect" | "good" | "tryAgain";

export type PronunciationGrade = {
  key: GradeKey;
  /** "Perfect!", "Good" or "Try again". */
  label: string;
  /** "かんぺき！", "いいね！" or "もう いちど！". */
  labelJa: string;
};

export type PhonemeTranscription = {
  /** IPA symbols, e.g. ["ɹ", "ɑ", "k"]. Join them to show IPA. */
  phonemes: string[];
  /** Kid-friendly spelling, e.g. "r-ah-k". */
  soundsLike: string;
  /** Not sent by the current server; derive IPA from `phonemes`. */
  ipa?: string;
};

export type PronunciationWord = {
  word: string;
  /** 0–100. */
  score: number;
  /** Expected IPA symbols for this word. */
  phonemes: string[];
  soundsLike: string;
  /** Not sent by the current server; derive IPA from `phonemes`. */
  ipa?: string;
  /**
   * One score per entry of `phonemes`, same order and length. Missing on
   * older servers or when the word couldn't be scored.
   */
  phonemeScores?: PhonemeScore[];
  /**
   * Vowels the child added after the word's last sound, e.g. the "u" in
   * "right" said as "right-u". Empty or missing when nothing was added.
   */
  extras?: PhonemeExtra[];
  /**
   * Child-facing judgement from the word's sound-by-sound alignment. A
   * "skipped" word is white; otherwise it colours the word chip only when
   * there are no `phonemeScores` (see `wordColors()` in results.tsx).
   */
  status?: WordStatus;
};

export type PhonemeScore = {
  phoneme: string;
  /** 0–100: how close the sound was to the target sound. */
  score: number;
  // The server may also send `heard`; it is deliberately not typed or shown.
};

export type PhonemeExtra = {
  /**
   * The added vowel in IPA, one of ɑ æ ɔ aʊ aɪ ɛ ɚ ɝ eɪ ɪ i oʊ ɔɪ ʊ u ʌ ə.
   * Never a consonant. Shown as received.
   */
  sound: string;
  /**
   * Position counted in sounds across the whole text, not within the word.
   * Not used: an extra always comes after its word's last sound.
   */
  before: number;
};

/**
 * - "great": every sound right, nothing extra.
 * - "practice": at least one sound wrong, missing or extra.
 * - "skipped": the word wasn't said at all.
 * - "ok": only sent by older servers.
 */
export type WordStatus = "great" | "ok" | "practice" | "skipped";

/** Something the learner did well, shown before anything to practise. */
export type PronunciationPraise = {
  word: string | null;
  message: string;
  messageJa: string;
};

/** One sound to practise, grouped across every word it happened in. */
export type PronunciationFocus = {
  /** The target sound, e.g. "r", "v", "ee". */
  sound: string | null;
  /** Distinct words it happened in. */
  words: string[];
  /** Indexes into `words[]` of every occurrence. */
  wordIndexes: number[];
  count: number;
  message: string;
  messageJa: string;
  tip: string;
  tipJa: string;
};

export type PronunciationIssue = {
  /** Matches one of the `words[].word` values. */
  word: string;
  message: string;
  tip: string | null;
};

export type AnalyzeSuccess = {
  ok: true;
  /** 0–100. */
  score: number;
  /**
   * The app picks the colour (`gradeColor()` in grades.ts).
   * Read it with `gradeKeyOf()` / `gradeLabel()`, which return null for a
   * grade without a known key.
   */
  grade: PronunciationGrade;
  /** Don't use to decide "perfect": use `grade.key === "perfect"`. */
  allWordsCorrect: boolean;
  expected: PhonemeTranscription;
  heard: PhonemeTranscription;
  words: PronunciationWord[];
  /** One entry per wrong sound. Not shown to children when `focus` is sent. */
  issues: PronunciationIssue[];
  /** Missing on older servers. */
  praise?: PronunciationPraise;
  /**
   * At most one sound to practise: empty when `grade.key` is "perfect",
   * exactly one item otherwise. Missing on older servers, which fall back
   * to `issues`.
   */
  focus?: PronunciationFocus[];
  /** Further practice items left out of `focus`. */
  moreCount?: number;
  /**
   * Built by the server from ready-made sentences, in English, and always
   * sent with a scored result. Praise only (no tip) when `grade.key` is
   * "perfect". The box is hidden if there is no text.
   */
  feedback: string | null;
  /**
   * Japanese version of `feedback`. Not sent by the current server, so
   * Japanese mode shows `feedback`.
   */
  feedbackJa?: string | null;
};

/** Returned with HTTP 200 when the audio couldn't be scored. */
export type AnalyzeRejected = {
  ok: false;
  /** Also "cannot_score": the text has a word the server can't score yet. */
  error: "too_short_or_quiet" | (string & {});
  message: string;
};

export type AnalyzeResponse = AnalyzeSuccess | AnalyzeRejected;

/**
 * An HTTP error from the server (400, 401, 413, 415, ...), or `status: 0`
 * when the server couldn't be reached at all.
 */
export class PronunciationApiError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "PronunciationApiError";
    this.status = status;
    this.detail = detail;
  }
}

async function readJson(response: Response) {
  try {
    return (await response.json()) as Record<string, unknown> | null;
  } catch {
    // An HTML error page or an empty body.
    return null;
  }
}

/** GET /health. Resolves to false on any failure instead of throwing. */
export async function checkHealth(signal?: AbortSignal) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), healthTimeoutMs);
  const abort = () => controller.abort();

  signal?.addEventListener("abort", abort);

  try {
    // This only checks the server is up, not that the key works.
    const response = await fetch(`${pronunciationApiUrl}/health`, {
      cache: "no-store",
      signal: controller.signal,
    });
    const body = await readJson(response);

    return response.ok && body?.ok === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", abort);
  }
}

/**
 * POST /analyze. Sends the MediaRecorder blob as-is; the server decodes it
 * with ffmpeg. Throws PronunciationApiError for HTTP and network errors.
 */
export async function analyzePronunciation({
  audio,
  fileName,
  text,
  soundFocus,
  pronunciations,
  signal,
}: {
  audio: Blob;
  /** Extension must match the blob type: recording.webm / .mp4 / .ogg. */
  fileName: string;
  /** The word or sentence the learner was asked to say. */
  text: string;
  /** The sound being practiced, e.g. "R vs L". */
  soundFocus: string;
  /** Word -> IPA for words in `text` (see getPronunciations). */
  pronunciations: Record<string, string>;
  signal?: AbortSignal;
}): Promise<AnalyzeResponse> {
  if (audio.size > maxAudioBytes) {
    throw new PronunciationApiError(413, "The recording is larger than 4 MB.");
  }

  const form = new FormData();
  form.append("audio", audio, fileName);
  form.append("text", text);
  form.append("soundFocus", soundFocus);
  if (Object.keys(pronunciations).length > 0) {
    form.append("pronunciations", JSON.stringify(pronunciations));
  }

  let response: Response;
  try {
    // No Content-Type: the browser adds it with the multipart boundary.
    response = await fetch(`${pronunciationApiUrl}/analyze`, {
      method: "POST",
      body: form,
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new PronunciationApiError(0, "Could not reach the pronunciation server.");
  }

  // The proxy answers 503 when it can't reach the real server.
  if (response.status === 503) {
    throw new PronunciationApiError(0, "Could not reach the pronunciation server.");
  }

  const body = await readJson(response);

  if (!response.ok) {
    throw new PronunciationApiError(
      response.status,
      typeof body?.detail === "string" ? body.detail : response.statusText,
    );
  }

  if (!body || typeof body.ok !== "boolean") {
    throw new PronunciationApiError(502, "The server sent an unexpected response.");
  }

  return body as AnalyzeResponse;
}
