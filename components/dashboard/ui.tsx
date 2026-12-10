"use client";

import type { ReactNode } from "react";

import { useLanguage } from "@/components/language/LanguageProvider";
import type { Stats } from "@/lib/dashboard/aggregate";
import { RESULT_COLOR_VARS, RESULT_KEYS, RESULT_LABELS, type ResultKey } from "@/lib/dashboard/results";
import type { LocalizedText } from "@/lib/i18n";

export type LoadState = { loading: boolean; error: string | null; retry: () => void };

type SectionProps = {
  id: string;
  eyebrow: LocalizedText;
  title: LocalizedText;
  note?: LocalizedText;
  wide?: boolean;
  /** Skeleton height in px while loading; matches the loaded content. */
  skeletonHeight: number;
  state: LoadState;
  empty: boolean;
  /** Shown when `empty`; defaults to "No practice in this range". */
  emptyText?: LocalizedText;
  children: ReactNode;
};

/** A dashboard card with built-in loading, error and empty states. */
export function Section({ id, eyebrow, title, note, wide, skeletonHeight, state, empty, emptyText, children }: SectionProps) {
  const { text } = useLanguage();
  return (
    <section
      aria-labelledby={`${id}-title`}
      aria-busy={state.loading}
      className={`min-w-0 space-y-5 border border-white/10 bg-white/[0.02] p-5 sm:p-7 ${wide ? "lg:col-span-2" : ""}`}
    >
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">{text(eyebrow)}</p>
        <h2 id={`${id}-title`} className="text-xl font-semibold text-white">
          {text(title)}
        </h2>
        {note ? <p className="text-sm leading-6 text-white/70">{text(note)}</p> : null}
      </div>
      {state.loading ? (
        <Skeleton height={skeletonHeight} />
      ) : state.error ? (
        <ErrorState message={state.error} onRetry={state.retry} height={skeletonHeight} />
      ) : empty ? (
        <EmptyState height={skeletonHeight} message={emptyText} />
      ) : (
        children
      )}
    </section>
  );
}

export function Skeleton({ height, className = "" }: { height: number; className?: string }) {
  return <div aria-hidden="true" className={`skeleton-shimmer ${className}`} style={{ height }} />;
}

/**
 * Spinner + "Loading data…" while a query runs. The row keeps its height when
 * idle so the page doesn't jump, and screen readers hear when loading starts.
 */
export function LoadingNotice({ loading }: { loading: boolean }) {
  const { text } = useLanguage();
  return (
    <div role="status" aria-live="polite" className="flex h-5 items-center gap-2.5 text-sm text-white/70">
      {loading ? (
        <>
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white motion-reduce:animate-none"
          />
          {text({ en: "Loading data…", ja: "データを読み込み中…" })}
        </>
      ) : null}
    </div>
  );
}

export function ErrorState({ message, onRetry, height }: { message: string; onRetry: () => void; height?: number }) {
  const { text } = useLanguage();
  return (
    <div role="alert" className="flex flex-col items-start justify-center gap-3" style={{ minHeight: height }}>
      <p className="text-sm text-white/70">
        {text({ en: "Couldn’t load this data.", ja: "データを読み込めませんでした。" })}{" "}
        <span className="text-white/70">{message}</span>
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="h-10 border border-white/20 px-4 text-sm font-semibold text-white transition hover:border-white focus:outline-none focus-visible:border-white"
      >
        {text({ en: "Retry", ja: "再試行" })}
      </button>
    </div>
  );
}

export function EmptyState({ height, message }: { height?: number; message?: LocalizedText }) {
  const { text } = useLanguage();
  return (
    <div className="flex items-center justify-center border border-dashed border-white/10 text-sm text-white/70" style={{ minHeight: height }}>
      <span className="max-w-md px-4 text-center">{text(message ?? { en: "No practice in this range", ja: "この期間の練習はありません" })}</span>
    </div>
  );
}

/** Signed change; only the arrow wears the good/bad colour, the number stays in the text colour. */
export function Delta({ value, label, unit = "" }: { value: number | null; label: string; unit?: string }) {
  if (value === null) return <p className="text-xs text-white/70">{label}</p>;
  const rounded = Math.round(value);
  const tone = rounded > 0 ? "text-good" : rounded < 0 ? "text-bad" : "text-white/70";
  const arrow = rounded > 0 ? "▲" : rounded < 0 ? "▼" : "■";
  const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "±";
  return (
    <p className="text-xs">
      <span className="font-semibold text-white">
        <span aria-hidden="true" className={tone}>
          {arrow}{" "}
        </span>
        {sign}
        {Math.abs(rounded).toLocaleString("en-US")}
        {unit}
      </span>{" "}
      <span className="text-white/70">{label}</span>
    </p>
  );
}

