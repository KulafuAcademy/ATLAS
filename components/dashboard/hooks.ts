"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

type AsyncState<T> = { fn: () => Promise<T>; nonce: number; data?: T; error?: string };

/**
 * Runs `fn` whenever it changes (memoize it with useCallback) and exposes
 * loading / error / retry. Loading is derived, so a stale result never shows
 * for new filters.
 */
export function useAsync<T>(fn: () => Promise<T>) {
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<AsyncState<T> | null>(null);

  useEffect(() => {
    let live = true;
    fn().then(
      (data) => live && setState({ fn, nonce, data }),
      (error: unknown) => live && setState({ fn, nonce, error: error instanceof Error ? error.message : String(error) }),
    );
    return () => {
      live = false;
    };
  }, [fn, nonce]);

  const current = state && state.fn === fn && state.nonce === nonce ? state : null;
  const retry = useCallback(() => setNonce((n) => n + 1), []);
  return { data: current?.data, error: current?.error ?? null, loading: current === null, retry };
}

export type ChartTheme = {
  /** A single series: the theme's text colour. */
  accent: string;
  muted: string;
  grid: string;
  axis: string;
  /** Categorical slots 1–6 (one per sound focus, fixed order). */
  series: string[];
  results: { perfect: string; good: string; tryAgain: string };
  surface: string;
};

/** rgba() of a #rgb / #rrggbb colour; other colours are returned as they are. */
function withAlpha(color: string, alpha: number) {
  const hex = color.replace("#", "");
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  if (!/^[0-9a-f]{6}$/i.test(full)) return color;
  const n = Number.parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

let cachedKey = "";
let cachedTheme: ChartTheme | null = null;

/**
 * SVG attributes need real colours, so they are read from the CSS variables.
 * A UI theme (lib/themes.ts) sets them on <html>; the same object is returned
 * until they change, as useSyncExternalStore requires.
 */
function readTheme(): ChartTheme {
  const style = getComputedStyle(document.documentElement);
  const v = (name: string) => style.getPropertyValue(name).trim();
  const text = v("--theme-text") || "#ffffff";
  const surface = v("--theme-background") || "#000000";
  const series = [1, 2, 3, 4, 5, 6].map((i) => v(`--chart-${i}`));
  const results = { perfect: v("--result-perfect"), good: v("--result-good"), tryAgain: v("--result-try-again") };
  const key = [text, surface, ...series, results.perfect, results.good, results.tryAgain].join("|");
  if (cachedTheme && key === cachedKey) return cachedTheme;
  cachedKey = key;
  cachedTheme = {
    accent: text,
    muted: withAlpha(text, 0.25),
    grid: withAlpha(text, 0.1),
    axis: withAlpha(text, 0.7),
    series,
    results,
    surface,
  };
  return cachedTheme;
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class"] });
  return () => observer.disconnect();
}

/** Chart colours from the theme's CSS variables; follows UI theme changes. */
export function useChartTheme(): ChartTheme | null {
  return useSyncExternalStore(subscribe, readTheme, () => null);
}
