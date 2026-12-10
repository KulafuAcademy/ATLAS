"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { useLanguage } from "@/components/language/LanguageProvider";
import { ResultBadge } from "@/components/dashboard/ui";
import { itemHref } from "@/lib/dashboard/aggregate";
import { isWrong, manilaTime, type AttemptRow, type SoundScore, type WordScore } from "@/lib/dashboard/attempts";
import { formatDay } from "@/lib/dashboard/dates";
import { formatScore } from "@/lib/dashboard/format";
import { scoreToColor } from "@/lib/pronunciation/grades";

/** Newest tries first: what was asked, the grade, what was heard and each sound's score. */
export function RecentTries({ rows, showText = true }: { rows: AttemptRow[]; showText?: boolean }) {
  const { text } = useLanguage();
  return (
    <div className="space-y-4">
      <p className="text-xs text-white/70">
        {text({
          en: "Each sound is coloured by its score, yellow (low) to green (high). A crossed-out sound was said wrong: the arrow shows what was heard instead, ∅ means it was left out, and + marks an added sound.",
          ja: "各音は点数で色分けしています（黄＝低い、緑＝高い）。取り消し線の音は言い間違いで、矢印の先が実際に聞こえた音、∅は抜けた音、＋は余分に入った音です。",
        })}
      </p>
      <ol className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
        {rows.map((row) => (
          <li key={row.id} className="grid gap-x-6 gap-y-2 py-3 sm:grid-cols-[7rem_minmax(0,1fr)_auto]">
            <div className="text-xs tabular-nums text-white/70">
              <time dateTime={row.createdAt}>
                {formatDay(row.day)} · {manilaTime(row.createdAt)}
              </time>
              {row.soundFocus ? <span className="block">{row.soundFocus}</span> : null}
            </div>
            <div className="min-w-0 space-y-1.5">
              {showText ? (
                <p className="text-sm font-semibold text-white">
                  {row.pairId && row.target ? (
                    <Link
                      href={itemHref(row.pairId, row.target)}
                      className="underline decoration-white/25 underline-offset-4 transition hover:decoration-white focus:outline-none focus-visible:decoration-white"
                    >
                      {row.text}
                    </Link>
                  ) : (
                    row.text
                  )}
                </p>
              ) : null}
              {row.phonemeScores && row.phonemeScores.length > 0 ? (
                <PhonemeLine words={row.phonemeScores} />
              ) : (
                <p className="text-xs italic text-white/70">{text({ en: "No sound scores for this try.", ja: "この練習には音ごとの点数がありません。" })}</p>
              )}
              <p className="text-xs text-white/75">
                {text({ en: "Heard", ja: "聞こえた発音" })}: {row.heardIpa ? <span className="font-semibold text-white">/{row.heardIpa}/</span> : "—"}
              </p>
            </div>
            <div className="flex items-start gap-3 sm:flex-col sm:items-end sm:gap-1">
              <ResultBadge result={row.result} />
              <span className="text-xs tabular-nums text-white/75">
                {text({ en: "Score", ja: "点数" })} {formatScore(row.score)}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Every word's sounds as coloured chips, with added sounds where they were heard. */
export function PhonemeLine({ words }: { words: WordScore[] }) {
  // Sounds before each word, since `before` counts across the whole text.
  const starts = words.map((_, w) => words.slice(0, w).reduce((n, word) => n + word.sounds.length, 0));
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      {words.map((word, w) => {
        const chips: ReactNode[] = [];
        const offset = starts[w];
        const extrasAt = (i: number) => word.extras.filter((x) => Math.min(Math.max(x.before - offset, 0), word.sounds.length) === i);
        word.sounds.forEach((sound, i) => {
          extrasAt(i).forEach((x, k) => chips.push(<ExtraChip key={`x${i}-${k}`} sound={x.sound} />));
          chips.push(<SoundChip key={`s${i}`} sound={sound} />);
        });
        extrasAt(word.sounds.length).forEach((x, k) => chips.push(<ExtraChip key={`xe-${k}`} sound={x.sound} />));
        return (
          <span key={w} className="inline-flex flex-wrap items-center gap-0.5" title={word.word}>
            {chips}
          </span>
        );
      })}
    </div>
  );
}

function SoundChip({ sound }: { sound: SoundScore }) {
  const { text } = useLanguage();
  const color = scoreToColor(sound.score ?? 0);
  const wrong = isWrong(sound);
  const label =
    sound.heard === null
      ? text({ en: `${sound.phoneme} left out`, ja: `${sound.phoneme} 抜け` })
      : wrong
        ? text({ en: `${sound.phoneme} said as ${sound.heard}`, ja: `${sound.phoneme} → ${sound.heard}` })
        : sound.phoneme;
  return (
    <span
      className="inline-flex items-baseline gap-0.5 border px-1.5 py-0.5 text-sm leading-5"
      style={{ color: color.text, borderColor: color.border, background: color.background }}
      title={`${label} · ${formatScore(sound.score)}`}
    >
      <span className="sr-only">{`${label}, ${formatScore(sound.score)}`}</span>
      <span aria-hidden="true" className={wrong ? "line-through" : undefined}>
        {sound.phoneme}
      </span>
      {wrong ? (
        <span aria-hidden="true" className="text-xs font-semibold">
          →{sound.heard === null ? "∅" : sound.heard}
        </span>
      ) : null}
    </span>
  );
}

function ExtraChip({ sound }: { sound: string }) {
  const { text } = useLanguage();
  return (
    <span
      className="inline-flex items-baseline border border-dashed border-white/40 px-1.5 py-0.5 text-sm leading-5 text-white"
      title={text({ en: `Added ${sound}`, ja: `余分な ${sound}` })}
    >
      <span className="sr-only">{text({ en: `added ${sound}`, ja: `余分な ${sound}` })}</span>
      <span aria-hidden="true">+{sound}</span>
    </span>
  );
}
