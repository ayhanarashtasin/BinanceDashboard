"use client";

import { useMemo } from "react";
import MarketChart, { type MarkerSpec, type RefLineSpec, type SeriesSpec } from "@/components/MarketChart";
import XYChart from "./XYChart";
import type { LabChart, LabFormat, LabTable } from "@/lib/cowen/types";

interface LabChartCardProps {
  chart: LabChart;
  itemNames: Map<string, string>;
  onOpenItem: (key: string) => void;
}

const FORMAT_MAP: Record<LabFormat, SeriesSpec["format"]> = {
  usd: "usd",
  pct: "pct",
  num: "number",
  ratio: "ratio",
  ratio4: "ratio4",
  mult: "ratio",
  btc: "btc",
  sci: "scientific",
};

function Footer({ chart, itemNames, onOpenItem }: LabChartCardProps) {
  return (
    <div className="mt-3 space-y-2 border-t border-[var(--border-hairline)] pt-3 text-[13px] leading-[19px]">
      {chart.now ? (
        <p className="text-[var(--text-primary)]">
          <span className="text-[var(--text-muted)]">Now · </span>
          {chart.now}
        </p>
      ) : null}
      {chart.read ? <p className="text-[var(--text-secondary)]">{chart.read}</p> : null}
      <div className="flex flex-wrap items-center gap-1.5">
        {chart.approx ? (
          <span className="rounded-md border border-[var(--border-strong)] px-1.5 py-0.5 text-[11px] text-[var(--accent)]">
            Open approximation
          </span>
        ) : null}
        {chart.items.map((k) =>
          itemNames.has(k) ? (
            <button
              key={k}
              type="button"
              onClick={() => onOpenItem(k)}
              className="rounded-md bg-[var(--bg-raised)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              {itemNames.get(k)}
            </button>
          ) : null
        )}
      </div>
      <p className="text-[11px] text-[var(--text-muted)]">Source: {chart.source}</p>
    </div>
  );
}

