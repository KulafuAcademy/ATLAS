/**
 * Main/backup failover for the pronunciation server. Kept free of Next.js
 * and auth imports so it can be unit-tested with a mocked fetch; the staff
 * check and request handling live in proxy.ts.
 *
 * Servers come from PRONUNCIATION_API_URL/PRONUNCIATION_API_KEY (main) and
 * BACKUP_PRONUNCIATION_API_URL/BACKUP_PRONUNCIATION_API_KEY (backup). Either may be unset.
 */

export type Upstream = { name: "main" | "backup"; url: string; key: string };

/** After the main server fails, send requests straight to the backup for this long. */
export const primaryCooldownMs = 30_000;

/** Time until which the main server is skipped (per server instance). */
let primaryDownUntil = 0;

/** Test hook: forget any recorded main-server failure. */
export function resetFailoverState() {
  primaryDownUntil = 0;
}

function markResult(server: Upstream, ok: boolean) {
  if (server.name !== "main") return;
  primaryDownUntil = ok ? 0 : Date.now() + primaryCooldownMs;
}

function readUpstream(
  name: Upstream["name"],
  urlVar: string,
  keyVar: string,
): Upstream | null {
  const url = process.env[urlVar]?.replace(/\/+$/, "");
  const key = process.env[keyVar];
  return url && key ? { name, url, key } : null;
}

/**
 * Configured servers in the order to try them: main first, then backup.
 * While the main server is in its cooldown, the backup goes first, and the
 * main is still tried as a last resort.
 */
export function upstreams(): Upstream[] {
  const main = readUpstream("main", "PRONUNCIATION_API_URL", "PRONUNCIATION_API_KEY");
  const backup = readUpstream(
    "backup",
    "BACKUP_PRONUNCIATION_API_URL",
    "BACKUP_PRONUNCIATION_API_KEY",
  );
  const list = [main, backup].filter((u): u is Upstream => u !== null);
  if (main && backup && Date.now() < primaryDownUntil) list.reverse();
  return list;
}

/** A 5xx means the server itself is broken, so another server may succeed. */
function shouldFailOver(status: number) {
  return status >= 500;
}

/**
 * Reads the upstream body fully and returns a new Response with the same
 * status and body, ready to send to the browser.
 */
async function buffered(upstream: Response) {
  return new Response(await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: {
      "Content-Type":
        upstream.headers.get("Content-Type") ?? "application/json",
      "Cache-Control": "no-store",
    },
  });
}

/**
 * One request to one server, with the whole body read inside the try: a
 * timeout or dropped connection mid-body counts as this server failing, and
 * no unread body is left behind to reject later (unhandledRejection).
 * Returns null if the server could not be reached.
 */
async function attempt(
  server: Upstream,
  path: string,
  init: RequestInit,
  clientSignal?: AbortSignal,
) {
  try {
    return await buffered(await fetch(`${server.url}${path}`, init));
  } catch (err) {
    if (clientSignal?.aborted) throw err;
    return null;
  }
}

/**
 * Calls each server in turn until one answers without a 5xx. Returns the
 * last response (possibly a 5xx), or null if none could be reached. Throws
 * if clientSignal is aborted (the browser cancelled the request).
 */
export async function fetchWithFailover(
  servers: Upstream[],
  path: string,
  init: (server: Upstream) => RequestInit,
  clientSignal?: AbortSignal,
) {
  let last: Response | null = null;

  for (const [i, server] of servers.entries()) {
    const isLast = i === servers.length - 1;
    const res = await attempt(server, path, init(server), clientSignal);
    const ok = res !== null && !shouldFailOver(res.status);
    markResult(server, ok);
    if (ok) return res;

    console.warn(
      `Pronunciation ${server.name} server ${res ? `returned ${res.status}` : "could not be reached"}; ${isLast ? "no servers left" : "trying next server"}.`,
    );
    if (res) last = res;
  }

  return last;
}

/**
 * Health check: asks every server at once, so a hanging main server can't
 * use up the browser's health timeout before the backup gets a turn.
 * Returns the first healthy answer in preference order, else the last
 * answer received (possibly a 5xx), else null.
 */
export async function healthWithFailover(
  servers: Upstream[],
  timeoutMs: number,
) {
  const results = await Promise.all(
    servers.map((server) =>
      attempt(server, "/health", {
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      }),
    ),
  );

  servers.forEach((server, i) => {
    const res = results[i];
    markResult(server, res !== null && !shouldFailOver(res.status));
  });

  const healthy = results.find((r) => r !== null && !shouldFailOver(r.status));
  return healthy ?? results.findLast((r) => r !== null) ?? null;
}
