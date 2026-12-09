import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, test } from "node:test";
import { callServer, pronunciationServer } from "../lib/pronunciation/upstream";

const MAIN = "https://main.test";
const envKeys = ["PRONUNCIATION_API_URL", "PRONUNCIATION_API_KEY"] as const;
const savedEnv = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));
const realFetch = globalThis.fetch;
const realWarn = console.warn;

let calls: string[] = [];

function mockFetch(handler: (url: string, init?: RequestInit) => Promise<Response>) {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push(String(input));
    return handler(String(input), init);
  }) as typeof fetch;
}

/** Rejects when the signal aborts, like a server that never answers. */
function hang(init?: RequestInit) {
  return new Promise<Response>((_, reject) => {
    const keepAlive = setInterval(() => {}, 1000);
    init?.signal?.addEventListener("abort", () => {
      clearInterval(keepAlive);
      reject(init.signal!.reason);
    });
  });
}

const server = () => pronunciationServer()!;
const post = (signal: AbortSignal = AbortSignal.timeout(2000)): RequestInit => ({
  method: "POST",
  body: "x",
  signal,
});

beforeEach(() => {
  process.env.PRONUNCIATION_API_URL = `${MAIN}/`;
  process.env.PRONUNCIATION_API_KEY = "main-key";
  calls = [];
  console.warn = () => {};
});

afterEach(() => {
  globalThis.fetch = realFetch;
  console.warn = realWarn;
  for (const k of envKeys) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
});

test("reads the server from the environment, without a trailing slash", () => {
  assert.deepEqual(pronunciationServer(), { url: MAIN, key: "main-key" });
  delete process.env.PRONUNCIATION_API_KEY;
  assert.equal(pronunciationServer(), null);
});

test("returns the server's answer, including 4xx and 5xx", async () => {
  for (const status of [200, 401, 502]) {
    mockFetch(async () => Response.json({ status }, { status }));
    const res = await callServer(server(), "/analyze", post());
    assert.equal(res?.status, status);
    assert.deepEqual(await res?.json(), { status });
  }
  assert.deepEqual(calls, Array(3).fill(`${MAIN}/analyze`));
});

test("returns null when the server cannot be reached or times out", async () => {
  mockFetch(async () => {
    throw new TypeError("fetch failed");
  });
  assert.equal(await callServer(server(), "/analyze", post()), null);

  mockFetch(async (_url, init) => hang(init));
  assert.equal(
    await callServer(server(), "/analyze", post(AbortSignal.timeout(50))),
    null,
  );
});

test("returns null when the body fails mid-read, without an unhandled rejection", async () => {
  const unhandled: unknown[] = [];
  const onUnhandled = (e: unknown) => unhandled.push(e);
  process.on("unhandledRejection", onUnhandled);
  try {
    mockFetch(async () => {
      const body = new ReadableStream({
        start(c) {
          c.enqueue(new TextEncoder().encode("partial"));
          c.error(new DOMException("aborted", "AbortError"));
        },
      });
      return new Response(body, { status: 200 });
    });
    assert.equal(await callServer(server(), "/analyze", post()), null);
    await new Promise((r) => setTimeout(r, 50));
    assert.deepEqual(unhandled, []);
  } finally {
    process.off("unhandledRejection", onUnhandled);
  }
});

test("throws when the browser cancels", async () => {
  const client = new AbortController();
  mockFetch(async (_url, init) => {
    queueMicrotask(() => client.abort());
    return hang(init);
  });
  await assert.rejects(
    callServer(server(), "/analyze", post(client.signal), client.signal),
  );
});

test("real HTTP: the multipart upload arrives intact with the key", async () => {
  let received = "";
  let receivedKey = "";
  const http = createServer((req, res) => {
    receivedKey = String(req.headers["x-api-key"]);
    req.setEncoding("latin1");
    req.on("data", (d) => (received += d));
    req.on("end", () => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
    });
  });
  await new Promise<void>((r) => http.listen(0, "127.0.0.1", r));
  try {
    const { port } = http.address() as AddressInfo;
    process.env.PRONUNCIATION_API_URL = `http://127.0.0.1:${port}`;
    const audio = new Uint8Array([0, 1, 2, 250, 251, 252]);
    const form = new FormData();
    form.set("audio", new Blob([audio], { type: "audio/wav" }), "clip.wav");
    form.set("soundFocus", "R vs L");

    const res = await callServer(server(), "/analyze", {
      method: "POST",
      headers: { "X-API-Key": server().key },
      body: form,
      signal: AbortSignal.timeout(5000),
    });

    assert.deepEqual(await res?.json(), { ok: true });
    assert.equal(receivedKey, "main-key");
    assert.ok(received.includes('name="soundFocus"\r\n\r\nR vs L'));
    assert.ok(received.includes(String.fromCharCode(...audio)));
  } finally {
    await new Promise<void>((r) => http.close(() => r()));
  }
});
