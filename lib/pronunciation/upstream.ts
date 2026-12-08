/**
 * Calls to the pronunciation server. Kept free of Next.js and auth imports
 * so it can be unit-tested with a mocked fetch; the staff check and request
 * handling live in proxy.ts.
 *
 * The server comes from PRONUNCIATION_API_URL and PRONUNCIATION_API_KEY.
 */

export type Upstream = { url: string; key: string };

/** The configured server, or null when either variable is unset. */
export function pronunciationServer(): Upstream | null {
  const url = process.env.PRONUNCIATION_API_URL?.replace(/\/+$/, "");
  const key = process.env.PRONUNCIATION_API_KEY;
  return url && key ? { url, key } : null;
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
 * One request to the server, with the whole body read inside the try: a
 * timeout or dropped connection mid-body counts as the server being
 * unreachable, and no unread body is left behind to reject later
 * (unhandledRejection). Returns null if the server could not be reached.
 * Throws if clientSignal is aborted (the browser cancelled the request).
 */
export async function callServer(
  server: Upstream,
  path: string,
  init: RequestInit,
  clientSignal?: AbortSignal,
) {
  try {
    return await buffered(await fetch(`${server.url}${path}`, init));
  } catch (err) {
    if (clientSignal?.aborted) throw err;
    console.warn(`Pronunciation server could not be reached (${path}).`);
    return null;
  }
}
