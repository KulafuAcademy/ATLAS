"use client"; // Error boundaries must be Client Components.

import { useEffect } from "react";

import { applyTheme, findTheme, themeStorageKey } from "@/lib/themes";
import { readStorage } from "@/lib/safeStorage";

import "./globals.css";

const buttonClassName =
  "inline-flex h-11 items-center justify-center border px-4 text-sm font-semibold transition";

// Last resort for an error in the root layout itself (where app/error.tsx
// can't help). It replaces the whole document, so it brings its own <html>,
// the global styles and the saved theme. The language setting lives in the
// layout's provider, so both languages are shown.
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  useEffect(() => {
    const theme = findTheme(readStorage(themeStorageKey));
    if (theme) applyTheme(theme);
  }, []);

  return (
    <html lang="en">
      <body className="min-h-screen bg-black font-sans text-white">
        <title>ATLAS</title>
        <main className="mx-auto max-w-6xl space-y-8 px-6 py-16 md:px-10 md:py-24">
          <section className="max-w-4xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
              ATLAS
            </p>
            <h1 className="max-w-3xl text-3xl font-semibold leading-tight md:text-4xl">
              Something went wrong.
            </h1>
            <p lang="ja" className="max-w-3xl text-2xl font-semibold leading-tight">
              エラーが発生しました。
            </p>
            <p className="max-w-2xl text-base leading-7 text-white/75">
              Try again. If it keeps happening, go back to the home page.
            </p>
            <p lang="ja" className="max-w-2xl text-base leading-7 text-white/75">
              もう一度ためしてください。何度も起きる場合は、ホームにもどってください。
            </p>
          </section>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={retry}
              className={`${buttonClassName} border-accent bg-accent text-on-accent hover:bg-black hover:text-white`}
            >
              Try again / <span lang="ja">もう一度ためす</span>
            </button>
            {/* A full page load, not <Link>: the layout that client-side
                navigation re-renders is what broke. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className={`${buttonClassName} border-white/10 bg-black text-white hover:border-white/35`}
            >
              Back to home / <span lang="ja">ホームにもどる</span>
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
