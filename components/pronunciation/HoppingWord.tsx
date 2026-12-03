"use client";

import { useLayoutEffect, useRef } from "react";

// One hop per letter (or per word, for a sentence). Matches the
// checking-ball keyframes in globals.css.
const hopMs = 320;

/**
 * The target with a gold ball hopping along it, shown while the server checks
 * a recording. A single word hops letter by letter, a sentence word by word.
 * With reduced motion the ball rests still on the first letter.
 */
export function HoppingWord({ text }: { text: string }) {
  const boxRef = useRef<HTMLSpanElement | null>(null);
  const ballRef = useRef<HTMLSpanElement | null>(null);
  const words = text.split(/\s+/).filter(Boolean);
  const isSentence = words.length > 1;

  useLayoutEffect(() => {
    const box = boxRef.current;
    const ball = ballRef.current;

    if (!box || !ball) return;

    let animation: Animation | null = null;
    let stopped = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Measured, not computed, so it follows the font, wrapping and screen size.
    function place() {
      if (stopped || !box || !ball) return;

      animation?.cancel();
      animation = null;
      const points = Array.from(
        box.querySelectorAll<HTMLElement>("[data-hop]"),
        (el) => ({
          left: `${el.offsetLeft + el.offsetWidth / 2}px`,
          top: `${el.offsetTop}px`,
        }),
      );

      if (points.length === 0) return;

      if (still || points.length === 1 || typeof ball.animate !== "function") {
        ball.style.left = points[0].left;
        ball.style.top = points[0].top;
        return;
      }

      animation = ball.animate(points, {
        duration: hopMs * (points.length - 1),
        iterations: Infinity,
        direction: "alternate",
      });
      // Restart the hop so each landing falls on a letter.
      ball.firstElementChild?.getAnimations().forEach((hop) => {
        hop.currentTime = 0;
      });
    }

    place();
    const observer = new ResizeObserver(place);
    observer.observe(box);
    void document.fonts?.ready.then(place);

    return () => {
      stopped = true;
      observer.disconnect();
      animation?.cancel();
    };
  }, [text]);

  return (
    <span
      ref={boxRef}
      aria-hidden="true"
      className="relative inline-block max-w-full break-words pt-7 text-3xl font-bold text-white"
    >
      {isSentence
        ? words.map((word, index) => (
            <span key={index}>
              {index > 0 ? " " : null}
              <span data-hop="" className="inline-block whitespace-nowrap">
                {word}
              </span>
            </span>
          ))
        : Array.from(text).map((letter, index) => (
            <span key={index} data-hop="" className="inline-block">
              {letter}
            </span>
          ))}
      <span ref={ballRef} className="absolute left-0 top-0">
        <span className="checking-ball absolute -left-1.5 -top-3.5 h-3 w-3 rounded-full bg-[#ffc93c]" />
      </span>
    </span>
  );
}
