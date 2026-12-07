"use client";

import { preload } from "react-dom";

/**
 * A word's line drawing, painted in the theme's text color.
 *
 * The drawings in public/images/words are white strokes, which vanish on
 * light themes. Using the file as a mask over a text-colored box keeps the
 * shape and gives it the same contrast as the text on every theme.
 */
export function WordPicture({ src, className = "" }: { src: string; className?: string }) {
  // Fetch it before it is shown, so a popover opens with its picture ready.
  preload(src, { as: "image" });

  const mask = `url("${src}") center / contain no-repeat`;

  return (
    <span aria-hidden="true" className={`block ${className}`}>
      <span className="block h-full w-full bg-white" style={{ mask, WebkitMask: mask }} />
    </span>
  );
}
