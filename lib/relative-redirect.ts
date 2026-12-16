import { NextResponse } from "next/server";

/**
 * A redirect with a relative Location header (e.g. "/staff/login"), so the
 * browser resolves it against the address it is actually on: localhost, a
 * LAN IP, a dev tunnel or the deployed domain.
 *
 * `NextResponse.redirect(new URL(path, request.url))` builds an absolute URL
 * from the server's own view of the request instead. The dev server always
 * reports `localhost:3000` there, so a phone using a LAN IP or tunnel was
 * sent to its own localhost and couldn't connect.
 *
 * For route handlers only. Don't use it in proxy.ts: Next parses a proxy
 * redirect as an absolute URL ("Invalid URL" otherwise) and already makes
 * same-host proxy redirects relative by itself.
 */
export function relativeRedirect(path: string, status = 307) {
  return new NextResponse(null, { status, headers: { Location: path } });
}
