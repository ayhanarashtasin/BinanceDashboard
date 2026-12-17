/**
 * Strategy backtests for the Cowen Lab. Pure functions, no imports beyond the local maths.
 * Conventions: decisions use data up to and including the decision bar; every arm of a comparison
 * receives the same deposits; results are final wealth (BTC value + idle cash), not return on money spent.
 */
import { ema, maxDrawdownPct, sma } from "./math.ts";

export interface Day {
  time: number;
  price: number;
}

const iso = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);
const ts = (s: string) => Date.parse(`${s}T00:00:00Z`) / 1000;

function firstIndexOnOrAfter(days: Day[], t: number): number {
  let lo = 0;
  let hi = days.length - 1;
  let ans = days.length;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (days[mid].time >= t) {
      ans = mid;
      hi = mid - 1;
    } else lo = mid + 1;
  }
  return ans;
}

/** Indices of one bar per week (Mondays, UTC) inside [from, to]. */
function weeklyBuyIndices(days: Day[], from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = firstIndexOnOrAfter(days, from); i < days.length && days[i].time <= to; i++) {
    if (new Date(days[i].time * 1000).getUTCDay() === 1) out.push(i);
  }
  return out;
}

// ───────────────────────────── Equal-budget DCA comparison ─────────────────────────────
export interface DcaArm {
  id: "plain" | "ladder" | "tilt" | "lump";
  label: string;
  deposits: number;
  btc: number;
  cash: number;
  finalWealth: number;
  avgCost: number | null;
  weeksBought: number;
  weeks: number;
  vsPlain: number;
}
export interface DcaComparison {
  startIso: string;
  endIso: string;
  arms: DcaArm[];
  curve: Array<{ time: number; plain: number; ladder: number; tilt: number; deposits: number }>;
}

/**
 * Every arm receives `weeklyUsd` each Monday. Money an arm does not spend waits as cash (earning nothing).
 *  - plain: buys the full deposit every week.
 *  - ladder: Cowen's 2026 scheme on a 0-1 risk score: buy 1x below 0.3, 2x below 0.2, 3x below 0.1, nothing above 0.3
 *    (bounded by the cash on hand).
 *  - tilt: buys every week, scaled by (1 - risk) x 2, bounded by the cash on hand.
 *  - lump: invests the whole programme's deposits on day one (shown for reference; it needs the money up front).
 * Fees: `feeBps` on every purchase.
 */
export function compareDca(
  days: Day[],
  risk: Array<number | null>,
  startIso: string,
  weeklyUsd = 100,
  feeBps = 10
): DcaComparison | null {
  const idx = weeklyBuyIndices(days, ts(startIso), days[days.length - 1].time);
  if (idx.length < 8) return null;
  const fee = 1 - feeBps / 10000;
  const last = days[days.length - 1].price;
  const state = {
    plain: { btc: 0, cash: 0, spent: 0, buys: 0 },
    ladder: { btc: 0, cash: 0, spent: 0, buys: 0 },
    tilt: { btc: 0, cash: 0, spent: 0, buys: 0 },
  };
  const curve: DcaComparison["curve"] = [];
  let deposits = 0;
  const buy = (arm: keyof typeof state, usd: number, price: number) => {
    const s = state[arm];
    const amt = Math.min(usd, s.cash);
    if (amt <= 0) return;
    s.cash -= amt;
    s.spent += amt;
    s.btc += (amt * fee) / price;
    s.buys++;
  };
  for (const i of idx) {
    const p = days[i].price;
    const r = risk[i];
    deposits += weeklyUsd;
    state.plain.cash += weeklyUsd;
    state.ladder.cash += weeklyUsd;
    state.tilt.cash += weeklyUsd;
    buy("plain", weeklyUsd, p);
    if (r !== null && r < 0.3) buy("ladder", weeklyUsd * (r < 0.1 ? 3 : r < 0.2 ? 2 : 1), p);
    if (r !== null) buy("tilt", weeklyUsd * Math.max(0, 1 - r) * 2, p);
    curve.push({
      time: days[i].time,
      deposits,
      plain: state.plain.btc * p + state.plain.cash,
      ladder: state.ladder.btc * p + state.ladder.cash,
      tilt: state.tilt.btc * p + state.tilt.cash,
    });
  }
  const mk = (id: DcaArm["id"], label: string, s: { btc: number; cash: number; spent: number; buys: number }): DcaArm => ({
    id,
    label,
    deposits,
    btc: s.btc,
    cash: s.cash,
    finalWealth: s.btc * last + s.cash,
    avgCost: s.btc > 0 ? s.spent / s.btc : null,
    weeksBought: s.buys,
    weeks: idx.length,
    vsPlain: 0,
  });
  const lumpBtc = (deposits * fee) / days[idx[0]].price;
  const arms = [
    mk("plain", "Plain weekly DCA", state.plain),
    mk("ladder", "Risk ladder (buy only below 0.3)", state.ladder),
    mk("tilt", "Risk-tilted DCA", state.tilt),
    mk("lump", "Lump sum on day one", { btc: lumpBtc, cash: 0, spent: deposits, buys: 1 }),
  ];
  const base = arms[0].finalWealth;
  for (const a of arms) a.vsPlain = base > 0 ? a.finalWealth / base : 0;
  return { startIso, endIso: iso(days[days.length - 1].time), arms, curve };
}