/**
 * A thin 100% bar split into perfect / good / try again, with a 2px gap
 * between segments. Decorative: callers also show the numbers as text.
 */
export function ResultMix({ stats, className = "h-2 w-24" }: { stats: Pick<Stats, "perfect" | "good" | "tryAgain">; className?: string }) {
  const total = stats.perfect + stats.good + stats.tryAgain;
  if (total === 0) return <span aria-hidden="true" className={`block rounded-full bg-white/[0.08] ${className}`} />;
  return (
    <span aria-hidden="true" className={`flex gap-[2px] overflow-hidden rounded-full ${className}`}>
      {RESULT_KEYS.map((key) =>
        stats[key] > 0 ? <span key={key} className="block h-full" style={{ flexGrow: stats[key], background: RESULT_COLOR_VARS[key] }} /> : null,
      )}
    </span>
  );
}

/** Legend for the result colours. */
export function ResultLegend() {
  const { text } = useLanguage();
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/75" aria-label={text({ en: "Legend", ja: "凡例" })}>
      {RESULT_KEYS.map((key) => (
        <li key={key} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: RESULT_COLOR_VARS[key] }} />
          {text(RESULT_LABELS[key])}
        </li>
      ))}
    </ul>
  );
}

/** The grade a child was shown, as a small labelled chip. */
export function ResultBadge({ result }: { result: ResultKey | null }) {
  const { text } = useLanguage();
  if (!result) return <span className="text-xs text-white/70">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-white">
      <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: RESULT_COLOR_VARS[result] }} />
      {text(RESULT_LABELS[result])}
    </span>
  );
}

/** Tooltip for HTML marks: shows on hover and on keyboard focus of `group`. */
export function HoverTip({ children, align = "left" }: { children: ReactNode; align?: "left" | "center" }) {
  return (
    <span
      role="tooltip"
      className={`pointer-events-none absolute bottom-full z-10 mb-2 hidden w-max max-w-64 border border-white/15 bg-black px-3 py-2 text-xs leading-5 text-white/80 shadow-lg group-hover:block group-focus-visible:block ${
        align === "center" ? "left-1/2 -translate-x-1/2" : "left-0"
      }`}
    >
      {children}
    </span>
  );
}

export function ChartTooltipBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border border-white/15 bg-black px-3 py-2 text-xs leading-5 text-white/80 shadow-lg">
      <p className="mb-1 font-semibold text-white">{title}</p>
      {children}
    </div>
  );
}

/** Collapsible table so chart values are readable without hovering. */
export function DataTableToggle({ label, children }: { label: LocalizedText; children: ReactNode }) {
  const { text } = useLanguage();
  return (
    <details className="group/details">
      <summary className="cursor-pointer text-xs font-semibold text-white/70 transition hover:text-white focus:outline-none focus-visible:text-white">
        {text(label)}
      </summary>
      <div className="mt-3 max-h-72 overflow-auto">{children}</div>
    </details>
  );
}

/** A KPI card with loading and error states. */
export function Kpi({ state, label, value, detail, delta }: { state: LoadState; label: string; value: string; detail: string; delta?: ReactNode }) {
  return (
    <div className="flex min-h-36 flex-col justify-between gap-3 border border-white/10 bg-white/[0.02] p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">{label}</p>
      {state.loading ? (
        <Skeleton height={64} />
      ) : state.error ? (
        <p className="text-sm text-white/70">—</p>
      ) : (
        <div className="space-y-1">
          <p className="text-3xl font-semibold text-white">{value}</p>
          <p className="text-xs text-white/70">{detail}</p>
          {delta}
        </div>
      )}
    </div>
  );
}

/** A row of toggle buttons (one pressed at a time). */
export function ToggleGroup<K extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: LocalizedText;
  options: { key: K; label: LocalizedText }[];
  value: K;
  onChange: (key: K) => void;
}) {
  const { text } = useLanguage();
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-xs uppercase tracking-[0.22em] text-white/70">{text(legend)}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={value === option.key}
            onClick={() => onChange(option.key)}
            className={`h-10 shrink-0 border px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-1 focus-visible:ring-white ${
              value === option.key ? "border-white bg-white text-black" : "border-white/10 text-white/70 hover:border-white/35 hover:text-white"
            }`}
          >
            {text(option.label)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export const tableClass = "w-full min-w-max border-collapse text-left text-sm tabular-nums";
export const thClass = "border-b border-white/10 px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white/70";
export const tdClass = "border-b border-white/[0.06] px-3 py-2 text-white/75";
