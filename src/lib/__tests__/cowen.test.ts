import assert from "node:assert/strict";
import test from "node:test";
import {
  ema,
  expandingPercentile,
  heikinAshi,
  macd,
  monthlyBars,
  monthlyIndices,
  quantileFit,
  realizedVol,
  rsi,
  sma,
  valueAt,
  weeklyBars,
  weeklyIndices,
  yoyMonthly,
  zigzag,
} from "../cowen/math.ts";
import {
  compareDca,
  confirmedLow,
  cycleTimedSell,
  lumpVsDca,
  midtermSecondHalf,
  profitLadder,
  regimeRules,
  type Day,
} from "../cowen/strategies.ts";

const DAY = 86400;
const ts = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 1000;

function series(startIso: string, n: number, fn: (i: number) => number): Day[] {
  const t0 = ts(startIso);
  return Array.from({ length: n }, (_, i) => ({ time: t0 + i * DAY, price: fn(i) }));
}

test("sma and ema match hand-computed values", () => {
  assert.deepEqual(sma([1, 2, 3, 4, 5], 3), [null, null, 2, 3, 4]);
  const e = ema([1, 2, 3, 4, 5], 3);
  assert.equal(e[2], 2); // seeded with the SMA of the first three
  assert.equal(e[3], 3); // 4*0.5 + 2*0.5
  assert.equal(e[4], 4);
});

test("rsi is 100 on a pure uptrend, 0 on a pure downtrend and 50 on a symmetric zigzag", () => {
  const up = Array.from({ length: 40 }, (_, i) => 100 + i);
  const down = Array.from({ length: 40 }, (_, i) => 200 - i);
  assert.equal(rsi(up, 14)[39], 100);
  assert.equal(rsi(down, 14)[39], 0);
  const flat = Array.from({ length: 200 }, (_, i) => 100 + (i % 2));
  const r = rsi(flat, 14)[199] as number;
  assert.ok(Math.abs(r - 50) < 4, `expected about 50, got ${r}`);
});

test("macd histogram is line minus signal and turns positive in an accelerating uptrend", () => {
  const px = Array.from({ length: 120 }, (_, i) => 100 * Math.pow(1.01, i));
  const m = macd(px);
  const i = 119;
  assert.ok(m.line[i] !== null && m.signal[i] !== null && m.hist[i] !== null);
  assert.ok(Math.abs((m.line[i] as number) - (m.signal[i] as number) - (m.hist[i] as number)) < 1e-9);
  assert.ok((m.hist[i] as number) > 0);
});

test("weekly indices pick Sunday closes plus the open week", () => {
  // 2026-12-07 is a Monday
  const times = Array.from({ length: 10 }, (_, i) => ts("2026-12-07") + i * DAY);
  const idx = weeklyIndices(times);
  assert.deepEqual(
    idx.map((i) => new Date(times[i] * 1000).toISOString().slice(0, 10)),
    ["2026-12-13", "2026-12-16"]
  );
});

test("monthly indices pick the last day of each month", () => {
  const times = Array.from({ length: 62 }, (_, i) => ts("2026-01-01") + i * DAY);
  const idx = monthlyIndices(times);
  assert.deepEqual(
    idx.map((i) => new Date(times[i] * 1000).toISOString().slice(0, 10)),
    ["2026-01-31", "2026-02-28", "2026-03-03"]
  );
});

test("weekly and monthly bars aggregate OHLCV and start weeks on Monday", () => {
  const daily = Array.from({ length: 14 }, (_, i) => ({
    time: ts("2026-12-07") + i * DAY,
    open: 10 + i,
    high: 12 + i,
    low: 9 + i,
    close: 11 + i,
    volume: 1,
  }));
  const w = weeklyBars(daily);
  assert.equal(w.length, 2);
  assert.equal(new Date(w[0].time * 1000).toISOString().slice(0, 10), "2026-12-07");
  assert.equal(w[0].open, 10);
  assert.equal(w[0].close, 17);
  assert.equal(w[0].high, 18);
  assert.equal(w[0].low, 9);
  assert.equal(w[0].volume, 7);
  const m = monthlyBars(daily);
  assert.equal(m.length, 1);
  assert.equal(m[0].volume, 14);
});

