/**
 * Pure maths for the Cowen Lab. No imports, so the file runs under `node --test` as-is.
 * Every rolling or normalising function is causal: the value at index i uses data up to i only.
 */

export type XY = [number, number];

export function sma(values: Array<number | null>, n: number): Array<number | null> {
  const out: Array<number | null> = new Array(values.length).fill(null);
  let sum = 0;
  let cnt = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v !== null && Number.isFinite(v)) {
      sum += v;
      cnt++;
    }
    if (i >= n) {
      const old = values[i - n];
      if (old !== null && Number.isFinite(old)) {
        sum -= old;
        cnt--;
      }
    }
    if (i >= n - 1 && cnt === n) out[i] = sum / n;
  }
  return out;
}

/** EMA seeded with the SMA of the first n values (TradingView convention). */
export function ema(values: number[], n: number): Array<number | null> {
  const out: Array<number | null> = new Array(values.length).fill(null);
  if (values.length < n) return out;
  const k = 2 / (n + 1);
  let e = 0;
  for (let i = 0; i < n; i++) e += values[i];
  e /= n;
  out[n - 1] = e;
  for (let i = n; i < values.length; i++) {
    e = values[i] * k + e * (1 - k);
    out[i] = e;
  }
  return out;
}

/** Wilder RSI. */
export function rsi(values: number[], n = 14): Array<number | null> {
  const out: Array<number | null> = new Array(values.length).fill(null);
  if (values.length <= n) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= n; i++) {
    const d = values[i] - values[i - 1];
    if (d >= 0) gain += d;
    else loss -= d;
  }
  gain /= n;
  loss /= n;
  out[n] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  for (let i = n + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    gain = (gain * (n - 1) + Math.max(d, 0)) / n;
    loss = (loss * (n - 1) + Math.max(-d, 0)) / n;
    out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  }
  return out;
}

export function macd(
  values: number[],
  fast = 12,
  slow = 26,
  signal = 9
): { line: Array<number | null>; signal: Array<number | null>; hist: Array<number | null> } {
  const ef = ema(values, fast);
  const es = ema(values, slow);
  const line: Array<number | null> = values.map((_, i) =>
    ef[i] !== null && es[i] !== null ? (ef[i] as number) - (es[i] as number) : null
  );
  const firstIdx = line.findIndex((v) => v !== null);
  const sig: Array<number | null> = new Array(values.length).fill(null);
  if (firstIdx >= 0) {
    const tail = line.slice(firstIdx) as number[];
    const s = ema(tail, signal);
    for (let i = 0; i < s.length; i++) sig[firstIdx + i] = s[i];
  }
  const hist = line.map((v, i) => (v !== null && sig[i] !== null ? v - (sig[i] as number) : null));
  return { line, signal: sig, hist };
}

/** Annualised realised volatility (%) of daily log returns over a rolling window. */
export function realizedVol(prices: number[], window: number): Array<number | null> {
  const out: Array<number | null> = new Array(prices.length).fill(null);
  const rets: number[] = [0];
  for (let i = 1; i < prices.length; i++) rets.push(Math.log(prices[i] / prices[i - 1]));
  let sum = 0;
  let sumSq = 0;
  for (let i = 1; i < prices.length; i++) {
    sum += rets[i];
    sumSq += rets[i] * rets[i];
    if (i > window) {
      sum -= rets[i - window];
      sumSq -= rets[i - window] * rets[i - window];
    }
    if (i >= window) {
      const mean = sum / window;
      const variance = Math.max(0, sumSq / window - mean * mean);
      out[i] = Math.sqrt(variance) * Math.sqrt(365) * 100;
    }
  }
  return out;
}

/** Indices of weekly closes: every Sunday (UTC) plus the latest row if the week is still open. */
export function weeklyIndices(times: number[]): number[] {
  const idx: number[] = [];
  for (let i = 0; i < times.length; i++) {
    if (new Date(times[i] * 1000).getUTCDay() === 0) idx.push(i);
  }
  if (times.length > 0 && idx[idx.length - 1] !== times.length - 1) idx.push(times.length - 1);
  return idx;
}

