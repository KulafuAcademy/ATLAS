"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { useLanguage } from "@/components/language/LanguageProvider";
import { LevelMeter } from "@/components/pronunciation/LevelMeter";
import { gradeText, panelCopy } from "@/components/pronunciation/panelCopy";
import { PronunciationPanel } from "@/components/pronunciation/PronunciationPanel";
import {
  usePronunciationAssessment,
  type AssessmentOutcome,
} from "@/components/pronunciation/usePronunciationAssessment";
import { micHintDelayMs } from "@/components/pronunciation/useVoiceRecorder";
import { GlossedSentence } from "@/components/words/GlossedSentence";
import { twisterGlossary } from "@/data/words/twisterGlossary";
import { gradeKeyOf } from "@/lib/pronunciation/grades";
import { getPronunciations } from "@/lib/pronunciations";
import type { MinimalPair } from "@/types/training";

import { audioUrl } from "./audio";
import {
  playCorrectSound,
  playIncorrectSound,
  playResultSound,
} from "./feedbackSounds";
import {
  answerSecondsFor,
  trainerCopy,
  type AssessmentKind,
  type CardFeedback,
  type FeedbackTone,
  type FeedbackType,
  type QuizTarget,
} from "./pairPractice/copy";
import {
  ActionButton,
  CountdownDisplay,
  FeedbackMessage,
  focusDimClassName,
  scrollBehavior,
  SpeedToggle,
  TestGroup,
  WordLabel,
} from "./pairPractice/parts";
import { getTongueTwister } from "./pairPractice/tongueTwister";
import { useAnswerCountdown } from "./pairPractice/useAnswerCountdown";
import { usePairAudio } from "./pairPractice/usePairAudio";
import {
  twisterWordClips,
  useWordByWordAudio,
} from "./pairPractice/useWordByWordAudio";
import { stopPronunciationCheckEvent } from "./pronunciationCheckEvent";
import { SpokenText } from "./SpokenText";
import { useSpokenWord, useTwisterTimings } from "./useSpokenWord";

// Random selection happens only in response to the user's quiz-start action.
function pickQuizTarget(): QuizTarget {
  return Math.random() > 0.5 ? "A" : "B";
}

/**
 * One word pair on the per-pair test page, with four practice steps, each
 * in its own box:
 *   1. Listen: hear each word (recorded MP3 if available, else speech
 *      synthesis).
 *   2. Listening test: hear a random word, pick A or B.
 *   3. Pronunciation test: say one word after a countdown.
 *   4. Tongue twister: say a whole sentence after a countdown.
 *
 * Steps 3 and 4 record the learner during the answer window and score the
 * clip with the pronunciation server; the full result shows in a
 * PronunciationPanel right under the step that ran the check.
 * See docs/pronunciation-assessment.md.
 *
 * Only one mic session runs at a time. Steps 3 and 4 share the countdown,
 * and `isBusy` disables their buttons while either is active.
 */
