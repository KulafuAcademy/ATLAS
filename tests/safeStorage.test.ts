import test from "node:test";
import assert from "node:assert/strict";
import { readStorage, removeStorage, writeStorage } from "../lib/safeStorage";
import { saveTestResult } from "../lib/trainingProgress";

function withWindow(localStorage: unknown, run: () => void) {
  const original = globalThis.window;
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage } });
  try { run(); }
  finally {
    if (original === undefined) Reflect.deleteProperty(globalThis, "window");
    else Object.defineProperty(globalThis, "window", { configurable: true, value: original });
  }
}

const blocked = {
  getItem() { throw new Error("blocked"); },
  setItem() { throw new Error("blocked"); },
  removeItem() { throw new Error("blocked"); },
};

test("blocked storage reads as empty and ignores writes", () => {
  withWindow(blocked, () => {
    assert.equal(readStorage("atlas-language"), null);
    assert.doesNotThrow(() => writeStorage("atlas-language", "ja"));
    assert.doesNotThrow(() => removeStorage("atlas-language"));
  });
});

test("reading window.localStorage itself can throw (site data blocked)", () => {
  const original = globalThis.window;
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: Object.defineProperty({}, "localStorage", { get() { throw new Error("SecurityError"); } }),
  });
  try {
    assert.equal(readStorage("atlas-language"), null);
    assert.doesNotThrow(() => writeStorage("atlas-language", "ja"));
  } finally {
    if (original === undefined) Reflect.deleteProperty(globalThis, "window");
    else Object.defineProperty(globalThis, "window", { configurable: true, value: original });
  }
});

test("a full storage does not stop a finished listening test", () => {
  const values = new Map<string, string>();
  withWindow({
    getItem: (key: string) => values.get(key) ?? null,
    setItem() { throw new Error("QuotaExceededError"); },
    removeItem: (key: string) => values.delete(key),
  }, () => {
    assert.doesNotThrow(() => saveTestResult("r-vs-l", 8, 10));
  });
});

test("working storage still round-trips", () => {
  const values = new Map<string, string>();
  withWindow({
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  }, () => {
    writeStorage("atlas-language", "ja");
    assert.equal(readStorage("atlas-language"), "ja");
    removeStorage("atlas-language");
    assert.equal(readStorage("atlas-language"), null);
  });
});
