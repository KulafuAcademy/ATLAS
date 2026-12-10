import { isSoundFocus, isTarget, type SoundFocus, type Target } from "@/lib/dashboard/aggregate";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export type DashboardQuery = { start: string | null; end: string };

/** Parses and validates ?start=&end= (plain Manila days); null if invalid. */
export function parseDashboardQuery(url: string): DashboardQuery | null {
  const params = new URL(url).searchParams;
  const start = params.get("start");
  const end = params.get("end");
  if (!end || !DAY.test(end) || (start !== null && !DAY.test(start))) return null;
  return { start, end };
}

/** The most attempts one request may ask for. */
export const MAX_ATTEMPTS = 5000;

export type AttemptsQuery = DashboardQuery & {
  /** One item (both or neither of pairId and target). */
  item: { pairId: number; target: Target } | null;
  focus: SoundFocus | null;
  /** Newest first, at most this many. */
  limit: number;
};

/**
 * Parses ?start=&end=&pairId=&target=&focus=&limit= for /api/dashboard/attempts;
 * null if invalid.
 */
export function parseAttemptsQuery(url: string): AttemptsQuery | null {
  const range = parseDashboardQuery(url);
  if (!range) return null;
  const params = new URL(url).searchParams;

  const rawPair = params.get("pairId");
  const rawTarget = params.get("target");
  let item: AttemptsQuery["item"] = null;
  if (rawPair !== null || rawTarget !== null) {
    const pairId = Number(rawPair);
    if (!Number.isInteger(pairId) || pairId <= 0 || !isTarget(rawTarget)) return null;
    item = { pairId, target: rawTarget };
  }

  const rawFocus = params.get("focus");
  if (rawFocus !== null && !isSoundFocus(rawFocus)) return null;

  const rawLimit = params.get("limit");
  const limit = rawLimit === null ? MAX_ATTEMPTS : Number(rawLimit);
  if (!Number.isInteger(limit) || limit <= 0 || limit > MAX_ATTEMPTS) return null;

  return { ...range, item, focus: rawFocus, limit };
}
