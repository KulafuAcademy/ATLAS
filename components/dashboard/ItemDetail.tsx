"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { useLanguage } from "@/components/language/LanguageProvider";
import { RangeToggle, spanLabel } from "@/components/dashboard/Dashboard";
import { RecentTries } from "@/components/dashboard/RecentTries";
import { SubstitutionLabel } from "@/components/dashboard/SoundTable";
import { DailyTable, TrendChart } from "@/components/dashboard/TrendChart";
import { ResultCell } from "@/components/dashboard/WordTable";
import { useAsync } from "@/components/dashboard/hooks";
import { ErrorState, Kpi, LoadingNotice, ResultMix, Section, Skeleton, type LoadState } from "@/components/dashboard/ui";
import { byDay, byWord, compareItems, emptyStats, filterRows, itemHref, totals, type Stats, type Target, type WordStats } from "@/lib/dashboard/aggregate";
import { itemSounds, normalizeIpa, topMistakes, type ItemSoundSummary, type MistakeSummary } from "@/lib/dashboard/attempts";
import { fetchAttempts, fetchDailyStats } from "@/lib/dashboard/data";
import { formatDayLong, resolveRange, type RangeKey } from "@/lib/dashboard/dates";
import { formatInt, formatRate, formatScore } from "@/lib/dashboard/format";
import { bVsVPairs, finalConsonantPairs, rVsLPairs, shortIVsLongEPairs, sVsShPairs, thPairs } from "@/data/minimalPairs";

type ItemDetailProps = {
  pairId: number;
  target: Target;
  initialRange: RangeKey;
  today: string;
};

const RECENT_TRIES = 20;

const TARGET_LABEL: Record<Target, { en: string; ja: string }> = {
  word_a: { en: "Word A", ja: "単語A" },
  word_b: { en: "Word B", ja: "単語B" },
  tongue_twister: { en: "Tongue twister", ja: "早口文" },
};

