// Browser-side data access for the dashboard. It only calls this app's own
// staff-only /api/dashboard/* routes; the Supabase URL and key stay on the
// server (see lib/dashboard/server.ts).

import type { DailyRow, SoundFocus, Target } from "@/lib/dashboard/aggregate";
import type { AttemptRow } from "@/lib/dashboard/attempts";
import type { SoundStatRow } from "@/lib/dashboard/sounds";

async function getRows<T>(path: string, params: Record<string, string | number | null | undefined>): Promise<T[]> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value != null) search.set(key, String(value));
  const res = await fetch(`${path}?${search.toString()}`, { cache: "no-store" });
  const body = (await res.json().catch(() => null)) as { rows?: T[]; error?: string } | null;
  if (!res.ok || !body?.rows) throw new Error(body?.error ?? `Request failed (${res.status}).`);
  return body.rows;
}

/**
 * `daily_stats` rows from `start` (inclusive; null = all time) to `end`
 * (inclusive). The focus filter is applied client-side so the by-focus chart
 * can still show every focus.
 */
export function fetchDailyStats(start: string | null, end: string) {
  return getRows<DailyRow>("/api/dashboard/daily-stats", { start, end });
}

/** `sound_stats` rows in the same terms; filtered by focus client-side. */
export function fetchSoundStats(start: string | null, end: string) {
  return getRows<SoundStatRow>("/api/dashboard/sound-stats", { start, end });
}

/** Attempts in the range, newest first. */
export function fetchAttempts(opts: {
  start: string | null;
  end: string;
  item?: { pairId: number; target: Target };
  focus?: SoundFocus | null;
  limit?: number;
}) {
  return getRows<AttemptRow>("/api/dashboard/attempts", {
    start: opts.start,
    end: opts.end,
    pairId: opts.item?.pairId,
    target: opts.item?.target,
    focus: opts.focus,
    limit: opts.limit,
  });
}
