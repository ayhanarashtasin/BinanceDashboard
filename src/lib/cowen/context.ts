/** Shared build context and helpers for the Cowen Lab chart builders. */
import { getDashboardPayload } from "../providers";
import type { DashboardDataPayload, EnrichedDailyPoint } from "../types";
import { indexAtOrBefore, valueAt, weeklyIndices } from "./math";
import {
  dayTs,
  getAppRanks,
  getBinanceWeeklyAll,
  getBitstampDaily,
  getBitview,
  getFearGreedAll,
  getFredAll,
  getGeckoMarkets,
  getLongShort,
  getSpxMonthly,
  getStablecoins,
  getTrackedCaps,
  getTreasuries,
  getWikiViewsAll,
  getYahooAll,
  isoDay,
  type BinanceWeeklyKey,
  type BitviewData,
  type CapDay,
  type FredData,
  type GeckoCoin,
  type StableData,
  type TreasuryRow,
  type YahooData,
} from "./sources";
import type { LabCandle, LabChart, LabGroupId, LabMark, LabRef, LabSeries, LabTable, Pt } from "./types";

export const COL = {
  price: "#ededed",
  amber: "#f59e0b",
  blue: "#38bdf8",
  green: "#4cc38a",
  red: "#e5484d",
  violet: "#a78bfa",
  pink: "#f472b6",
  gray: "#85858b",
  teal: "#2dd4bf",
  orange: "#fb923c",
  lime: "#a3e635",
} as const;

export const HALVINGS = ["2012-11-28", "2016-07-09", "2020-05-11", "2024-04-20"];

export interface CycleAnchor {
  label: string;
  topIdx: number;
  lowIdx: number;
  /** true while the low is only "the low so far" */
  open: boolean;
}

export interface Ctx {
  dash: DashboardDataPayload;
  d: EnrichedDailyPoint[];
  t: number[];
  p: number[];
  wi: number[];
  wt: number[];
  wp: number[];
  spot: number;
  asOf: string;
  cycles: CycleAnchor[];
  top2019Idx: number;
  bv: BitviewData | null;
  yh: YahooData;
  fred: FredData;
  stables: StableData | null;
  bitstamp: LabCandle[] | null;
  fng: Pt[] | null;
  bw: Partial<Record<BinanceWeeklyKey, Pt[]>>;
  longShort: Array<{ time: number; longPct: number }> | null;
  gecko: GeckoCoin[] | null;
  apps: Array<{ app: string; rank: number }> | null;
  wiki: Pt[] | null;
  caps: CapDay[] | null;
  treasuries: { totalBtc: number; rows: TreasuryRow[] } | null;
  spxMonthly: Pt[] | null;
  charts: LabChart[];
  now: Record<string, string>;
  /** open risk approximations (weekly), filled by buildRisk and reused by later builders */
  risk?: { price: Pt[]; onchain: Pt[]; social: Pt[]; summary: Pt[] };
}

export const rnd = (v: number): number => (Number.isFinite(v) ? Number(v.toPrecision(5)) : 0);
export const usd = (v: number | null | undefined): string =>
  v === null || v === undefined || !Number.isFinite(v)
    ? "n/a"
    : v >= 100
      ? `$${Math.round(v).toLocaleString("en-US")}`
      : `$${v.toFixed(2)}`;
