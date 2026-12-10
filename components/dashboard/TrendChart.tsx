"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { useLanguage } from "@/components/language/LanguageProvider";
import { ChartTooltipBox, DataTableToggle, ResultLegend, tableClass, tdClass, thClass } from "@/components/dashboard/ui";
import { useChartTheme } from "@/components/dashboard/hooks";
import type { DayPoint } from "@/lib/dashboard/aggregate";
import { formatDay, formatDayLong } from "@/lib/dashboard/dates";
import { formatCompact, formatInt, formatRate, formatScore } from "@/lib/dashboard/format";
import { RESULT_KEYS, RESULT_LABELS } from "@/lib/dashboard/results";

const Y_WIDTH = 44;
const MARGIN = { top: 8, right: 16, bottom: 0, left: 0 };

type Datum = DayPoint & { label: string };

/**
 * Perfect rate per day, with that day's attempts underneath as stacked
 * perfect / good / try again bars sharing the x-axis (two aligned panels
 * instead of a dual-axis chart). The x-axis is categorical, so only days with
 * data appear; days without practice leave no gap.
 */
export function TrendChart({ days }: { days: DayPoint[] }) {
  const theme = useChartTheme();
  const { text } = useLanguage();
  if (!theme || days.length === 0) return null;
  const data: Datum[] = days.map((d) => ({ ...d, label: formatDay(d.day) }));
  const first = days[0];
  const last = days[days.length - 1];
  const ariaLabel = `Line chart of perfect rate per day with practice from ${formatDayLong(first.day)} to ${formatDayLong(last.day)}, ${days.length} days. Latest day ${formatRate(last.rate)} perfect from ${formatInt(last.attempts)} attempts. Stacked bars underneath show perfect, good and try again attempts per day.`;
  const colors = { perfect: theme.results.perfect, good: theme.results.good, tryAgain: theme.results.tryAgain };

  const tooltip = ({ active, payload }: { active?: boolean; payload?: ReadonlyArray<{ payload?: Datum }> }) => {
    const d = active ? payload?.[0]?.payload : undefined;
    if (!d) return null;
    return (
      <ChartTooltipBox title={formatDayLong(d.day)}>
        <p>
          {text({ en: "Perfect rate", ja: "満点率" })}: {formatRate(d.rate)}
        </p>
        {RESULT_KEYS.map((key) => (
          <p key={key} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full" style={{ background: colors[key] }} />
            {text(RESULT_LABELS[key])}: {formatInt(d[key])}
          </p>
        ))}
        <p>
          {text({ en: "Average score", ja: "平均点" })}: {formatScore(d.avgScore)}
        </p>
      </ChartTooltipBox>
    );
  };

  const xAxis = (hide: boolean) => (
    <XAxis
      dataKey="label"
      hide={hide}
      tick={{ fill: theme.axis, fontSize: 11 }}
      tickLine={false}
      axisLine={{ stroke: theme.grid }}
      interval="preserveStartEnd"
      minTickGap={16}
    />
  );

  return (
    <div className="space-y-4">
      <div role="figure" aria-label={ariaLabel}>
        <p className="mb-1 text-xs text-white/70">{text({ en: "Perfect rate", ja: "満点率" })}</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} syncId="dashboard-trend" margin={MARGIN}>
              <CartesianGrid vertical={false} stroke={theme.grid} />
              {xAxis(true)}
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                tickFormatter={(v: number) => `${v}%`}
                width={Y_WIDTH}
                tick={{ fill: theme.axis, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={tooltip} cursor={{ stroke: theme.axis, strokeWidth: 1 }} />
              <Line
                type="monotone"
                dataKey="rate"
                stroke={theme.accent}
                strokeWidth={2}
                dot={data.length <= 25 ? { r: 4, fill: theme.accent, stroke: theme.surface, strokeWidth: 2 } : false}
                activeDot={{ r: 5, fill: theme.accent, stroke: theme.surface, strokeWidth: 2 }}
                connectNulls
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mb-1 mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p className="text-xs text-white/70">{text({ en: "Attempts by result", ja: "結果ごとの練習回数" })}</p>
          <ResultLegend />
        </div>
        <div className="h-28">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} syncId="dashboard-trend" margin={MARGIN} barCategoryGap={2}>
              <CartesianGrid vertical={false} stroke={theme.grid} />
              {xAxis(false)}
              <YAxis
                width={Y_WIDTH}
                tickCount={3}
                allowDecimals={false}
                tickFormatter={(v: number) => formatCompact(v)}
                tick={{ fill: theme.axis, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={tooltip} cursor={{ fill: theme.grid }} />
              {RESULT_KEYS.map((key) => (
                // The surface-coloured stroke leaves a 2px gap between stacked segments.
                <Bar key={key} dataKey={key} stackId="results" fill={colors[key]} stroke={theme.surface} strokeWidth={1} maxBarSize={24} isAnimationActive={false} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <DataTableToggle label={{ en: "Show daily numbers", ja: "日ごとの数値を表示" }}>
        <DailyTable days={days} />
      </DataTableToggle>
    </div>
  );
}

/** Day-by-day numbers, newest first. */
export function DailyTable({ days }: { days: DayPoint[] }) {
  const { text } = useLanguage();
  return (
    <table className={tableClass}>
      <caption className="sr-only">Daily numbers, newest first</caption>
      <thead>
        <tr>
          <th scope="col" className={thClass}>{text({ en: "Day", ja: "日付" })}</th>
          <th scope="col" className={`${thClass} text-right`}>{text({ en: "Attempts", ja: "練習回数" })}</th>
          {RESULT_KEYS.map((key) => (
            <th key={key} scope="col" className={`${thClass} text-right`}>
              {text(RESULT_LABELS[key])}
            </th>
          ))}
          <th scope="col" className={`${thClass} text-right`}>{text({ en: "Perfect rate", ja: "満点率" })}</th>
          <th scope="col" className={`${thClass} text-right`}>{text({ en: "Avg score", ja: "平均点" })}</th>
        </tr>
      </thead>
      <tbody>
        {[...days].reverse().map((d) => (
          <tr key={d.day}>
            <td className={tdClass}>{formatDayLong(d.day)}</td>
            <td className={`${tdClass} text-right`}>{formatInt(d.attempts)}</td>
            {RESULT_KEYS.map((key) => (
              <td key={key} className={`${tdClass} text-right`}>
                {formatInt(d[key])}
              </td>
            ))}
            <td className={`${tdClass} text-right`}>{formatRate(d.rate)}</td>
            <td className={`${tdClass} text-right`}>{formatScore(d.avgScore)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