test("heikin-ashi closes are the OHLC mean and opens chain from the previous bar", () => {
  const bars = [
    { time: 1, open: 10, high: 14, low: 8, close: 12, volume: 0 },
    { time: 2, open: 12, high: 16, low: 11, close: 15, volume: 0 },
  ];
  const ha = heikinAshi(bars);
  assert.equal(ha[0].close, 11);
  assert.equal(ha[0].open, 11);
  assert.equal(ha[1].close, 13.5);
  assert.equal(ha[1].open, 11);
});

test("zigzag finds swings and marks the last one as the open extreme", () => {
  const px = [100, 110, 130, 120, 100, 95, 105, 125, 140];
  const piv = zigzag(px, 20);
  assert.deepEqual(
    piv.map((p) => [p.i, p.type]),
    [
      [0, "L"],
      [2, "H"],
      [5, "L"],
      [8, "H"],
    ]
  );
});

test("expanding percentile is causal: later data never changes earlier ranks", () => {
  const base = Array.from({ length: 300 }, (_, i) => Math.sin(i / 7) * 10 + i * 0.01);
  const a = expandingPercentile(base, 50);
  const b = expandingPercentile([...base, 1e9, -1e9, 5], 50);
  for (let i = 0; i < base.length; i++) assert.equal(a[i], b[i]);
  assert.equal(a[10], null);
  const top = expandingPercentile([...base, 1e9], 50);
  assert.ok((top[top.length - 1] as number) > 0.99);
});

test("quantile fit recovers a known power law and orders the quantiles", () => {
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < 600; i++) {
    const xi = 2.5 + i / 400;
    x.push(xi);
    // median line y = -17 + 5.8x, with a deterministic spread around it
    y.push(-17 + 5.8 * xi + Math.sin(i * 12.9898) * 0.3);
  }
  const mid = quantileFit(x, y, 0.5);
  assert.ok(Math.abs(mid.b - 5.8) < 0.1, `slope ${mid.b}`);
  const lo = quantileFit(x, y, 0.05);
  const hi = quantileFit(x, y, 0.95);
  const at = (f: { a: number; b: number }) => f.a + f.b * 3.5;
  assert.ok(at(lo) < at(mid) && at(mid) < at(hi));
});

test("realized volatility is zero for constant growth and positive for a choppy series", () => {
  const smooth = Array.from({ length: 100 }, (_, i) => 100 * Math.pow(1.001, i));
  assert.ok((realizedVol(smooth, 30)[99] as number) < 1e-6);
  const choppy = Array.from({ length: 100 }, (_, i) => 100 * (1 + (i % 2 ? 0.05 : -0.05)));
  assert.ok((realizedVol(choppy, 30)[99] as number) > 50);
});

test("valueAt returns the last value at or before t and respects the gap limit", () => {
  const s: Array<[number, number]> = [
    [ts("2026-01-01"), 1],
    [ts("2026-01-05"), 2],
  ];
  assert.equal(valueAt(s, ts("2026-01-04")), 1);
  assert.equal(valueAt(s, ts("2026-01-05")), 2);
  assert.equal(valueAt(s, ts("2025-12-31")), null);
  assert.equal(valueAt(s, ts("2026-03-01"), 10), null);
});

test("yoyMonthly compares the same month one year back", () => {
  const s: Array<[number, number]> = [
    [ts("2025-11-01"), 100],
    [ts("2026-11-01"), 103.7],
  ];
  const out = yoyMonthly(s);
  assert.equal(out.length, 1);
  assert.ok(Math.abs(out[0][1] - 3.7) < 1e-9);
});

test("equal-budget DCA: every arm gets the same deposits and wealth equals BTC value plus cash", () => {
  const days = series("2020-01-01", 800, (i) => 10000 + i * 20);
  const risk = days.map((_, i) => (i < 400 ? 0.15 : 0.6));
  const cmp = compareDca(days, risk, "2020-01-01", 100, 0);
  assert.ok(cmp);
  const last = days[days.length - 1].price;
  for (const arm of cmp.arms) {
    assert.equal(arm.deposits, cmp.arms[0].deposits);
    assert.ok(Math.abs(arm.finalWealth - (arm.btc * last + arm.cash)) < 1e-6);
  }
  const plain = cmp.arms.find((a) => a.id === "plain")!;
  const ladder = cmp.arms.find((a) => a.id === "ladder")!;
  assert.equal(plain.cash, 0);
  assert.equal(plain.weeksBought, plain.weeks);
  // the ladder stops buying once risk is 0.6, so it ends with idle cash
  assert.ok(ladder.cash > 0);
  assert.ok(ladder.weeksBought < plain.weeksBought);
  assert.equal(plain.vsPlain, 1);
});

