import type {
  DcaSimulationResult,
  DrawdownProfile,
  EnrichedDailyPoint,
  HalvingCycleTrack,
  HashRibbonState,
  MaBacktestResult,
  PuellScenarioRow,
  RawDailyOnChain,
  RiskCheckpoint,
} from "./types";

const GENESIS_UNIX = Date.UTC(2009, 0, 3) / 1000;
const POST_2024_HALVING_DAILY_BTC = 450; // 144 blocks/day * 3.125 BTC

/** Single tolerance used for BOTH the "Threshold" status label and the threshold row highlight. */
export const PUELL_THRESHOLD_TOLERANCE = 0.01;

/** Cowen-style price risk: 50-week (~374 day) SMA extension, time-weighted for diminishing returns. */
const PRICE_RISK_MA_DAYS = 374;
const PRICE_RISK_TIME_EXPONENT = 0.395;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function roundOrNull(v: number | null, digits: number): number | null {
  if (v === null || !Number.isFinite(v)) return null;
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

export function computeSMA(values: Array<number | null>, period: number): Array<number | null> {
  const out: Array<number | null> = new Array(values.length).fill(null);
  if (period <= 0) return out;
  let sum = 0;
  let validCount = 0;

  for (let i = 0; i < values.length; i++) {
    const cur = values[i];
    if (cur !== null && Number.isFinite(cur)) {
      sum += cur;
      validCount++;
    }
    if (i >= period) {
      const prev = values[i - period];
      if (prev !== null && Number.isFinite(prev)) {
        sum -= prev;
        validCount--;
      }
    }
    if (i >= period - 1 && validCount === period) {
      out[i] = sum / period;
    }
  }
  return out;
}

export function computeEMA(values: Array<number | null>, period: number): Array<number | null> {
  const out: Array<number | null> = new Array(values.length).fill(null);
  if (period <= 0) return out;
  const k = 2 / (period + 1);
  let ema: number | null = null;
  let seedSum = 0;
  let seedCount = 0;

  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v === null || !Number.isFinite(v)) continue;
    if (ema === null) {
      seedSum += v;
      seedCount++;
      if (seedCount === period) {
        ema = seedSum / period;
        out[i] = ema;
      }
    } else {
      ema = v * k + ema * (1 - k);
      out[i] = ema;
    }
  }
  return out;
}

export function computeRollingSum(values: Array<number | null>, period: number): Array<number | null> {
  const out: Array<number | null> = new Array(values.length).fill(null);
  let sum = 0;
  let count = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v !== null && Number.isFinite(v)) {
      sum += v;
      count++;
    }
    if (i >= period) {
      const old = values[i - period];
      if (old !== null && Number.isFinite(old)) {
        sum -= old;
        count--;
      }
    }
    if (i >= period - 1 && count >= Math.floor(period * 0.8)) {
      out[i] = sum;
    }
  }
  return out;
}

export function classifyPuellStatus(puell: number): {
  status: string;
  zone: PuellScenarioRow["zone"];
} {
  // Threshold band is checked first so the label always agrees with the row highlight.
  if (Math.abs(puell - 0.5) < PUELL_THRESHOLD_TOLERANCE) return { status: "Threshold", zone: "threshold" };
  if (puell <= 0.36) return { status: "Deep capitulation", zone: "capitulation" };
  if (puell <= 0.41) return { status: "Similar to 2018 bottom", zone: "bottom" };
  if (puell <= 0.45) return { status: "Similar to 2022 bottom", zone: "bottom" };
  if (puell < 0.5) return { status: "Green zone", zone: "green" };
  if (puell <= 0.56) return { status: "Near green zone", zone: "near" };
  if (puell <= 0.75) return { status: "Low", zone: "neutral" };
  if (puell <= 1.5) return { status: "Fair value", zone: "neutral" };
  if (puell <= 3.0) return { status: "Elevated", zone: "near" };
  return { status: "Overheated red zone", zone: "capitulation" };
}

export function classifyCompositeRisk(risk: number | null): string {
  if (risk === null) return "Unavailable";
  if (risk < 0.25) return "Deep value";
  if (risk < 0.4) return "Low risk";
  if (risk < 0.65) return "Moderate";
  if (risk < 0.8) return "Elevated risk";
  return "High risk";
}

/**
 * Cowen-style BTC price risk (open approximation — ITC's own Risk Metric is paid/proprietary):
 *   raw_t = ln(price_t / SMA374_t) * (t + 1)^0.395
 * The time weight compensates for diminishing cycle returns. raw_t is normalized to 0–1 with the
 * running (expanding) min/max seen UP TO day t only, so past values never repaint (no look-ahead).
 */
export function computeCausalPriceRisk(prices: number[]): Array<number | null> {
  const ma = computeSMA(prices, PRICE_RISK_MA_DAYS);
  const out: Array<number | null> = new Array(prices.length).fill(null);
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < prices.length; i++) {
    const m = ma[i];
    const p = prices[i];
    if (m === null || m <= 0 || !(p > 0)) continue;
    const raw = Math.log(p / m) * Math.pow(i + 1, PRICE_RISK_TIME_EXPONENT);
    if (raw < lo) lo = raw;
    if (raw > hi) hi = raw;
    out[i] = hi > lo ? (raw - lo) / (hi - lo) : null;
  }
  return out;
}

