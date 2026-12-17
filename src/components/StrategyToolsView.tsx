"use client";

import { useMemo, useState } from "react";
import MarketChart, { type SeriesSpec } from "./MarketChart";
import { runDcaSimulation, runMovingAverageBacktest } from "@/lib/indicators";
import type { EnrichedDailyPoint } from "@/lib/types";
import { formatNum, formatSignedPct, formatUsd } from "@/lib/format";

interface StrategyToolsViewProps {
  series: EnrichedDailyPoint[];
}

const SWEEP_PERIODS = [20, 30, 50, 75, 100, 111, 116, 140, 150, 200, 250, 300];
const FAST_OPTIONS = [1, 2, 5, 10, 20, 50];
const START_YEARS = [2015, 2017, 2019, 2021, 2023];

type RiskModel = "price" | "onchain";

export default function StrategyToolsView({ series }: StrategyToolsViewProps) {
  // Gerhard's Best Moving Averages state (fastPeriod 1 = daily close vs MA; >1 = MA crossover)
  const [maType, setMaType] = useState<"SMA" | "EMA">("SMA");
  const [period, setPeriod] = useState(116);
  const [fastPeriod, setFastPeriod] = useState(2);
  const [btStartYear, setBtStartYear] = useState(2017);
  const [feeBps, setFeeBps] = useState(10);

  // Cowen's Dynamic Risk-Weighted DCA & Exit state
  const [weeklyUsd, setWeeklyUsd] = useState(200);
  const [dcaStartYear, setDcaStartYear] = useState(2019);
  const [buyCutoffRisk, setBuyCutoffRisk] = useState(0.6);
  const [enableExits, setEnableExits] = useState(true);
  const [sellStartRisk, setSellStartRisk] = useState(0.75);
  const [riskModel, setRiskModel] = useState<RiskModel>("price");

  const btStartUnix = useMemo(() => Date.UTC(btStartYear, 0, 1) / 1000, [btStartYear]);
  const dcaStartUnix = useMemo(() => Date.UTC(dcaStartYear, 0, 1) / 1000, [dcaStartYear]);

  const activeBacktest = useMemo(
    () =>
      runMovingAverageBacktest(series, maType, period, {
        startTime: btStartUnix,
        feeBps,
        fastPeriod,
      }),
    [series, maType, period, btStartUnix, feeBps, fastPeriod]
  );

  const sweepRows = useMemo(() => {
    const out = [];
    for (const type of ["SMA", "EMA"] as const) {
      for (const p of SWEEP_PERIODS) {
        if (p <= fastPeriod) continue;
        out.push(runMovingAverageBacktest(series, type, p, { startTime: btStartUnix, feeBps, fastPeriod }));
      }
    }
    return out.sort((a, b) => b.totalReturnPct - a.totalReturnPct).slice(0, 10);
  }, [series, btStartUnix, feeBps, fastPeriod]);

  const modelLabel = (fast: number, type: "SMA" | "EMA", slow: number) =>
    fast <= 1 ? `${type} ${slow}d` : `${type} ${fast}×${slow}d`;

  const maEquitySeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "strategy",
        label: `${modelLabel(fastPeriod, maType, period)} strategy ($10k)`,
        type: "line",
        color: "#f59e0b",
        lineWidth: 2,
        format: "usd",
        data: activeBacktest.equityCurve.map((p) => ({ time: p.time, value: p.strategy })),
      },
      {
        id: "buyhold",
        label: "Buy & hold BTC ($10k)",
        type: "line",
        color: "#85858b",
        lineWidth: 2,
        lineStyle: "dashed",
        format: "usd",
        data: activeBacktest.equityCurve.map((p) => ({ time: p.time, value: p.buyHold })),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeBacktest, maType, period, fastPeriod]
  );

  const dcaInput = useMemo(
    () =>
      series.map((p) => ({
        time: p.time,
        price: p.price,
        compositeRisk: riskModel === "price" ? p.priceRisk : p.compositeRisk,
      })),
    [series, riskModel]
  );

  const dcaResult = useMemo(
    () =>
      runDcaSimulation(dcaInput, {
        weeklyUsd,
        startTime: dcaStartUnix,
        buyCutoffRisk,
        enableStagedExits: enableExits,
        sellStartRisk,
      }),
    [dcaInput, weeklyUsd, dcaStartUnix, buyCutoffRisk, enableExits, sellStartRisk]
  );

  const dcaSeries = useMemo<SeriesSpec[]>(
    () => [
      {
        id: "rw",
        label: "Risk-weighted DCA",
        type: "line",
        color: "#4cc38a",
        lineWidth: 2,
        format: "usd",
        data: dcaResult.equityCurve.map((p) => ({ time: p.time, value: p.riskWeightedValue })),
      },
      {
        id: "std",
        label: "Standard weekly DCA",
        type: "line",
        color: "#ededed",
        lineWidth: 2,
        format: "usd",
        data: dcaResult.equityCurve.map((p) => ({ time: p.time, value: p.standardValue })),
      },
      {
        id: "invested",
        label: "Cumulative invested",
        type: "line",
        color: "#85858b",
        lineWidth: 1,
        lineStyle: "dashed",
        format: "usd",
        data: dcaResult.equityCurve.map((p) => ({ time: p.time, value: p.invested })),
      },
    ],
    [dcaResult]
  );

  return (
    <div className="space-y-6">
      {/* Tool 1: Gerhard's Best Moving Averages Decision Tool */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-[16px] font-medium text-[var(--text-primary)]">
              Best Moving Averages decision tool
            </h2>
            <p className="mt-1 max-w-[760px] text-[13px] text-[var(--text-muted)]">
              Gerhard (Bitcoin Strategy) style trend-following: hold BTC while the fast line is above the slow moving average, cash below.
              Fast = &quot;Daily close&quot; tests price vs one MA; a fast MA turns it into a crossover (his published BTC rule is 2D × 116D).
              Next-day execution with trading fees.
            </p>
            <button
              type="button"
              onClick={() => {
                setMaType("SMA");
                setFastPeriod(2);
                setPeriod(116);
              }}
              className="mt-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Load Gerhard BTC preset (SMA 2D × 116D)
            </button>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-[13px]">
            <span className="text-[var(--text-muted)]">Current signal</span>
            <span
              className={`font-medium ${
                activeBacktest.currentSignal === "Long BTC"
                  ? "text-[var(--positive)]"
                  : "text-[var(--accent)]"
              }`}
            >
              {activeBacktest.currentSignal}
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="font-mono-num text-[var(--text-secondary)]">
              MA {formatUsd(activeBacktest.currentMaPrice, 0)}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="mt-5 grid gap-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="ma-fast" className="block text-[12px] text-[var(--text-muted)]">
              Fast line
            </label>
            <select
              id="ma-fast"
              value={fastPeriod}
              onChange={(e) => {
                const nextFast = Number(e.target.value);
                setFastPeriod(nextFast);
                if (period <= nextFast) {
                  setPeriod(Math.max(10, nextFast + 1));
                }
              }}
              className="mt-2 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-1.5 text-[13px] text-[var(--text-primary)]"
            >
              {FAST_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f <= 1 ? "Daily close (single MA)" : `${f}-day ${maType} (crossover)`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[12px] text-[var(--text-muted)]">Average type</label>
            <div className="mt-2 flex gap-1.5">
              {(["SMA", "EMA"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setMaType(t)}
                  aria-pressed={maType === t}
                  className={`flex-1 rounded-md border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    maType === t
                      ? "border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--text-primary)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ma-period-range" className="flex justify-between text-[12px] text-[var(--text-muted)]">
              <span>Slow MA period</span>
              <span className="font-mono-num text-[var(--text-primary)]">{period} days</span>
            </label>
            <input
              id="ma-period-range"
              type="range"
              min={Math.max(10, fastPeriod + 1)}
              max={300}
              step={1}
              value={Math.max(period, fastPeriod + 1)}
              onChange={(e) => setPeriod(Number(e.target.value))}
              className="mt-3 w-full cursor-pointer"
            />
          </div>

          <div>
            <label htmlFor="bt-start-year" className="block text-[12px] text-[var(--text-muted)]">
              Backtest start year
            </label>
            <select
              id="bt-start-year"
              value={btStartYear}
              onChange={(e) => setBtStartYear(Number(e.target.value))}
              className="mt-2 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-1.5 text-[13px] text-[var(--text-primary)]"
            >
              {START_YEARS.map((y) => (
                <option key={y} value={y}>
                  Since Jan {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bt-fee-bps" className="block text-[12px] text-[var(--text-muted)]">
              Fee per trade
            </label>
            <select
              id="bt-fee-bps"
              value={feeBps}
              onChange={(e) => setFeeBps(Number(e.target.value))}
              className="mt-2 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-1.5 text-[13px] text-[var(--text-primary)]"
            >
              <option value={0}>0 bps (zero fee)</option>
              <option value={10}>10 bps (0.10% spot)</option>
              <option value={25}>25 bps (0.25% conservative)</option>
            </select>
          </div>
        </div>

        {/* Summary stats row */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5">
            <div className="text-[12px] text-[var(--text-muted)]">Strategy total return</div>
            <div className="font-mono-num mt-1 text-[22px] font-medium text-[var(--text-primary)]">
              {formatSignedPct(activeBacktest.totalReturnPct, 1)}
            </div>
            <div className="mt-1 text-[12px] text-[var(--text-muted)]">
              Buy & hold {formatSignedPct(activeBacktest.buyHoldReturnPct, 1)}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5">
            <div className="text-[12px] text-[var(--text-muted)]">Max drawdown</div>
            <div className="font-mono-num mt-1 text-[22px] font-medium text-[var(--positive)]">
              {formatSignedPct(activeBacktest.maxDrawdownPct, 1)}
            </div>
            <div className="mt-1 text-[12px] text-[var(--text-muted)]">
              vs buy & hold {formatSignedPct(activeBacktest.buyHoldMaxDrawdownPct, 1)}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5">
            <div className="text-[12px] text-[var(--text-muted)]">Annualized CAGR</div>
            <div className="font-mono-num mt-1 text-[22px] font-medium text-[var(--text-primary)]">
              {formatSignedPct(activeBacktest.cagrPct, 1)}
            </div>
            <div className="mt-1 text-[12px] text-[var(--text-muted)]">
              {formatNum(activeBacktest.timeInMarketPct, 0)}% time in BTC
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5">
            <div className="text-[12px] text-[var(--text-muted)]">Trades & win rate</div>
            <div className="font-mono-num mt-1 text-[22px] font-medium text-[var(--text-primary)]">
              {activeBacktest.trades} trades
            </div>
            <div className="mt-1 text-[12px] text-[var(--text-muted)]">
              {formatNum(activeBacktest.winRatePct, 1)}% profitable exits
            </div>
          </div>
        </div>

        {/* Chart + Top 10 Sweep side-by-side */}
        <div className="mt-4 grid gap-4 xl:grid-cols-12">
          <div className="min-w-0 xl:col-span-7">
            <MarketChart
              title={`Equity curve · ${modelLabel(fastPeriod, maType, period)} vs Buy & Hold`}
              subtitle="Starting capital $10,000"
              height={300}
              series={maEquitySeries}
              defaultLogScale={true}
              allowLogToggle={true}
            />
          </div>
          <div className="min-w-0 xl:col-span-5">
            <div className="flex h-full min-w-0 flex-col rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4">
              <h3 id="ma-sweep-heading" className="text-[14px] font-medium text-[var(--text-primary)]">
                Top 10 moving averages since {btStartYear}
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                Click any row to load its equity curve
              </p>
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="ma-sweep-heading"
                className="table-region mt-3 flex-1"
              >
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Model</th>
                      <th scope="col" className="text-right">
                        Return
                      </th>
                      <th scope="col" className="text-right">
                        Max DD
                      </th>
                      <th scope="col">Now</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sweepRows.map((row) => {
                      const active =
                        row.maType === maType && row.period === period && row.fastPeriod === fastPeriod;
                      return (
                        <tr
                          key={`${row.maType}-${row.fastPeriod}-${row.period}`}
                          onClick={() => {
                            setMaType(row.maType);
                            setPeriod(row.period);
                            setFastPeriod(row.fastPeriod);
                          }}
                          className={`cursor-pointer ${active ? "bg-[var(--accent-muted)]" : ""}`}
                        >
                          <th scope="row" className="font-mono-num font-normal text-[var(--text-primary)]">
                            {modelLabel(row.fastPeriod, row.maType, row.period)}
                          </th>
                          <td className="font-mono-num text-right text-[var(--positive)]">
                            {formatSignedPct(row.totalReturnPct, 0)}
                          </td>
                          <td className="font-mono-num text-right text-[var(--text-secondary)]">
                            {formatSignedPct(row.maxDrawdownPct, 0)}
                          </td>
                          <td
                            className={
                              row.currentSignal === "Long BTC"
                                ? "text-[var(--positive)]"
                                : "text-[var(--text-muted)]"
                            }
                          >
                            {row.currentSignal === "Long BTC" ? "Long" : "Cash"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tool 2: Benjamin Cowen Dynamic Risk-Weighted DCA & Staged Exit Planner */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-[16px] font-medium text-[var(--text-primary)]">
              Dynamic risk-weighted DCA & exit simulator
            </h2>
            <p className="mt-1 max-w-[760px] text-[13px] text-[var(--text-muted)]">
              Into The Cryptoverse style allocation: scales buys up to 2.0x in deep value (&lt;0.20 risk), pauses above the buy cutoff, and optionally takes staged profits in euphoric zones.
              Uses the causal risk series only (no future data). Each strategy here is scored on the money it actually spent, which
              flatters rules that buy less often; for a like-for-like comparison on equal deposits, see the equal-budget backtest
              under Cowen · Full Catalog → Strategies.
            </p>
          </div>
          <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-0.5">
            {(
              [
                ["price", "Price risk"],
                ["onchain", "On-chain composite"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setRiskModel(id)}
                aria-pressed={riskModel === id}
                className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  riskModel === id
                    ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="dca-weekly" className="flex justify-between text-[12px] text-[var(--text-muted)]">
              <span>Weekly base buy</span>
              <span className="font-mono-num text-[var(--text-primary)]">{formatUsd(weeklyUsd, 0)}</span>
            </label>
            <input
              id="dca-weekly"
              type="range"
              min={50}
              max={2000}
              step={50}
              value={weeklyUsd}
              onChange={(e) => setWeeklyUsd(Number(e.target.value))}
              className="mt-3 w-full cursor-pointer"
            />
          </div>

          <div>
            <label htmlFor="dca-start" className="block text-[12px] text-[var(--text-muted)]">
              Start year
            </label>
            <select
              id="dca-start"
              value={dcaStartYear}
              onChange={(e) => setDcaStartYear(Number(e.target.value))}
              className="mt-2 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-1.5 text-[13px] text-[var(--text-primary)]"
            >
              {START_YEARS.map((y) => (
                <option key={y} value={y}>
                  Since Jan {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="dca-cutoff" className="flex justify-between text-[12px] text-[var(--text-muted)]">
              <span>Pause buys above</span>
              <span className="font-mono-num text-[var(--text-primary)]">{buyCutoffRisk.toFixed(2)}</span>
            </label>
            <input
              id="dca-cutoff"
              type="range"
              min={0.35}
              max={0.85}
              step={0.05}
              value={buyCutoffRisk}
              onChange={(e) => setBuyCutoffRisk(Number(e.target.value))}
              className="mt-3 w-full cursor-pointer"
            />
          </div>

          <div>
            <label htmlFor="dca-sell-risk" className="flex justify-between text-[12px] text-[var(--text-muted)]">
              <span>Staged exits above</span>
              <span className="font-mono-num text-[var(--text-primary)]">{sellStartRisk.toFixed(2)}</span>
            </label>
            <input
              id="dca-sell-risk"
              type="range"
              min={0.65}
              max={0.9}
              step={0.05}
              disabled={!enableExits}
              value={sellStartRisk}
              onChange={(e) => setSellStartRisk(Number(e.target.value))}
              className="mt-3 w-full cursor-pointer disabled:opacity-40"
            />
          </div>

          <div className="flex items-center">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13px] text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={enableExits}
                onChange={(e) => setEnableExits(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              <span>Enable staged exits</span>
            </label>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5">
            <div className="text-[12px] text-[var(--text-muted)]">Risk-weighted value</div>
            <div className="font-mono-num mt-1 text-[22px] font-medium text-[var(--positive)]">
              {formatUsd(dcaResult.riskWeightedFinalUsd, 0)}
            </div>
            <div className="mt-1 text-[12px] text-[var(--text-muted)]">
              {formatSignedPct(dcaResult.riskWeightedRoiPct, 1)} on {formatUsd(dcaResult.riskWeightedInvestedUsd, 0)}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5">
            <div className="text-[12px] text-[var(--text-muted)]">Standard weekly DCA</div>
            <div className="font-mono-num mt-1 text-[22px] font-medium text-[var(--text-primary)]">
              {formatUsd(dcaResult.standardFinalUsd, 0)}
            </div>
            <div className="mt-1 text-[12px] text-[var(--text-muted)]">
              {formatSignedPct(dcaResult.standardRoiPct, 1)} on {formatUsd(dcaResult.totalInvestedUsd, 0)}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5">
            <div className="text-[12px] text-[var(--text-muted)]">BTC held (dynamic vs std)</div>
            <div className="font-mono-num mt-1 text-[22px] font-medium text-[var(--text-primary)]">
              {formatNum(dcaResult.riskWeightedBtc, 3)} BTC
            </div>
            <div className="mt-1 text-[12px] text-[var(--text-muted)]">
              Standard {formatNum(dcaResult.standardBtc, 3)} BTC
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5">
            <div className="text-[12px] text-[var(--text-muted)]">Staged exit cash realized</div>
            <div className="font-mono-num mt-1 text-[22px] font-medium text-[var(--accent)]">
              {formatUsd(dcaResult.riskWeightedSoldUsd, 0)}
            </div>
            <div className="mt-1 text-[12px] text-[var(--text-muted)]">
              {enableExits ? `Trimming above ${sellStartRisk.toFixed(2)} risk` : "Hold-only mode"}
            </div>
            <div className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              Max risk in window{" "}
              <span className="font-mono-num text-[var(--text-secondary)]">
                {formatNum(dcaResult.maxRiskInWindow, 2)}
              </span>
              {enableExits &&
              dcaResult.maxRiskInWindow !== null &&
              dcaResult.maxRiskInWindow < sellStartRisk
                ? " · exits never triggered"
                : ""}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <MarketChart
            title="Portfolio value · Dynamic Risk-Weighted DCA vs Standard DCA"
            subtitle={`Historical weekly execution using the causal ${riskModel === "price" ? "Cowen-style price risk" : "on-chain composite risk"} (0–1)`}
            height={300}
            series={dcaSeries}
            allowLogToggle={true}
          />
        </div>
      </section>
    </div>
  );
}