/** Indices of monthly closes: the last row of each calendar month (UTC), including the open month. */
export function monthlyIndices(times: number[]): number[] {
  const idx: number[] = [];
  for (let i = 0; i < times.length; i++) {
    const cur = new Date(times[i] * 1000);
    const next = i + 1 < times.length ? new Date(times[i + 1] * 1000) : null;
    if (!next || next.getUTCMonth() !== cur.getUTCMonth() || next.getUTCFullYear() !== cur.getUTCFullYear()) {
      idx.push(i);
    }
  }
  return idx;
}

export interface Pivot {
  i: number;
  price: number;
  type: "H" | "L";
}

/** Percentage zigzag on closes: a swing is confirmed once price reverses by `pct` percent from the extreme. */
export function zigzag(prices: number[], pct: number): Pivot[] {
  const pivots: Pivot[] = [];
  if (prices.length === 0) return pivots;
  const up = 1 + pct / 100;
  const down = 1 - pct / 100;
  let hiI = 0;
  let loI = 0;
  let dir: 0 | 1 | -1 = 0;
  for (let i = 1; i < prices.length; i++) {
    const p = prices[i];
    if (dir === 0) {
      if (p > prices[hiI]) hiI = i;
      if (p < prices[loI]) loI = i;
      if (p <= prices[hiI] * down) {
        pivots.push({ i: hiI, price: prices[hiI], type: "H" });
        dir = -1;
        loI = i;
      } else if (p >= prices[loI] * up) {
        pivots.push({ i: loI, price: prices[loI], type: "L" });
        dir = 1;
        hiI = i;
      }
    } else if (dir === 1) {
      if (p > prices[hiI]) hiI = i;
      else if (p <= prices[hiI] * down) {
        pivots.push({ i: hiI, price: prices[hiI], type: "H" });
        dir = -1;
        loI = i;
      }
    } else {
      if (p < prices[loI]) loI = i;
      else if (p >= prices[loI] * up) {
        pivots.push({ i: loI, price: prices[loI], type: "L" });
        dir = 1;
        hiI = i;
      }
    }
  }
  // The last, still-unconfirmed extreme
  if (dir === 1) pivots.push({ i: hiI, price: prices[hiI], type: "H" });
  else if (dir === -1) pivots.push({ i: loI, price: prices[loI], type: "L" });
  return pivots;
}

/**
 * Expanding percentile rank in [0, 1]: where value i sits among all values up to and including i.
 * Causal by construction. Returns null until `minObs` observations exist.
 */
export function expandingPercentile(values: Array<number | null>, minObs = 100): Array<number | null> {
  const out: Array<number | null> = new Array(values.length).fill(null);
  const seen: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v === null || !Number.isFinite(v)) continue;
    // insert into the sorted array
    let lo = 0;
    let hi = seen.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (seen[mid] < v) lo = mid + 1;
      else hi = mid;
    }
    let hiEq = lo;
    while (hiEq < seen.length && seen[hiEq] === v) hiEq++;
    seen.splice(lo, 0, v);
    if (seen.length >= minObs) {
      // mid-rank of v among the values seen so far (itself included)
      out[i] = (lo + (hiEq - lo + 1) / 2) / seen.length;
    }
  }
  return out;
}

/** Quantile regression y = a + b·x for one tau, by golden-section search on the slope. */
export function quantileFit(x: number[], y: number[], tau: number): { a: number; b: number } {
  const quantile = (vals: number[]) => {
    const s = [...vals].sort((p, q) => p - q);
    const k = Math.min(s.length - 1, Math.max(0, Math.floor(tau * (s.length - 1) + 0.5)));
    return s[k];
  };
  const loss = (b: number): { loss: number; a: number } => {
    const res = x.map((xi, i) => y[i] - b * xi);
    const a = quantile(res);
    let total = 0;
    for (const e of res) {
      const u = e - a;
      total += u * (tau - (u < 0 ? 1 : 0));
    }
    return { loss: total, a };
  };
  let lo = 2;
  let hi = 9;
  const g = (Math.sqrt(5) - 1) / 2;
  let c = hi - g * (hi - lo);
  let d = lo + g * (hi - lo);
  let fc = loss(c).loss;
  let fd = loss(d).loss;
  for (let it = 0; it < 70; it++) {
    if (fc < fd) {
      hi = d;
      d = c;
      fd = fc;
      c = hi - g * (hi - lo);
      fc = loss(c).loss;
    } else {
      lo = c;
      c = d;
      fc = fd;
      d = lo + g * (hi - lo);
      fd = loss(d).loss;
    }
  }
  const b = (lo + hi) / 2;
  return { a: loss(b).a, b };
}

