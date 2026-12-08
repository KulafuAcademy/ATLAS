import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, test } from "node:test";
import {
  fetchWithFailover,
  healthWithFailover,
  primaryCooldownMs,
  resetFailoverState,
  upstreams,
} from "../lib/pronunciation/upstream";

const MAIN = "https://main.test";
const BACKUP = "https://backup.test";
const envKeys = [
  "PRONUNCIATION_API_URL",
  "PRONUNCIATION_API_KEY",
  "BACKUP_PRONUNCIATION_API_URL",
  "BACKUP_PRONUNCIATION_API_KEY",
] as const;
const savedEnv = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));
const realFetch = globalThis.fetch;
const realNow = Date.now;
const realWarn = console.warn;

type Handler = (url: string, init?: RequestInit) => Promise<Response>;
let calls: { url: string; init?: RequestInit }[] = [];

function mockFetch(handler: Handler) {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    return handler(url, init);
  }) as typeof fetch;
}

/**
 * Rejects when the signal aborts, like a server that never answers.
 * AbortSignal.timeout's timer doesn't keep Node's event loop alive, so a
 * keep-alive interval stands in for the open socket a real fetch would hold.
 */
function hang(init?: RequestInit) {
  return new Promise<Response>((_, reject) => {
    const keepAlive = setInterval(() => {}, 1000);
    init?.signal?.addEventListener("abort", () => {
      clearInterval(keepAlive);
      reject(init.signal!.reason);
    });
  });
}

const post = (server: { key: string }): RequestInit => ({
  method: "POST",
  headers: { "X-API-Key": server.key },
  body: "x",
  signal: AbortSignal.timeout(2000),
});

beforeEach(() => {
  process.env.PRONUNCIATION_API_URL = `${MAIN}/`;
  process.env.PRONUNCIATION_API_KEY = "main-key";
  process.env.BACKUP_PRONUNCIATION_API_URL = BACKUP;
  process.env.BACKUP_PRONUNCIATION_API_KEY = "backup-key";
  resetFailoverState();
  calls = [];
  console.warn = () => {};
});

afterEach(() => {
  globalThis.fetch = realFetch;
  Date.now = realNow;
  console.warn = realWarn;
  for (const k of envKeys) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
});

test("uses the main server when it is healthy", async () => {
  mockFetch(async () => Response.json({ score: 1 }));
  const res = await fetchWithFailover(upstreams(), "/analyze", post);
  assert.equal(res?.status, 200);
  assert.deepEqual(await res?.json(), { score: 1 });
  assert.deepEqual(calls.map((c) => c.url), [`${MAIN}/analyze`]);
});

test("falls back to the backup, with the backup key, when main returns 502", async () => {
  mockFetch(async (url) =>
    url.startsWith(MAIN)
      ? new Response("bad gateway", { status: 502 })
      : Response.json({ from: "backup" }),
  );
  const res = await fetchWithFailover(upstreams(), "/analyze", post);
  assert.deepEqual(await res?.json(), { from: "backup" });
  assert.deepEqual(calls.map((c) => c.url), [
    `${MAIN}/analyze`,
    `${BACKUP}/analyze`,
  ]);
  const headers = calls[1].init?.headers as Record<string, string>;
  assert.equal(headers["X-API-Key"], "backup-key");
});

test("falls back when main cannot be reached", async () => {
  mockFetch(async (url) => {
    if (url.startsWith(MAIN)) throw new TypeError("fetch failed");
    return Response.json({ from: "backup" });
  });
  const res = await fetchWithFailover(upstreams(), "/analyze", post);
  assert.deepEqual(await res?.json(), { from: "backup" });
});

test("falls back when main times out", async () => {
  mockFetch(async (url, init) =>
    url.startsWith(MAIN) ? hang(init) : Response.json({ from: "backup" }),
  );
  const res = await fetchWithFailover(upstreams(), "/analyze", (s) => ({
    ...post(s),
    signal: AbortSignal.timeout(50),
  }));
  assert.deepEqual(await res?.json(), { from: "backup" });
});