/** Stats for one word or tongue twister, its sounds, its mistakes and the other items in its pair. */
export function ItemDetail({ pairId, target, initialRange, today }: ItemDetailProps) {
  const { text } = useLanguage();
  const [rangeKey, setRangeKey] = useState<RangeKey>(initialRange);
  const range = useMemo(() => resolveRange(rangeKey, today), [rangeKey, today]);

  // All-time rows, so the item's text and pair are known even with no practice in the range.
  const loadDaily = useCallback(() => fetchDailyStats(null, today), [today]);
  const daily = useAsync(loadDaily);

  // Every saved try of this item in the range, newest first.
  const loadAttempts = useCallback(
    () => fetchAttempts({ start: range.start, end: range.end, item: { pairId, target } }),
    [pairId, target, range.start, range.end],
  );
  const attempts = useAsync(loadAttempts);

  const view = useMemo(() => {
    if (!daily.data) return null;
    const pairRowsAll = daily.data.filter((row) => row.pair_id === pairId);
    const identity = pairRowsAll.find((row) => row.target === target);
    if (!identity) return { found: false as const };
    const pairRows = filterRows(pairRowsAll, { start: range.start, end: range.end, focus: null });
    const rows = pairRows.filter((row) => row.target === target);
    // Every other item in the pair, with this range's stats (zero if not practiced in it).
    const inRange = new Map(byWord(pairRows).map((item) => [item.target, item]));
    const siblings = byWord(pairRowsAll)
      .filter((item) => item.target !== target)
      .sort(compareItems)
      .map((item) => inRange.get(item.target) ?? { ...item, ...emptyStats() });
    return {
      found: true as const,
      text: identity.text,
      focus: identity.sound_focus,
      pairNo: identity.pair_no,
      stats: totals(rows),
      days: byDay(rows),
      siblings,
    };
  }, [daily.data, pairId, target, range]);

  const expectedIpa = view?.found && target !== "tongue_twister" ? expectedWordIpa(view.text) : null;
  const mistakes = useMemo(() => (attempts.data ? topMistakes(attempts.data, expectedIpa) : null), [attempts.data, expectedIpa]);
  const sounds = useMemo(() => (attempts.data ? itemSounds(attempts.data) : null), [attempts.data]);

  const state: LoadState = { loading: daily.loading, error: daily.error, retry: daily.retry };
  const attemptsState: LoadState = {
    loading: daily.loading || attempts.loading,
    error: daily.error ?? attempts.error,
    retry: daily.error ? daily.retry : attempts.retry,
  };
  const changeRange = (next: RangeKey) => {
    setRangeKey(next);
    window.history.replaceState(null, "", `?range=${next}`);
  };

  return (
    <div className="space-y-6">
      <Link href="/dashboard/items" className="inline-block text-sm text-white/70 transition hover:text-white focus:outline-none focus-visible:text-white">
        ← {text({ en: "All words & tongue twisters", ja: "すべての単語と早口文" })}
      </Link>

      <LoadingNotice loading={daily.loading || attempts.loading} />

      {/* Title */}
      <div className="min-h-24 space-y-3">
        {daily.loading ? (
          <Skeleton height={96} className="max-w-xl" />
        ) : daily.error ? (
          <ErrorState message={daily.error} onRetry={daily.retry} />
        ) : view && view.found ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
              {text(TARGET_LABEL[target])} · {view.focus} · {text({ en: `pair ${view.pairNo}`, ja: `ペア${view.pairNo}` })}
            </p>
            <h1 className={`font-semibold leading-tight text-white ${target === "tongue_twister" ? "max-w-3xl text-2xl md:text-3xl" : "text-4xl md:text-5xl"}`}>
              {view.text}
            </h1>
            {expectedIpa ? <p className="text-lg text-white/75">/{expectedIpa}/</p> : null}
          </>
        ) : (
          <p className="text-lg text-white/70">{text({ en: "No practice has been recorded for this item yet.", ja: "この項目の練習記録はまだありません。" })}</p>
        )}
      </div>

      {view && !view.found ? null : (
        <>
          <div className="flex flex-col gap-3 border border-white/10 bg-white/[0.02] p-4">
            <RangeToggle value={rangeKey} onChange={changeRange} />
            <p className="text-sm text-white/70">
              {range.start
                ? spanLabel(range.start, range.end)
                : text({ en: `All practice up to ${formatDayLong(range.end)}`, ja: `${formatDayLong(range.end)}までのすべての練習` })}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi
              state={state}
              label={text({ en: "Attempts", ja: "練習回数" })}
              value={view?.found ? formatInt(view.stats.attempts) : ""}
              detail={view?.found ? text({ en: `Across ${formatInt(view.days.length)} ${view.days.length === 1 ? "day" : "days"}`, ja: `${formatInt(view.days.length)}日間` }) : ""}
            />
            <Kpi
              state={state}
              label={text({ en: "Perfect rate", ja: "満点率" })}
              value={view?.found ? formatRate(view.stats.rate) : ""}
              detail={view?.found ? text({ en: `${formatInt(view.stats.perfect)} perfect`, ja: `かんぺき ${formatInt(view.stats.perfect)}` }) : ""}
            />
            <Kpi
              state={state}
              label={text({ en: "Good · Try again", ja: "いいね・もう いちど" })}
              value={view?.found ? `${formatInt(view.stats.good)} · ${formatInt(view.stats.tryAgain)}` : ""}
              detail={text({ en: "attempts", ja: "回" })}
              delta={view?.found ? <ResultMix stats={view.stats} className="mt-1 h-2 w-full" /> : null}
            />
            <Kpi
              state={state}
              label={text({ en: "Average score", ja: "平均点" })}
              value={view?.found ? formatScore(view.stats.avgScore) : ""}
              detail={text({ en: "out of 100", ja: "100点満点" })}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Section
              id="item-trend"
              wide
              eyebrow={{ en: "Trend", ja: "推移" }}
              title={{ en: "Results per day", ja: "日ごとの結果" }}
              note={{ en: "Only days with practice are shown.", ja: "練習があった日だけを表示します。" }}
              skeletonHeight={420}
              state={state}
              empty={!view?.found || view.days.length === 0}
            >
              {view?.found && view.days.length > 0 ? <TrendChart days={view.days} /> : null}
            </Section>

            <Section
              id="item-sounds"
              wide
              eyebrow={{ en: "Sounds", ja: "音" }}
              title={{ en: "Sound by sound", ja: "音ごとの結果" }}
              note={{
                en: "How often each sound was said right, and what it was said as instead. Only tries with sound scores are counted.",
                ja: "各音を正しく言えた割合と、代わりに言われた音。音ごとの点数がある練習だけを数えます。",
              }}
              skeletonHeight={240}
              state={attemptsState}
              empty={!view?.found || !sounds || sounds.scored === 0}
              emptyText={{
                en: "No sound scores in this range yet. They appear once the scoring server saves real tries (seeded practice has none).",
                ja: "この期間の音ごとの点数はまだありません。採点サーバーが実際の練習を保存すると表示されます。",
              }}
            >
              {sounds ? <ItemSounds summary={sounds} hardestFirst={target === "tongue_twister"} /> : null}
            </Section>

            <Section
              id="item-mistakes"
              eyebrow={{ en: "Mistakes", ja: "よくある間違い" }}
              title={{ en: "Top common mistakes", ja: "よくある間違いトップ" }}
              note={{
                en: "What was heard on tries that weren't perfect, most frequent first.",
                ja: "かんぺきではなかった練習で聞き取られた発音を、多い順に表示します。",
              }}
              skeletonHeight={240}
              state={attemptsState}
              empty={!view?.found || !mistakes || mistakes.total === 0}
            >
              {mistakes ? <Mistakes summary={mistakes} expectedIpa={expectedIpa} /> : null}
            </Section>

            <Section
              id="item-pair"
              eyebrow={{ en: "Same pair", ja: "同じペア" }}
              title={{ en: "Compare with the rest of the pair", ja: "ペアの他の項目と比較" }}
              note={{ en: "Same date range.", ja: "同じ期間で比較します。" }}
              skeletonHeight={200}
              state={state}
              empty={!view?.found || view.siblings.length === 0}
            >
              {view?.found ? <Siblings current={view.stats} target={target} siblings={view.siblings} /> : null}
            </Section>

            <Section
              id="item-recent"
              wide
              eyebrow={{ en: "Recent tries", ja: "最近の練習" }}
              title={{ en: "Latest results", ja: "最新の結果" }}
              note={{ en: `The ${RECENT_TRIES} newest tries in this range.`, ja: `この期間の最新${RECENT_TRIES}件。` }}
              skeletonHeight={360}
              state={attemptsState}
              empty={!attempts.data || attempts.data.length === 0}
            >
              {attempts.data ? <RecentTries rows={attempts.data.slice(0, RECENT_TRIES)} showText={target === "tongue_twister"} /> : null}
            </Section>

            <Section
              id="item-days"
              wide
              eyebrow={{ en: "By day", ja: "日別" }}
              title={{ en: "Daily numbers", ja: "日ごとの数値" }}
              note={{ en: "Newest first.", ja: "新しい順。" }}
              skeletonHeight={200}
              state={state}
              empty={!view?.found || view.days.length === 0}
            >
              {view?.found ? (
                <div className="max-h-96 overflow-auto">
                  <DailyTable days={view.days} />
                </div>
              ) : null}
            </Section>
          </div>
        </>
      )}
    </div>
  );
}