/**
 * Fits log10(price) = a + b * log10(daysSinceGenesis) via OLS across full history.
 * Used for the DISPLAY bands only (Power Law + Logarithmic Regression charts). Because the fit uses
 * all history, these bands repaint as new data arrives; risk scores use the causal fit instead.
 */
export function fitPowerLawOLS(points: Array<{ time: number; price: number }>): {
  slope: number;
  intercept: number;
  residualStd: number;
} {
  const xs: number[] = [];
  const ys: number[] = [];

  for (const p of points) {
    if (p.price <= 0) continue;
    const days = (p.time - GENESIS_UNIX) / 86400;
    if (days < 500) continue; // exclude pre-exchange days before mid-2010
    xs.push(Math.log10(days));
    ys.push(Math.log10(p.price));
  }

  const n = xs.length;
  if (n < 30) {
    return { slope: 5.8, intercept: -17.0, residualStd: 0.25 };
  }

  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let cov = 0;
  let varX = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    cov += dx * (ys[i] - meanY);
    varX += dx * dx;
  }

  const slope = varX > 0 ? cov / varX : 5.8;
  const intercept = meanY - slope * meanX;

  let sqErr = 0;
  for (let i = 0; i < n; i++) {
    const pred = intercept + slope * xs[i];
    const r = ys[i] - pred;
    sqErr += r * r;
  }
  const residualStd = Math.sqrt(sqErr / Math.max(1, n - 2));

  return { slope, intercept, residualStd };
}

/**
 * Weekly 20W SMA, 21W EMA, 200W SMA and 200W 4-week RoC on each daily timestamp.
 * Each day uses the COMPLETED weekly closes (weeks end Sunday UTC) plus that day's price as the
 * in-progress week's close — exactly what a live viewer saw that day. This keeps history identical
 * to the live value (no repaint) and never uses future data.
 */
function computeWeeklyIndicators(
  dates: string[],
  prices: number[]
): {
  sma20w: Array<number | null>;
  ema21w: Array<number | null>;
  sma200w: Array<number | null>;
  sma200wMonthlyRoc: Array<number | null>;
} {
  const n = prices.length;
  const sma20w: Array<number | null> = new Array(n).fill(null);
  const ema21w: Array<number | null> = new Array(n).fill(null);
  const sma200w: Array<number | null> = new Array(n).fill(null);
  const sma200wMonthlyRoc: Array<number | null> = new Array(n).fill(null);

  // Completed weekly closes (Sunday UTC) and their running prefix sums
  const closes: number[] = [];
  const prefix: number[] = [0];
  const completedSma200: Array<number | null> = [];
  const k21 = 2 / (21 + 1);
  let emaSeedSum = 0;
  let ema: number | null = null;

  const inProgressSma = (period: number, current: number): number | null => {
    const c = closes.length; // completed weeks strictly before today
    if (c < period - 1) return null;
    const sumPrev = prefix[c] - prefix[c - (period - 1)];
    return (sumPrev + current) / period;
  };

  for (let i = 0; i < n; i++) {
    const p = prices[i];
    const c = closes.length;

    sma20w[i] = inProgressSma(20, p);
    const s200 = inProgressSma(200, p);
    sma200w[i] = s200;

    // 21W EMA: previous completed-week EMA rolled forward with today's price
    if (ema !== null) {
      ema21w[i] = p * k21 + ema * (1 - k21);
    } else if (c === 20) {
      ema21w[i] = (emaSeedSum + p) / 21;
    }

    const prev4 = c >= 4 ? completedSma200[c - 4] : null;
    sma200wMonthlyRoc[i] =
      s200 !== null && prev4 !== null && prev4 > 0 ? ((s200 - prev4) / prev4) * 100 : null;

    // Close out the week on Sunday (today's price becomes a completed weekly close)
    const isSunday = new Date(`${dates[i]}T00:00:00Z`).getUTCDay() === 0;
    if (isSunday) {
      closes.push(p);
      prefix.push(prefix[prefix.length - 1] + p);
      if (ema === null) {
        emaSeedSum += p;
        if (closes.length === 21) ema = emaSeedSum / 21;
      } else {
        ema = p * k21 + ema * (1 - k21);
      }
      const cc = closes.length;
      completedSma200.push(cc >= 200 ? (prefix[cc] - prefix[cc - 200]) / 200 : null);
    }
  }

  return { sma20w, ema21w, sma200w, sma200wMonthlyRoc };
}

/**
 * Full daily fundamental + cycle enrichment pipeline.
 * Pure, deterministic, causal (no look-ahead repainting on MVRV Z-Score or Hash Ribbons).
 */
