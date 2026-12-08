"use client";

import { preload } from "react-dom";

// Pictures whose color is the meaning (red, green...). They keep their own
// color on every theme instead of taking the text color.
const COLOR_PICTURES = new Set(
  ["red", "green", "yellow", "brown", "golden"].map((word) => `/images/words/${word}.svg`),
);

/**
 * A word's line drawing, painted in the theme's text color.
 *
 * The drawings in public/images/words are white strokes, which vanish on
 * light themes. Using the file as a mask over a text-colored box keeps the
 * shape and gives it the same contrast as the text on every theme.
 * Color swatches are the exception: they are shown as they are.
 */
export function WordPicture({ src, className = "" }: { src: string; className?: string }) {
  // Fetch it before it is shown, so a popover opens with its picture ready.
  preload(src, { as: "image" });

  if (COLOR_PICTURES.has(src)) {
    return (
      <span aria-hidden="true" className={`block ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="block h-full w-full" />
      </span>
    );
  }

  const mask = `url("${src}") center / contain no-repeat`;

  return (
    <span aria-hidden="true" className={`block ${className}`}>
      <span className="block h-full w-full bg-white" style={{ mask, WebkitMask: mask }} />
    </span>
  );
}
