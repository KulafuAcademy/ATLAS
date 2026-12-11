"use client";

import { preload } from "react-dom";

// Pictures whose color is the meaning (red, green...). They keep their own
// color on every theme instead of taking the text color.
const COLOR_PICTURES = new Set(
  ["red", "green", "yellow", "brown", "golden"].map((word) => `/images/words/${word}.svg`),
);

/** The colour layer drawn under a word's lines: /images/words/x.svg -> /images/words/fills/x.svg */
function getFillSrc(src: string) {
  return src.replace(/\/([^/]+)$/, "/fills/$1");
}

/**
 * A word's line drawing, painted in the theme's text color, over its colours.
 *
 * The drawings in public/images/words are white strokes, which vanish on
 * light themes. Using the file as a mask over a text-colored box keeps the
 * shape and gives it the same contrast as the text on every theme.
 * Under the lines sits the matching file in public/images/words/fills, which
 * holds only the colour areas, in mid-tones that both white and dark lines show on.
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

  const fillSrc = getFillSrc(src);
  preload(fillSrc, { as: "image" });

  const mask = `url("${src}") center / contain no-repeat`;

  return (
    <span aria-hidden="true" className={`block ${className}`}>
      {/* Inside the padding, so the colours line up with the lines. */}
      <span className="relative block h-full w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={fillSrc} alt="" className="absolute inset-0 h-full w-full object-contain" />
        <span className="relative block h-full w-full bg-white" style={{ mask, WebkitMask: mask }} />
      </span>
    </span>
  );
}