const ALL_PAIRS = [...rVsLPairs, ...bVsVPairs, ...sVsShPairs, ...shortIVsLongEPairs, ...thPairs, ...finalConsonantPairs];

/** The curriculum's IPA for a practice word, e.g. "ɹaɪt"; null if unknown. */
function expectedWordIpa(word: string) {
  const key = word.trim().toLowerCase();
  for (const pair of ALL_PAIRS) {
    if (pair.wordA.toLowerCase() === key && pair.ipaA) return normalizeIpa(pair.ipaA);
    if (pair.wordB.toLowerCase() === key && pair.ipaB) return normalizeIpa(pair.ipaB);
  }
  return null;
}

function ItemSounds({ summary, hardestFirst }: { summary: ItemSoundSummary; hardestFirst: boolean }) {
  const { text } = useLanguage();
  const sounds = hardestFirst ? [...summary.sounds].sort((a, b) => a.correctRate - b.correctRate || b.times - a.times) : summary.sounds;
  return (
    <div className="space-y-4">
      <p className="text-sm text-white/70">
        {text({
          en: `${formatInt(summary.scored)} ${summary.scored === 1 ? "try" : "tries"} with sound scores${hardestFirst ? ", hardest sounds first" : ", sounds in word order"}.`,
          ja: `音ごとの点数がある練習 ${formatInt(summary.scored)} 件${hardestFirst ? "（難しい音から順に）" : "（単語の中の順番）"}。`,
        })}
      </p>
      <ul className="grid gap-x-10 gap-y-4 lg:grid-cols-2">
        {sounds.map((s) => (
          <li key={s.phoneme} className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
              <span className="text-base font-semibold text-white">/{s.phoneme}/</span>
              <span className="tabular-nums text-white/75">
                {formatRate(s.correctRate)} {text({ en: "right", ja: "正しい" })}
                <span className="text-xs text-white/70">
                  {" "}
                  · n = {formatInt(s.times)} · {text({ en: "avg", ja: "平均" })} {formatScore(s.avgScore)}
                </span>
              </span>
            </div>
            <span aria-hidden="true" className="block h-2 rounded-full bg-white/[0.08]">
              <span className="block h-2 rounded-full bg-white" style={{ width: `${s.correctRate}%` }} />
            </span>
            {s.heardAs.length > 0 ? (
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/75">
                {s.heardAs.slice(0, 3).map((h) => (
                  <span key={String(h.heard)}>
                    <SubstitutionLabel phoneme={s.phoneme} heard={h.heard} /> ×{formatInt(h.count)}
                  </span>
                ))}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      {summary.extras.length > 0 ? (
        <p className="text-sm text-white/75">
          {text({ en: "Added sounds", ja: "余分に入った音" })}:{" "}
          {summary.extras.slice(0, 5).map((x, i) => (
            <span key={x.sound}>
              {i > 0 ? ", " : ""}
              <span className="font-semibold text-white">+{x.sound}</span> ×{formatInt(x.count)}
            </span>
          ))}
        </p>
      ) : null}
    </div>
  );
}

function Mistakes({ summary, expectedIpa }: { summary: MistakeSummary; expectedIpa: string | null }) {
  const { text } = useLanguage();
  return (
    <div className="space-y-4">
      <p className="text-sm text-white/70">
        {expectedIpa ? (
          <>
            {text({ en: "Expected", ja: "正しい発音" })} <span className="font-semibold text-white">/{expectedIpa}/</span> ·{" "}
          </>
        ) : null}
        {text({ en: `${formatInt(summary.total)} ${summary.total === 1 ? "mistake" : "mistakes"} counted`, ja: `間違い ${formatInt(summary.total)} 件` })}
      </p>
      <ol className="space-y-4">
        {summary.top.map((mistake, index) => (
          <li key={mistake.heard} className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
              <span className="flex min-w-0 items-baseline gap-3">
                <span className="w-5 shrink-0 tabular-nums text-white/70">{index + 1}.</span>
                <span className="break-all font-semibold text-white">/{mistake.heard}/</span>
              </span>
              <span className="shrink-0 tabular-nums text-white/75">
                {formatInt(mistake.count)} · {formatRate(mistake.share)}
                <span className="text-xs text-white/70">
                  {" "}
                  · {text({ en: "avg", ja: "平均" })} {formatScore(mistake.avgScore)} · {text({ en: "last", ja: "最終" })} {formatDayLong(mistake.lastDay)}
                </span>
              </span>
            </div>
            <span aria-hidden="true" className="ml-8 block h-2 rounded-full bg-white/[0.08]">
              <span className="block h-2 rounded-full bg-white" style={{ width: `${mistake.share}%` }} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Siblings({ current, target, siblings }: { current: Stats; target: Target; siblings: WordStats[] }) {
  const { text } = useLanguage();
  const rows = [{ key: "self", label: text({ en: "This item", ja: "この項目" }), stats: current, href: null as string | null, sub: text(TARGET_LABEL[target]) }].concat(
    siblings.map((s) => ({ key: s.target, label: s.text, stats: s as Stats, href: itemHref(s.pairId, s.target), sub: text(TARGET_LABEL[s.target]) })),
  );
  return (
    <ul className="space-y-4">
      {rows.map((row) => (
        <li key={row.key} className="space-y-1.5">
          <span className="block text-xs text-white/70">{row.sub}</span>
          {row.href ? (
            <Link
              href={row.href}
              className="font-semibold text-white underline decoration-white/25 underline-offset-4 transition hover:decoration-white focus:outline-none focus-visible:decoration-white"
            >
              {row.label}
            </Link>
          ) : (
            <span className="font-semibold text-white">{row.label}</span>
          )}
          <div className="text-sm tabular-nums text-white/75">
            <ResultCell stats={row.stats} /> <span className="text-xs text-white/70">n = {formatInt(row.stats.attempts)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