// ───────────────────────────── Buy the second half of the midterm year ─────────────────────────────
export interface MidtermRow {
  year: number;
  buys: number;
  avgCost: number;
  windowLow: number;
  worstVsCostPct: number;
  after12mPct: number | null;
  after24mPct: number | null;
  nowPct: number;
  partial: boolean;
}
export function midtermSecondHalf(days: Day[], years = [2014, 2018, 2022, 2026]): MidtermRow[] {
  const end = days[days.length - 1];
  const out: MidtermRow[] = [];
  for (const y of years) {
    const from = ts(`${y}-07-01`);
    const to = ts(`${y}-12-31`);
    const idx = weeklyBuyIndices(days, from, to);
    if (idx.length === 0) continue;
    let btc = 0;
    for (const i of idx) btc += 100 / days[i].price;
    const avgCost = (idx.length * 100) / btc;
    let lowAfter = Infinity;
    const stop = Math.min(days.length - 1, firstIndexOnOrAfter(days, to + 400 * 86400));
    for (let i = idx[0]; i <= stop; i++) lowAfter = Math.min(lowAfter, days[i].price);
    const at = (offsetDays: number): number | null => {
      const j = firstIndexOnOrAfter(days, to + offsetDays * 86400);
      return j < days.length ? (days[j].price / avgCost - 1) * 100 : null;
    };
    out.push({
      year: y,
      buys: idx.length,
      avgCost,
      windowLow: lowAfter,
      worstVsCostPct: (lowAfter / avgCost - 1) * 100,
      after12mPct: at(365),
      after24mPct: at(730),
      nowPct: (end.price / avgCost - 1) * 100,
      partial: end.time < to,
    });
  }
  return out;
}

// ───────────────────────────── Sell Q4 of the post-halving year, rebuy H2 of the midterm year ─────────────────────────────
export interface CycleSellRow {
  sellYear: number;
  avgSell: number;
  rebuyYear: number;
  avgRebuy: number | null;
  btcMultiple: number | null;
  cycleTop: number;
  sellVsTopPct: number;
  partial: boolean;
}
export function cycleTimedSell(days: Day[], postHalvingYears = [2013, 2017, 2021, 2025]): CycleSellRow[] {
  const end = days[days.length - 1];
  const out: CycleSellRow[] = [];
  for (const y of postHalvingYears) {
    const sellIdx = weeklyBuyIndices(days, ts(`${y}-10-01`), ts(`${y}-12-31`));
    if (sellIdx.length === 0) continue;
    // selling equal BTC each week: the average sale price is the plain mean
    const avgSell = sellIdx.reduce((a, i) => a + days[i].price, 0) / sellIdx.length;
    let top = 0;
    for (let i = firstIndexOnOrAfter(days, ts(`${y}-01-01`)); i < days.length && days[i].time <= ts(`${y}-12-31`); i++) {
      top = Math.max(top, days[i].price);
    }
    const rebuyIdx = weeklyBuyIndices(days, ts(`${y + 1}-07-01`), ts(`${y + 1}-12-31`));
    let avgRebuy: number | null = null;
    if (rebuyIdx.length > 0) {
      // rebuying equal dollars each week: the average cost is the harmonic mean
      const btc = rebuyIdx.reduce((a, i) => a + 1 / days[i].price, 0);
      avgRebuy = rebuyIdx.length / btc;
    }
    out.push({
      sellYear: y,
      avgSell,
      rebuyYear: y + 1,
      avgRebuy,
      btcMultiple: avgRebuy ? avgSell / avgRebuy : null,
      cycleTop: top,
      sellVsTopPct: (avgSell / top - 1) * 100,
      partial: end.time < ts(`${y + 1}-12-31`),
    });
  }
  return out;
}

