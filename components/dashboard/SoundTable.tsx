"use client";

import { useState } from "react";

import { useLanguage } from "@/components/language/LanguageProvider";
import { tableClass, tdClass, thClass } from "@/components/dashboard/ui";
import { formatInt, formatRate, formatScore } from "@/lib/dashboard/format";
import { LEFT_OUT, type SoundStats } from "@/lib/dashboard/sounds";

const TOP = 12;

/** "v → b", or "v → left out". */
export function SubstitutionLabel({ phoneme, heard }: { phoneme: string; heard: string | null }) {
  const { text } = useLanguage();
  const leftOut = heard === null || heard === LEFT_OUT;
  return (
    <span className="whitespace-nowrap">
      <span className="font-semibold text-white">/{phoneme}/</span>
      <span aria-hidden="true" className="px-1.5 text-white/70">
        →
      </span>
      <span className="sr-only">{text({ en: " said as ", ja: " → " })}</span>
      {leftOut ? (
        <span className="italic text-white/75">{text({ en: "left out", ja: "抜けた" })}</span>
      ) : (
        <span className="font-semibold text-white">/{heard}/</span>
      )}
    </span>
  );
}

/** Sounds said right least often, from `sound_stats`. */
export function SoundTable({ rows, showFocus }: { rows: SoundStats[]; showFocus: boolean }) {
  const { text } = useLanguage();
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? rows : rows.slice(0, TOP);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className={tableClass}>
          <caption className="sr-only">Hardest sounds, lowest share said right first</caption>
          <thead>
            <tr>
              <th scope="col" className={thClass}>{text({ en: "Sound", ja: "音" })}</th>
              {showFocus ? <th scope="col" className={thClass}>{text({ en: "Sound focus", ja: "練習の音" })}</th> : null}
              <th scope="col" className={`${thClass} text-right`}>{text({ en: "Times", ja: "回数" })}</th>
              <th scope="col" className={thClass}>{text({ en: "Said right", ja: "正しく言えた" })}</th>
              <th scope="col" className={`${thClass} text-right`}>{text({ en: "Avg score", ja: "平均点" })}</th>
              <th scope="col" className={thClass}>{text({ en: "Most often said as", ja: "よくある言い間違い" })}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((s) => (
              <tr key={s.phoneme}>
                <th scope="row" className={`${tdClass} text-base font-semibold text-white`}>
                  /{s.phoneme}/
                </th>
                {showFocus ? (
                  <td className={`${tdClass} max-w-56 whitespace-normal`} title={s.focuses.join(", ")}>
                    {s.focuses.length > 2
                      ? text({ en: `${s.focuses.length} sound focuses`, ja: `${s.focuses.length}つの練習の音` })
                      : s.focuses.join(", ")}
                  </td>
                ) : null}
                <td className={`${tdClass} text-right`}>{formatInt(s.times)}</td>
                <td className={tdClass}>
                  <span className="flex items-center gap-2">
                    <span className="w-10 text-right">{formatRate(s.correctRate)}</span>
                    <span aria-hidden="true" className="block h-1.5 w-20 rounded-full bg-white/[0.08]">
                      <span className="block h-1.5 rounded-full bg-white" style={{ width: `${s.correctRate ?? 0}%` }} />
                    </span>
                    <span className="text-xs text-white/70">
                      {formatInt(s.wrong)} {text({ en: "wrong", ja: "回まちがい" })}
                    </span>
                  </span>
                </td>
                <td className={`${tdClass} text-right`}>{formatScore(s.avgScore)}</td>
                <td className={tdClass}>{s.mostHeardAs ? <SubstitutionLabel phoneme={s.phoneme} heard={s.mostHeardAs} /> : "—"}</td>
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
          {showAll ? text({ en: `Show top ${TOP}`, ja: `上位${TOP}件を表示` }) : text({ en: `Show all ${rows.length}`, ja: `すべて表示（${rows.length}件）` })}
        </button>
      ) : null}
    </div>
  );
}
