"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  HistogramSeries,
  LineSeries,
  LineStyle,
  PriceScaleMode,
  type IChartApi,
  type ISeriesApi,
  type SeriesType,
  type Time,
} from "lightweight-charts";
import type { Candle } from "@/lib/types";
import { formatNum, formatUsd } from "@/lib/format";

export interface SeriesSpec {
  id: string;
  label: string;
  type: "line" | "area" | "histogram";
  color: string;
  lineWidth?: 1 | 2 | 3 | 4;
  lineStyle?: "solid" | "dashed" | "dotted";
  priceScaleId?: "right" | "left";
  format?: "usd" | "ratio" | "ratio4" | "pct" | "btc" | "scientific" | "number";
  data: Array<{ time: number; value: number; color?: string }>;
}

export interface RefLineSpec {
  price: number;
  title: string;
  color: string;
  seriesId?: string;
}

export interface MarkerSpec {
  /** unix seconds; should match a bar of the first series */
  time: number;
  label: string;
  kind: "top" | "low" | "event";
}

interface MarketChartProps {
  title: string;
  subtitle?: string;
  height?: number;
  candles?: Candle[];
  series?: SeriesSpec[];
  refLines?: RefLineSpec[];
  /** Event markers drawn on the first series (memoize the array: a new identity rebuilds the chart) */
  markers?: MarkerSpec[];
  /** Rendered under the plot, inside the card */
  footer?: React.ReactNode;
  defaultLogScale?: boolean;
  allowLogToggle?: boolean;
  allowRangeFilter?: boolean;
  defaultRange?: "1Y" | "3Y" | "5Y" | "All";
  showIntradayTime?: boolean;
  rightHeaderSlot?: React.ReactNode;
  valueFormatter?: (val: number) => string;
}