test("the ladder never spends more than it has been given", () => {
  const days = series("2021-01-04", 400, (i) => 30000 + 5000 * Math.sin(i / 30));
  const risk = days.map(() => 0.05); // always wants 3x
  const cmp = compareDca(days, risk, "2021-01-04", 100, 0)!;
  const ladder = cmp.arms.find((a) => a.id === "ladder")!;
  assert.ok(ladder.cash >= 0);
  assert.ok(Math.abs(ladder.avgCost! * ladder.btc + ladder.cash - ladder.deposits) < 1e-6);
});

test("midterm second-half buying reports average cost and forward returns", () => {
  const days = series("2022-01-01", 1200, (i) => (i < 400 ? 40000 - i * 50 : 20000 + (i - 400) * 40));
  const rows = midtermSecondHalf(days, [2022]);
  assert.equal(rows.length, 1);
  assert.ok(rows[0].buys >= 26);
  assert.ok(rows[0].avgCost > 20000 && rows[0].avgCost < 32000);
  assert.ok((rows[0].after24mPct as number) > (rows[0].after12mPct as number));
  assert.equal(rows[0].partial, false);
});

test("cycle-timed selling: selling high and rebuying lower yields more than 1x BTC", () => {
  const days = series("2021-01-01", 800, (i) => (i < 330 ? 30000 + i * 100 : Math.max(16000, 63000 - (i - 330) * 110)));
  const rows = cycleTimedSell(days, [2021]);
  assert.equal(rows.length, 1);
  assert.ok((rows[0].btcMultiple as number) > 1);
  assert.ok(rows[0].sellVsTopPct <= 0);
});

test("profit ladder fires each band once and never sells more than the whole stack", () => {
  const days = series("2020-01-01", 300, (i) => 10000 + i * 100);
  const risk = days.map((_, i) => Math.min(1, i / 250));
  const rows = profitLadder(days, risk, [{ label: "test", from: "2020-01-01", to: "2020-10-26" }]);
  assert.ok(Math.abs(rows[0].soldPct - 100) < 1e-9);
  const half = profitLadder(days, risk.map((r) => Math.min(r, 0.65)), [{ label: "half", from: "2020-01-01", to: "2020-10-26" }]);
  assert.ok(Math.abs(half[0].soldPct - 20) < 1e-9); // 1/15 + 2/15
});

test("confirmed low finds the first close 30% above the low", () => {
  const days = series("2022-11-09", 500, (i) => 15000 + i * 30);
  const rows = confirmedLow(days, ["2022-11-09"], 30);
  assert.equal(rows[0].lowPrice, 15000);
  assert.equal(rows[0].daysToConfirm, 150);
  assert.ok((rows[0].ret12mFromLowPct as number) > (rows[0].ret12mFromConfirmPct as number));
});

test("lump sum always beats DCA in a steady uptrend", () => {
  const days = series("2012-01-01", 1500, (i) => 100 * Math.pow(1.002, i));
  const r = lumpVsDca(days, "2012-01-01");
  assert.ok(r.starts > 20);
  assert.equal(r.lumpWinsPct, 100);
});

test("regime rule trades only on the next bar and keeps drawdown below buy and hold in a crash", () => {
  const weekly = series("2015-01-04", 520, (i) => {
    const t0 = i * 7;
    return i < 350 ? 1000 * Math.pow(1.01, i) : 1000 * Math.pow(1.01, 350) * Math.pow(0.97, i - 350) + t0 * 0;
  }).map((d, i) => ({ time: ts("2015-01-04") + i * 7 * DAY, price: d.price }));
  const res = regimeRules(weekly, 0);
  const hodl = res.find((r) => r.id === "hodl")!;
  const s50 = res.find((r) => r.id === "sma50w")!;
  assert.ok(s50.maxDrawdownPct > hodl.maxDrawdownPct, "the filter should lose less from the peak");
  assert.equal(s50.inMarketNow, false);
  assert.ok(s50.timeInMarketPct < 100);
});