export function SinglePairPractice({ pair }: { pair: MinimalPair }) {
  const { language, text } = useLanguage();
  const copy = trainerCopy[language];

  const [quizTarget, setQuizTarget] = useState<QuizTarget | null>(null);
  const [cardFeedback, setCardFeedback] = useState<CardFeedback>(null);
  // Separate speed settings: words (steps 1-2) and the tongue twister (step 4).
  const [wordSlow, setWordSlow] = useState(false);
  const [twisterSlow, setTwisterSlow] = useState(false);
  const tongueTwister = getTongueTwister(pair);
  const twisterAudioPath = audioUrl.twister(pair, tongueTwister.text);
  const twisterTimings = useTwisterTimings(twisterAudioPath, tongueTwister.text);
  const spoken = useSpokenWord();
  const assessment = usePronunciationAssessment();
  const answerCountdown = useAnswerCountdown();
  const { countdown } = answerCountdown;
  const aiResultsRef = useRef<HTMLDivElement | null>(null);
  const focusTargetRef = useRef<HTMLDivElement | null>(null);
  // The "Playing: …" message, so it can go once its clip ends.
  const playingFeedbackRef = useRef<CardFeedback>(null);

  function showFeedback(
    type: FeedbackType,
    tone: FeedbackTone,
    textValue: string,
  ) {
    const feedback = {
      pairId: pair.id,
      type,
      tone,
      text: textValue,
      language,
    };
    setCardFeedback(feedback);
    return feedback;
  }

  function getFeedback(type: FeedbackType) {
    if (
      cardFeedback?.pairId !== pair.id ||
      cardFeedback.type !== type ||
      cardFeedback.language !== language
    ) {
      return null;
    }

    return cardFeedback;
  }

  const audio = usePairAudio({
    onPlaying: (type, played) => {
      playingFeedbackRef.current = showFeedback(
        type,
        "neutral",
        copy.playing(played),
      );
    },
    // Leaves any message that replaced it, such as an error, in place.
    onEnded: () => {
      const playing = playingFeedbackRef.current;
      playingFeedbackRef.current = null;
      setCardFeedback((current) => (current === playing ? null : current));
    },
    onUnsupported: (type) => {
      playIncorrectSound();
      showFeedback(type, "error", copy.speechPlaybackUnsupported);
    },
  });

  // Bring a freshly loaded AI result into view.
  useEffect(() => {
    if (!assessment.result) return;

    aiResultsRef.current?.scrollIntoView({
      behavior: scrollBehavior(),
      block: "start",
    });
  }, [assessment.result]);

  // Another check starting cancels a pending "get ready" countdown or a wait
  // for the mic. The recording may already be running (pre-roll), so stop the
  // mic too. A countdown already in its answer phase keeps going.
  const onOtherCheckStarted = useEffectEvent(() => {
    if (answerCountdown.isPending()) {
      answerCountdown.clear();
      assessment.cancel();
    }
  });

  const { clear: clearCountdown } = answerCountdown;

  useEffect(() => {
    const handleStop = () => onOtherCheckStarted();
    window.addEventListener(stopPronunciationCheckEvent, handleStop);

    // The recorder and the request clean themselves up on unmount.
    return () => {
      window.removeEventListener(stopPronunciationCheckEvent, handleStop);
      clearCountdown();
    };
  }, [clearCountdown]);

  const isRecording = assessment.recorder.status !== "idle";

  // The answer countdown ends as soon as the recording stops or fails.
  useEffect(() => {
    if (countdown?.phase === "answer" && !isRecording) {
      const timer = window.setTimeout(clearCountdown, 0);
      return () => window.clearTimeout(timer);
    }
  }, [countdown, isRecording, clearCountdown]);

  function startQuiz() {
    if (audio.busy) return;

    const target = pickQuizTarget();
    const word = target === "A" ? pair.wordA : pair.wordB;

    setQuizTarget(target);
    showFeedback("listening", "neutral", copy.whichWord);
    void audio.speak(word, "listening", {
      audioPath: audioUrl.pairWord(pair, word),
      notify: false,
      slow: wordSlow,
    });
  }

  // The "I hear …" buttons stay disabled until "Play quiz" sets a quiz, and
  // again after each answer.
  const quizReady = quizTarget !== null;

  function answerQuiz(answer: QuizTarget) {
    if (!quizTarget) return;

    if (answer === quizTarget) {
      playCorrectSound();
      showFeedback("listening", "success", copy.correct);
    } else {
      playIncorrectSound();
      const correctWord = quizTarget === "A" ? pair.wordA : pair.wordB;
      showFeedback("listening", "error", copy.listeningIncorrect(correctWord));
    }

    setQuizTarget(null);
  }

  const isBusy =
    countdown !== null || answerCountdown.awaitingMic || assessment.isBusy;

  // Steps 3 and 4: ask for the mic on the tap (iOS Safari needs that), start
  // the countdown only once the mic is ready, start recording
  // recordingPreRollMs before the answer window, then send the clip when the
  // countdown ends. Waiting for the mic first means a slow answer to the
  // permission prompt can't eat into the answer window.
  function startAssessment(kind: AssessmentKind, target: string) {
    // Recording while a clip plays would pick up the clip.
    if (audio.busy) return;

    window.speechSynthesis?.cancel();
    window.dispatchEvent(new Event(stopPronunciationCheckEvent));

    const instruction =
      kind === "pronunciation"
        ? copy.sayAfterCountdown(target)
        : copy.saySentenceAfterCountdown;
    showFeedback(kind, "neutral", instruction);

    const pronunciations = getPronunciations(
      target,
      pair,
      kind === "pronunciation" ? "word" : "tongueTwister",
    );

    // The hint shows only if the mic takes a while (the permission prompt is
    // probably open), so it doesn't flash when access was already granted.
    const attempt = answerCountdown.waitForMic(micHintDelayMs, () =>
      showFeedback(kind, "neutral", copy.allowMic),
    );

    void assessment
      .prepare(target, pair.soundFocus, pronunciations)
      .then((ready) => {
        if (!answerCountdown.isCurrent(attempt)) return;

        answerCountdown.stopWaitingForMic();

        if (!ready) {
          playIncorrectSound();
          showFeedback(kind, "error", copy.micUnavailable);
          return;
        }

        showFeedback(kind, "neutral", instruction);
        answerCountdown.start(
          kind,
          answerSecondsFor(kind),
          // Normally already recording since the pre-roll; a no-op then.
          () => assessment.startRecording(),
          () => {
            showFeedback(kind, "pending", copy.aiChecking);
            assessment.finish((outcome) => handleOutcome(kind, outcome));
          },
          () => assessment.startRecording(),
        );
      });
  }

  function handleOutcome(kind: AssessmentKind, outcome: AssessmentOutcome) {
    if (outcome.kind === "failed") {
      playIncorrectSound();
      showFeedback(kind, "error", copy.aiFailed);
      return;
    }

    const key = gradeKeyOf(outcome.result.grade);
    const passed = key === "perfect" || key === "good";
    // An unknown (old lettered) grade shows the score instead of a label.
    const verdict = gradeText(outcome.result, panelCopy[language], language);

    playResultSound(outcome.result);
    // Not passing is "neutral", not "error": no ❌ for a child who tried.
    showFeedback(kind, passed ? "success" : "neutral", copy.aiResult(verdict));
  }

  const kindOfTarget = (target: string): AssessmentKind =>
    target === tongueTwister.text ? "tongueTwister" : "pronunciation";

  // While a check counts down or records, everything except that step is
  // dimmed and the text to read is highlighted.
  const focusKind: AssessmentKind | null = countdown
    ? countdown.kind
    : isRecording && assessment.target !== null
      ? kindOfTarget(assessment.target)
      : null;
  const dimmedUnless = (kind: AssessmentKind | "none") =>
    focusKind !== null && focusKind !== kind;

  // Each attempt (tap or Try again) starts from no focus, so this runs once
  // per attempt, after the "Say this" card or highlighted sentence renders.
  useEffect(() => {
    if (!focusKind) return;

    focusTargetRef.current?.scrollIntoView({
      behavior: scrollBehavior(),
      block: "center",
    });
  }, [focusKind]);

  const resultsKind =
    assessment.target === null ? null : kindOfTarget(assessment.target);
  // The result's "Word by word" chips play their word: in step 3 the pair
  // word's clip at the word speed (step 1), in step 4 each word's own clip
  // at the twister speed, once the twister's words are recorded.
  const resultWords = assessment.result?.words.map(({ word }) => word) ?? [];
  const checkedWord = assessment.target;
  const wordByWordAudio = useWordByWordAudio(
    resultsKind === "pronunciation" && checkedWord
      ? resultWords.map(() => ({
          audioPath: audioUrl.pairWord(pair, checkedWord),
          word: checkedWord,
        }))
      : resultsKind === "tongueTwister"
        ? twisterWordClips(pair, tongueTwister.text, resultWords)
        : null,
    resultsKind === "tongueTwister" ? twisterSlow : wordSlow,
  );
  // The recording's own mic stream drives the step's level meter.
  const recordingStream = assessment.recorder.stream;
  const showMeterFor = (kind: AssessmentKind) =>
    recordingStream !== null &&
    countdown?.kind === kind &&
    countdown.phase === "answer";

  const assessmentIpa =
    assessment.target === pair.wordA
      ? pair.ipaA
      : assessment.target === pair.wordB
        ? pair.ipaB
        : undefined;
  const playbackFeedback = getFeedback("tongueTwisterPlayback");
  const answerFeedback = getFeedback("tongueTwister");

  const resultsPanel = (
    <div
      ref={aiResultsRef}
      className={`scroll-mt-28 ${focusDimClassName(focusKind !== null)}`}
    >
      <PronunciationPanel
        assessment={assessment}
        tryAgainDisabled={isBusy || audio.busy}
        preRolling={countdown?.phase === "prepare"}
        wordAudio={wordByWordAudio ?? undefined}
        onTryAgain={() => {
          const target = assessment.target;
          if (!target) return;

          startAssessment(kindOfTarget(target), target);
        }}
      />
    </div>
  );

  return (
    <div className="space-y-4">
      <section
        className={`border border-white/10 bg-white/[0.02] p-5 ${focusDimClassName(
          dimmedUnless("none"),
        )}`}
      >
        <div className="space-y-5">
          <p className="text-xs uppercase tracking-[0.24em] text-white/70">
            {pair.soundFocus}
          </p>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <WordLabel word={pair.wordA} ipa={pair.ipaA} />
            <span className="text-sm text-white/70">vs</span>
            <WordLabel word={pair.wordB} ipa={pair.ipaB} />
          </div>
        </div>
      </section>

      {/* Step 1: the word speed toggle is its top row. */}
      <TestGroup
        step="1"
        title={copy.listenTitle}
        description={copy.listenDescription(pair.wordA, pair.wordB)}
        actionsClassName="grid gap-3 sm:grid-cols-2"
        feedback={getFeedback("listen")}
        dimmed={dimmedUnless("none")}
        header={
          <SpeedToggle
            copy={copy}
            slow={wordSlow}
            onToggle={() => setWordSlow((value) => !value)}
          />
        }
      >
        {[pair.wordA, pair.wordB].map((word) => (
          <ActionButton
            key={word}
            playing={audio.isPlaying("listen", word)}
            locked={audio.busy && !audio.isPlaying("listen", word)}
            onClick={() =>
              void audio.speak(word, "listen", {
                audioPath: audioUrl.pairWord(pair, word),
                slow: wordSlow,
              })
            }
          >
            {copy.listen(word)}
          </ActionButton>
        ))}
      </TestGroup>

      <TestGroup
        step="2"
        title={copy.listeningTitle}
        description={copy.listeningDescription}
        actionsClassName="grid gap-3"
        feedback={getFeedback("listening")}
        dimmed={dimmedUnless("none")}
      >
        <ActionButton
          intent="primary"
          playing={quizTarget !== null && audio.isPlaying("listening", quizTarget === "A" ? pair.wordA : pair.wordB)}
          locked={audio.busy}
          onClick={startQuiz}
        >
          {copy.playQuiz}
        </ActionButton>
        <div className="grid gap-3 sm:grid-cols-2">
          <ActionButton disabled={!quizReady} onClick={() => answerQuiz("A")}>
            {copy.answer(pair.wordA)}
          </ActionButton>
          <ActionButton disabled={!quizReady} onClick={() => answerQuiz("B")}>
            {copy.answer(pair.wordB)}
          </ActionButton>
        </div>
      </TestGroup>

      <TestGroup
        step="3"
        title={copy.pronunciationTitle}
        description={copy.pronunciationDescription}
        actionsClassName="grid gap-3 sm:grid-cols-2"
        feedback={getFeedback("pronunciation")}
        dimmed={dimmedUnless("pronunciation")}
      >
        {[pair.wordA, pair.wordB].map((word) => (
          <ActionButton
            key={word}
            intent="primary"
            disabled={isBusy}
            locked={audio.busy}
            onClick={() => startAssessment("pronunciation", word)}
          >
            {copy.speak(word)}
          </ActionButton>
        ))}
        {focusKind === "pronunciation" && assessment.target ? (
          <div
            ref={focusTargetRef}
            className="col-span-full border border-white bg-white/[0.06] px-4 py-5 text-center"
          >
            <p className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/75">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-white motion-safe:animate-pulse"
              />
              {copy.sayThis}
            </p>
            <p className="mt-2 text-5xl font-semibold text-white md:text-6xl">
              {assessment.target}
            </p>
            {assessmentIpa ? (
              <p className="mt-2 text-xl text-white/75 md:text-2xl">
                {assessmentIpa}
              </p>
            ) : null}
          </div>
        ) : null}
        <CountdownDisplay
          copy={copy}
          countdown={countdown}
          kind="pronunciation"
        />
        {recordingStream && showMeterFor("pronunciation") ? (
          <LevelMeter stream={recordingStream} className="col-span-full" />
        ) : null}
      </TestGroup>
      {resultsKind === "pronunciation" ? resultsPanel : null}

      <TestGroup
        step="4"
        title={copy.tongueTwisterTitle}
        description={copy.tongueTwisterDescription}
        actionsClassName="grid gap-3"
        feedback={null}
        dimmed={dimmedUnless("tongueTwister")}
        header={
          <SpeedToggle
            copy={copy}
            slow={twisterSlow}
            onToggle={() => setTwisterSlow((value) => !value)}
          />
        }
      >
        <div
          ref={focusKind === "tongueTwister" ? focusTargetRef : undefined}
          className={`border px-4 transition-colors ${
            focusKind === "tongueTwister"
              ? "border-white bg-white/[0.06] py-5 text-center"
              : "border-white/10 bg-black py-3"
          }`}
        >
          {focusKind === "tongueTwister" ? (
            <p className="mb-2 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/75">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-white motion-safe:animate-pulse"
              />
              {copy.readThis}
            </p>
          ) : null}
          <p
            className={`font-semibold text-white ${
              focusKind === "tongueTwister"
                ? "text-3xl leading-tight md:text-4xl"
                : "text-lg leading-8"
            }`}
          >
            {/* Plain text while the learner reads it out, so popovers don't get in the way. */}
            {focusKind === "tongueTwister" ? (
              <SpokenText
                text={tongueTwister.text}
                activeWord={spoken.activeWord(twisterAudioPath)}
              />
            ) : (
              <GlossedSentence
                sentence={tongueTwister.text}
                glossary={twisterGlossary[pair.id] ?? {}}
                activeWord={spoken.activeWord(twisterAudioPath)}
              />
            )}
          </p>
          {/* Hidden while the learner reads it out, so the sentence has room. */}
          {focusKind === "tongueTwister" ? null : (
            <p className="mt-2 text-sm leading-6 text-white/75">
              {text(tongueTwister.note)}
            </p>
          )}
        </div>
        <ActionButton
          disabled={isBusy}
          playing={audio.isPlaying("tongueTwisterPlayback", tongueTwister.text)}
          locked={
            audio.busy &&
            !audio.isPlaying("tongueTwisterPlayback", tongueTwister.text)
          }
          onClick={() =>
            void audio.speak(tongueTwister.text, "tongueTwisterPlayback", {
              audioPath: twisterAudioPath,
              slow: twisterSlow,
              onStart: spoken.follow(twisterAudioPath, twisterTimings),
            })
          }
        >
          {copy.listenTongueTwister}
        </ActionButton>
        {playbackFeedback ? (
          <FeedbackMessage feedback={playbackFeedback} />
        ) : null}
        <ActionButton
          intent="primary"
          disabled={isBusy}
          locked={audio.busy}
          onClick={() => startAssessment("tongueTwister", tongueTwister.text)}
        >
          {copy.saySentence}
        </ActionButton>
        <CountdownDisplay
          copy={copy}
          countdown={countdown}
          kind="tongueTwister"
        />
        {recordingStream && showMeterFor("tongueTwister") ? (
          <LevelMeter stream={recordingStream} />
        ) : null}
        {countdown?.kind === "tongueTwister" && countdown.phase === "answer" ? (
          <ActionButton intent="secondary" onClick={answerCountdown.endEarly}>
            {copy.stopSpeaking}
          </ActionButton>
        ) : null}
        {answerFeedback ? <FeedbackMessage feedback={answerFeedback} /> : null}
      </TestGroup>
      {resultsKind === "tongueTwister" ? resultsPanel : null}
    </div>
  );
}