export function buildEnrichedSeries(
  rawRows: RawDailyOnChain[],
  extras?: {
    reserveRiskByDate?: Map<string, number>;
    qqqByDate?: Map<string, number>;
    spxByDate?: Map<string, number>;
  }
): EnrichedDailyPoint[] {
  const validRows = rawRows.filter((r) => r.price !== null && r.price > 0);
  const n = validRows.length;
  if (n === 0) return [];

  const dates = validRows.map((r) => r.date);
  const prices = validRows.map((r) => r.price as number);
  const issUsd = validRows.map((r) => r.issTotUsd);
  const hashRates = validRows.map((r) => r.hashRate);
  const netflows = validRows.map((r) =>
    r.flowInExNtv !== null && r.flowOutExNtv !== null
      ? r.flowInExNtv - r.flowOutExNtv
      : null
  );

  // Moving averages
  const sma10 = computeSMA(prices, 10);
  const sma20 = computeSMA(prices, 20);
  const sma50 = computeSMA(prices, 50);
  const sma111 = computeSMA(prices, 111);
  const sma200 = computeSMA(prices, 200);
  const sma350 = computeSMA(prices, 350);
  const iss365 = computeSMA(issUsd, 365);
  const hash30 = computeSMA(hashRates, 30);
  const hash60 = computeSMA(hashRates, 60);
  const netflow30d = computeRollingSum(netflows, 30);
  const weekly = computeWeeklyIndicators(dates, prices);

  // Power Law & Log Regression fit (full history — display bands only)
  const fit = fitPowerLawOLS(validRows.map((r) => ({ time: r.time, price: r.price as number })));

  // Cowen-style causal price risk
  const priceRiskArr = computeCausalPriceRisk(prices);

  // Causal (expanding-window) power-law OLS accumulators for the risk score — no look-ahead
  let olsN = 0;
  let olsSx = 0;
  let olsSy = 0;
  let olsSxx = 0;
  let olsSxy = 0;

  // Expanding Welford variance for causal MVRV Z-Score = (MktCap - RealizedCap) / std(MktCap)
  let mcapCount = 0;
  let mcapMean = 0;
  let mcapM2 = 0;

  // Hash Ribbons state machine
  let inCapitulation = false;
  let awaitingBuy = false;

  // Running ATH for drawdown
  let ath = 0;

  // Forward-fill market ratios for weekends/holidays
  let lastQqq: number | null = null;
  let lastSpx: number | null = null;
  let lastReserveRisk: number | null = null;

  const out: EnrichedDailyPoint[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const r = validRows[i];
    const price = r.price as number;
    if (price > ath) ath = price;
    const drawdownFromAthPct = ath > 0 ? ((price - ath) / ath) * 100 : 0;

    // Realized Cap, Realized Price, NUPL, MVRV Z-Score
    const marketCap = r.marketCap;
    const mvrv = r.mvrv;
    const realizedCap =
      marketCap !== null && mvrv !== null && mvrv > 0 ? marketCap / mvrv : null;
    const realizedPrice =
      realizedCap !== null && r.supplyCur !== null && r.supplyCur > 0
        ? realizedCap / r.supplyCur
        : null;
    const nupl = mvrv !== null && mvrv > 0 ? 1 - 1 / mvrv : null;

    let mvrvZScore: number | null = null;
    if (marketCap !== null && Number.isFinite(marketCap) && marketCap > 0) {
      mcapCount++;
      const delta = marketCap - mcapMean;
      mcapMean += delta / mcapCount;
      const delta2 = marketCap - mcapMean;
      mcapM2 += delta * delta2;
      if (mcapCount >= 30 && realizedCap !== null) {
        const std = Math.sqrt(mcapM2 / mcapCount);
        if (std > 0) {
          mvrvZScore = (marketCap - realizedCap) / std;
        }
      }
    }

    // Puell Multiple
    const puell =
      r.issTotUsd !== null && iss365[i] !== null && (iss365[i] as number) > 0
        ? r.issTotUsd / (iss365[i] as number)
        : null;

    // Hash Ribbons
    const h30 = hash30[i];
    const h60 = hash60[i];
    let hashRibbonState: HashRibbonState | null = null;
    let hashRibbonBuy = false;
    if (h30 !== null && h60 !== null) {
      if (h30 < h60) {
        inCapitulation = true;
        awaitingBuy = false;
        hashRibbonState = "capitulation";
      } else {
        if (inCapitulation) {
          inCapitulation = false;
          awaitingBuy = true;
        }
        if (awaitingBuy) {
          const p10 = sma10[i];
          const p20 = sma20[i];
          if (p10 !== null && p20 !== null && p10 >= p20) {
            hashRibbonState = "buy";
            hashRibbonBuy = true;
            awaitingBuy = false;
          } else {
            hashRibbonState = "recovery";
          }
        } else {
          hashRibbonState = "healthy";
        }
      }
    }

    // Moving average multiples
    const s200 = sma200[i];
    const s350 = sma350[i];
    const sma350x2 = s350 !== null ? s350 * 2 : null;
    const mayerMultiple = s200 !== null && s200 > 0 ? price / s200 : null;
    const s20w = weekly.sma20w[i];
    const shortTermBubbleRisk = s20w !== null && s20w > 0 ? price / s20w : null;

    // Power Law & Log Regression Bands
    const days = (r.time - GENESIS_UNIX) / 86400;
    let powerLawFair: number | null = null;
    let powerLawFloor: number | null = null;
    let powerLawTop: number | null = null;
    let logRegFair: number | null = null;
    let logRegFloor: number | null = null;
    let logRegUpper: number | null = null;
    let logRegBubble: number | null = null;

    if (days >= 500) {
      const logFair = fit.intercept + fit.slope * Math.log10(days);
      powerLawFair = Math.pow(10, logFair);
      powerLawFloor = Math.pow(10, logFair - 1.35 * fit.residualStd);
      powerLawTop = Math.pow(10, logFair + 2.1 * fit.residualStd);
      logRegFair = powerLawFair;
      logRegFloor = Math.pow(10, logFair - 1.5 * fit.residualStd);
      logRegUpper = Math.pow(10, logFair + 1.0 * fit.residualStd);
      logRegBubble = Math.pow(10, logFair + 2.0 * fit.residualStd);
    }

    // Transparent 0.00 - 1.00 on-chain/valuation composite (open approximation, NOT ITC's paid metric).
    // Every input is causal: the power-law position uses an expanding OLS fit of data up to day i only.
    const riskParts: number[] = [];
    if (days >= 500) {
      const x = Math.log10(days);
      const y = Math.log10(price);
      olsN++;
      olsSx += x;
      olsSy += y;
      olsSxx += x * x;
      olsSxy += x * y;
      const denom = olsN * olsSxx - olsSx * olsSx;
      if (olsN >= 365 && denom > 0) {
        const b = (olsN * olsSxy - olsSx * olsSy) / denom;
        const a = (olsSy - b * olsSx) / olsN;
        const logRatio = y - (a + b * x);
        riskParts.push(clamp((logRatio + 0.4) / 1.05, 0, 1));
      }
    }
    if (mvrvZScore !== null) {
      riskParts.push(clamp((mvrvZScore + 0.5) / 7.5, 0, 1));
    }
    if (puell !== null && puell > 0) {
      const logP = Math.log(Math.max(puell, 0.25));
      riskParts.push(clamp((logP - Math.log(0.35)) / (Math.log(4.0) - Math.log(0.35)), 0, 1));
    }
    if (mayerMultiple !== null) {
      riskParts.push(clamp((mayerMultiple - 0.5) / 2.2, 0, 1));
    }
    if (weekly.sma200w[i] !== null && (weekly.sma200w[i] as number) > 0) {
      const ratio200w = price / (weekly.sma200w[i] as number);
      const log200w = Math.log(Math.max(ratio200w, 0.7));
      riskParts.push(
        clamp((log200w - Math.log(0.85)) / (Math.log(8.0) - Math.log(0.85)), 0, 1)
      );
    }
    const compositeRisk =
      riskParts.length >= 2
        ? riskParts.reduce((a, b) => a + b, 0) / riskParts.length
        : null;

    // External daily merges
    const rrVal = extras?.reserveRiskByDate?.get(r.date);
    if (rrVal !== undefined) lastReserveRisk = rrVal;
    const qqqVal = extras?.qqqByDate?.get(r.date);
    if (qqqVal !== undefined && qqqVal > 0) lastQqq = qqqVal;
    const spxVal = extras?.spxByDate?.get(r.date);
    if (spxVal !== undefined && spxVal > 0) lastSpx = spxVal;

    out[i] = {
      date: r.date,
      time: r.time,
      price: Math.round(price * 100) / 100,
      marketCap: roundOrNull(marketCap, 0),
      mvrv: roundOrNull(mvrv, 4),
      realizedCap: roundOrNull(realizedCap, 0),
      realizedPrice: roundOrNull(realizedPrice, 2),
      mvrvZScore: roundOrNull(mvrvZScore, 4),
      nupl: roundOrNull(nupl, 4),
      issTotUsd: roundOrNull(r.issTotUsd, 0),
      issTotNtv: roundOrNull(r.issTotNtv, 2),
      puell: roundOrNull(puell, 4),
      hashRate: roundOrNull(r.hashRate, 0),
      hashRate30: roundOrNull(h30, 0),
      hashRate60: roundOrNull(h60, 0),
      hashRibbonState,
      hashRibbonBuy,
      flowInExNtv: roundOrNull(r.flowInExNtv, 1),
      flowOutExNtv: roundOrNull(r.flowOutExNtv, 1),
      netflowExNtv: roundOrNull(netflows[i], 1),
      netflow30dNtv: roundOrNull(netflow30d[i], 1),
      supplyExNtv: roundOrNull(r.supplyExNtv, 0),
      activeAddresses: roundOrNull(r.activeAddresses, 0),
      sma50: roundOrNull(sma50[i], 2),
      sma111: roundOrNull(sma111[i], 2),
      sma200: roundOrNull(s200, 2),
      sma350x2: roundOrNull(sma350x2, 2),
      sma20w: roundOrNull(s20w, 2),
      ema21w: roundOrNull(weekly.ema21w[i], 2),
      sma200w: roundOrNull(weekly.sma200w[i], 2),
      sma200wMonthlyRoc: roundOrNull(weekly.sma200wMonthlyRoc[i], 2),
      mayerMultiple: roundOrNull(mayerMultiple, 4),
      shortTermBubbleRisk: roundOrNull(shortTermBubbleRisk, 4),
      logRegFair: roundOrNull(logRegFair, 2),
      logRegFloor: roundOrNull(logRegFloor, 2),
      logRegUpper: roundOrNull(logRegUpper, 2),
      logRegBubble: roundOrNull(logRegBubble, 2),
      powerLawFair: roundOrNull(powerLawFair, 2),
      powerLawFloor: roundOrNull(powerLawFloor, 2),
      powerLawTop: roundOrNull(powerLawTop, 2),
      compositeRisk: roundOrNull(compositeRisk, 4),
      priceRisk: roundOrNull(priceRiskArr[i], 4),
      drawdownFromAthPct: Math.round(drawdownFromAthPct * 100) / 100,
      reserveRisk: roundOrNull(rrVal !== undefined ? rrVal : lastReserveRisk, 6),
      btcQqqRatio: roundOrNull(lastQqq ? price / lastQqq : null, 3),
      btcSpxRatio: roundOrNull(lastSpx ? price / lastSpx : null, 3),
    };
  }

  return out;
}

