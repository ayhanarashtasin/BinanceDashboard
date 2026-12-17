"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  BookOpen,
  Compass,
  Database,
  Layers,
  Menu,
  RefreshCw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import MarketChart, { type RefLineSpec, type SeriesSpec } from "./MarketChart";
import PuellMatrixCard from "./PuellMatrixCard";
import StrategyToolsView from "./StrategyToolsView";
import VideoFeedCard from "./VideoFeedCard";
import DrawdownProfilesChart from "./DrawdownProfilesChart";
import CowenLabView from "./cowen/CowenLabView";
import {
  buildPuellScenarioTables,
  classifyPuellStatus,
  runMovingAverageBacktest,
} from "@/lib/indicators";
import {
  formatBtc,
  formatCompactUsd,
  formatNum,
  formatSignedPct,
  formatUsd,
} from "@/lib/format";
import type {
  DashboardDataPayload,
  KlineInterval,
  LivePricePayload,
} from "@/lib/types";

type SectionId = "overview" | "cowen" | "catalog" | "gerhard" | "valuation" | "tools";

interface DashboardClientProps {
  initialDashboard: DashboardDataPayload;
  initialLive: LivePricePayload;
}

const NAV_ITEMS: Array<{
  id: SectionId;
  label: string;
  caption: string;
  icon: typeof Activity;
}> = [
  { id: "overview", label: "Overview & Puell", caption: "1m chart & thresholds", icon: Activity },
  { id: "cowen", label: "Cowen · Cycles", caption: "Risk, bands, macro, videos", icon: Compass },
  { id: "catalog", label: "Cowen · Full Catalog", caption: "213 items, charts, backtests", icon: BookOpen },
  { id: "gerhard", label: "Gerhard · Strategy", caption: "BTC videos, trend, cycles", icon: Layers },
  { id: "valuation", label: "On-Chain · Valuation", caption: "MVRV-Z, reserve risk, flows", icon: BarChart3 },
  { id: "tools", label: "Strategy Tools", caption: "MA backtest & DCA", icon: SlidersHorizontal },
];

const INTERVALS: KlineInterval[] = ["1m", "5m", "15m", "1h", "4h", "1d"];
const POLL_SECONDS = 60;

// Module-level (stable identity) so the chart is not rebuilt on every 1s countdown re-render.
const RESERVE_RISK_FORMATTER = (v: number) => v.toFixed(5);

// Gerhard's published BTC trend-following rule (the-bitcoin-strategy.com): 2-day vs 116-day MA crossover.
// The MA type is not published; SMA is assumed.
const GERHARD_FAST = 2;
const GERHARD_SLOW = 116;
const GERHARD_TREND_START = Date.UTC(2017, 0, 1) / 1000;

