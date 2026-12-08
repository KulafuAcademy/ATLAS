/**
 * Server-side half of the pronunciation API. Only imported by the route
 * handlers in app/api/pronounce/*: the browser calls those routes, and they
 * forward to the real server with the API key. The server URL and key never
 * reach the browser (no NEXT_PUBLIC_ prefix).
 *
 * Every handler checks for a signed-in staff session before forwarding, so
 * only AICA staff can reach the AI server. proxy.ts checks this too; the
 * check here keeps the AI server protected even if that layer is bypassed
 * or its matcher changes.
 */

import { requireStaff } from "@/lib/staff-auth";
import {
  fetchWithFailover,
  healthWithFailover,
  upstreams,
} from "@/lib/pronunciation/upstream";

const upstreamTimeoutMs = 60_000;

/** Must stay under the browser's health timeout (8s in api.ts). */
const healthTimeoutMs = 7000;

function jsonError(status: number, detail: string) {
  return Response.json({ detail }, { status });
}

/**
 * Checks for a staff session. Returns the verified user, or an error
 * response. Re-wraps requireStaff's { error } body as { detail }, the field
 * the client reads.
 */
async function staffGuard() {
  const { user, response } = await requireStaff();
  if (!response) return { user: user!, denied: null };

  const body = (await response.json().catch(() => null)) as {
    error?: string;
  } | null;
  return {
    user: null,
    denied: jsonError(
      response.status,
      body?.error ?? "Staff access is required.",
    ),
  };
}

/** GET /health on the real server. */
export async function proxyHealth() {
  const { denied } = await staffGuard();
  if (denied) return denied;

  const servers = upstreams();
  if (servers.length === 0) return Response.json({ ok: false }, { status: 503 });

  const upstream = await healthWithFailover(servers, healthTimeoutMs);
  return upstream ?? Response.json({ ok: false }, { status: 503 });
}

/**
 * POST /analyze or /analyze-word on the real server, with the API key added.
 * Returns 503 when the server can't be reached, which the client treats
 * like "offline".
 *
 * Adds userId (the staff user's auth.users.id) from the verified session
 * cookie. Any userId the browser sent is overwritten, so it can't be faked.
 */
export async function proxyAnalyze(
  request: Request,
  path: "/analyze" | "/analyze-word",
) {
  const { user, denied } = await staffGuard();
  if (denied) return denied;

  const servers = upstreams();
  if (servers.length === 0) {
    console.error(
      "Neither PRONUNCIATION_API_URL/PRONUNCIATION_API_KEY nor BACKUP_PRONUNCIATION_API_URL/BACKUP_PRONUNCIATION_API_KEY is set.",
    );
    return jsonError(500, "The pronunciation server is not configured.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, "Expected multipart/form-data.");
  }

  // set() replaces every existing userId entry, including one from the browser.
  form.set("userId", user.id);

  let upstream: Response | null;
  try {
    // No Content-Type: fetch adds it with the multipart boundary.
    // FormData is re-encoded on each fetch, so it can be sent to the backup too.
    upstream = await fetchWithFailover(
      servers,
      path,
      (server) => ({
        method: "POST",
        headers: { "X-API-Key": server.key },
        body: form,
        cache: "no-store",
        signal: AbortSignal.any([
          request.signal,
          AbortSignal.timeout(upstreamTimeoutMs),
        ]),
      }),
      request.signal,
    );
  } catch {
    // The browser cancelled the request.
    return jsonError(499, "Request cancelled.");
  }

  if (!upstream) {
    return jsonError(503, "Could not reach the pronunciation server.");
  }

  if (upstream.status === 401) {
    // The browser can't fix this, so make it visible in the server logs.
    console.error(
      "Pronunciation server rejected the API key (401). Check PRONUNCIATION_API_KEY / BACKUP_PRONUNCIATION_API_KEY.",
    );
  }

  return upstream;
}