/**
 * Builds both:
 * 1. Dynamic Threshold Targets anchored to Alex's exact Puell benchmarks (0.608 -> 0.338),
 *    automatically computing today's BTC prices as the 365-day issuance average moves.
 * 2. Alex's exact reference BTC price ladder ($45k -> $25k) recomputed against live 365d issuance.
 */
export function buildPuellScenarioTables(
  spotPrice: number,
  avg365DailyIssuanceUsd: number,
  dailyBtcIssuance = POST_2024_HALVING_DAILY_BTC
): {
  dynamicTargets: PuellScenarioRow[];
  priceLadder: PuellScenarioRow[];
  impliedPriceAtPuell1: number;
  impliedPriceAtPuell05: number;
  livePuell: number;
} {
  const impliedPriceAtPuell1 = avg365DailyIssuanceUsd / dailyBtcIssuance;
  const impliedPriceAtPuell05 = impliedPriceAtPuell1 * 0.5;
  const livePuell = impliedPriceAtPuell1 > 0 ? spotPrice / impliedPriceAtPuell1 : 0;

  const targetDefs: Array<{
    puell: number;
    status: string;
    zone: PuellScenarioRow["zone"];
    isThreshold?: boolean;
  }> = [
    { puell: 0.608, status: "Low", zone: "neutral" },
    { puell: 0.568, status: "Low", zone: "neutral" },
    { puell: 0.554, status: "Near green zone", zone: "near" },
    { puell: 0.541, status: "Near green zone", zone: "near" },
    { puell: 0.5, status: "Threshold", zone: "threshold", isThreshold: true },
    { puell: 0.473, status: "Green zone", zone: "green" },
    { puell: 0.432, status: "Similar to 2022 bottom", zone: "bottom" },
    { puell: 0.392, status: "Similar to 2018 bottom", zone: "bottom" },
    { puell: 0.338, status: "Deep capitulation", zone: "capitulation" },
  ];

  const markNearest = (rows: PuellScenarioRow[]): PuellScenarioRow[] => {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < rows.length; i++) {
      const dist = Math.abs(rows[i].btcPrice - spotPrice);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return rows.map((row, idx) => ({ ...row, isCurrentBand: idx === bestIdx }));
  };

  const dynamicTargets = markNearest(
    targetDefs.map((d) => {
      const btcPrice = Math.round((d.puell * impliedPriceAtPuell1) / 100) * 100;
      return {
        btcPrice,
        estimatedPuell: d.puell,
        status: d.status,
        zone: d.zone,
        distancePct: spotPrice > 0 ? ((btcPrice - spotPrice) / spotPrice) * 100 : 0,
        isThreshold: d.isThreshold === true,
        isCurrentBand: false,
      };
    })
  );

  const referencePrices = [45000, 42000, 41000, 40000, 37000, 35000, 32000, 29000, 25000];
  const priceLadder = markNearest(
    referencePrices.map((btcPrice) => {
      const est = impliedPriceAtPuell1 > 0 ? btcPrice / impliedPriceAtPuell1 : 0;
      const cls = classifyPuellStatus(est);
      return {
        btcPrice,
        estimatedPuell: Number(est.toFixed(3)),
        status: cls.status,
        zone: cls.zone,
        distancePct: spotPrice > 0 ? ((btcPrice - spotPrice) / spotPrice) * 100 : 0,
        isThreshold: cls.zone === "threshold",
        isCurrentBand: false,
      };
    })
  );

  return {
    dynamicTargets,
    priceLadder,
    impliedPriceAtPuell1,
    impliedPriceAtPuell05,
    livePuell,
  };
}