// ───────────────────────────── Risk-band profit ladder ─────────────────────────────
export interface ProfitLadderRow {
  cycle: string;
  maxRisk: number | null;
  soldPct: number;
  avgSell: number | null;
  topPrice: number;
  avgSellVsTopPct: number | null;
  firstSale: string | null;
}
/**
 * Cowen's old scale-out scheme: sell 1/15 of the stack the first time risk enters 0.5-0.6, 2/15 at 0.6-0.7,
 * 3/15 at 0.7-0.8, 4/15 at 0.8-0.9 and 5/15 at 0.9-1.0. Each band fires once per cycle.
 */
export function profitLadder(
  days: Day[],
  risk: Array<number | null>,
  cycles: Array<{ label: string; from: string; to: string }>
): ProfitLadderRow[] {
  const bands = [0.5, 0.6, 0.7, 0.8, 0.9];
  return cycles.map((c) => {
    const a = firstIndexOnOrAfter(days, ts(c.from));
    const b = Math.min(days.length - 1, firstIndexOnOrAfter(days, ts(c.to)));
    const fired = new Array(bands.length).fill(false);
    let sold = 0;
    let proceeds = 0;
    let maxRisk: number | null = null;
    let top = 0;
    let firstSale: string | null = null;
    for (let i = a; i <= b; i++) {
      top = Math.max(top, days[i].price);
      const r = risk[i];
      if (r === null) continue;
      maxRisk = maxRisk === null ? r : Math.max(maxRisk, r);
      bands.forEach((lo, k) => {
        if (!fired[k] && r >= lo) {
          fired[k] = true;
          const frac = (k + 1) / 15;
          sold += frac;
          proceeds += frac * days[i].price;
          if (!firstSale) firstSale = iso(days[i].time);
        }
      });
    }
    const avgSell = sold > 0 ? proceeds / sold : null;
    return {
      cycle: c.label,
      maxRisk,
      soldPct: sold * 100,
      avgSell,
      topPrice: top,
      avgSellVsTopPct: avgSell ? (avgSell / top - 1) * 100 : null,
      firstSale,
    };
  });
}

// ───────────────────────────── Buy after a confirmed low ─────────────────────────────
export interface ConfirmedLowRow {
  lowDate: string;
  lowPrice: number;
  confirmDate: string | null;
  confirmPrice: number | null;
  daysToConfirm: number | null;
  ret12mFromConfirmPct: number | null;
  ret12mFromLowPct: number | null;
}
/** After each cycle low: when did the close first stand `pct` percent above it, and what did 12 months bring? */
export function confirmedLow(days: Day[], lowDates: string[], pct = 30): ConfirmedLowRow[] {
  return lowDates.map((d) => {
    const li = firstIndexOnOrAfter(days, ts(d));
    const low = days[li].price;
    let ci = -1;
    for (let i = li + 1; i < days.length; i++) {
      if (days[i].price >= low * (1 + pct / 100)) {
        ci = i;
        break;
      }
    }
    const fwd = (from: number): number | null => {
      const j = firstIndexOnOrAfter(days, days[from].time + 365 * 86400);
      return j < days.length ? (days[j].price / days[from].price - 1) * 100 : null;
    };
    return {
      lowDate: iso(days[li].time),
      lowPrice: low,
      confirmDate: ci >= 0 ? iso(days[ci].time) : null,
      confirmPrice: ci >= 0 ? days[ci].price : null,
      daysToConfirm: ci >= 0 ? Math.round((days[ci].time - days[li].time) / 86400) : null,
      ret12mFromConfirmPct: ci >= 0 ? fwd(ci) : null,
      ret12mFromLowPct: fwd(li),
    };
  });
}

