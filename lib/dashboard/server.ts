import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { toDailyRow, type DailyRow } from "@/lib/dashboard/aggregate";
import { ATTEMPT_COLUMNS, manilaDayBounds, toAttemptRow, type AttemptRow } from "@/lib/dashboard/attempts";
import type { AttemptsQuery } from "@/lib/dashboard/query";
import { toSoundStatRow, type SoundStatRow } from "@/lib/dashboard/sounds";

// Server-only, read-only access to the practice results the ATLAS API server
// (the wav2vec2-GOP scorer) saves to Supabase. The server is the only writer.
// The Supabase URL and anon key come from the server-side ATLAS_SUPABASE_*
// variables and never reach the browser; the browser calls the staff-only
// /api/dashboard/* routes instead.
//
// With the anon key `attempts.user_id` can't be read, and `select=*` on
// attempts fails, so every query names its columns. The dashboard shows class
// totals only; a per-child view would need the service role.
//
// Supabase caps responses at 1000 rows, so queries are paged with .range()
// until a short page comes back.

const PAGE_SIZE = 1000;
const DAILY_COLUMNS = "day,sound_focus,pair_no,pair_id,target,text,pair_word,attempts,perfect,good,try_again,avg_score";
const SOUND_COLUMNS = "day,sound_focus,phoneme,times,wrong,avg_score,most_heard_as";

let client: SupabaseClient | null = null;

function supabase(): SupabaseClient {
  if (client) return client;
  const url = process.env.ATLAS_SUPABASE_URL;
  const anonKey = process.env.ATLAS_SUPABASE_ANON_KEY;
  if (!url || !anonKey) throw new Error("Dashboard data is not configured.");
  client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

type Page<T> = { data: T[] | null; error: { message: string } | null };

async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<Page<T>>, max = Infinity): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; from < max; from += PAGE_SIZE) {
    const to = Math.min(from + PAGE_SIZE, max) - 1;
    const { data, error } = await page(from, to);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < to - from + 1) break;
  }
  return rows;
}

/** `daily_stats` rows from `start` (inclusive; null = all time) to `end` (inclusive). */
export async function queryDailyStats(start: string | null, end: string): Promise<DailyRow[]> {
  const db = supabase();
  const raw = await fetchAll<Record<string, unknown>>((from, to) => {
    let query = db.from("daily_stats").select(DAILY_COLUMNS).lte("day", end);
    if (start) query = query.gte("day", start);
    // A stable order keeps pages from overlapping or skipping rows.
    return query.order("day").order("pair_id").order("target").range(from, to);
  });
  return raw.map(toDailyRow);
}

/** `sound_stats` rows from `start` (inclusive; null = all time) to `end` (inclusive). */
export async function querySoundStats(start: string | null, end: string): Promise<SoundStatRow[]> {
  const db = supabase();
  const raw = await fetchAll<Record<string, unknown>>((from, to) => {
    let query = db.from("sound_stats").select(SOUND_COLUMNS).lte("day", end);
    if (start) query = query.gte("day", start);
    return query.order("day").order("sound_focus").order("phoneme").range(from, to);
  });
  return raw.map(toSoundStatRow);
}

/** Attempts in Manila days `start`..`end`, newest first, optionally for one item or sound focus. */
export async function queryAttempts(q: AttemptsQuery): Promise<AttemptRow[]> {
  const db = supabase();
  const { from: since, to: until } = manilaDayBounds(q.start, q.end);
  const raw = await fetchAll<Record<string, unknown>>((from, to) => {
    let query = db.from("attempts").select(ATTEMPT_COLUMNS).lt("created_at", until);
    if (since) query = query.gte("created_at", since);
    if (q.item) query = query.eq("pair_id", q.item.pairId).eq("target", q.item.target);
    if (q.focus) query = query.eq("sound_focus", q.focus);
    return query.order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, to);
  }, q.limit);
  return raw.map(toAttemptRow);
}