/**
 * Aligns Bitcoin's four 4-year halving cycles for Benjamin Cowen's ROI & drawdown comparisons.
 */
export function buildHalvingCycles(series: EnrichedDailyPoint[]): HalvingCycleTrack[] {
  const halvings = [
    { id: "cycle-1", label: "2012 Cycle", date: "2012-11-28" },
    { id: "cycle-2", label: "2016 Cycle", date: "2016-07-09" },
    { id: "cycle-3", label: "2020 Cycle", date: "2020-05-11" },
    { id: "cycle-4", label: "2024 Cycle (Current)", date: "2024-04-20" },
  ];

  const tracks: HalvingCycleTrack[] = [];

  for (const h of halvings) {
    const startIdx = series.findIndex((p) => p.date >= h.date);
    if (startIdx < 0) continue;
    const basePrice = series[startIdx].price;
    if (basePrice <= 0) continue;

    const maxDays = 1460;
    const points: HalvingCycleTrack["points"] = [];
    let peak = basePrice;
    let maxDd = 0;

    for (let i = startIdx; i < series.length; i++) {
      const days = Math.round((series[i].time - series[startIdx].time) / 86400);
      if (days > maxDays) break;
      const p = series[i].price;
      if (p > peak) peak = p;
      const dd = ((p - peak) / peak) * 100;
      if (dd < maxDd) maxDd = dd;
      // Sample every 7 days (plus final point) for lightweight chart payload
      if (days % 7 === 0 || i === series.length - 1) {
        points.push({
          daysSinceHalving: days,
          roiMultiple: Number((p / basePrice).toFixed(3)),
          drawdownFromPeakPct: Number(dd.toFixed(2)),
        });
      }
    }

    tracks.push({
      id: h.id,
      label: h.label,
      halvingDate: series[startIdx].date,
      halvingPrice: basePrice,
      peakMultiple: Number((peak / basePrice).toFixed(2)),
      maxDrawdownPct: Number(maxDd.toFixed(1)),
      points,
    });
  }

  return tracks;
}