function TableBlock({ table, label }: { table: LabTable; label: string }) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={label}
      className="table-region mt-3 max-h-[440px] border border-[var(--border-hairline)] bg-[var(--bg-page)]"
    >
      <table className="data-table text-[12px]">
        <thead>
          <tr>
            {table.columns.map((c, i) => (
              <th key={`${c.label}-${i}`} scope="col" className={c.align === "right" ? "text-right" : undefined}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, i) => {
                const text = cell === null ? "—" : String(cell);
                const right = table.columns[i]?.align === "right";
                const tone =
                  right && /^\+\d/.test(text)
                    ? "text-[var(--positive)]"
                    : right && /^-\d/.test(text)
                      ? "text-[var(--negative)]"
                      : text === "Yes"
                        ? "text-[var(--positive)]"
                        : i === 0
                          ? "text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)]";
                return i === 0 ? (
                  <th key={i} scope="row" className={`font-medium ${tone}`}>
                    {text}
                  </th>
                ) : (
                  <td key={i} className={`${right ? "font-mono-num text-right" : ""} ${tone}`}>
                    {text}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HeatBlock({ heat, label }: { heat: NonNullable<LabChart["heat"]>; label: string }) {
  return (
    <div tabIndex={0} role="region" aria-label={label} className="table-region mt-3">
      <table className="w-full min-w-[760px] border-separate border-spacing-[2px] text-[12px]">
        <thead>
          <tr>
            <th scope="col" className="px-2 py-1 text-left font-medium text-[var(--text-muted)]">
              Year
            </th>
            {heat.columns.map((c) => (
              <th key={c} scope="col" className="px-1 py-1 text-center font-medium text-[var(--text-muted)]">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {heat.rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="whitespace-nowrap px-2 py-1 text-left font-medium text-[var(--text-secondary)]">
                <span className="font-mono-num text-[var(--text-primary)]">{row.label}</span>
                {row.tag ? <span className="ml-2 text-[11px] text-[var(--text-muted)]">{row.tag.replace(" year", "")}</span> : null}
              </th>
              {row.cells.map((v, i) => {
                if (v === null) {
                  return (
                    <td key={i} className="px-1 py-1.5 text-center text-[var(--text-muted)]">
                      ·
                    </td>
                  );
                }
                const share = Math.min(1, Math.abs(v) / heat.cap);
                const mix = Math.round(10 + share * 62);
                return (
                  <td
                    key={i}
                    title={`${v > 0 ? "+" : ""}${v}%`}
                    className="font-mono-num rounded-[4px] px-1 py-1.5 text-center text-[var(--text-primary)]"
                    style={{
                      backgroundColor: `color-mix(in oklab, ${v >= 0 ? "var(--positive)" : "var(--negative)"} ${mix}%, var(--bg-card))`,
                      outline: i >= heat.columns.length - 2 ? "1px solid var(--border-strong)" : undefined,
                    }}
                  >
                    {v > 0 ? "+" : ""}
                    {Math.round(v)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function chartSpansTwoColumns(chart: LabChart): boolean {
  if (chart.kind === "heatmap") return true;
  if (chart.kind === "table") return (chart.table?.columns.length ?? 0) > 5;
  return false;
}

export default function LabChartCard(props: LabChartCardProps) {
  const { chart } = props;

  const series = useMemo<SeriesSpec[] | undefined>(
    () =>
      chart.kind === "time"
        ? (chart.series ?? []).map((s) => ({
            id: s.id,
            label: s.label,
            type: s.type ?? "line",
            color: s.color,
            lineWidth: s.width,
            lineStyle: s.dashed ? "dashed" : "solid",
            priceScaleId: s.axis,
            format: FORMAT_MAP[s.format ?? "num"],
            data: s.data.map(([time, value]) =>
              s.signed ? { time, value, color: value >= 0 ? "rgba(76,195,138,0.7)" : "rgba(229,72,77,0.7)" } : { time, value }
            ),
          }))
        : undefined,
    [chart]
  );
  const refLines = useMemo<RefLineSpec[] | undefined>(
    () =>
      chart.kind === "time" && chart.refs?.length
        ? chart.refs.map((r) => ({ price: r.y, title: r.label, color: r.color ?? "#85858b", seriesId: r.seriesId }))
        : undefined,
    [chart]
  );
  const markers = useMemo<MarkerSpec[] | undefined>(
    () => (chart.marks?.length ? chart.marks.map((m) => ({ time: m.time, label: m.label, kind: m.kind })) : undefined),
    [chart]
  );
  const footer = useMemo(() => <Footer {...props} />, [props]);
  const span = chartSpansTwoColumns(chart) ? "xl:col-span-2" : "";

  if (chart.kind === "time" || chart.kind === "candles") {
    return (
      <div id={`lab-${chart.id}`} className={`min-w-0 scroll-mt-24 ${span}`}>
        <MarketChart
          title={chart.title}
          subtitle={chart.subtitle}
          height={320}
          series={series}
          candles={chart.kind === "candles" ? chart.candles : undefined}
          refLines={refLines}
          markers={markers}
          defaultLogScale={Boolean(chart.log)}
          allowLogToggle={true}
          allowRangeFilter={true}
          defaultRange={chart.range ?? "All"}
          footer={footer}
        />
      </div>
    );
  }

  return (
    <section
      id={`lab-${chart.id}`}
      className={`min-w-0 scroll-mt-24 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 ${span}`}
    >
      <h2 className="text-[15px] font-medium text-[var(--text-primary)]">{chart.title}</h2>
      {chart.subtitle ? <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">{chart.subtitle}</p> : null}
      {chart.kind === "xy" && chart.series ? (
        <XYChart
          series={chart.series}
          refs={chart.refs}
          log={chart.log}
          xKind={chart.xKind}
          xLabel={chart.xLabel}
          yFormat={chart.yFormat}
          ariaLabel={`${chart.title}. ${chart.subtitle ?? ""}`}
        />
      ) : null}
      {chart.kind === "table" && chart.table ? <TableBlock table={chart.table} label={chart.title} /> : null}
      {chart.kind === "heatmap" && chart.heat ? <HeatBlock heat={chart.heat} label={chart.title} /> : null}
      {footer}
    </section>
  );
}
