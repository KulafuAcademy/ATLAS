"use client";

import { useEffect, useRef, useState } from "react";

import { useLanguage } from "@/components/language/LanguageProvider";
import { primaryButtonClassName, secondaryButtonClassName } from "@/components/pronunciation/PronunciationPanel";
import { readStorage, writeStorage } from "@/lib/safeStorage";
import {
  applyTheme,
  defaultThemeId,
  findTheme,
  themes,
  themeStorageKey,
  type Theme,
} from "@/lib/themes";

import { ThemePreview } from "./ThemePreview";

const pickerCopy = {
  en: {
    open: "Choose a color theme",
    title: "Color theme",
    hint: "Tap a theme to preview it on the test page.",
    preview: "Preview",
    current: "Current",
    apply: "Use this theme",
    cancel: "Cancel",
    close: "Close",
  },
  ja: {
    open: "色のテーマをえらぶ",
    title: "色のテーマ",
    hint: "テーマをタップすると、テストページで見られます。",
    preview: "プレビュー",
    current: "使用中",
    apply: "このテーマにする",
    cancel: "キャンセル",
    close: "閉じる",
  },
};

function savedTheme(): Theme {
  return (
    findTheme(readStorage(themeStorageKey)) ??
    findTheme(defaultThemeId)!
  );
}

/**
 * The header's theme button. It opens a window listing every theme with a
 * preview of the test page; the site changes only on "Use this theme", and
 * the choice is saved in this browser (lib/themes.ts applies it on load).
 */
export function ThemePicker() {
  const { language, text } = useLanguage();
  const copy = pickerCopy[language];
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [currentId, setCurrentId] = useState(defaultThemeId);
  const [previewId, setPreviewId] = useState(defaultThemeId);
  const previewTheme = findTheme(previewId) ?? themes[0];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  function open() {
    const current = savedTheme();
    setCurrentId(current.id);
    setPreviewId(current.id);
    setIsOpen(true);
  }

  /**
   * Shows a theme in the preview. On narrow screens the preview sits below
   * the list in the same scroller, so scroll down to it; from md up it is
   * already beside the list.
   */
  function preview(id: string) {
    setPreviewId(id);

    const scroller = scrollerRef.current;
    const target = previewRef.current;
    if (!scroller || !target || window.matchMedia("(min-width: 768px)").matches) {
      return;
    }

    // Scroll only the dialog's scroller, never the page behind it.
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollTo({
      top:
        scroller.scrollTop +
        target.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  function apply() {
    applyTheme(previewTheme);
    writeStorage(themeStorageKey, previewTheme.id);
    setCurrentId(previewTheme.id);
    setIsOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={copy.open}
        title={copy.open}
        className="flex h-9 w-9 shrink-0 items-center justify-center border border-white/20 text-white transition hover:border-white focus:outline-none focus-visible:border-white"
      >
        {/* A palette. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.7 0-.5-.2-.8-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7h2A4.6 4.6 0 0 0 21 10.6C21 6.4 17 3 12 3z" />
          <circle cx="7.5" cy="11" r="1" />
          <circle cx="10.5" cy="7.5" r="1" />
          <circle cx="15" cy="7.5" r="1" />
        </svg>
      </button>

      <dialog
        ref={dialogRef}
        aria-label={copy.title}
        onCancel={(event) => {
          event.preventDefault();
          setIsOpen(false);
        }}
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          // A click on the dialog itself (not its content) is on the backdrop.
          if (event.target === event.currentTarget) setIsOpen(false);
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-5xl overflow-hidden border border-white/10 bg-black p-0 text-white backdrop:bg-black/80"
      >
        {isOpen ? (
          <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-white">
                  {copy.title}
                </p>
                <p className="mt-1 text-sm text-white/75">{copy.hint}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={copy.close}
                className="grid h-9 w-9 shrink-0 place-items-center border border-white/10 text-white/80 transition hover:border-white/35 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              >
                <span aria-hidden="true" className="text-lg leading-none">
                  ×
                </span>
              </button>
            </div>

            {/* minmax(0, ...) columns: long names wrap instead of widening the list. */}
            <div
              ref={scrollerRef}
              className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] overflow-y-auto overflow-x-hidden md:grid-cols-[17rem_minmax(0,1fr)] md:overflow-hidden"
            >
              {/* One list, in the order lib/themes.ts gives: best choices first. */}
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-1.5 border-white/10 p-4 md:overflow-y-auto md:overflow-x-hidden md:border-r">
                {themes.map((theme) => (
                  <ThemeOption
                    key={theme.id}
                    theme={theme}
                    label={text(theme.name)}
                    currentLabel={copy.current}
                    isPreviewed={theme.id === previewId}
                    isCurrent={theme.id === currentId}
                    onClick={() => preview(theme.id)}
                  />
                ))}
              </div>

              <div ref={previewRef} className="min-w-0 space-y-3 p-4 md:overflow-y-auto">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/75">
                  {copy.preview}: {text(previewTheme.name)}
                </p>
                <div aria-hidden="true" className="border border-white/10">
                  {/* A new key replays the celebration for each theme. */}
                  <ThemePreview key={previewTheme.id} theme={previewTheme} />
                </div>
              </div>
            </div>

            <div className="grid gap-3 border-t border-white/10 px-5 py-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className={secondaryButtonClassName}
              >
                {copy.cancel}
              </button>
              <button type="button" onClick={apply} className={primaryButtonClassName}>
                {copy.apply}
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}

function ThemeOption({
  theme,
  label,
  currentLabel,
  isPreviewed,
  isCurrent,
  onClick,
}: {
  theme: Theme;
  label: string;
  currentLabel: string;
  isPreviewed: boolean;
  isCurrent: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isPreviewed}
      className={`flex min-h-11 w-full items-center gap-3 border px-3 py-2 text-left text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
        isPreviewed
          ? "border-white bg-white/[0.08] text-white"
          : "border-white/10 text-white/90 hover:border-white/35"
      }`}
    >
      <span aria-hidden="true" className="flex shrink-0 -space-x-1.5">
        {[theme.background, theme.text, theme.accent].map((color, index) => (
          <span
            key={index}
            className="h-5 w-5 rounded-full border border-white/25"
            style={{ backgroundColor: color }}
          />
        ))}
      </span>
      <span className="min-w-0 flex-1 break-words">{label}</span>
      {isCurrent ? (
        <span className="shrink-0 text-xs text-white/75">{currentLabel}</span>
      ) : null}
    </button>
  );
}