/**
 * Gerhard-style "Best Moving Averages" backtester (Bitcoin Strategy).
 * - Single-MA mode (fastPeriod <= 1): long BTC when daily close > MA(period), cash otherwise.
 * - Crossover mode (fastPeriod > 1): long BTC when MA(fastPeriod) > MA(period), cash otherwise
 *   (e.g. Gerhard's published BTC trend-following vault: 2-day vs 116-day).
 * Uses next-day close execution (signal on day i-1 determines exposure on day i) to prevent look-ahead bias.
 */
export function runMovingAverageBacktest(
  series: Array<{ time: number; price: number }>,
  maType: "SMA" | "EMA",
  period: number,
  options?: { startTime?: number; feeBps?: number; fastPeriod?: number }
): MaBacktestResult {
  const feeRate = (options?.feeBps ?? 10) / 10000;
  const fastPeriod = Math.max(1, Math.floor(options?.fastPeriod ?? 1));
  const prices = series.map((s) => s.price);
  const ma = maType === "SMA" ? computeSMA(prices, period) : computeEMA(prices, period);
  const fastLine: Array<number | null> =
    fastPeriod <= 1
      ? prices
      : maType === "SMA"
        ? computeSMA(prices, fastPeriod)
        : computeEMA(prices, fastPeriod);

  let startIdx = ma.findIndex((v, idx) => {
    if (v === null || fastLine[idx] === null) return false;
    if (options?.startTime && series[idx].time < options.startTime) return false;
    return true;
  });
  if (startIdx < 1) startIdx = Math.max(1, period, fastPeriod);
  if (startIdx >= series.length) {
    return {
      maType,
      period,
      fastPeriod,
      currentFastPrice: 0,
      totalReturnPct: 0,
      buyHoldReturnPct: 0,
      alphaPct: 0,
      cagrPct: 0,
      maxDrawdownPct: 0,
      buyHoldMaxDrawdownPct: 0,
      trades: 0,
      winRatePct: 0,
      timeInMarketPct: 0,
      currentSignal: "Cash",
      currentMaPrice: 0,
      equityCurve: [],
    };
  }

  let stratEquity = 10000;
  const bhStartPrice = prices[startIdx];
  let stratPeak = stratEquity;
  let bhPeak = 10000;
  let maxStratDd = 0;
  let maxBhDd = 0;

  let inPosition = (fastLine[startIdx - 1] ?? -Infinity) > (ma[startIdx - 1] ?? Infinity);
  if (inPosition) stratEquity *= 1 - feeRate;
  let entryEquity = stratEquity;
  let trades = inPosition ? 1 : 0;
  let wins = 0;
  let closedTrades = 0;
  let daysInMarket = 0;
  let totalDays = 0;

  const equityCurve: MaBacktestResult["equityCurve"] = [];

  for (let i = startIdx; i < series.length; i++) {
    totalDays++;
    const prevPrice = prices[i - 1];
    const curPrice = prices[i];

    if (inPosition) {
      daysInMarket++;
      stratEquity *= curPrice / prevPrice;
    }

    const bhEquity = 10000 * (curPrice / bhStartPrice);
    if (stratEquity > stratPeak) stratPeak = stratEquity;
    if (bhEquity > bhPeak) bhPeak = bhEquity;

    const sDd = ((stratEquity - stratPeak) / stratPeak) * 100;
    const bDd = ((bhEquity - bhPeak) / bhPeak) * 100;
    if (sDd < maxStratDd) maxStratDd = sDd;
    if (bDd < maxBhDd) maxBhDd = bDd;

    // Sample weekly for compact curve output, always include start & end
    if (i === startIdx || i === series.length - 1 || (i - startIdx) % 5 === 0) {
      equityCurve.push({
        time: series[i].time,
        strategy: Number(stratEquity.toFixed(2)),
        buyHold: Number(bhEquity.toFixed(2)),
      });
    }

    // Signal evaluated at close of day i for day i+1
    const curMa = ma[i];
    const curFast = fastLine[i];
    if (curMa !== null && curFast !== null) {
      const wantLong = curFast > curMa;
      if (wantLong && !inPosition) {
        inPosition = true;
        stratEquity *= 1 - feeRate;
        entryEquity = stratEquity;
        trades++;
      } else if (!wantLong && inPosition) {
        inPosition = false;
        stratEquity *= 1 - feeRate;
        closedTrades++;
        if (stratEquity > entryEquity) wins++;
      }
    }
  }

  const lastPrice = prices[prices.length - 1];
  const lastMa = ma[ma.length - 1] ?? lastPrice;
  const lastFast = fastLine[fastLine.length - 1] ?? lastPrice;
  const bhFinal = 10000 * (lastPrice / bhStartPrice);
  const totalReturnPct = ((stratEquity - 10000) / 10000) * 100;
  const buyHoldReturnPct = ((bhFinal - 10000) / 10000) * 100;
  const years = Math.max(0.25, (series[series.length - 1].time - series[startIdx].time) / (86400 * 365.25));
  const cagrPct = (Math.pow(Math.max(stratEquity, 1) / 10000, 1 / years) - 1) * 100;

  return {
    maType,
    period,
    fastPeriod,
    currentFastPrice: Number(lastFast.toFixed(2)),
    totalReturnPct: Number(totalReturnPct.toFixed(1)),
    buyHoldReturnPct: Number(buyHoldReturnPct.toFixed(1)),
    alphaPct: Number((totalReturnPct - buyHoldReturnPct).toFixed(1)),
    cagrPct: Number(cagrPct.toFixed(1)),
    maxDrawdownPct: Number(maxStratDd.toFixed(1)),
    buyHoldMaxDrawdownPct: Number(maxBhDd.toFixed(1)),
    trades,
    winRatePct: closedTrades > 0 ? Number(((wins / closedTrades) * 100).toFixed(1)) : 0,
    timeInMarketPct: totalDays > 0 ? Number(((daysInMarket / totalDays) * 100).toFixed(1)) : 0,
    currentSignal: lastFast > lastMa ? "Long BTC" : "Cash",
    currentMaPrice: Number(lastMa.toFixed(2)),
    equityCurve,
  };
}

