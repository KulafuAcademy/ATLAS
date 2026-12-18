"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { SpeakerIcon } from "@/components/sounds/SpeakerIcon";

import {
  answerSecondsFor,
  type CardFeedback,
  type CountdownState,
  type TrainerCopy,
} from "./copy";

// Presentational pieces of the single-pair practice card.

// Faded and not clickable while another step's check runs (so a stray tap
// can't play audio into the recording).
export function focusDimClassName(dimmed: boolean) {
  return `transition-opacity duration-300 ${
    dimmed ? "pointer-events-none opacity-30" : ""
  }`;
}

export function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}

// Shows the big "get ready" number, then a "speak now" timer bar.
// Renders only for the step whose countdown is active (`kind`).
export function CountdownDisplay({
  copy,
  countdown,
  kind,
}: {
  copy: TrainerCopy;
  countdown: CountdownState;
  kind: NonNullable<CountdownState>["kind"];
}) {
  if (!countdown || countdown.kind !== kind) {
    return null;
  }

  if (countdown.phase === "prepare") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="col-span-full flex flex-col items-center justify-center gap-2 border border-white/10 bg-black px-4 py-5"
      >
        <p className="text-xs uppercase tracking-[0.3em] text-white/75">
          {copy.getReady}
        </p>
        <p className="text-5xl font-bold leading-none tabular-nums text-white">
          {countdown.remaining}
        </p>
      </div>
    );
  }

  return (
    <div className="col-span-full space-y-2">
      <div
        role="status"
        aria-live="polite"
        className="flex items-center justify-between text-sm"
      >
        <span className="text-white/80">{copy.speakNow}</span>
        <span className="font-semibold tabular-nums text-white">
          {copy.secondsLeft(countdown.remaining)}
        </span>
      </div>
      <CountdownBar key={countdown.phase} seconds={answerSecondsFor(kind)} />
    </div>
  );
}

// Drains from full to empty over `seconds`; remount (via key) to restart.
function CountdownBar({ seconds }: { seconds: number }) {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const frameId = requestAnimationFrame(() => setStarted(true));

    return () => cancelAnimationFrame(frameId);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="h-1.5 w-full overflow-hidden border border-white/10"
    >
      <div
        className="h-full bg-white"
        style={{
          width: started ? "0%" : "100%",
          transition: `width ${seconds}s linear`,
        }}
      />
    </div>
  );
}

export function SpeedToggle({
  copy,
  slow,
  onToggle,
}: {
  copy: TrainerCopy;
  slow: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm text-white/75">
      <span>{copy.speedLabel}</span>
      <div className="flex items-center gap-3">
        <span className="font-semibold text-white">
          {slow ? copy.speedSlow : copy.speedNormal}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={slow}
          aria-label={copy.speedLabel}
          onClick={onToggle}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            slow ? "bg-[#3498db]" : "bg-white/20"
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-[#ecf0f1] transition-transform ${
              slow ? "translate-x-6" : "translate-x-0"
            }`}
          />
        </button>
      </div>
    </div>
  );
}

export function WordLabel({ word, ipa }: { word: string; ipa?: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 text-3xl font-semibold text-white md:text-4xl">
      {word}
      {ipa ? (
        <span className="text-base font-normal text-white/75 md:text-lg">{ipa}</span>
      ) : null}
    </p>
  );
}

// One numbered step, in its own box.
export function TestGroup({
  step,
  title,
  description,
  actionsClassName = "grid gap-3 sm:grid-cols-2 xl:grid-cols-3",
  feedback,
  header,
  dimmed = false,
  children,
}: {
  step: string;
  title: string;
  description: string;
  actionsClassName?: string;
  feedback: CardFeedback;
  /** Full-width row above the step (e.g. a speed toggle). */
  header?: ReactNode;
  /** Fade out while another step's check is running. */
  dimmed?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`border border-white/10 bg-white/[0.02] p-5 ${focusDimClassName(dimmed)}`}
    >
      {header ? (
        <div className="mb-5 border-b border-white/10 pb-4">{header}</div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-[3rem_1fr]">
        <div className="flex h-9 w-9 items-center justify-center border border-white/15 text-sm font-semibold text-white">
          {step}
        </div>
        <div className="space-y-3">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-white">{title}</p>
            <p className="text-sm leading-6 text-white/75">{description}</p>
          </div>
          <div className={actionsClassName}>{children}</div>
          {feedback ? <FeedbackMessage feedback={feedback} /> : null}
        </div>
      </div>
    </div>
  );
}

export function FeedbackMessage({
  feedback,
}: {
  feedback: NonNullable<CardFeedback>;
}) {
  const icon =
    feedback.tone === "success"
      ? "⭕️"
      : feedback.tone === "error"
        ? "❌"
        : null;
  const feedbackClassName =
    feedback.tone === "success"
      ? "border-accent bg-accent text-on-accent"
      : feedback.tone === "error"
        ? "border-white/20 bg-white/[0.04] text-white"
        : "border-white/10 bg-white/[0.02] text-white/80";

  return (
    <p
      role="status"
      aria-live="polite"
      className={`flex items-center gap-2 border px-3 py-2 text-sm font-medium ${feedbackClassName}`}
    >
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      {feedback.tone === "pending" ? <PendingDots /> : null}
      <span>{feedback.text}</span>
    </p>
  );
}

// Three bouncing dots for "still working" messages.
function PendingDots() {
  return (
    <span aria-hidden="true" className="flex items-center gap-1">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="h-1.5 w-1.5 rounded-full bg-white motion-safe:animate-bounce"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

// Audio buttons (`playing` given) work like the /sounds page: the one playing
// inverts with a pulsing speaker, and `locked` ones ignore clicks without
// greying out while another clip plays.
export function ActionButton({
  children,
  disabled = false,
  locked = false,
  playing,
  onClick,
}: {
  children: string;
  disabled?: boolean;
  locked?: boolean;
  playing?: boolean;
  intent?: "primary" | "secondary";
  onClick: () => void;
}) {
  const stateClassName = disabled
    ? "cursor-not-allowed border-white/10 bg-white/10 text-white/25"
    : playing
      ? "border-accent bg-black text-white"
      : `border-accent bg-accent text-on-accent ${locked ? "" : "hover:bg-black hover:text-white"}`;

  return (
    <button
      type="button"
      disabled={disabled || locked}
      aria-pressed={playing}
      onClick={onClick}
      className={`inline-flex h-11 items-center justify-center gap-2 border px-3 text-sm font-semibold transition focus:outline-none ${stateClassName}`}
    >
      {playing === undefined ? null : (
        <SpeakerIcon
          className={`h-4 w-4 shrink-0 ${playing ? "animate-pulse" : ""}`}
        />
      )}
      {children}
    </button>
  );
}
