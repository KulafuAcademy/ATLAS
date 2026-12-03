// Short synthesized tones for answer feedback, built with the Web Audio API
// so no audio files are needed.

import type { AnalyzeSuccess } from "@/lib/pronunciationApi";
import { celebrationFor } from "@/lib/pronunciationGrades";

export function playCorrectSound() {
  const audioContext = createAudioContext();

  if (!audioContext) {
    return;
  }

  playTone(audioContext, 660, 0, 0.12, "sine");
  playTone(audioContext, 880, 0.13, 0.16, "sine");
}

// Perfect result: a soft pop as the confetti leaves, four rising notes, then a
// bright chord with a short twinkle as the star lands (see Celebration.tsx).
// Uses the shared context, which the countdown already started from the tap.
export function playPerfectSound() {
  const audioContext = getCountdownAudioContext();

  if (!audioContext) {
    return;
  }

  playTone(audioContext, 320, 0, 0.12, "sine", 0.2, 90);
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) =>
    playTone(audioContext, frequency, 0.06 + index * 0.09, 0.22, "triangle"),
  );
  [1046.5, 1318.5, 1568].forEach((frequency) =>
    playTone(audioContext, frequency, 0.44, 0.85, "sine", 0.09),
  );
  [2093, 2637, 3136].forEach((frequency, index) =>
    playTone(audioContext, frequency, 0.56 + index * 0.08, 0.3, "sine", 0.04),
  );
}

// B, with the cherry petals: three soft rising bell notes settling into a
// quiet chord.
export function playPetalSound() {
  const audioContext = getCountdownAudioContext();

  if (!audioContext) {
    return;
  }

  [783.99, 987.77, 1174.66].forEach((frequency, index) =>
    playTone(audioContext, frequency, index * 0.12, 0.4, "sine", 0.12),
  );
  [783.99, 1174.66, 1567.98].forEach((frequency) =>
    playTone(audioContext, frequency, 0.36, 0.9, "sine", 0.05),
  );
}

// C, with the sparkles: a warm note under light twinkles, one per sparkle.
// Encouraging, not a "wrong" sound.
export function playSparkleSound() {
  const audioContext = getCountdownAudioContext();

  if (!audioContext) {
    return;
  }

  playTone(audioContext, 523.25, 0, 0.5, "triangle", 0.1);
  [1567.98, 2093, 1760, 2349.32, 2093, 2637].forEach((frequency, index) =>
    playTone(audioContext, frequency, 0.04 + index * 0.064, 0.2, "sine", 0.05),
  );
}

// D, with the bouncing word: three playful upward hops and a soft landing,
// a cheerful "let's try again", never a buzzer.
export function playBounceSound() {
  const audioContext = getCountdownAudioContext();

  if (!audioContext) {
    return;
  }

  [
    [392, 523.25],
    [440, 587.33],
    [523.25, 783.99],
  ].forEach(([from, to], index) =>
    playTone(audioContext, from, index * 0.14, 0.13, "sine", 0.12, to),
  );
  playTone(audioContext, 659.25, 0.44, 0.3, "triangle", 0.1);
}

/**
 * The sound for a graded pronunciation result, matching its animation
 * (celebrationFor): perfect, a plain A, then B, C and D each their own.
 */
export function playResultSound(
  result: Pick<AnalyzeSuccess, "allWordsCorrect" | "grade">,
) {
  switch (celebrationFor(result)) {
    case "perfect":
      playPerfectSound();
      break;
    case "petals":
      playPetalSound();
      break;
    case "sparkles":
      playSparkleSound();
      break;
    case "bounce":
      playBounceSound();
      break;
    default:
      playCorrectSound();
  }
}

export function playIncorrectSound() {
  const audioContext = createAudioContext();

  if (!audioContext) {
    return;
  }

  playTone(audioContext, 160, 0, 0.28, "sawtooth");
}

export function createAudioContext() {
  const AudioContextConstructor =
    window.AudioContext ?? window.webkitAudioContext;

  if (!AudioContextConstructor) {
    return null;
  }

  return new AudioContextConstructor();
}

export function playTone(
  audioContext: AudioContext,
  frequency: number,
  startDelay: number,
  duration: number,
  type: OscillatorType,
  volume = 0.16,
  endFrequency = frequency,
) {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const startsAt = audioContext.currentTime + startDelay;
  const endsAt = startsAt + duration;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startsAt);
  if (endFrequency !== frequency) {
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, endsAt);
  }
  gain.gain.setValueAtTime(0.0001, startsAt);
  gain.gain.exponentialRampToValueAtTime(volume, startsAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, endsAt);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(startsAt);
  oscillator.stop(endsAt);
}

let countdownAudioContext: AudioContext | null = null;

// Shared context so the per-second ticks don't open a new one each time.
function getCountdownAudioContext() {
  if (!countdownAudioContext || countdownAudioContext.state === "closed") {
    countdownAudioContext = createAudioContext();
  }

  if (countdownAudioContext?.state === "suspended") {
    void countdownAudioContext.resume();
  }

  return countdownAudioContext;
}

// Short, soft tick for each "get ready" second.
export function playCountdownTick() {
  const audioContext = getCountdownAudioContext();

  if (audioContext) {
    playTone(audioContext, 660, 0, 0.09, "sine");
  }
}

// Higher, slightly longer beep when it's time to speak.
export function playCountdownGo() {
  const audioContext = getCountdownAudioContext();

  if (audioContext) {
    playTone(audioContext, 1320, 0, 0.2, "sine");
  }
}