test("falls back when main's body fails mid-read, without an unhandled rejection", async () => {
  const unhandled: unknown[] = [];
  const onUnhandled = (e: unknown) => unhandled.push(e);
  process.on("unhandledRejection", onUnhandled);
  try {
    mockFetch(async (url) => {
      if (!url.startsWith(MAIN)) return Response.json({ from: "backup" });
      const body = new ReadableStream({
        start(c) {
          c.enqueue(new TextEncoder().encode("partial"));
          c.error(new DOMException("aborted", "AbortError"));
        },
      });
      return new Response(body, { status: 200 });
    });
    const res = await fetchWithFailover(upstreams(), "/analyze", post);
    assert.deepEqual(await res?.json(), { from: "backup" });
    await new Promise((r) => setTimeout(r, 50));
    assert.deepEqual(unhandled, []);
  } finally {
    process.off("unhandledRejection", onUnhandled);
  }
});

test("does not fail over on 4xx (bad input or bad key)", async () => {
  for (const status of [400, 401, 422]) {
    calls = [];
    resetFailoverState();
    mockFetch(async () => Response.json({ detail: "nope" }, { status }));
    const res = await fetchWithFailover(upstreams(), "/analyze", post);
    assert.equal(res?.status, status);
    assert.equal(calls.length, 1, `status ${status} should not fail over`);
  }
});

test("returns the last 5xx when both servers fail, and null when neither is reachable", async () => {
  mockFetch(async (url) =>
    new Response(url.startsWith(MAIN) ? "main" : "backup", { status: 503 }),
  );
  const res = await fetchWithFailover(upstreams(), "/analyze", post);
  assert.equal(res?.status, 503);
  assert.equal(await res?.text(), "backup");

  resetFailoverState();
  mockFetch(async () => {
    throw new TypeError("fetch failed");
  });
  assert.equal(await fetchWithFailover(upstreams(), "/analyze", post), null);
});

test("skips main during the cooldown, then tries it again afterwards", async () => {
  let now = 1_000_000;
  Date.now = () => now;
  let mainUp = false;
  mockFetch(async (url) =>
    url.startsWith(MAIN) && !mainUp
      ? new Response("", { status: 502 })
      : Response.json({ from: url.startsWith(MAIN) ? "main" : "backup" }),
  );

  await fetchWithFailover(upstreams(), "/analyze", post); // main fails

  calls = [];
  const during = await fetchWithFailover(upstreams(), "/analyze", post);
  assert.deepEqual(await during?.json(), { from: "backup" });
  assert.deepEqual(calls.map((c) => c.url), [`${BACKUP}/analyze`]);

  now += primaryCooldownMs + 1;
  mainUp = true;
  calls = [];
  const after = await fetchWithFailover(upstreams(), "/analyze", post);
  assert.deepEqual(await after?.json(), { from: "main" });
  assert.deepEqual(calls.map((c) => c.url), [`${MAIN}/analyze`]);
});

test("tries main as a last resort when the backup fails during the cooldown", async () => {
  let mainUp = false;
  mockFetch(async (url) => {
    if (url.startsWith(BACKUP)) throw new TypeError("fetch failed");
    return mainUp
      ? Response.json({ from: "main" })
      : new Response("", { status: 502 });
  });
  await fetchWithFailover(upstreams(), "/analyze", post); // main fails, cooldown on
  mainUp = true;
  calls = [];
  const res = await fetchWithFailover(upstreams(), "/analyze", post);
  assert.deepEqual(await res?.json(), { from: "main" });
  assert.deepEqual(calls.map((c) => c.url), [
    `${BACKUP}/analyze`,
    `${MAIN}/analyze`,
  ]);
});

