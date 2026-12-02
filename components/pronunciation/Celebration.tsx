import type { CSSProperties } from "react";

import { excellentColor } from "@/lib/pronunciationGrades";

// Reward colours, used nowhere else (the rest of the app is black and white).
const starColor = "#ffc93c";
const confettiColors = ["#ffb3cf", "#ffffff", "#f0475a", starColor];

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

/**
 * Shown once for a perfect result (isPerfectResult): the verdict and star pop in over a
 * confetti burst. With reduced motion, only the still star and verdict show.
 * The matching sound is playPerfectSound(). Keyframes are in globals.css.
 */
export function Celebration({
  target,
  verdict,
}: {
  target: string | null;
  verdict: string;
}) {
  return (
    <div className="relative space-y-2 overflow-hidden border border-white/10 bg-black px-4 py-6 text-center">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {confetti.map((style, index) => (
          <span key={index} className="celebration-confetti" style={style} />
        ))}
      </div>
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
      {target ? (
        <p className="break-words text-3xl font-bold text-white">{target}</p>
      ) : null}
      <p
        className="celebration-verdict text-xl font-bold"
        style={{ color: excellentColor }}
      >
        {verdict}
      </p>
    </div>
  );
}