function dedupeByTime<T extends { time: number }>(rows: T[]): T[] {
  const map = new Map<number, T>();
  for (const r of rows) {
    if (Number.isFinite(r.time)) {
      map.set(r.time, r);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.time - b.time);
}

function formatSeriesValue(val: number, fmt?: SeriesSpec["format"]): string {
  switch (fmt) {
    case "usd":
      return val >= 100 ? formatUsd(val, 0) : formatUsd(val, 2);
    case "pct":
      return `${val >= 0 ? "+" : ""}${val.toFixed(1)}%`;
    case "btc":
      return `${Math.round(val).toLocaleString("en-US")} BTC`;
    case "scientific":
      return val.toFixed(5);
    case "ratio4":
      return formatNum(val, 4);
    case "ratio":
      return formatNum(val, 3);
    default:
      return formatNum(val, 2);
  }
}

function compactUsd(val: number): string {
  const abs = Math.abs(val);
  if (abs >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `$${(val / 1_000).toFixed(1)}k`;
  if (abs >= 100) return `$${Math.round(val).toLocaleString("en-US")}`;
  return `$${val.toFixed(2)}`;
}

/** Per-series axis format so USD and 4-decimal ratios render with exact precision. */
function seriesPriceFormat(s: SeriesSpec) {
  if (s.format === "usd") {
    return { priceFormat: { type: "custom" as const, formatter: compactUsd, minMove: 0.01 } };
  }
  if (s.format === "ratio4") {
    return { priceFormat: { type: "price" as const, precision: 4, minMove: 0.0001 } };
  }
  return {};
}

function toCandleData(rows: Candle[]) {
  return rows.map((c) => ({
    time: c.time as Time,
    open: c.open,
    high: c.high,
    low: c.low,
    close: c.close,
  }));
}

function toVolumeData(rows: Candle[]) {
  return rows.map((c) => ({
    time: c.time as Time,
    value: c.volume,
    color: c.close >= c.open ? "rgba(76, 195, 138, 0.22)" : "rgba(229, 72, 77, 0.22)",
  }));
}

function toSeriesData(s: SeriesSpec) {
  if (s.type === "histogram") {
    return s.data.map((d) => ({ time: d.time as Time, value: d.value, color: d.color ?? s.color }));
  }
  return s.data.map((d) => ({ time: d.time as Time, value: d.value }));
}

export default function MarketChart({
  title,
  subtitle,
  height = 340,
  candles,
  series,
  refLines,
  markers,
  footer,
  defaultLogScale = false,
  allowLogToggle = false,
  allowRangeFilter = false,
  defaultRange = "All",
  showIntradayTime = false,
  rightHeaderSlot,
  valueFormatter,
}: MarketChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const apiMapRef = useRef(new Map<string, { api: ISeriesApi<SeriesType>; spec?: SeriesSpec }>());
  const firstTimeRef = useRef<number | null>(null);
  const [logScale, setLogScale] = useState(defaultLogScale);
  const [range, setRange] = useState<"1Y" | "3Y" | "5Y" | "All">(defaultRange);
  const [hoverInfo, setHoverInfo] = useState<{
    timeLabel: string;
    values: Array<{ label: string; color: string; formatted: string }>;
  } | null>(null);

  const cutoffUnix = useMemo(() => {
    if (!allowRangeFilter || range === "All") return 0;
    const nowSec = Math.floor(Date.now() / 1000);
    const years = range === "1Y" ? 1 : range === "3Y" ? 3 : 5;
    return nowSec - years * 365.25 * 86400;
  }, [allowRangeFilter, range]);

  const filteredCandles = useMemo(() => {
    if (!candles) return undefined;
    const clean = dedupeByTime(candles);
    return cutoffUnix > 0 ? clean.filter((c) => c.time >= cutoffUnix) : clean;
  }, [candles, cutoffUnix]);

  const filteredSeries = useMemo(() => {
    if (!series) return undefined;
    return series.map((s) => {
      const clean = dedupeByTime(s.data.filter((d) => Number.isFinite(d.value)));
      return {
        ...s,
        data: cutoffUnix > 0 ? clean.filter((d) => d.time >= cutoffUnix) : clean,
      };
    });
  }, [series, cutoffUnix]);

  // Structural identity of the chart (series ids/styles, not data). Data-only changes (e.g. the
  // 60s live poll) update series in place so the user's zoom/scroll position is preserved.
  const structureKey = useMemo(
    () =>
      JSON.stringify({
        candles: Boolean(filteredCandles && filteredCandles.length > 0),
        series: (filteredSeries ?? []).map((s) => [
          s.id,
          s.type,
          s.color,
          s.lineWidth,
          s.lineStyle,
          s.priceScaleId,
          s.data.length > 0,
        ]),
      }),
    [filteredCandles, filteredSeries]
  );

  const hasLeftScale = useMemo(
    () => Boolean(filteredSeries?.some((s) => s.priceScaleId === "left")),
    [filteredSeries]
  );

  const derivedFormatter = useMemo(() => {
    if (valueFormatter) return valueFormatter;
    const primaryRight = filteredSeries?.find((s) => (s.priceScaleId ?? "right") === "right");
    // Return the module-level function (stable identity) — an inline closure here would change on
    // every live poll and force a full chart rebuild, losing the user's zoom/scroll.
    if (filteredCandles || primaryRight?.format === "usd") return compactUsd;
    return undefined;
  }, [valueFormatter, filteredCandles, filteredSeries]);
  const latestLegend = useMemo(() => {
    if (filteredCandles && filteredCandles.length > 0) {
      const last = filteredCandles[filteredCandles.length - 1];
      return [
        { label: "O", color: "#a1a1a6", formatted: formatUsd(last.open, 0) },
        { label: "H", color: "#4cc38a", formatted: formatUsd(last.high, 0) },
        { label: "L", color: "#e5484d", formatted: formatUsd(last.low, 0) },
        { label: "C", color: "#ededed", formatted: formatUsd(last.close, 0) },
      ];
    }
    if (filteredSeries) {
      return filteredSeries
        .map((s) => {
          const last = s.data[s.data.length - 1];
          if (!last) return null;
          return {
            label: s.label,
            color: s.color,
            formatted: formatSeriesValue(last.value, s.format),
          };
        })
        .filter((x): x is { label: string; color: string; formatted: string } => x !== null);
    }
    return [];
  }, [filteredCandles, filteredSeries]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      width: el.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: "#19191b" },
        textColor: "#85858b",
        fontFamily: "var(--font-plex-mono), monospace",
        fontSize: 11,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: "rgba(237, 237, 237, 0.04)" },
        horzLines: { color: "rgba(237, 237, 237, 0.05)" },
      },
      crosshair: {
        vertLine: { color: "rgba(237, 237, 237, 0.2)", labelBackgroundColor: "#232325" },
        horzLine: { color: "rgba(237, 237, 237, 0.2)", labelBackgroundColor: "#232325" },
      },
      rightPriceScale: {
        borderColor: "rgba(237, 237, 237, 0.08)",
        mode: logScale ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
        scaleMargins: { top: 0.08, bottom: filteredCandles ? 0.2 : 0.08 },
      },
      leftPriceScale: {
        visible: hasLeftScale,
        borderColor: "rgba(237, 237, 237, 0.08)",
        mode: PriceScaleMode.Normal,
      },
      timeScale: {
        borderColor: "rgba(237, 237, 237, 0.08)",
        timeVisible: showIntradayTime,
        secondsVisible: false,
        minBarSpacing: 0.01,
      },
      localization: derivedFormatter
        ? { priceFormatter: derivedFormatter }
        : undefined,
    });
    chartRef.current = chart;

    const apiMap = new Map<string, { api: ISeriesApi<SeriesType>; spec?: SeriesSpec }>();
    apiMapRef.current = apiMap;

    if (filteredCandles && filteredCandles.length > 0) {
      const candleApi = chart.addSeries(CandlestickSeries, {
        upColor: "#4cc38a",
        downColor: "#e5484d",
        borderUpColor: "#4cc38a",
        borderDownColor: "#e5484d",
        wickUpColor: "#4cc38a",
        wickDownColor: "#e5484d",
      });
      candleApi.setData(toCandleData(filteredCandles));
      apiMap.set("__candles", { api: candleApi });

      const volApi = chart.addSeries(HistogramSeries, {
        priceFormat: { type: "volume" },
        priceScaleId: "volume",
        lastValueVisible: false,
        priceLineVisible: false,
      });
      chart.priceScale("volume").applyOptions({
        scaleMargins: { top: 0.84, bottom: 0 },
      });
      volApi.setData(toVolumeData(filteredCandles));
      apiMap.set("__volume", { api: volApi });
    }

    if (filteredSeries) {
      for (const s of filteredSeries) {
        if (s.data.length === 0) continue;
        const styleEnum =
          s.lineStyle === "dashed"
            ? LineStyle.Dashed
            : s.lineStyle === "dotted"
              ? LineStyle.Dotted
              : LineStyle.Solid;

        let api: ISeriesApi<SeriesType>;
        if (s.type === "area") {
          api = chart.addSeries(AreaSeries, {
            ...seriesPriceFormat(s),
            lineColor: s.color,
            topColor: `${s.color}2e`,
            bottomColor: `${s.color}04`,
            lineWidth: s.lineWidth ?? 2,
            priceScaleId: s.priceScaleId ?? "right",
            lastValueVisible: true,
            priceLineVisible: false,
          });
          api.setData(toSeriesData(s));
        } else if (s.type === "histogram") {
          api = chart.addSeries(HistogramSeries, {
            color: s.color,
            priceScaleId: s.priceScaleId ?? "right",
            lastValueVisible: false,
            priceLineVisible: false,
          });
          api.setData(toSeriesData(s));
        } else {
          api = chart.addSeries(LineSeries, {
            ...seriesPriceFormat(s),
            color: s.color,
            lineWidth: s.lineWidth ?? 2,
            lineStyle: styleEnum,
            priceScaleId: s.priceScaleId ?? "right",
            lastValueVisible: true,
            priceLineVisible: false,
          });
          api.setData(toSeriesData(s));
        }
        apiMap.set(s.id, { api, spec: s });
      }
    }

    if (refLines && refLines.length > 0) {
      const firstEntry = Array.from(apiMap.values())[0];
      for (const rl of refLines) {
        const target = rl.seriesId ? apiMap.get(rl.seriesId)?.api : firstEntry?.api;
        if (target) {
          target.createPriceLine({
            price: rl.price,
            color: rl.color,
            lineWidth: 1,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            title: rl.title,
          });
        }
      }
    }

    if (markers && markers.length > 0) {
      const firstEntry = Array.from(apiMap.values())[0];
      const firstTime =
        filteredCandles?.[0]?.time ?? filteredSeries?.find((s) => s.data.length > 0)?.data[0]?.time ?? 0;
      if (firstEntry) {
        createSeriesMarkers(
          firstEntry.api,
          markers
            .filter((m) => m.time >= firstTime)
            .sort((a, b) => a.time - b.time)
            .map((m) => ({
              time: m.time as Time,
              position: m.kind === "top" ? ("aboveBar" as const) : ("belowBar" as const),
              color: m.kind === "top" ? "#e5484d" : m.kind === "low" ? "#4cc38a" : "#a1a1a6",
              shape: m.kind === "top" ? ("arrowDown" as const) : m.kind === "low" ? ("arrowUp" as const) : ("circle" as const),
              text: m.label,
            }))
        );
      }
    }

    chart.timeScale().fitContent();
    firstTimeRef.current =
      filteredCandles?.[0]?.time ?? filteredSeries?.find((s) => s.data.length > 0)?.data[0]?.time ?? null;

    chart.subscribeCrosshairMove((param) => {
      if (!param.time || !param.point) {
        setHoverInfo(null);
        return;
      }
      const ts = Number(param.time);
      const timeLabel = showIntradayTime
        ? new Date(ts * 1000).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          })
        : new Date(ts * 1000).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            timeZone: "UTC",
          });

      const candleEntry = apiMap.get("__candles");
      if (candleEntry) {
        const raw = param.seriesData.get(candleEntry.api) as
          | { open: number; high: number; low: number; close: number }
          | undefined;
        if (raw) {
          setHoverInfo({
            timeLabel,
            values: [
              { label: "O", color: "#a1a1a6", formatted: formatUsd(raw.open, 0) },
              { label: "H", color: "#4cc38a", formatted: formatUsd(raw.high, 0) },
              { label: "L", color: "#e5484d", formatted: formatUsd(raw.low, 0) },
              { label: "C", color: "#ededed", formatted: formatUsd(raw.close, 0) },
            ],
          });
          return;
        }
      }

      const vals: Array<{ label: string; color: string; formatted: string }> = [];
      for (const { api, spec } of apiMap.values()) {
        if (!spec) continue;
        const point = param.seriesData.get(api) as { value?: number } | undefined;
        if (point && typeof point.value === "number" && Number.isFinite(point.value)) {
          vals.push({
            label: spec.label,
            color: spec.color,
            formatted: formatSeriesValue(point.value, spec.format),
          });
        }
      }
      if (vals.length > 0) {
        setHoverInfo({ timeLabel, values: vals });
      }
    });

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        if (w > 0) {
          chart.applyOptions({ width: w });
        }
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      apiMapRef.current = new Map();
    };
    // Rebuild only on structural changes; data-only updates are handled by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structureKey, cutoffUnix, refLines, markers, height, logScale, hasLeftScale, showIntradayTime, derivedFormatter]);

  // In-place data refresh (preserves zoom/scroll on 60s live polls, but refits if start window jumped)
  useEffect(() => {
    const map = apiMapRef.current;
    if (!chartRef.current || map.size === 0) return;
    if (filteredCandles && filteredCandles.length > 0) {
      map.get("__candles")?.api.setData(toCandleData(filteredCandles));
      map.get("__volume")?.api.setData(toVolumeData(filteredCandles));
    }
    if (filteredSeries) {
      for (const s of filteredSeries) {
        const entry = map.get(s.id);
        if (!entry || s.data.length === 0) continue;
        entry.api.setData(toSeriesData(s));
        entry.spec = s;
      }
    }
    const nextFirst =
      filteredCandles?.[0]?.time ?? filteredSeries?.find((s) => s.data.length > 0)?.data[0]?.time ?? null;
    if (
      nextFirst !== null &&
      firstTimeRef.current !== null &&
      Math.abs(nextFirst - firstTimeRef.current) > 7 * 86400
    ) {
      chartRef.current.timeScale().fitContent();
    }
    firstTimeRef.current = nextFirst;
  }, [filteredCandles, filteredSeries]);

  const activeLegend = hoverInfo?.values ?? latestLegend;

  return (
    <section className="min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[15px] font-medium text-[var(--text-primary)]">{title}</h2>
          {subtitle ? (
            <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">{subtitle}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {rightHeaderSlot}
          {allowRangeFilter ? (
            <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-0.5">
              {(["1Y", "3Y", "5Y", "All"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  aria-pressed={range === r}
                  className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                    range === r
                      ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          ) : null}
          {allowLogToggle ? (
            <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-0.5">
              <button
                type="button"
                onClick={() => setLogScale(false)}
                aria-pressed={!logScale}
                className={`rounded-md px-2 py-1 text-[12px] font-medium transition-colors ${
                  !logScale
                    ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                }`}
              >
                Lin
              </button>
              <button
                type="button"
                onClick={() => setLogScale(true)}
                aria-pressed={logScale}
                className={`rounded-md px-2 py-1 text-[12px] font-medium transition-colors ${
                  logScale
                    ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                }`}
              >
                Log
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Crosshair / latest legend strip */}
      <div className="mt-3 flex min-h-[22px] flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
        {hoverInfo?.timeLabel ? (
          <span className="font-mono-num text-[var(--text-muted)]">{hoverInfo.timeLabel}</span>
        ) : null}
        {activeLegend.map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            <span className="text-[var(--text-secondary)]">{item.label}</span>
            <span className="font-mono-num text-[var(--text-primary)]">{item.formatted}</span>
          </span>
        ))}
      </div>

      <div ref={containerRef} className="mt-3 w-full" style={{ height }} />
      {footer}
    </section>
  );
}
