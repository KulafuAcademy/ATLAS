import type { CSSProperties } from "react";

import {
  excellentColor,
  type CelebrationEffect,
} from "@/lib/pronunciationGrades";

// Reward colours, used nowhere else. Petals and sparkles are deeper on light
// UI themes, and the confetti that was white takes the theme accent
// (lib/themes.ts sets these variables).
const starColor = "#ffc93c";
const petalColor = "var(--petal-color)";
const sparkleColor = "var(--sparkle-color)";
const confettiColors = [petalColor, "var(--theme-accent)", "#f0475a", starColor];

/** Evenly spread 0-1 values: scattered, but the same on every render. */
function scatter(index: number, step: number) {
  return (index * step) % 1;
}

// Where each piece flies to, as percentages of the box.
const confetti = Array.from({ length: 44 }, (_, index) => ({
  width: 5 + scatter(index, 0.381) * 3,
  height: 8 + scatter(index, 0.723) * 4,
  background: confettiColors[index % confettiColors.length],
  "--confetti-x": `${scatter(index, 0.618) * 100}%`,
  "--confetti-drift": `${scatter(index, 0.618) * 100 + scatter(index, 0.271) * 12 - 6}%`,
  "--confetti-top": `${scatter(index, 0.437) * 42 - 4}%`,
  "--confetti-turn": `${scatter(index, 0.853) * 720 - 360}deg`,
})) as CSSProperties[];

// Petals fall from above the box, swaying side to side as they turn.
const petals = Array.from({ length: 18 }, (_, index) => {
  const size = 10 + scatter(index, 0.381) * 7;

  return {
    width: size,
    height: size,
    left: `${scatter(index, 0.618) * 104 - 4}%`,
    "--petal-sway": `${14 + scatter(index, 0.723) * 14}px`,
    "--petal-turn": `${scatter(index, 0.853) * 180}deg`,
    animationDuration: `${1300 + scatter(index, 0.437) * 300}ms`,
    animationDelay: `${scatter(index, 0.271) * 400}ms`,
  };
}) as CSSProperties[];

// Six twinkles around the word: offset from the centre, top, size.
const sparkles = (
  [
    [-74, 24, 22],
    [60, 20, 26],
    [-52, 59, 16],
    [66, 53, 18],
    [-20, 14, 16],
    [22, 60, 14],
  ] as const
).map(([dx, top, size], index) => ({
  width: size,
  height: size,
  left: `calc(50% + ${dx}px)`,
  top: `${top}%`,
  animationDelay: `${index * 64}ms`,
})) as CSSProperties[];

/** The target, each letter hopping in turn; words never break mid-word. */
function BouncingWord({ text }: { text: string }) {
  const words = text.split(/(\s+)/);
  const letterCount = Array.from(text.replace(/\s+/g, "")).length;
  // A long sentence still finishes its wave in about 0.7 s.
  const step = Math.min(70, 500 / Math.max(letterCount, 1));
  let letterIndex = 0;

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wordIndex) =>
          /^\s+$/.test(word) ? (
            " "
          ) : (
            <span key={wordIndex} className="inline-block whitespace-nowrap">
              {Array.from(word).map((letter, index) => (
                <span
                  key={index}
                  className="celebration-bounce inline-block"
                  style={{ animationDelay: `${letterIndex++ * step}ms` }}
                >
                  {letter}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </>
  );
}

/**
 * Shown once at the top of a result (see celebrationFor): confetti and a star
 * for a perfect result, cherry petals for B, sparkles for C, a bouncing word
 * for D. With reduced motion only the still star, word and verdict show.
 * The perfect sound is playPerfectSound(). Keyframes are in globals.css.
 */
export function Celebration({
  effect,
  target,
  verdict,
}: {
  effect: CelebrationEffect;
  target: string | null;
  verdict?: string;
}) {
  return (
    <div className="relative space-y-2 overflow-hidden border border-white/10 bg-black px-4 py-6 text-center">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {effect === "perfect"
          ? confetti.map((style, index) => (
              <span key={index} className="celebration-confetti" style={style} />
            ))
          : null}
        {effect === "petals"
          ? petals.map((style, index) => (
              <svg
                key={index}
                viewBox="0 0 24 24"
                className="celebration-petal"
                // In style: an SVG fill attribute can't read a CSS variable.
                style={{ ...style, fill: petalColor }}
              >
                <path d="M12 23C2 17 2 7 9 1l3 4 3-4c7 6 7 16-3 22z" />
              </svg>
            ))
          : null}
        {effect === "sparkles"
          ? sparkles.map((style, index) => (
              <svg
                key={index}
                viewBox="0 0 24 24"
                className="celebration-sparkle"
                style={{ ...style, fill: sparkleColor }}
              >
                <path d="M12 0c1 8 4 11 12 12-8 1-11 4-12 12-1-8-4-11-12-12 8-1 11-4 12-12z" />
              </svg>
            ))
          : null}
      </div>
      {effect === "perfect" ? (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="celebration-star mx-auto h-12 w-12"
          fill={starColor}
          stroke={starColor}
          strokeWidth="2"
          strokeLinejoin="round"
        >
          <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
        </svg>
      ) : null}
      {target ? (
        <p className="relative break-words text-3xl font-bold text-white">
          {effect === "bounce" ? <BouncingWord text={target} /> : target}
        </p>
      ) : null}
      {verdict ? (
        <p
          className="celebration-verdict text-xl font-bold"
          style={{ color: excellentColor }}
        >
          {verdict}
        </p>
      ) : null}
    </div>
  );
}