export interface OhlcBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/** Aggregate daily bars into calendar-month bars (UTC). */
export function monthlyBars(daily: OhlcBar[]): OhlcBar[] {
  const out: OhlcBar[] = [];
  let cur: OhlcBar | null = null;
  let key = "";
  for (const b of daily) {
    const d = new Date(b.time * 1000);
    const k = `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
    if (k !== key || !cur) {
      if (cur) out.push(cur);
      key = k;
      cur = {
        time: Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000,
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
        volume: b.volume,
      };
    } else {
      cur.high = Math.max(cur.high, b.high);
      cur.low = Math.min(cur.low, b.low);
      cur.close = b.close;
      cur.volume += b.volume;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/** Aggregate daily bars into Monday-to-Sunday weekly bars (UTC), stamped with the Monday. */
export function weeklyBars(daily: OhlcBar[]): OhlcBar[] {
  const out: OhlcBar[] = [];
  let cur: OhlcBar | null = null;
  let key = -1;
  for (const b of daily) {
    const day = Math.floor(b.time / 86400);
    // 1970-01-01 was a Thursday; shift so weeks start on Monday
    const week = Math.floor((day + 3) / 7);
    if (week !== key || !cur) {
      if (cur) out.push(cur);
      key = week;
      cur = { time: (week * 7 - 3) * 86400, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume };
    } else {
      cur.high = Math.max(cur.high, b.high);
      cur.low = Math.min(cur.low, b.low);
      cur.close = b.close;
      cur.volume += b.volume;
    }
  }
  if (cur) out.push(cur);
  return out;
}

export function heikinAshi(bars: OhlcBar[]): OhlcBar[] {
  const out: OhlcBar[] = [];
  let prevOpen = 0;
  let prevClose = 0;
  bars.forEach((b, i) => {
    const close = (b.open + b.high + b.low + b.close) / 4;
    const open = i === 0 ? (b.open + b.close) / 2 : (prevOpen + prevClose) / 2;
    out.push({
      time: b.time,
      open,
      close,
      high: Math.max(b.high, open, close),
      low: Math.min(b.low, open, close),
      volume: b.volume,
    });
    prevOpen = open;
    prevClose = close;
  });
  return out;
}

export function mean(vals: number[]): number {
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : NaN;
}

export function median(vals: number[]): number {
  if (!vals.length) return NaN;
  const s = [...vals].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Largest index with times[idx] <= t, or -1. */
export function indexAtOrBefore(times: number[], t: number): number {
  let lo = 0;
  let hi = times.length - 1;
  let best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= t) {
      best = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return best;
}

/** Value of a sparse [time, value] series at or before t (within maxGapDays), else null. */
export function valueAt(series: XY[], t: number, maxGapDays = 10): number | null {
  let lo = 0;
  let hi = series.length - 1;
  let best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (series[mid][0] <= t) {
      best = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (best < 0) return null;
  return t - series[best][0] <= maxGapDays * 86400 ? series[best][1] : null;
}

/** Year-over-year % change for a monthly series (matches the same calendar month one year back). */
export function yoyMonthly(series: XY[]): XY[] {
  const byKey = new Map<string, number>();
  for (const [t, v] of series) {
    const d = new Date(t * 1000);
    byKey.set(`${d.getUTCFullYear()}-${d.getUTCMonth()}`, v);
  }
  const out: XY[] = [];
  for (const [t, v] of series) {
    const d = new Date(t * 1000);
    const prev = byKey.get(`${d.getUTCFullYear() - 1}-${d.getUTCMonth()}`);
    if (prev !== undefined && prev !== 0) out.push([t, (v / prev - 1) * 100]);
  }
  return out;
}

export function maxDrawdownPct(values: number[]): number {
  let peak = -Infinity;
  let worst = 0;
  for (const v of values) {
    if (v > peak) peak = v;
    if (peak > 0) worst = Math.min(worst, (v / peak - 1) * 100);
  }
  return worst;
}