/**
 * Benjamin Cowen's Dynamic Risk-Weighted DCA & Staged Exit Simulator.
 * Compares fixed weekly DCA vs risk-weighted buys (larger below 0.40 risk, paused above buyCutoff,
 * optional staged trimming above sellThreshold).
 */
export function runDcaSimulation(
  series: Array<{ time: number; price: number; compositeRisk: number | null }>,
  params: {
    weeklyUsd: number;
    startTime: number;
    buyCutoffRisk: number; // e.g., 0.60
    enableStagedExits: boolean;
    sellStartRisk: number; // e.g., 0.75
  }
): DcaSimulationResult {
  const weeklyRows = series.filter((s, idx) => s.time >= params.startTime && idx % 7 === 0);
  if (weeklyRows.length === 0) {
    return {
      totalInvestedUsd: 0,
      standardFinalUsd: 0,
      standardBtc: 0,
      standardRoiPct: 0,
      riskWeightedInvestedUsd: 0,
      riskWeightedFinalUsd: 0,
      riskWeightedBtc: 0,
      riskWeightedRoiPct: 0,
      riskWeightedSoldUsd: 0,
      maxRiskInWindow: null,
      equityCurve: [],
    };
  }

  let stdInvested = 0;
  let stdBtc = 0;
  let rwInvested = 0;
  let rwBtc = 0;
  let rwCashProceeds = 0;
  let maxRisk: number | null = null;
  const equityCurve: DcaSimulationResult["equityCurve"] = [];

  for (let i = 0; i < weeklyRows.length; i++) {
    const row = weeklyRows[i];
    const p = row.price;
    if (row.compositeRisk !== null && (maxRisk === null || row.compositeRisk > maxRisk)) {
      maxRisk = row.compositeRisk;
    }
    const risk = row.compositeRisk ?? 0.5;

    // Standard DCA
    stdInvested += params.weeklyUsd;
    stdBtc += params.weeklyUsd / p;

    // Risk-weighted DCA multiplier:
    // risk 0.0-0.2 -> 2.0x, 0.2-0.35 -> 1.5x, 0.35-0.5 -> 1.0x, 0.5-cutoff -> 0.5x, >cutoff -> 0x
    let mult = 0;
    if (risk < 0.2) mult = 2.0;
    else if (risk < 0.35) mult = 1.5;
    else if (risk < 0.5) mult = 1.0;
    else if (risk <= params.buyCutoffRisk) mult = 0.5;

    if (mult > 0) {
      const spend = params.weeklyUsd * mult;
      rwInvested += spend;
      rwBtc += spend / p;
    }

    if (params.enableStagedExits && risk >= params.sellStartRisk && rwBtc > 0) {
      // Trim 2% of holdings per week while inside the high-risk band
      const trimFraction = risk >= 0.85 ? 0.05 : 0.02;
      const sellBtc = rwBtc * trimFraction;
      rwBtc -= sellBtc;
      rwCashProceeds += sellBtc * p;
    }

    if (i % 2 === 0 || i === weeklyRows.length - 1) {
      equityCurve.push({
        time: row.time,
        invested: Math.round(stdInvested),
        standardValue: Math.round(stdBtc * p),
        riskWeightedValue: Math.round(rwBtc * p + rwCashProceeds),
      });
    }
  }

  const lastPrice = weeklyRows[weeklyRows.length - 1].price;
  const standardFinalUsd = stdBtc * lastPrice;
  const riskWeightedFinalUsd = rwBtc * lastPrice + rwCashProceeds;

  return {
    totalInvestedUsd: Math.round(stdInvested),
    standardFinalUsd: Math.round(standardFinalUsd),
    standardBtc: Number(stdBtc.toFixed(4)),
    standardRoiPct: stdInvested > 0 ? Number((((standardFinalUsd - stdInvested) / stdInvested) * 100).toFixed(1)) : 0,
    riskWeightedInvestedUsd: Math.round(rwInvested),
    riskWeightedFinalUsd: Math.round(riskWeightedFinalUsd),
    riskWeightedBtc: Number(rwBtc.toFixed(4)),
    riskWeightedRoiPct:
      rwInvested > 0 ? Number((((riskWeightedFinalUsd - rwInvested) / rwInvested) * 100).toFixed(1)) : 0,
    riskWeightedSoldUsd: Math.round(rwCashProceeds),
    maxRiskInWindow: maxRisk !== null ? Number(maxRisk.toFixed(3)) : null,
    equityCurve,
  };
}