test("stops without trying the backup when the browser cancels", async () => {
  const client = new AbortController();
  mockFetch(async (_url, init) => {
    queueMicrotask(() => client.abort());
    return hang(init);
  });
  await assert.rejects(
    fetchWithFailover(
      upstreams(),
      "/analyze",
      (s) => ({ ...post(s), signal: client.signal }),
      client.signal,
    ),
  );
  assert.equal(calls.length, 1);
});

test("works with only one server configured", async () => {
  delete process.env.PRONUNCIATION_API_URL;
  mockFetch(async () => Response.json({ from: "backup" }));
  assert.deepEqual(upstreams().map((s) => s.name), ["backup"]);
  const res = await fetchWithFailover(upstreams(), "/analyze", post);
  assert.deepEqual(await res?.json(), { from: "backup" });

  delete process.env.BACKUP_PRONUNCIATION_API_URL;
  assert.deepEqual(upstreams(), []);
});

test("health: a hanging main does not block the backup past the timeout", async () => {
  mockFetch(async (url, init) =>
    url.startsWith(MAIN) ? hang(init) : Response.json({ ok: true, from: "backup" }),
  );
  const started = realNow();
  const res = await healthWithFailover(upstreams(), 300);
  assert.ok(realNow() - started < 1000, "should finish around the timeout");
  assert.deepEqual(await res?.json(), { ok: true, from: "backup" });
  assert.equal(upstreams()[0].name, "backup", "main should be in cooldown");
});

test("health: prefers main when both are healthy", async () => {
  mockFetch(async (url) =>
    Response.json({ ok: true, from: url.startsWith(MAIN) ? "main" : "backup" }),
  );
  const res = await healthWithFailover(upstreams(), 1000);
  assert.deepEqual(await res?.json(), { ok: true, from: "main" });
});

test("health: returns null when no server answers", async () => {
  mockFetch(async () => {
    throw new TypeError("fetch failed");
  });
  assert.equal(await healthWithFailover(upstreams(), 1000), null);
});

/** Starts a local HTTP server; returns its base URL and a close function. */
async function listen(handler: Parameters<typeof createServer>[1]) {
  const server: Server = createServer(handler);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}

test("real HTTP: the same multipart upload reaches the backup intact after main returns 502", async () => {
  let mainHits = 0;
  const main = await listen((req, res) => {
    mainHits++;
    req.resume();
    req.on("end", () => {
      res.writeHead(502).end("bad gateway");
    });
  });
  let received = "";
  let receivedKey = "";
  let receivedType = "";
  const backup = await listen((req, res) => {
    receivedKey = String(req.headers["x-api-key"]);
    receivedType = String(req.headers["content-type"]);
    req.setEncoding("latin1");
    req.on("data", (d) => (received += d));
    req.on("end", () => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ from: "backup" }));
    });
  });

  try {
    process.env.PRONUNCIATION_API_URL = main.url;
    process.env.BACKUP_PRONUNCIATION_API_URL = backup.url;
    globalThis.fetch = realFetch;

    const audio = new Uint8Array([0, 1, 2, 250, 251, 252]);
    const form = new FormData();
    form.set("audio", new Blob([audio], { type: "audio/wav" }), "clip.wav");
    form.set("userId", "user-123");

    const res = await fetchWithFailover(upstreams(), "/analyze", (s) => ({
      method: "POST",
      headers: { "X-API-Key": s.key },
      body: form,
      signal: AbortSignal.timeout(5000),
    }));

    assert.equal(mainHits, 1);
    assert.equal(res?.status, 200);
    assert.deepEqual(await res?.json(), { from: "backup" });
    assert.equal(receivedKey, "backup-key");
    assert.match(receivedType, /^multipart\/form-data; boundary=/);
    assert.ok(received.includes('name="userId"\r\n\r\nuser-123'));
    assert.ok(received.includes('filename="clip.wav"'));
    assert.ok(
      received.includes(String.fromCharCode(...audio)),
      "audio bytes should arrive unchanged",
    );
  } finally {
    await main.close();
    await backup.close();
  }
});