export default function DashboardClient({
  initialDashboard,
  initialLive,
}: DashboardClientProps) {
  const [section, setSection] = useState<SectionId>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showSources, setShowSources] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardDataPayload>(initialDashboard);
  const [live, setLive] = useState<LivePricePayload>(initialLive);
  const [interval, setIntervalState] = useState<KlineInterval>(initialLive.interval);
  const [secondsLeft, setSecondsLeft] = useState(POLL_SECONDS);
  const [syncingLive, setSyncingLive] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  const fetchLive = useCallback(async (targetInterval: KlineInterval, force = false) => {
    setSyncingLive(true);
    try {
      const res = await fetch(
        `/api/live?interval=${targetInterval}&limit=240${force ? "&refresh=1" : ""}`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error(`Live feed HTTP ${res.status}`);
      const json = (await res.json()) as LivePricePayload;
      setLive(json);
      setLiveError(null);
      setSecondsLeft(POLL_SECONDS);
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : "Live update failed");
    } finally {
      setSyncingLive(false);
    }
  }, []);

  const refreshFullDashboard = useCallback(async () => {
    setSyncingAll(true);
    try {
      const [liveRes, dashRes] = await Promise.all([
        fetch(`/api/live?interval=${interval}&limit=240&refresh=1`, { cache: "no-store" }),
        fetch("/api/dashboard?refresh=1", { cache: "no-store" }),
      ]);
      if (liveRes.ok) setLive((await liveRes.json()) as LivePricePayload);
      if (dashRes.ok) setDashboard((await dashRes.json()) as DashboardDataPayload);
      setLiveError(null);
      setSecondsLeft(POLL_SECONDS);
    } catch {
      setLiveError("Refresh failed; keeping cached data");
    } finally {
      setSyncingAll(false);
    }
  }, [interval]);

  // 1-minute automatic polling with clean 1s countdown
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          void fetchLive(interval, false);
          return POLL_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [fetchLive, interval]);

  const handleIntervalChange = (next: KlineInterval) => {
    setIntervalState(next);
    void fetchLive(next, false);
  };

  // Live spot price drives live Puell Multiple + Puell Scenario tables every 60s
  const liveSpot = live.spotPrice || dashboard.summary.spotPrice;
  const liveChange24h = live.change24hPct ?? dashboard.summary.change24hPct;

  const livePuellModel = useMemo(() => {
    if (!dashboard.summary.avg365DailyIssuanceUsd) {
      return {
        livePuell: dashboard.summary.puellMultiple,
        puellStatus: dashboard.summary.puellStatus,
        impliedPriceAtPuell05: dashboard.summary.impliedPriceAtPuell05,
        priceLadder: dashboard.puellCustomLadder,
        dynamicTargets: dashboard.puellTable,
      };
    }
    const calc = buildPuellScenarioTables(liveSpot, dashboard.summary.avg365DailyIssuanceUsd);
    return {
      livePuell: Number(calc.livePuell.toFixed(3)),
      puellStatus: classifyPuellStatus(calc.livePuell).status,
      impliedPriceAtPuell05: Math.round(calc.impliedPriceAtPuell05),
      priceLadder: calc.priceLadder,
      dynamicTargets: calc.dynamicTargets,
    };
  }, [dashboard, liveSpot]);

  const series = dashboard.series;
  const summary = dashboard.summary;
  const macro = dashboard.macro;

  // --- Memoized Chart Series Definitions ---
  const puellHistorySeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "puell",
        label: "Puell Multiple",
        type: "line",
        color: "#f59e0b",
        lineWidth: 2,
        format: "ratio",
        data: series
          .filter((p) => p.puell !== null)
          .map((p) => ({ time: p.time, value: p.puell as number })),
      },
      {
        id: "btc-left",
        label: "BTC price",
        type: "line",
        color: "rgba(237, 237, 237, 0.35)",
        lineWidth: 1,
        priceScaleId: "left",
        format: "usd",
        data: series.map((p) => ({ time: p.time, value: p.price })),
      },
    ],
    [series]
  );

  const puellRefLines = useMemo<RefLineSpec[]>(
    () => [
      { price: 0.5, title: "0.500 Threshold", color: "#4cc38a", seriesId: "puell" },
      { price: 4.0, title: "4.0 Red zone", color: "#e5484d", seriesId: "puell" },
    ],
    []
  );

  const mvrvZSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "mvrvz",
        label: "MVRV Z-Score",
        type: "line",
        color: "#f59e0b",
        lineWidth: 2,
        format: "ratio",
        data: series
          .filter((p) => p.mvrvZScore !== null)
          .map((p) => ({ time: p.time, value: p.mvrvZScore as number })),
      },
      {
        id: "btc-left",
        label: "BTC price",
        type: "line",
        color: "rgba(237, 237, 237, 0.32)",
        lineWidth: 1,
        priceScaleId: "left",
        format: "usd",
        data: series.map((p) => ({ time: p.time, value: p.price })),
      },
    ],
    [series]
  );

  const mvrvZRefLines = useMemo<RefLineSpec[]>(
    () => [
      { price: 0.1, title: "0.1 Green zone", color: "#4cc38a", seriesId: "mvrvz" },
      { price: 7.0, title: "7.0 Red zone", color: "#e5484d", seriesId: "mvrvz" },
    ],
    []
  );

  const nuplSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "nupl",
        label: "NUPL",
        type: "area",
        color: "#38bdf8",
        lineWidth: 2,
        format: "ratio",
        data: series
          .filter((p) => p.nupl !== null)
          .map((p) => ({ time: p.time, value: p.nupl as number })),
      },
    ],
    [series]
  );

  const nuplRefLines = useMemo<RefLineSpec[]>(
    () => [
      { price: 0, title: "0.0 Capitulation", color: "#4cc38a", seriesId: "nupl" },
      { price: 0.75, title: "0.75 Euphoria", color: "#e5484d", seriesId: "nupl" },
    ],
    []
  );

  const realizedVsPriceSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "price",
        label: "BTC price",
        type: "line",
        color: "#ededed",
        lineWidth: 2,
        format: "usd",
        data: series.map((p) => ({ time: p.time, value: p.price })),
      },
      {
        id: "realized",
        label: "Realized price",
        type: "line",
        color: "#f59e0b",
        lineWidth: 2,
        format: "usd",
        data: series
          .filter((p) => p.realizedPrice !== null)
          .map((p) => ({ time: p.time, value: p.realizedPrice as number })),
      },
      {
        id: "sma200w",
        label: "200W SMA",
        type: "line",
        color: "#4cc38a",
        lineWidth: 2,
        lineStyle: "dashed",
        format: "usd",
        data: series
          .filter((p) => p.sma200w !== null)
          .map((p) => ({ time: p.time, value: p.sma200w as number })),
      },
    ],
    [series]
  );

  const compositeRiskSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "risk",
        label: "Price risk (Cowen-style)",
        type: "area",
        color: "#f59e0b",
        lineWidth: 2,
        format: "ratio",
        data: series
          .filter((p) => p.priceRisk !== null)
          .map((p) => ({ time: p.time, value: p.priceRisk as number })),
      },
      {
        id: "onchain",
        label: "On-chain composite",
        type: "line",
        color: "#38bdf8",
        lineWidth: 1,
        format: "ratio",
        data: series
          .filter((p) => p.compositeRisk !== null)
          .map((p) => ({ time: p.time, value: p.compositeRisk as number })),
      },
    ],
    [series]
  );

  const ethBtcSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "ethbtc",
        label: "ETH / BTC",
        type: "line",
        color: "#38bdf8",
        lineWidth: 2,
        format: "ratio4",
        data: dashboard.ethBtc,
      },
    ],
    [dashboard.ethBtc]
  );

  const gerhardTrend = useMemo(
    () =>
      runMovingAverageBacktest(series, "SMA", GERHARD_SLOW, {
        fastPeriod: GERHARD_FAST,
        startTime: GERHARD_TREND_START,
        feeBps: 10,
      }),
    [series]
  );

  const gerhardTrendSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "strategy",
        label: `SMA ${GERHARD_FAST}D × ${GERHARD_SLOW}D trend ($10k)`,
        type: "line",
        color: "#f59e0b",
        lineWidth: 2,
        format: "usd",
        data: gerhardTrend.equityCurve.map((p) => ({ time: p.time, value: p.strategy })),
      },
      {
        id: "buyhold",
        label: "Buy & hold BTC ($10k)",
        type: "line",
        color: "#85858b",
        lineWidth: 2,
        lineStyle: "dashed",
        format: "usd",
        data: gerhardTrend.equityCurve.map((p) => ({ time: p.time, value: p.buyHold })),
      },
    ],
    [gerhardTrend]
  );

  const riskRefLines = useMemo<RefLineSpec[]>(
    () => [
      { price: 0.3, title: "0.30 Accumulation", color: "#4cc38a", seriesId: "risk" },
      { price: 0.7, title: "0.70 High risk", color: "#e5484d", seriesId: "risk" },
    ],
    []
  );

  const logRegSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "price",
        label: "BTC price",
        type: "line",
        color: "#ededed",
        lineWidth: 2,
        format: "usd",
        data: series.filter((p) => p.logRegFair !== null).map((p) => ({ time: p.time, value: p.price })),
      },
      {
        id: "bubble",
        label: "+2σ Bubble",
        type: "line",
        color: "#e5484d",
        lineWidth: 1,
        lineStyle: "dashed",
        format: "usd",
        data: series
          .filter((p) => p.logRegBubble !== null)
          .map((p) => ({ time: p.time, value: p.logRegBubble as number })),
      },
      {
        id: "upper",
        label: "+1σ Upper",
        type: "line",
        color: "#f59e0b",
        lineWidth: 1,
        lineStyle: "dashed",
        format: "usd",
        data: series
          .filter((p) => p.logRegUpper !== null)
          .map((p) => ({ time: p.time, value: p.logRegUpper as number })),
      },
      {
        id: "fair",
        label: "Log regression fair",
        type: "line",
        color: "#38bdf8",
        lineWidth: 2,
        format: "usd",
        data: series
          .filter((p) => p.logRegFair !== null)
          .map((p) => ({ time: p.time, value: p.logRegFair as number })),
      },
      {
        id: "floor",
        label: "-1.5σ Value floor",
        type: "line",
        color: "#4cc38a",
        lineWidth: 2,
        format: "usd",
        data: series
          .filter((p) => p.logRegFloor !== null)
          .map((p) => ({ time: p.time, value: p.logRegFloor as number })),
      },
    ],
    [series]
  );

  const bmsbSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "price",
        label: "BTC price",
        type: "line",
        color: "#ededed",
        lineWidth: 2,
        format: "usd",
        data: series.filter((p) => p.sma20w !== null).map((p) => ({ time: p.time, value: p.price })),
      },
      {
        id: "sma20w",
        label: "20W SMA",
        type: "line",
        color: "#e5484d",
        lineWidth: 2,
        format: "usd",
        data: series
          .filter((p) => p.sma20w !== null)
          .map((p) => ({ time: p.time, value: p.sma20w as number })),
      },
      {
        id: "ema21w",
        label: "21W EMA",
        type: "line",
        color: "#4cc38a",
        lineWidth: 2,
        format: "usd",
        data: series
          .filter((p) => p.ema21w !== null)
          .map((p) => ({ time: p.time, value: p.ema21w as number })),
      },
    ],
    [series]
  );

  const piCycleSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "price",
        label: "BTC price",
        type: "line",
        color: "rgba(237, 237, 237, 0.72)",
        lineWidth: 1,
        format: "usd",
        data: series.filter((p) => p.sma350x2 !== null).map((p) => ({ time: p.time, value: p.price })),
      },
      {
        id: "sma111",
        label: "111D SMA",
        type: "line",
        color: "#f59e0b",
        lineWidth: 2,
        format: "usd",
        data: series
          .filter((p) => p.sma111 !== null)
          .map((p) => ({ time: p.time, value: p.sma111 as number })),
      },
      {
        id: "sma350x2",
        label: "2x 350D SMA",
        type: "line",
        color: "#4cc38a",
        lineWidth: 2,
        format: "usd",
        data: series
          .filter((p) => p.sma350x2 !== null)
          .map((p) => ({ time: p.time, value: p.sma350x2 as number })),
      },
    ],
    [series]
  );

  const reserveRiskSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "rr",
        label: "Reserve Risk",
        type: "area",
        color: "#f59e0b",
        lineWidth: 2,
        format: "scientific",
        data: series
          .filter((p) => p.reserveRisk !== null)
          .map((p) => ({ time: p.time, value: p.reserveRisk as number })),
      },
    ],
    [series]
  );

  const reserveRiskRefLines = useMemo<RefLineSpec[]>(
    () => [
      { price: 0.001, title: "0.001 Deep value", color: "#4cc38a", seriesId: "rr" },
      { price: 0.002, title: "0.002 Green zone", color: "#38bdf8", seriesId: "rr" },
    ],
    []
  );

  const powerLawSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "price",
        label: "BTC price",
        type: "line",
        color: "#ededed",
        lineWidth: 2,
        format: "usd",
        data: series.filter((p) => p.powerLawFair !== null).map((p) => ({ time: p.time, value: p.price })),
      },
      {
        id: "top",
        label: "Power law top",
        type: "line",
        color: "#e5484d",
        lineWidth: 1,
        lineStyle: "dashed",
        format: "usd",
        data: series
          .filter((p) => p.powerLawTop !== null)
          .map((p) => ({ time: p.time, value: p.powerLawTop as number })),
      },
      {
        id: "fair",
        label: "Power law fair",
        type: "line",
        color: "#f59e0b",
        lineWidth: 2,
        format: "usd",
        data: series
          .filter((p) => p.powerLawFair !== null)
          .map((p) => ({ time: p.time, value: p.powerLawFair as number })),
      },
      {
        id: "floor",
        label: "Power law floor",
        type: "line",
        color: "#4cc38a",
        lineWidth: 2,
        format: "usd",
        data: series
          .filter((p) => p.powerLawFloor !== null)
          .map((p) => ({ time: p.time, value: p.powerLawFloor as number })),
      },
    ],
    [series]
  );

  const hashRibbonsSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "h30",
        label: "30D Hashrate SMA (EH/s)",
        type: "line",
        color: "#4cc38a",
        lineWidth: 2,
        format: "number",
        data: series
          .filter((p) => p.hashRate30 !== null)
          .map((p) => ({ time: p.time, value: (p.hashRate30 as number) / 1_000_000 })),
      },
      {
        id: "h60",
        label: "60D Hashrate SMA (EH/s)",
        type: "line",
        color: "#e5484d",
        lineWidth: 2,
        format: "number",
        data: series
          .filter((p) => p.hashRate60 !== null)
          .map((p) => ({ time: p.time, value: (p.hashRate60 as number) / 1_000_000 })),
      },
    ],
    [series]
  );

  const exchangeFlowSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "netflow",
        label: "Daily exchange netflow (BTC)",
        type: "histogram",
        color: "#85858b",
        format: "btc",
        data: series
          .filter((p) => p.netflowExNtv !== null)
          .map((p) => {
            const v = p.netflowExNtv as number;
            return {
              time: p.time,
              value: v,
              color: v < 0 ? "rgba(76, 195, 138, 0.72)" : "rgba(229, 72, 77, 0.65)",
            };
          }),
      },
      {
        id: "supply",
        label: "Exchange reserve (BTC)",
        type: "line",
        color: "#f59e0b",
        lineWidth: 2,
        priceScaleId: "left",
        format: "btc",
        data: series
          .filter((p) => p.supplyExNtv !== null)
          .map((p) => ({ time: p.time, value: p.supplyExNtv as number })),
      },
    ],
    [series]
  );

  const btcEquityRatiosSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "btc-qqq",
        label: "BTC / QQQ (Tech ratio)",
        type: "line",
        color: "#f59e0b",
        lineWidth: 2,
        format: "number",
        data: series
          .filter((p) => p.btcQqqRatio !== null)
          .map((p) => ({ time: p.time, value: p.btcQqqRatio as number })),
      },
      {
        id: "btc-spx",
        label: "BTC / S&P 500",
        type: "line",
        color: "#38bdf8",
        lineWidth: 2,
        priceScaleId: "left",
        format: "number",
        data: series
          .filter((p) => p.btcSpxRatio !== null)
          .map((p) => ({ time: p.time, value: p.btcSpxRatio as number })),
      },
    ],
    [series]
  );

  const fearGreedSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "fng",
        label: "Fear & Greed (0–100)",
        type: "histogram",
        color: "#85858b",
        format: "number",
        data: macro.fearGreedHistory.map((d) => ({
          time: d.time,
          value: d.value,
          color: d.value <= 25 ? "#4cc38a" : d.value >= 75 ? "#e5484d" : "#a1a1a6",
        })),
      },
    ],
    [macro.fearGreedHistory]
  );

  const wikiSocialSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "wiki",
        label: "Bitcoin Wikipedia daily views",
        type: "area",
        color: "#38bdf8",
        lineWidth: 2,
        format: "number",
        data: macro.wikiHistory.map((d) => ({ time: d.time, value: d.views })),
      },
    ],
    [macro.wikiHistory]
  );

  const recentHashBuyDates = useMemo(() => {
    return series
      .filter((p) => p.hashRibbonBuy)
      .slice(-4)
      .reverse();
  }, [series]);

  const activeNav = NAV_ITEMS.find((n) => n.id === section) ?? NAV_ITEMS[0];

  const selectSection = (id: SectionId) => {
    setSection(id);
    setMobileNavOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Desktop Sidebar (248px quiet graphite chrome) */}
      <aside className="hidden w-[248px] shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-deep)] lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-[var(--border-hairline)] px-5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] text-[14px] font-semibold text-[#141415]"
            aria-hidden="true"
          >
            B
          </div>
          <div className="min-w-0">
            <div className="text-[15px] font-semibold leading-none text-[var(--text-primary)]">
              BTC Fundamental
            </div>
            <div className="mt-1 text-[12px] leading-none text-[var(--text-muted)]">
              Internal research desk
            </div>
          </div>
        </div>

        <nav aria-label="Dashboard sections" className="flex-1 space-y-1 px-3 py-4">
          <div className="px-2 pb-1.5 text-[12px] text-[var(--text-muted)]">Workspaces</div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => selectSection(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                  active
                    ? "bg-[var(--bg-raised)] text-[var(--text-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                  }`}
                  strokeWidth={1.5}
                />
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-medium leading-tight">{item.label}</div>
                  <div className="truncate text-[12px] leading-tight text-[var(--text-muted)]">
                    {item.caption}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Bottom live polling & source health panel */}
        <div className="border-t border-[var(--border-hairline)] p-4">
          <div className="flex items-center justify-between text-[12px]">
            <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
              <span className="live-dot" aria-hidden="true" />
              <span>1m spot feed</span>
            </span>
            <span className="font-mono-num text-[var(--text-muted)]">{secondsLeft}s</span>
          </div>
          <div className="font-mono-num mt-2 text-[20px] font-medium text-[var(--text-primary)]">
            {formatUsd(liveSpot, 0)}
          </div>
          <div className="mt-0.5 flex items-center justify-between text-[12px]">
            <span
              className={`font-mono-num ${
                (liveChange24h ?? 0) >= 0 ? "text-[var(--positive)]" : "text-[var(--negative)]"
              }`}
            >
              {formatSignedPct(liveChange24h, 2)} (24h)
            </span>
            <span className="text-[var(--text-muted)]">{live.source}</span>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => void refreshFullDashboard()}
              disabled={syncingAll || syncingLive}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[var(--text-muted)] ${
                  syncingAll || syncingLive ? "animate-spin" : ""
                }`}
                strokeWidth={1.5}
              />
              <span>{syncingAll ? "Syncing" : "Sync now"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSources((v) => !v)}
              aria-expanded={showSources}
              className="flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 py-1.5 text-[12px] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              title="Data sources status"
            >
              <Database className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-[264px] flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-deep)] p-4">
            <div className="flex items-center justify-between pb-4">
              <span className="text-[15px] font-semibold">BTC Fundamental</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="rounded-md p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>
            <nav aria-label="Mobile dashboard sections" className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => selectSection(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[14px] ${
                      active
                        ? "bg-[var(--bg-raised)] font-medium text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      ) : null}

      {/* Main Fluid Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-page)]/95 px-5 backdrop-blur-sm lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] p-2 text-[var(--text-secondary)] lg:hidden"
            >
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <div>
              <h1 className="text-[18px] font-medium leading-tight text-[var(--text-primary)]">
                {activeNav.label}
              </h1>
              <p className="text-[12px] text-[var(--text-muted)]">
                On-chain closed through {dashboard.latestDate} · Live spot refreshes every 60s
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {liveError ? (
              <span className="hidden rounded-md border border-[var(--negative-muted)] bg-[var(--negative-muted)] px-2.5 py-1 text-[12px] text-[var(--negative)] sm:inline-block">
                {liveError}
              </span>
            ) : null}
            <div className="hidden items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-1.5 text-[12px] sm:flex">
              <span className="live-dot" aria-hidden="true" />
              <span className="font-mono-num text-[var(--text-primary)]">
                {formatUsd(liveSpot, 0)}
              </span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="font-mono-num text-[var(--text-muted)]">Next {secondsLeft}s</span>
            </div>
            <button
              type="button"
              onClick={() => setShowSources((v) => !v)}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              Data sources
            </button>
          </div>
        </header>

        {/* Expandable Source Health Drawer */}
        {showSources ? (
          <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-deep)] px-5 py-4 lg:px-8">
            <div className="mx-auto max-w-[1520px]">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-medium text-[var(--text-primary)]">
                  Verified open data sources ($0 internal stack)
                </h2>
                <button
                  type="button"
                  onClick={() => setShowSources(false)}
                  className="text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Close
                </button>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {dashboard.sources.map((src) => (
                  <div
                    key={src.name}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] p-3 text-[12px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[var(--text-primary)]">{src.name}</span>
                      <span
                        className={`font-mono-num ${
                          src.status === "live" || src.status === "cached"
                            ? "text-[var(--positive)]"
                            : src.status === "optional"
                              ? "text-[var(--text-muted)]"
                              : "text-[var(--accent)]"
                        }`}
                      >
                        {src.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--text-muted)]">{src.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* Content Container */}
        <main className="mx-auto w-full max-w-[1520px] flex-1 space-y-6 px-5 py-6 lg:px-8">
          {/* Persistent 4-Card Top KPI Strip (unslop: numbers only, single tabular format) */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
              <div className="text-[13px] text-[var(--text-secondary)]">Bitcoin spot price</div>
              <div className="font-mono-num mt-2 text-[28px] font-medium leading-none text-[var(--text-primary)]">
                {formatUsd(liveSpot, 0)}
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[12px]">
                <span
                  className={`font-mono-num ${
                    (liveChange24h ?? 0) >= 0 ? "text-[var(--positive)]" : "text-[var(--negative)]"
                  }`}
                >
                  {formatSignedPct(liveChange24h, 2)} vs 24h ago
                </span>
                <span className="font-mono-num text-[var(--text-muted)]">
                  {formatSignedPct(summary.drawdownFromAthPct, 1)} ATH
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
              <div
                className="text-[13px] text-[var(--text-secondary)]"
                title="Live estimate = spot × 450 BTC/day ÷ 365-day average daily issuance (USD). Same method as Alex's price table."
              >
                Puell Multiple · live estimate
              </div>
              <div className="font-mono-num mt-2 text-[28px] font-medium leading-none text-[var(--accent)]">
                {formatNum(livePuellModel.livePuell, 3)}
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2 text-[12px]">
                <span className="text-[var(--text-primary)]">{livePuellModel.puellStatus}</span>
                <span className="font-mono-num text-[var(--text-muted)]">
                  0.500 at {formatUsd(livePuellModel.impliedPriceAtPuell05, 0)}
                </span>
              </div>
              <div
                className="mt-1 text-[11px] text-[var(--text-muted)]"
                title="Actual = that day's real coin issuance (USD) ÷ its 365-day average — what the history chart plots. Differs from the estimate because real blocks/day vary around 144."
              >
                Actual daily close {summary.puellActualDate ?? "—"}:{" "}
                <span className="font-mono-num text-[var(--text-secondary)]">
                  {formatNum(summary.puellActualDaily, 3)}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
              <div className="text-[13px] text-[var(--text-secondary)]">MVRV Z-Score</div>
              <div
                className={`font-mono-num mt-2 text-[28px] font-medium leading-none ${
                  (summary.mvrvZScore ?? 1) <= 0.1
                    ? "text-[var(--positive)]"
                    : (summary.mvrvZScore ?? 1) >= 6
                      ? "text-[var(--negative)]"
                      : "text-[var(--text-primary)]"
                }`}
              >
                {formatNum(summary.mvrvZScore, 3)}
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[12px]">
                <span className="text-[var(--text-secondary)]">
                  {(summary.mvrvZScore ?? 1) <= 0.1
                    ? "Green value zone"
                    : (summary.mvrvZScore ?? 1) >= 6
                      ? "Red cycle peak zone"
                      : "Mid-cycle neutral"}
                </span>
                <span className="font-mono-num text-[var(--text-muted)]">
                  Realized {formatUsd(summary.realizedPrice, 0)}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
              <div
                className="text-[13px] text-[var(--text-secondary)]"
                title="Open approximation of a Cowen-style price risk (50-week SMA extension, time-weighted). Not Into The Cryptoverse's paid Risk Metric."
              >
                BTC price risk · Cowen-style
              </div>
              <div className="font-mono-num mt-2 text-[28px] font-medium leading-none text-[var(--text-primary)]">
                {formatNum(summary.priceRisk, 2)}
                <span className="text-[14px] text-[var(--text-muted)]"> / 1.00</span>
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[12px]">
                <span
                  className={
                    (summary.priceRisk ?? 0.5) < 0.35
                      ? "text-[var(--positive)]"
                      : (summary.priceRisk ?? 0.5) > 0.7
                        ? "text-[var(--negative)]"
                        : "text-[var(--text-secondary)]"
                  }
                >
                  {summary.priceRiskLabel}
                </span>
                <span className="font-mono-num text-[var(--text-muted)]">
                  On-chain {formatNum(summary.compositeRisk, 2)}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                Fear &amp; Greed {macro.fearGreedValue ?? "—"} ({macro.fearGreedLabel ?? "—"})
              </div>
            </div>
          </div>

          {/* VIEW 1: OVERVIEW & PUELL */}
          {section === "overview" ? (
            <div className="space-y-6">
              {/* Asymmetric Hero: 7 cols live 1m chart + 5 cols Alex Puell table */}
              <div className="grid gap-6 xl:grid-cols-12">
                <div className="min-w-0 xl:col-span-7">
                  <MarketChart
                    key={interval}
                    title={`${live.symbol} · ${interval} chart`}
                    subtitle={`Updates every 60s via ${live.source} · 24h range ${formatUsd(live.low24h, 0)} – ${formatUsd(live.high24h, 0)}`}
                    height={396}
                    candles={live.candles}
                    showIntradayTime={interval !== "1d"}
                    rightHeaderSlot={
                      <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-0.5">
                        {INTERVALS.map((iv) => (
                          <button
                            key={iv}
                            type="button"
                            onClick={() => handleIntervalChange(iv)}
                            aria-pressed={interval === iv}
                            className={`rounded-md px-2 py-1 text-[12px] font-medium transition-colors ${
                              interval === iv
                                ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                                : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                            }`}
                          >
                            {iv}
                          </button>
                        ))}
                      </div>
                    }
                  />
                </div>
                <div className="min-w-0 xl:col-span-5">
                  <PuellMatrixCard
                    spotPrice={liveSpot}
                    livePuell={livePuellModel.livePuell}
                    avg365DailyIssuanceUsd={summary.avg365DailyIssuanceUsd}
                    impliedPriceAtPuell05={livePuellModel.impliedPriceAtPuell05}
                    priceLadder={livePuellModel.priceLadder}
                    dynamicTargets={livePuellModel.dynamicTargets}
                  />
                </div>
              </div>

              {/* Compact Multi-Signal Snapshot Matrix across Cowen + Gerhard + LookIntoBitcoin */}
              <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[15px] font-medium text-[var(--text-primary)]">
                      Fundamental signal scorecard
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
                      Live readings across on-chain valuation, Benjamin Cowen cycle tools, and Gerhard (Bitcoin Strategy) trend &amp; power law
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                  {[
                    {
                      label: `Gerhard trend · SMA ${GERHARD_FAST}D×${GERHARD_SLOW}D`,
                      value: gerhardTrend.currentSignal,
                      meta: `${GERHARD_SLOW}D SMA ${formatUsd(gerhardTrend.currentMaPrice, 0)}`,
                      tone:
                        gerhardTrend.currentSignal === "Long BTC"
                          ? "text-[var(--positive)]"
                          : "text-[var(--accent)]",
                      target: "gerhard" as SectionId,
                    },
                    {
                      label: "Reserve Risk",
                      value: summary.reserveRisk !== null ? summary.reserveRisk.toFixed(5) : "—",
                      meta:
                        summary.reserveRisk !== null && summary.reserveRisk < 0.0015
                          ? "Deep long-term holder value"
                          : "Historical cycle gauge",
                      tone:
                        summary.reserveRisk !== null && summary.reserveRisk < 0.0015
                          ? "text-[var(--positive)]"
                          : "text-[var(--text-secondary)]",
                      target: "valuation" as SectionId,
                    },
                    {
                      label: "Power Law ratio",
                      value: summary.powerLawRatio !== null ? `${formatNum(summary.powerLawRatio, 2)}x` : "—",
                      meta: `Fair ${formatUsd(summary.powerLawFair, 0)} · Floor ${formatUsd(summary.powerLawFloor, 0)}`,
                      tone:
                        (summary.powerLawRatio ?? 1) < 0.75
                          ? "text-[var(--positive)]"
                          : "text-[var(--text-secondary)]",
                      target: "gerhard" as SectionId,
                    },
                    {
                      label: "Bull Market Support Band",
                      value: summary.bmsbStatus,
                      meta: `20W ${formatUsd(summary.bmsbSma20w, 0)} · 21W ${formatUsd(summary.bmsbEma21w, 0)}`,
                      tone:
                        summary.bmsbStatus === "Above band"
                          ? "text-[var(--positive)]"
                          : "text-[var(--negative)]",
                      target: "cowen" as SectionId,
                    },
                    {
                      label: "Hash Ribbons",
                      value: summary.hashRibbonState
                        ? summary.hashRibbonState.charAt(0).toUpperCase() + summary.hashRibbonState.slice(1)
                        : "—",
                      meta: `Network ${formatNum(summary.hashRateEhs, 1)} EH/s`,
                      tone:
                        summary.hashRibbonState === "buy"
                          ? "text-[var(--positive)]"
                          : summary.hashRibbonState === "capitulation"
                            ? "text-[var(--accent)]"
                            : "text-[var(--text-secondary)]",
                      target: "valuation" as SectionId,
                    },
                    {
                      label: "NUPL (Unrealized P/L)",
                      value: formatNum(summary.nupl, 3),
                      meta: (summary.nupl ?? 0) < 0 ? "Net unrealized loss (capitulation)" : "Net unrealized profit",
                      tone: (summary.nupl ?? 0) < 0 ? "text-[var(--positive)]" : "text-[var(--text-secondary)]",
                      target: "valuation" as SectionId,
                    },
                    {
                      label: "Exchange 30d netflow",
                      value: formatBtc(summary.exchangeNetflow30dBtc, true),
                      meta: `Reserves ${formatBtc(summary.exchangeSupplyBtc)}`,
                      tone:
                        (summary.exchangeNetflow30dBtc ?? 0) < 0
                          ? "text-[var(--positive)]"
                          : "text-[var(--negative)]",
                      target: "valuation" as SectionId,
                    },
                    {
                      label: "200-Week SMA & Mayer",
                      value: formatUsd(summary.sma200w, 0),
                      meta: `Mayer Multiple ${formatNum(summary.mayerMultiple, 2)}x`,
                      tone: "text-[var(--text-secondary)]",
                      target: "cowen" as SectionId,
                    },
                    {
                      label: "BTC Dominance & ETH/BTC",
                      value: macro.btcDominancePct !== null ? `${macro.btcDominancePct.toFixed(1)}%` : "—",
                      meta: `ETH/BTC ${
                        dashboard.ethBtc.length > 0
                          ? dashboard.ethBtc[dashboard.ethBtc.length - 1].value.toFixed(4)
                          : "—"
                      }`,
                      tone: "text-[var(--text-secondary)]",
                      target: "gerhard" as SectionId,
                    },
                    {
                      label: "Macro backdrop",
                      value: macro.usCpiYoYPct !== null ? `CPI ${macro.usCpiYoYPct}%` : "—",
                      meta: `BTC/QQQ ${formatNum(summary.btcQqqRatio, 1)} · DXY ${formatNum(macro.dxyPrice, 1)}`,
                      tone: "text-[var(--text-secondary)]",
                      target: "cowen" as SectionId,
                    },
                  ].map((card) => (
                    <button
                      key={card.label}
                      type="button"
                      onClick={() => selectSection(card.target)}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-raised)]"
                    >
                      <div className="text-[12px] text-[var(--text-muted)]">{card.label}</div>
                      <div className={`font-mono-num mt-1 text-[18px] font-medium ${card.tone}`}>
                        {card.value}
                      </div>
                      <div className="mt-1 truncate text-[12px] text-[var(--text-muted)]">
                        {card.meta}
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Historical Puell Multiple Chart */}
              <MarketChart
                title="Puell Multiple · Full cycle history"
                subtitle="Actual daily coin issuance (USD) ÷ its 365-day moving average (CoinMetrics, last closed day) · The live KPI above is a spot-price estimate · Green line marks 0.500 threshold"
                height={340}
                series={puellHistorySeries}
                refLines={puellRefLines}
                allowRangeFilter={true}
                defaultRange="5Y"
              />
            </div>
          ) : null}

          {/* VIEW 2: BENJAMIN COWEN / INTO THE CRYPTOVERSE */}
          {section === "cowen" ? (
            <div className="space-y-6">
              {/* Transparent Composite Risk Gauge Bar */}
              <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-[15px] font-medium text-[var(--text-primary)]">
                      BTC risk gauge (0.00 – 1.00) · open approximation
                    </h2>
                    <p className="mt-0.5 max-w-[760px] text-[13px] text-[var(--text-muted)]">
                      Into The Cryptoverse&apos;s own Risk Metric is paid and proprietary, so these are transparent stand-ins — not ITC numbers.
                      Price risk: ln(price ÷ 50-week SMA) × time-weight for diminishing returns. On-chain composite: power-law position, MVRV-Z, Puell, Mayer, 200W ratio.
                      Both are causal (each day uses only data available that day).
                    </p>
                  </div>
                  <div className="flex gap-6 text-right">
                    <div>
                      <div className="font-mono-num text-[26px] font-medium text-[var(--text-primary)]">
                        {formatNum(summary.priceRisk, 3)}
                      </div>
                      <div className="text-[12px] text-[var(--accent)]">Price risk · {summary.priceRiskLabel}</div>
                    </div>
                    <div>
                      <div className="font-mono-num text-[26px] font-medium text-[var(--text-secondary)]">
                        {formatNum(summary.compositeRisk, 3)}
                      </div>
                      <div className="text-[12px] text-[#38bdf8]">On-chain · {summary.compositeRiskLabel}</div>
                    </div>
                  </div>
                </div>

                {/* Spectrum scale bar */}
                <div className="mt-4">
                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-[var(--bg-page)] border border-[var(--border-hairline)]">
                    <div
                      className="h-full"
                      style={{
                        background:
                          "linear-gradient(90deg, #4cc38a 0%, #38bdf8 30%, #f59e0b 65%, #e5484d 100%)",
                        opacity: 0.75,
                      }}
                    />
                    {summary.priceRisk !== null ? (
                      <div
                        className="absolute top-0 bottom-0 w-1 bg-[var(--text-primary)]"
                        style={{ left: `calc(${Math.min(100, Math.max(0, summary.priceRisk * 100))}% - 2px)` }}
                        title={`Current price risk: ${summary.priceRisk.toFixed(3)}`}
                      />
                    ) : null}
                  </div>
                  <div className="font-mono-num mt-1.5 flex justify-between text-[11px] text-[var(--text-muted)]">
                    <span>0.00 Deep accumulation</span>
                    <span>0.30 Low risk</span>
                    <span>0.50 Neutral</span>
                    <span>0.70 High risk</span>
                    <span>1.00 Cycle top</span>
                  </div>
                </div>

                {/* Honest calibration check: what each model actually read at past tops/bottoms */}
                <div className="mt-5">
                  <h3 id="risk-check-heading" className="text-[13px] font-medium text-[var(--text-primary)]">
                    How these models read at past cycle tops and bottoms
                  </h3>
                  <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                    Computed from the same causal series. Neither model flagged the 2025 top strongly — treat readings as context, not signals.
                  </p>
                  <div
                    tabIndex={0}
                    role="region"
                    aria-labelledby="risk-check-heading"
                    className="table-region mt-2 border border-[var(--border-hairline)] bg-[var(--bg-page)]"
                  >
                    <table className="data-table text-[12px]">
                      <thead>
                        <tr>
                          <th scope="col">Event</th>
                          <th scope="col">Date</th>
                          <th scope="col" className="text-right">BTC price</th>
                          <th scope="col" className="text-right">Price risk</th>
                          <th scope="col" className="text-right">On-chain</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboard.riskCheckpoints.map((c) => (
                          <tr key={c.label}>
                            <th
                              scope="row"
                              className={`font-medium ${
                                c.kind === "top" ? "text-[var(--negative)]" : "text-[var(--positive)]"
                              }`}
                            >
                              {c.label}
                            </th>
                            <td className="font-mono-num text-[var(--text-secondary)]">{c.date}</td>
                            <td className="font-mono-num text-right text-[var(--text-primary)]">
                              {formatUsd(c.price, c.price < 100 ? 2 : 0)}
                            </td>
                            <td className="font-mono-num text-right text-[var(--text-primary)]">
                              {formatNum(c.priceRisk, 2)}
                            </td>
                            <td className="font-mono-num text-right text-[var(--text-secondary)]">
                              {formatNum(c.compositeRisk, 2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>

              <div className="grid gap-6 xl:grid-cols-2">
                <MarketChart
                  title="Logarithmic Regression Rainbow bands"
                  subtitle="BTC price vs logarithmic fair value & σ bands · fitted on full history, so bands shift slightly as new data arrives"
                  height={350}
                  series={logRegSeries}
                  defaultLogScale={true}
                  allowLogToggle={true}
                  allowRangeFilter={true}
                  defaultRange="All"
                />
                <MarketChart
                  title="Historical BTC risk (0–1) · price risk vs on-chain composite"
                  subtitle="Past bottoms sat below ~0.20; earlier tops reached 0.8–1.0, but readings have fallen each cycle (see table above)"
                  height={350}
                  series={compositeRiskSeries}
                  refLines={riskRefLines}
                  allowRangeFilter={true}
                  defaultRange="5Y"
                />
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <MarketChart
                  title="Bull Market Support Band (20W SMA + 21W EMA)"
                  subtitle={`Current status: ${summary.bmsbStatus} · Short-Term Bubble Risk (Price/20W): ${formatNum(summary.shortTermBubbleRisk, 2)}x`}
                  height={330}
                  series={bmsbSeries}
                  defaultLogScale={true}
                  allowLogToggle={true}
                  allowRangeFilter={true}
                  defaultRange="3Y"
                />
                <MarketChart
                  title="Pi Cycle Top indicator (111D vs 2×350D SMA)"
                  subtitle={`Current gap: ${formatSignedPct(summary.piCycleGapPct, 1)} · 50D/200D cross: ${
                    summary.goldenCrossActive === null
                      ? "—"
                      : summary.goldenCrossActive
                        ? "Golden Cross"
                        : "Death Cross"
                  }`}
                  height={330}
                  series={piCycleSeries}
                  defaultLogScale={true}
                  allowLogToggle={true}
                  allowRangeFilter={true}
                  defaultRange="5Y"
                />
              </div>

              {/* 4-Year Halving Cycle Comparison Table + Macro & Social Panel */}
              <div className="grid gap-6 xl:grid-cols-12">
                <section className="min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 xl:col-span-7">
                  <h2 id="cycles-heading" className="text-[15px] font-medium text-[var(--text-primary)]">
                    Bitcoin 4-year halving cycle comparison
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
                    Diminishing ROI multiples and historical bear drawdowns measured from each halving date
                  </p>
                  <div
                    tabIndex={0}
                    role="region"
                    aria-labelledby="cycles-heading"
                    className="table-region mt-4 border border-[var(--border-hairline)] bg-[var(--bg-page)]"
                  >
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th scope="col">Cycle</th>
                          <th scope="col">Halving date</th>
                          <th scope="col" className="text-right">
                            Halving price
                          </th>
                          <th scope="col" className="text-right">
                            Peak ROI
                          </th>
                          <th scope="col" className="text-right">
                            Max drawdown
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboard.halvingCycles.map((c) => (
                          <tr key={c.id}>
                            <th scope="row" className="font-medium text-[var(--text-primary)]">
                              {c.label}
                            </th>
                            <td className="font-mono-num text-[var(--text-secondary)]">{c.halvingDate}</td>
                            <td className="font-mono-num text-right text-[var(--text-primary)]">
                              {formatUsd(c.halvingPrice, c.halvingPrice < 100 ? 2 : 0)}
                            </td>
                            <td className="font-mono-num text-right text-[var(--positive)]">
                              {formatNum(c.peakMultiple, 2)}x
                            </td>
                            <td className="font-mono-num text-right text-[var(--negative)]">
                              {formatSignedPct(c.maxDrawdownPct, 1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 xl:col-span-5">
                  <h2 className="text-[15px] font-medium text-[var(--text-primary)]">
                    Macro & Social Risk snapshot
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
                    TradFi backdrop, BTC dominance, and retail attention proxies
                  </p>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
                    {[
                      {
                        k: "S&P 500 (^GSPC)",
                        v: formatNum(macro.spxPrice, 0),
                        sub: formatSignedPct(macro.spxChangePct, 2),
                      },
                      {
                        k: "US Dollar Index (DXY)",
                        v: formatNum(macro.dxyPrice, 2),
                        sub: formatSignedPct(macro.dxyChangePct, 2),
                      },
                      {
                        k: "US 10Y Treasury Yield",
                        v: macro.us10yYield !== null ? `${macro.us10yYield.toFixed(2)}%` : "—",
                        sub: "Yahoo Finance",
                      },
                      {
                        k: "US CPI Inflation (YoY)",
                        v: macro.usCpiYoYPct !== null ? `${macro.usCpiYoYPct.toFixed(2)}%` : "—",
                        sub: macro.usCpiDate ? `BLS (${macro.usCpiDate})` : "BLS API",
                      },
                      {
                        k: "BTC / ETH / Others Dom.",
                        v:
                          macro.btcDominancePct !== null
                            ? `${macro.btcDominancePct.toFixed(1)}% BTC`
                            : "—",
                        sub: `ETH ${macro.ethDominancePct?.toFixed(1) ?? "—"}% · Others ${macro.othersDominancePct?.toFixed(1) ?? "—"}%`,
                      },
                      {
                        k: "Wikipedia BTC views/d",
                        v: macro.wikiDailyViews !== null ? macro.wikiDailyViews.toLocaleString("en-US") : "—",
                        sub: `30d avg ${macro.wikiViews30dAvg?.toLocaleString("en-US") ?? "—"}`,
                      },
                    ].map((row) => (
                      <div
                        key={row.k}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3"
                      >
                        <dt className="text-[12px] text-[var(--text-muted)]">{row.k}</dt>
                        <dd className="font-mono-num mt-1 text-[16px] font-medium text-[var(--text-primary)]">
                          {row.v}
                        </dd>
                        <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{row.sub}</div>
                      </div>
                    ))}
                  </dl>
                  {macro.fedFundsRate !== null || macro.m2Billions !== null ? (
                    <div className="mt-3 flex flex-wrap gap-3 text-[12px] text-[var(--text-secondary)]">
                      {macro.fedFundsRate !== null ? (
                        <span>Fed Funds: {macro.fedFundsRate.toFixed(2)}%</span>
                      ) : null}
                      {macro.yieldCurve10y2y !== null ? (
                        <span>10Y-2Y Spread: {macro.yieldCurve10y2y.toFixed(2)}%</span>
                      ) : null}
                      {macro.m2Billions !== null ? (
                        <span>US M2: ${(macro.m2Billions / 1000).toFixed(2)}T</span>
                      ) : null}
                    </div>
                  ) : null}
                </section>
              </div>

              <MarketChart
                title="Social Risk proxy · Daily English Wikipedia views for Bitcoin"
                subtitle="Tracks retail apathy vs FOMO surges (Benjamin Cowen Social Risk input)"
                height={250}
                series={wikiSocialSeries}
              />

              <VideoFeedCard
                title="Latest Benjamin Cowen videos (Into The Cryptoverse)"
                subtitle="Free public uploads from his YouTube channel · refreshed every 30 min · premium ITC charts require a paid login"
                feed={dashboard.videos.cowen}
                defaultBtcOnly={false}
              />
            </div>
          ) : null}

          {/* VIEW 3: GERHARD (BITCOIN STRATEGY) */}
          {section === "gerhard" ? (
            <div className="space-y-6">
              <VideoFeedCard
                title="Gerhard · Bitcoin Strategy — latest BTC videos"
                subtitle="Bitcoin-related uploads from youtube.com/@bitcoinstrategy (the channel also covers altcoins — switch to “All”) · refreshed every 30 min"
                feed={dashboard.videos.gerhard}
                defaultBtcOnly={true}
              />

              {/* Gerhard's published BTC trend-following rule */}
              <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-[15px] font-medium text-[var(--text-primary)]">
                      BTC trend-following · {GERHARD_FAST}-day vs {GERHARD_SLOW}-day moving-average crossover
                    </h2>
                    <p className="mt-0.5 max-w-[760px] text-[13px] text-[var(--text-muted)]">
                      The BTC rule Gerhard publishes for his trend vault (the-bitcoin-strategy.com): long BTC while the {GERHARD_FAST}D average is above the {GERHARD_SLOW}D average, cash below.
                      MA type isn&apos;t published (SMA assumed). Backtest since 2017, next-day execution, 0.10% fee per trade. Tune it in Strategy Tools.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-[13px]">
                    <span className="text-[var(--text-muted)]">Signal now</span>
                    <span
                      className={`font-medium ${
                        gerhardTrend.currentSignal === "Long BTC" ? "text-[var(--positive)]" : "text-[var(--accent)]"
                      }`}
                    >
                      {gerhardTrend.currentSignal}
                    </span>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span className="font-mono-num text-[var(--text-secondary)]">
                      {GERHARD_FAST}D {formatUsd(gerhardTrend.currentFastPrice, 0)} vs {GERHARD_SLOW}D{" "}
                      {formatUsd(gerhardTrend.currentMaPrice, 0)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                  {[
                    {
                      k: "Strategy return",
                      v: formatSignedPct(gerhardTrend.totalReturnPct, 0),
                      sub: `Buy & hold ${formatSignedPct(gerhardTrend.buyHoldReturnPct, 0)}`,
                    },
                    {
                      k: "Max drawdown",
                      v: formatSignedPct(gerhardTrend.maxDrawdownPct, 1),
                      sub: `Buy & hold ${formatSignedPct(gerhardTrend.buyHoldMaxDrawdownPct, 1)}`,
                    },
                    {
                      k: "CAGR",
                      v: formatSignedPct(gerhardTrend.cagrPct, 1),
                      sub: `${formatNum(gerhardTrend.timeInMarketPct, 0)}% time in BTC`,
                    },
                    {
                      k: "Trades",
                      v: `${gerhardTrend.trades}`,
                      sub: `${formatNum(gerhardTrend.winRatePct, 1)}% profitable exits`,
                    },
                  ].map((s) => (
                    <div key={s.k} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5">
                      <div className="text-[12px] text-[var(--text-muted)]">{s.k}</div>
                      <div className="font-mono-num mt-1 text-[20px] font-medium text-[var(--text-primary)]">{s.v}</div>
                      <div className="mt-1 text-[12px] text-[var(--text-muted)]">{s.sub}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  <MarketChart
                    title={`Equity curve · SMA ${GERHARD_FAST}D × ${GERHARD_SLOW}D vs Buy & Hold`}
                    subtitle="Starting capital $10,000 (Jan 2017)"
                    height={280}
                    series={gerhardTrendSeries}
                    defaultLogScale={true}
                    allowLogToggle={true}
                  />
                </div>
              </section>

              <div className="grid gap-6 xl:grid-cols-2">
                <MarketChart
                  title="Bitcoin Power Law & bottom support band"
                  subtitle={`Topic of Gerhard's “Bitcoin Tops Vs The Power Law” · Fitted since 2010 (bands repaint as data arrives) · Fair ${formatUsd(summary.powerLawFair, 0)} · Floor ${formatUsd(summary.powerLawFloor, 0)} (${formatNum(summary.powerLawRatio, 2)}x fair)`}
                  height={350}
                  series={powerLawSeries}
                  defaultLogScale={true}
                  allowLogToggle={true}
                  allowRangeFilter={true}
                  defaultRange="All"
                />
                <MarketChart
                  title="ETH / BTC ratio · altcoin strength vs Bitcoin"
                  subtitle={`Daily Binance close since 2017 · Falling = BTC dominance rising · BTC dominance now ${
                    macro.btcDominancePct !== null ? `${macro.btcDominancePct.toFixed(1)}%` : "—"
                  } (CoinGecko; dominance history needs a paid API)`}
                  height={350}
                  series={ethBtcSeries}
                  allowRangeFilter={true}
                  defaultRange="All"
                />
              </div>

              <DrawdownProfilesChart profiles={dashboard.drawdownProfiles} />
            </div>
          ) : null}

          {/* VIEW 4: ON-CHAIN · VALUATION (LookIntoBitcoin-style metrics) */}
          {section === "valuation" ? (
            <div className="space-y-6">
              <div className="grid gap-6 xl:grid-cols-2">
                <MarketChart
                  title="Reserve Risk · Long-Term Holder confidence"
                  subtitle="Price relative to long-term holder conviction (BGeometrics data) · Below 0.001 historically marked deep value"
                  height={350}
                  series={reserveRiskSeries}
                  refLines={reserveRiskRefLines}
                  defaultLogScale={false}
                  allowLogToggle={true}
                  valueFormatter={RESERVE_RISK_FORMATTER}
                />
                <MarketChart
                  title="Bitcoin MVRV Z-Score"
                  subtitle="Market Cap minus Realized Cap divided by expanding all-time standard deviation of Market Cap · LookIntoBitcoin framework"
                  height={350}
                  series={mvrvZSeries}
                  refLines={mvrvZRefLines}
                  allowRangeFilter={true}
                  defaultRange="5Y"
                />
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <MarketChart
                  title="Hash Ribbons · 30D vs 60D Hashrate SMA"
                  subtitle={`Current regime: ${summary.hashRibbonState ?? "—"} · Miners capitulate when 30D falls under 60D; recovery cross historically marks cycle bottoms`}
                  height={330}
                  series={hashRibbonsSeries}
                  allowRangeFilter={true}
                  defaultRange="3Y"
                  rightHeaderSlot={
                    recentHashBuyDates.length > 0 ? (
                      <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1 text-[12px] text-[var(--text-secondary)]">
                        Last buy signal:{" "}
                        <span className="font-mono-num text-[var(--positive)]">
                          {recentHashBuyDates[0].date}
                        </span>
                      </span>
                    ) : null
                  }
                />
                <MarketChart
                  title="Exchange Netflows & Exchange Reserve balance"
                  subtitle={`30d cumulative netflow: ${formatBtc(summary.exchangeNetflow30dBtc, true)} · Negative green bars indicate coins leaving exchanges`}
                  height={330}
                  series={exchangeFlowSeries}
                  allowRangeFilter={true}
                  defaultRange="3Y"
                />
              </div>

              <MarketChart
                title="BTC vs Tech Stocks (BTC / QQQ) & S&P 500 (BTC / SPX)"
                subtitle={`Measures Bitcoin relative strength against US tech equities · Current BTC/QQQ: ${formatNum(summary.btcQqqRatio, 2)} · BTC/SPX: ${formatNum(summary.btcSpxRatio, 2)}`}
                height={320}
                series={btcEquityRatiosSeries}
                allowRangeFilter={true}
                defaultRange="5Y"
              />

              <div className="grid gap-6 xl:grid-cols-2">
                <MarketChart
                  title="Net Unrealized Profit / Loss (NUPL)"
                  subtitle="Exact on-chain identity 1 − (1 / MVRV) · Below 0.0 marks historical bear-market capitulation"
                  height={330}
                  series={nuplSeries}
                  refLines={nuplRefLines}
                  allowRangeFilter={true}
                  defaultRange="5Y"
                />
                <MarketChart
                  title="BTC price vs Realized Price & 200-Week SMA"
                  subtitle={`Spot ${formatUsd(liveSpot, 0)} · Realized Price ${formatUsd(summary.realizedPrice, 0)} · 200W SMA ${formatUsd(summary.sma200w, 0)}`}
                  height={330}
                  series={realizedVsPriceSeries}
                  defaultLogScale={true}
                  allowLogToggle={true}
                  allowRangeFilter={true}
                  defaultRange="5Y"
                />
              </div>

              <MarketChart
                title="Crypto Fear & Greed Index (1-year history)"
                subtitle={`Current reading: ${macro.fearGreedValue ?? "—"} (${macro.fearGreedLabel ?? "—"}) via Alternative.me`}
                height={260}
                series={fearGreedSeries}
              />
            </div>
          ) : null}

          {/* VIEW 5: STRATEGY TOOLS (GERHARD + COWEN) */}
          {section === "catalog" ? <CowenLabView /> : null}

          {section === "tools" ? <StrategyToolsView series={series} /> : null}
        </main>
      </div>
    </div>
  );
}