/**
 * Gerhard-style "drawdown profiles" / Cowen-style bear-market comparison:
 * aligns each cycle at its all-time-high and tracks % drawdown day by day afterwards.
 */
export function buildDrawdownProfiles(
  series: Array<{ date: string; time: number; price: number }>,
  maxDays = 1100
): DrawdownProfile[] {
  const windows = [
    { id: "2013", label: "2013 top", from: "2013-06-01", to: "2014-06-30" },
    { id: "2017", label: "2017 top", from: "2017-06-01", to: "2018-06-30" },
    { id: "2021", label: "2021 top", from: "2021-06-01", to: "2022-06-30" },
    { id: "2025", label: "2025 top (current)", from: "2024-01-01", to: "9999-12-31" },
  ];
  const out: DrawdownProfile[] = [];

  for (const w of windows) {
    let peakIdx = -1;
    for (let i = 0; i < series.length; i++) {
      const d = series[i].date;
      if (d < w.from || d > w.to) continue;
      if (peakIdx < 0 || series[i].price > series[peakIdx].price) peakIdx = i;
    }
    if (peakIdx < 0) continue;
    const peak = series[peakIdx];
    const points: DrawdownProfile["points"] = [];
    let maxDd = 0;
    let bottomDay = 0;
    let recoveryDay: number | null = null;
    for (let i = peakIdx; i < series.length; i++) {
      const day = Math.round((series[i].time - peak.time) / 86400);
      if (day > maxDays) break;
      const dd = (series[i].price / peak.price - 1) * 100;
      if (dd < maxDd) {
        maxDd = dd;
        bottomDay = day;
      }
      // Bear market over once price reclaims the old peak after the drawdown: end the profile there
      if (i > peakIdx && dd >= 0 && maxDd < -20) {
        recoveryDay = day;
        points.push({ day, drawdownPct: 0 });
        break;
      }
      if (day % 3 === 0 || i === series.length - 1) {
        points.push({ day, drawdownPct: Number(dd.toFixed(2)) });
      }
    }
    const last = points[points.length - 1];
    out.push({
      id: w.id,
      label: w.label,
      peakDate: peak.date,
      peakPrice: peak.price,
      maxDrawdownPct: Number(maxDd.toFixed(1)),
      daysPeakToBottom: bottomDay,
      daysToRecover: recoveryDay,
      latestDay: last?.day ?? 0,
      latestDrawdownPct: last?.drawdownPct ?? 0,
      isCurrent: w.to === "9999-12-31",
      points,
    });
  }
  return out;
}

/**
 * Honest validation table: what each risk model actually read at known cycle tops/bottoms.
 * Lets users judge calibration instead of trusting a label.
 */
export function buildRiskCheckpoints(
  series: Array<{ date: string; price: number; priceRisk: number | null; compositeRisk: number | null }>
): RiskCheckpoint[] {
  const events: Array<{ label: string; kind: "top" | "bottom"; from: string; to: string }> = [
    { label: "2013 top", kind: "top", from: "2013-11-01", to: "2013-12-31" },
    { label: "2015 bottom", kind: "bottom", from: "2014-12-01", to: "2015-09-30" },
    { label: "2017 top", kind: "top", from: "2017-11-01", to: "2018-01-31" },
    { label: "2018 bottom", kind: "bottom", from: "2018-11-01", to: "2019-02-28" },
    { label: "Apr 2021 top", kind: "top", from: "2021-03-01", to: "2021-05-31" },
    { label: "Nov 2021 top", kind: "top", from: "2021-10-01", to: "2021-12-31" },
    { label: "2022 bottom", kind: "bottom", from: "2022-10-01", to: "2023-01-31" },
    { label: "2025 top", kind: "top", from: "2025-01-01", to: "2025-12-31" },
  ];
  const out: RiskCheckpoint[] = [];
  for (const e of events) {
    let idx = -1;
    for (let i = 0; i < series.length; i++) {
      const d = series[i].date;
      if (d < e.from || d > e.to) continue;
      if (
        idx < 0 ||
        (e.kind === "top" ? series[i].price > series[idx].price : series[i].price < series[idx].price)
      ) {
        idx = i;
      }
    }
    if (idx < 0) continue;
    const p = series[idx];
    out.push({
      label: e.label,
      kind: e.kind,
      date: p.date,
      price: p.price,
      priceRisk: p.priceRisk,
      compositeRisk: p.compositeRisk,
    });
  }
  return out;
}