export const pct = (v: number | null | undefined, digits = 1): string =>
  v === null || v === undefined || !Number.isFinite(v) ? "n/a" : `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
export const num = (v: number | null | undefined, digits = 2): string =>
  v === null || v === undefined || !Number.isFinite(v) ? "n/a" : v.toFixed(digits);
export const dateLabel = (ts: number): string =>
  new Date(ts * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export async function buildContext(): Promise<Ctx> {
  const dash = await getDashboardPayload(false);
  const [bv, yh, fred, stables, bitstamp, fng, bw, longShort, gecko, apps, wiki, caps, treasuries, spxMonthly] =
    await Promise.all([
      getBitview(),
      getYahooAll(),
      getFredAll(),
      getStablecoins(),
      getBitstampDaily(),
      getFearGreedAll(),
      getBinanceWeeklyAll(),
      getLongShort(),
      getGeckoMarkets(),
      getAppRanks(),
      getWikiViewsAll(),
      getTrackedCaps(),
      getTreasuries(),
      getSpxMonthly(),
    ]);

  const d = dash.series;
  const t = d.map((x) => x.time);
  const p = d.map((x) => x.price);
  const wi = weeklyIndices(t);

  const idx = (iso: string) => Math.max(0, indexAtOrBefore(t, dayTs(iso)));
  const argmax = (a: number, b: number) => {
    let best = a;
    for (let i = a; i <= b && i < p.length; i++) if (p[i] > p[best]) best = i;
    return best;
  };
  const argmin = (a: number, b: number) => {
    let best = a;
    for (let i = a; i <= b && i < p.length; i++) if (p[i] < p[best]) best = i;
    return best;
  };
  const lastIdx = p.length - 1;
  const mkCycle = (label: string, fromIso: string, toIso: string, open: boolean): CycleAnchor => {
    const topIdx = argmax(idx(fromIso), Math.min(lastIdx, idx(toIso)));
    const lowIdx = argmin(topIdx, Math.min(lastIdx, topIdx + 600));
    return { label, topIdx, lowIdx, open };
  };
  const cycles: CycleAnchor[] = [
    mkCycle("2013", "2013-01-01", "2013-12-31", false),
    mkCycle("2017", "2017-01-01", "2017-12-31", false),
    mkCycle("2021", "2021-01-01", "2021-12-31", false),
    mkCycle("2025", "2024-01-01", isoDay(t[lastIdx]), true),
  ];

  return {
    dash,
    d,
    t,
    p,
    wi,
    wt: wi.map((i) => t[i]),
    wp: wi.map((i) => p[i]),
    spot: dash.summary.spotPrice,
    asOf: d[lastIdx].date,
    cycles,
    top2019Idx: argmax(idx("2019-01-01"), idx("2019-12-31")),
    bv,
    yh,
    fred,
    stables,
    bitstamp,
    fng,
    bw,
    longShort,
    gecko,
    apps,
    wiki,
    caps,
    treasuries,
    spxMonthly,
    charts: [],
    now: {},
  };
}

/** Helpers bound to one context. */
export function helpers(c: Ctx) {
  const { t, wi, d } = c;

  /** Weekly samples of an array aligned with the daily series. */
  const W = (vals: Array<number | null | undefined>, fromIso = "2012-01-01", positive = false): Pt[] => {
    const from = dayTs(fromIso);
    const out: Pt[] = [];
    for (const i of wi) {
      const v = vals[i];
      if (t[i] < from || v === null || v === undefined || !Number.isFinite(v)) continue;
      if (positive && v <= 0) continue;
      out.push([t[i], rnd(v)]);
    }
    return out;
  };

  /** Weekly samples of a sparse [time, value] series (last value at or before each weekly close). */
  const WS = (series: Pt[] | null | undefined, fromIso = "2012-01-01", positive = false, maxGapDays = 10): Pt[] => {
    if (!series || series.length === 0) return [];
    const from = Math.max(dayTs(fromIso), series[0][0]);
    const out: Pt[] = [];
    for (const i of wi) {
      if (t[i] < from) continue;
      const v = valueAt(series, t[i], maxGapDays);
      if (v === null || !Number.isFinite(v)) continue;
      if (positive && v <= 0) continue;
      out.push([t[i], rnd(v)]);
    }
    return out;
  };

  /** A sparse series trimmed to a start date, optionally thinned. */
  const from = (series: Pt[] | null | undefined, fromIso: string, every = 1): Pt[] => {
    if (!series) return [];
    const start = dayTs(fromIso);
    const out: Pt[] = [];
    let k = 0;
    for (const pt of series) {
      if (pt[0] < start) continue;
      if (k++ % every === 0) out.push([pt[0], rnd(pt[1])]);
    }
    const last = series[series.length - 1];
    if (out.length && out[out.length - 1][0] !== last[0] && last[0] >= start) out.push([last[0], rnd(last[1])]);
    return out;
  };

  const idx = (iso: string) => Math.max(0, indexAtOrBefore(t, dayTs(iso)));

  /** Path aligned at a start index: [days since start, fn(j)]. */
  const aligned = (startIdx: number, maxDays: number, step: number, fn: (j: number) => number, before = 0): Pt[] => {
    const out: Pt[] = [];
    const a = Math.max(0, startIdx - before);
    for (let j = a; j < d.length && j - startIdx <= maxDays; j++) {
      const k = j - startIdx;
      if (k % step === 0 || j === d.length - 1) out.push([k, rnd(fn(j))]);
    }
    return out;
  };

  const line = (
    id: string,
    label: string,
    color: string,
    data: Pt[],
    extra: Partial<LabSeries> = {}
  ): LabSeries => ({ id, label, color, data, ...extra });

  const add = (
    group: LabGroupId,
    id: string,
    kind: LabChart["kind"],
    title: string,
    body: Partial<LabChart> & { source: string; items: string[] }
  ) => {
    const chart: LabChart = { id, group, kind, title, ...body };
    if (chart.kind === "time" || chart.kind === "xy") {
      chart.series = (chart.series ?? []).filter((s) => s.data.length > 1);
      if (chart.series.length === 0) return;
    }
    if (chart.kind === "table" && (!chart.table || chart.table.rows.length === 0)) return;
    if (chart.kind === "candles" && (!chart.candles || chart.candles.length === 0)) return;
    c.charts.push(chart);
  };

  const table = (columns: Array<string | [string, "right"]>, rows: LabTable["rows"]): LabTable => ({
    columns: columns.map((col) => (typeof col === "string" ? { label: col } : { label: col[0], align: col[1] })),
    rows,
  });

  /** Snap an event time to the first weekly bar at or after it, so chart markers land on a real bar. */
  const snapWeekly = (time: number): number => {
    for (const w of c.wt) if (w >= time) return w;
    return c.wt[c.wt.length - 1];
  };
  const mark = (time: number, label: string, kind: LabMark["kind"], weekly = true): LabMark => ({
    time: weekly ? snapWeekly(time) : time,
    label,
    kind,
  });
  const ref = (y: number, label: string, color: string = COL.gray, seriesId?: string): LabRef => ({ y, label, color, seriesId });

  return { W, WS, from, idx, aligned, line, add, table, mark, ref };
}

export const SRC = {
  cm: "CoinMetrics Community API (daily BTC, non-commercial licence)",
  bv: "Bitview (bitview.space, CC BY 4.0)",
  yahoo: "Yahoo Finance (unofficial)",
  fred: "FRED, Federal Reserve Bank of St. Louis",
  llama: "DefiLlama stablecoins API",
  bitstamp: "Bitstamp BTC/USD daily candles",
};
