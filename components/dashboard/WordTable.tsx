"use client";

import Link from "next/link";
import { useState } from "react";

import { useLanguage } from "@/components/language/LanguageProvider";
import { ResultMix, tableClass, tdClass, thClass } from "@/components/dashboard/ui";
import { itemHref, type Stats, type WordStats } from "@/lib/dashboard/aggregate";
import { formatInt, formatRate, formatScore } from "@/lib/dashboard/format";
import { RESULT_KEYS, RESULT_LABELS } from "@/lib/dashboard/results";

const TOP = 15;

/** The perfect rate with a perfect / good / try again bar and the counts as text. */
export function ResultCell({ stats }: { stats: Stats }) {
  const { text } = useLanguage();
  return (
    <span className="flex items-center gap-2">
      <span className="w-10 text-right">{formatRate(stats.rate)}</span>
      <ResultMix stats={stats} />
      <span className="text-xs text-white/70" title={RESULT_KEYS.map((k) => `${text(RESULT_LABELS[k])} ${stats[k]}`).join(" · ")}>
        {formatInt(stats.perfect)} · {formatInt(stats.good)} · {formatInt(stats.tryAgain)}
      </span>
    </span>
  );
}

/** Column heading for ResultCell. */
export function ResultHeading() {
  const { text } = useLanguage();
  return (
    <>
      {text({ en: "Perfect rate", ja: "満点率" })}
      <span className="ml-1 normal-case tracking-normal">
        {text({ en: "(perfect · good · try again)", ja: "（かんぺき・いいね・もう いちど）" })}
      </span>
    </>
  );
}

/** Hardest words / tongue twisters, lowest perfect rate first. */
export function WordTable({ rows, kind, caption }: { rows: WordStats[]; kind: "words" | "tongue_twisters"; caption: string }) {
  const { text } = useLanguage();
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? rows : rows.slice(0, TOP);
  const isWords = kind === "words";

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className={tableClass}>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col" className={thClass}>
                {isWords ? text({ en: "Word", ja: "単語" }) : text({ en: "Tongue twister", ja: "早口文" })}
              </th>
              {isWords ? (
                <th scope="col" className={thClass}>
                  {text({ en: "Pair word", ja: "ペアの単語" })}
                </th>
              ) : null}
              <th scope="col" className={thClass}>
                {text({ en: "Sound focus", ja: "音" })}
              </th>
              <th scope="col" className={`${thClass} text-right`}>
                {text({ en: "Attempts", ja: "練習回数" })}
              </th>
              <th scope="col" className={thClass}>
                <ResultHeading />
              </th>
              <th scope="col" className={`${thClass} text-right`}>
                {text({ en: "Avg score", ja: "平均点" })}
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((w) => (
              <tr key={`${w.pairId}-${w.target}`}>
                <th scope="row" className={`${tdClass} font-semibold text-white ${isWords ? "" : "min-w-64 max-w-md whitespace-normal"}`}>
                  <Link
                    href={itemHref(w.pairId, w.target)}
                    className="underline decoration-white/25 underline-offset-4 transition hover:decoration-white focus:outline-none focus-visible:decoration-white"
                  >
                    {w.text}
                  </Link>
                </th>
                {isWords ? <td className={tdClass}>{w.pairWord ?? "—"}</td> : null}
                <td className={`${tdClass} whitespace-nowrap`}>{w.focus}</td>
                <td className={`${tdClass} text-right`}>{formatInt(w.attempts)}</td>
                <td className={tdClass}>
                  <ResultCell stats={w} />
                </td>
                <td className={`${tdClass} text-right`}>{formatScore(w.avgScore)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > TOP ? (
        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll((v) => !v)}
          className="h-10 border border-white/20 px-4 text-sm font-semibold text-white transition hover:border-white focus:outline-none focus-visible:border-white"
        >
          {showAll
            ? text({ en: `Show top ${TOP}`, ja: `上位${TOP}件を表示` })
            : text({ en: `Show all ${rows.length}`, ja: `すべて表示（${rows.length}件）` })}
        </button>
      ) : null}
    </div>
  );
}