// ───────────────────────────── Lump sum vs 12-month DCA ─────────────────────────────
export interface LumpVsDcaResult {
  starts: number;
  lumpWinsPct: number;
  medianLumpEdgePct: number;
  bearStarts: number;
  bearLumpWinsPct: number;
}
/** For every month start: $12k at once vs $1k a month for 12 months, compared on BTC accumulated. */
export function lumpVsDca(days: Day[], fromIso = "2012-01-01"): LumpVsDcaResult {
  const edges: number[] = [];
  const bearEdges: number[] = [];
  let t = new Date(`${fromIso}T00:00:00Z`);
  const lastT = days[days.length - 1].time;
  for (;;) {
    const start = t.getTime() / 1000;
    const endT = Date.UTC(t.getUTCFullYear() + 1, t.getUTCMonth(), 1) / 1000;
    if (endT > lastT) break;
    const i0 = firstIndexOnOrAfter(days, start);
    if (i0 < days.length) {
      const lump = 12000 / days[i0].price;
      let dca = 0;
      for (let m = 0; m < 12; m++) {
        const j = firstIndexOnOrAfter(days, Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + m, 1) / 1000);
        dca += 1000 / days[j].price;
      }
      const edge = (lump / dca - 1) * 100;
      edges.push(edge);
      // midterm years (2014, 2018, 2022, 2026) have been BTC's bear-market years
      if (t.getUTCFullYear() % 4 === 2) bearEdges.push(edge);
    }
    t = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1));
  }
  const sorted = [...edges].sort((a, b) => a - b);
  const wins = (arr: number[]) => (arr.length ? (arr.filter((e) => e > 0).length / arr.length) * 100 : 0);
  return {
    starts: edges.length,
    lumpWinsPct: wins(edges),
    medianLumpEdgePct: sorted.length ? sorted[sorted.length >> 1] : 0,
    bearStarts: bearEdges.length,
    bearLumpWinsPct: wins(bearEdges),
  };
}

// ───────────────────────────── Trend-regime rules ─────────────────────────────
export interface RegimeResult {
  id: string;
  label: string;
  cagrPct: number;
  maxDrawdownPct: number;
  timeInMarketPct: number;
  switches: number;
  finalMultiple: number;
  inMarketNow: boolean;
  level: number | null;
}
/**
 * Hold BTC while the weekly close is above the line, hold cash otherwise.
 * The signal from week i sets the position for week i+1 (no look-ahead); `feeBps` is charged on each switch.
 */
export function regimeRules(weekly: Day[], feeBps = 10): RegimeResult[] {
  const px = weekly.map((w) => w.price);
  const sma20 = sma(px, 20);
  const ema21 = ema(px, 21);
  const sma50 = sma(px, 50);
  const sma200 = sma(px, 200);
  const band: Array<number | null> = px.map((_, i) =>
    sma20[i] !== null && ema21[i] !== null ? Math.max(sma20[i] as number, ema21[i] as number) : null
  );
  const start = 200; // every rule has its line by then
  const years = (weekly[weekly.length - 1].time - weekly[start].time) / (365.25 * 86400);
  const run = (id: string, label: string, line: Array<number | null>): RegimeResult => {
    let equity = 1;
    let pos = 0;
    let switches = 0;
    let inWeeks = 0;
    const curve: number[] = [];
    for (let i = start; i < px.length - 1; i++) {
      const want = line[i] !== null && px[i] > (line[i] as number) ? 1 : 0;
      if (want !== pos) {
        equity *= 1 - feeBps / 10000;
        switches++;
        pos = want;
      }
      if (pos === 1) {
        equity *= px[i + 1] / px[i];
        inWeeks++;
      }
      curve.push(equity);
    }
    const li = px.length - 1;
    return {
      id,
      label,
      cagrPct: (Math.pow(equity, 1 / years) - 1) * 100,
      maxDrawdownPct: maxDrawdownPct(curve),
      timeInMarketPct: (inWeeks / (px.length - 1 - start)) * 100,
      switches,
      finalMultiple: equity,
      inMarketNow: line[li] !== null && px[li] > (line[li] as number),
      level: line[li],
    };
  };
  const hodlCurve = px.slice(start).map((p) => p / px[start]);
  const hodl: RegimeResult = {
    id: "hodl",
    label: "Buy and hold",
    cagrPct: (Math.pow(px[px.length - 1] / px[start], 1 / years) - 1) * 100,
    maxDrawdownPct: maxDrawdownPct(hodlCurve),
    timeInMarketPct: 100,
    switches: 0,
    finalMultiple: px[px.length - 1] / px[start],
    inMarketNow: true,
    level: null,
  };
  return [
    hodl,
    run("sma50w", "Above the 50-week SMA", sma50),
    run("bmsb", "Above the Bull Market Support Band", band),
    run("sma200w", "Above the 200-week SMA", sma200),
  ];
}
