"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { useLanguage } from "@/components/language/LanguageProvider";
import { SpeakerIcon } from "@/components/sounds/SpeakerIcon";
import { getSoundAudioPath, useExclusiveAudio } from "@/components/training/audio";
import { formatCategory, getSymbolCopy, uiText } from "@/lib/i18n";
import type { IpaCategory, IpaSymbol } from "@/types/ipa";

import { groupSounds } from "./soundGroups";

const categoryOptions = ["all", "vowel", "consonant"] as const;

type SoundLibraryProps = {
  symbols: IpaSymbol[];
};

export function SoundLibrary({ symbols }: SoundLibraryProps) {
  const { language, text } = useLanguage();
  const [category, setCategory] = useState<IpaCategory | "all">("all");
  const [query, setQuery] = useState("");
  // Plays the recorded word when one exists, otherwise speech synthesis.
  // Only one word plays at a time; the others are locked until it ends.
  const audio = useExclusiveAudio();

  const visibleSymbols = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return symbols.filter((symbol) => {
      const matchesCategory = category === "all" || symbol.category === category;
      const enCopy = getSymbolCopy(symbol, "en");
      const jaCopy = getSymbolCopy(symbol, "ja");
      const searchableText = [
        symbol.symbol,
        symbol.slug,
        enCopy.label,
        enCopy.description,
        jaCopy.label,
        jaCopy.description,
        ...symbol.exampleWords,
      ]
        .join(" ")
        .toLowerCase();

      return (
        matchesCategory &&
        (normalizedQuery.length === 0 || searchableText.includes(normalizedQuery))
      );
    });
  }, [symbols, category, query]);

  return (
    <div className="space-y-10">
      <section className="grid gap-4 border border-white/10 p-4 md:grid-cols-[1fr_auto] md:items-end">
        <label className="space-y-2">
          <span className="text-xs uppercase tracking-[0.22em] text-white/70">
            {text(uiText.search)}
          </span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={text(uiText.searchPlaceholder)}
            className="h-12 w-full border border-white/10 bg-black px-4 text-white outline-none transition placeholder:text-white/70 focus:border-white/50"
          />
        </label>

        <div className="space-y-2">
          <span className="block text-xs uppercase tracking-[0.22em] text-white/70">
            {text(uiText.class)}
          </span>
          <div className="flex gap-2">
            {categoryOptions.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setCategory(value)}
                className={`h-12 border px-4 text-sm font-medium capitalize transition ${
                  category === value
                    ? "border-accent bg-accent text-on-accent"
                    : "border-white/10 text-white/75 hover:border-white/35 hover:text-white"
                }`}
              >
                {value === "all" ? text(uiText.all) : formatCategory(value, language)}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="border-b border-white/10 pb-4">
        <p className="text-sm text-white/75">
          {text(uiText.showing)}{" "}
          <span className="font-medium text-white">{visibleSymbols.length}</span>{" "}
          {text(uiText.of)}{" "}
          <span className="font-medium text-white">{symbols.length}</span>
        </p>
      </div>

      {visibleSymbols.length === 0 ? (
        <div className="border border-white/10 p-8 text-white/75">
          {text(uiText.noEntries)}
        </div>
      ) : category === "all" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSymbols.map((symbol) => (
            <SoundCard key={symbol.slug} symbol={symbol} audio={audio} />
          ))}
        </div>
      ) : (
        <div className="space-y-12">
          {groupSounds(visibleSymbols, category, language).map((group) => (
            <section key={group.id} className="space-y-6">
              <div className="border-t border-white/10 pt-8">
                <h2 className="text-sm uppercase tracking-[0.28em] text-white/70">
                  {group.title}
                </h2>
                <p className="mt-3 max-w-2xl leading-7 text-white/75">
                  {group.description}
                </p>
              </div>

              <div className="space-y-6">
                {group.rows.map((row) => (
                  <div
                    key={row.id}
                    className="grid gap-3 lg:grid-cols-[160px_1fr] lg:gap-4"
                  >
                    <div className="flex items-baseline gap-3 lg:block lg:border lg:border-white/10 lg:p-4">
                      <p className="text-xs uppercase tracking-[0.22em] text-white/70">
                        {text(uiText.class)}
                      </p>
                      <p className="text-base capitalize text-white lg:mt-2 lg:text-lg">
                        {row.label}
                      </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {row.symbols.map((symbol) => (
                        <SoundCard
                          key={symbol.slug}
                          symbol={symbol}
                          audio={audio}
                          headingLevel="h3"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

type SoundCardProps = {
  symbol: IpaSymbol;
  audio: ReturnType<typeof useExclusiveAudio>;
  // h3 when the card sits under a group heading.
  headingLevel?: "h2" | "h3";
};

function SoundCard({
  symbol,
  audio: { activeId, busy, play },
  headingLevel: Heading = "h2",
}: SoundCardProps) {
  const { language, text } = useLanguage();
  const copy = getSymbolCopy(symbol, language);

  return (
      <article
        key={symbol.slug}
        className="flex flex-col justify-between border border-white/10 p-6 transition hover:border-white/35"
      >
        <div>
          <div className="flex items-start justify-between gap-4">
            <Link
              href={`/sounds/${symbol.slug}`}
              className="text-6xl font-semibold text-white transition hover:text-white/70"
            >
              {symbol.symbol}
            </Link>
            <p className="text-xs uppercase tracking-[0.24em] text-white/70">
              {formatCategory(symbol.category, language)}
            </p>
          </div>
          <Heading className="mt-4 text-lg font-medium text-white/90">
            {copy.label}
          </Heading>
          <p className="mt-2 line-clamp-2 leading-7 text-white/75">
            {copy.description}
          </p>
        </div>

        <div>
          <div className="mt-5 flex flex-wrap gap-2">
            {symbol.exampleWords.map((word) => {
              // A word can be on more than one card (e.g. "see"),
              // so the sound is part of the id.
              const id = `${symbol.slug}:${word}`;
              const playing = activeId === id;
              const locked = busy && !playing;

              return (
                <button
                  key={word}
                  type="button"
                  disabled={locked}
                  aria-pressed={playing}
                  onClick={() =>
                    play(id, getSoundAudioPath(symbol.category, word), word, { rate: 0.8 })
                  }
                  className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs transition ${
                    playing
                      ? "border-accent bg-accent text-on-accent"
                      : `border-white/10 text-white/80 ${
                          locked ? "" : "hover:border-white/35 hover:text-white"
                        }`
                  }`}
                >
                  <SpeakerIcon
                    className={`h-3 w-3 ${playing ? "animate-pulse" : ""}`}
                  />
                  {word}
                </button>
              );
            })}
          </div>
          <Link
            href={`/sounds/${symbol.slug}`}
            className="mt-5 inline-flex text-sm font-medium text-white underline underline-offset-4 transition hover:text-white/70"
          >
            {text(uiText.studySound)}
          </Link>
        </div>
      </article>
  );
}
