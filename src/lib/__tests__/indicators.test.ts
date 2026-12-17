import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDrawdownProfiles,
  buildEnrichedSeries,
  buildPuellScenarioTables,
  classifyPuellStatus,
  computeCausalPriceRisk,
  computeEMA,
  computeSMA,
  runDcaSimulation,
  runMovingAverageBacktest,
} from "../indicators.ts";
import { decodeXmlEntities, isBtcTitle, parseYouTubeFeed } from "../youtube.ts";
import type { RawDailyOnChain } from "../types.ts";

function syntheticHistory(days: number, startIso = "2015-01-01"): RawDailyOnChain[] {
  const start = Date.parse(`${startIso}T00:00:00Z`) / 1000;
  const rows: RawDailyOnChain[] = [];
  for (let i = 0; i < days; i++) {
    const t = start + i * 86400;
    // Long-term uptrend with a ~4-year boom/bust wave
    const price = 300 * Math.pow(1.0015, i) * (1 + 0.6 * Math.sin((2 * Math.PI * i) / 1460));
    const supply = 15_000_000 + i * 900;
    rows.push({
      date: new Date(t * 1000).toISOString().slice(0, 10),
      time: t,
      price,
      marketCap: price * supply,
      mvrv: 1 + 0.8 * Math.sin((2 * Math.PI * i) / 1460),
      issTotUsd: price * 900,
      issTotNtv: 900,
      hashRate: 1_000_000 + i * 500,
      flowInExNtv: 10_000,
      flowOutExNtv: 11_000,
      supplyExNtv: 2_000_000,
      supplyCur: supply,
      activeAddresses: 700_000,
    });
  }
  return rows;
}

test("computeSMA and computeEMA handle warmups and exact values", () => {
  const sma = computeSMA([10, 20, 30, 40, 50], 3);
  assert.deepEqual(sma, [null, null, 20, 30, 40]);

  const ema = computeEMA([10, 20, 30, 40, 50], 3);
  assert.equal(ema[0], null);
  assert.equal(ema[1], null);
  assert.equal(ema[2], 20); // seed SMA
  assert.equal(ema[3], 30); // 40*0.5 + 20*0.5
  assert.equal(ema[4], 40); // 50*0.5 + 30*0.5
});

test("buildPuellScenarioTables matches Alex reference threshold calibration", () => {
  // 450 BTC/day * $74,000 = $33,300,000 365-day avg issuance -> $37,000 == 0.500 Threshold
  const res = buildPuellScenarioTables(44200, 33_300_000, 450);
  assert.equal(Math.round(res.impliedPriceAtPuell1), 74000);
  assert.equal(Math.round(res.impliedPriceAtPuell05), 37000);

  const row45k = res.priceLadder.find((r) => r.btcPrice === 45000);
  const row37k = res.priceLadder.find((r) => r.btcPrice === 37000);
  const row25k = res.priceLadder.find((r) => r.btcPrice === 25000);
  assert.ok(row45k && Math.abs(row45k.estimatedPuell - 0.608) < 0.002);
  assert.ok(row37k && Math.abs(row37k.estimatedPuell - 0.5) < 0.002 && row37k.isThreshold);
  assert.ok(row25k && Math.abs(row25k.estimatedPuell - 0.338) < 0.002);
  assert.equal(row45k.isCurrentBand, true);
});

test("buildEnrichedSeries computes MVRV-Z, NUPL, Puell, Hash Ribbons buy signal, and bounded Risk", () => {
  const startUnix = Date.UTC(2020, 0, 1) / 1000;
  const rows: RawDailyOnChain[] = [];
  for (let i = 0; i < 420; i++) {
    const t = startUnix + i * 86400;
    const date = new Date(t * 1000).toISOString().slice(0, 10);
    // Simulate a miner capitulation dip between days 120..170 then recovery
    const hashRate = i >= 120 && i < 170 ? 60_000_000 : 120_000_000;
    // Price dips during capitulation then trends up to trigger 10D > 20D recovery buy
    const price = i < 150 ? 20000 + i * 20 : i < 190 ? 18000 : 18000 + (i - 190) * 150;
    const supply = 19_000_000;
    const marketCap = price * supply;
    const mvrv = i < 190 ? 0.9 : 1.6;
    rows.push({
      date,
      time: t,
      price,
      marketCap,
      mvrv,
      issTotUsd: price * 450,
      issTotNtv: 450,
      hashRate,
      flowInExNtv: 20_000,
      flowOutExNtv: 25_000,
      supplyExNtv: 2_400_000 - i * 500,
      supplyCur: supply,
      activeAddresses: 750_000,
    });
  }

  const enriched = buildEnrichedSeries(rows);
  assert.equal(enriched.length, 420);

  const last = enriched[enriched.length - 1];
  // Exact NUPL identity: 1 - 1/1.6 = 0.375
  assert.ok(last.nupl !== null && Math.abs(last.nupl - 0.375) < 1e-6);
  // Realized price = price / mvrv
  assert.ok(last.realizedPrice !== null && Math.abs(last.realizedPrice - last.price / 1.6) < 0.01);
  // MVRV Z-score positive when MVRV > 1
  assert.ok(last.mvrvZScore !== null && last.mvrvZScore > 0);
  // Puell populated after 365 days
  assert.ok(last.puell !== null && last.puell > 1.0);
  // Hash Ribbons should have fired at least one capitulation + buy signal
  assert.ok(enriched.some((p) => p.hashRibbonState === "capitulation"));
  assert.ok(enriched.some((p) => p.hashRibbonBuy));
  // Exchange netflow = inflow - outflow = -5000 BTC/day
  assert.equal(last.netflowExNtv, -5000);
  assert.equal(last.netflow30dNtv, -150_000);
  // Composite risk strictly bounded in [0, 1]
  assert.ok(last.compositeRisk !== null && last.compositeRisk >= 0 && last.compositeRisk <= 1);
});

test("runMovingAverageBacktest avoids crash drawdown and runDcaSimulation beats static DCA", () => {
  const startUnix = Date.UTC(2022, 0, 1) / 1000;
  const series = [];
  for (let i = 0; i < 400; i++) {
    // Bull run -> deep crash -> partial recovery
    let price = 30000;
    if (i < 120) price = 30000 + i * 350;
    else if (i < 260) price = 72000 - (i - 120) * 380;
    else price = 18800 + (i - 260) * 200;
    const risk = Math.max(0.05, Math.min(0.95, (price - 15000) / 60000));
    series.push({ time: startUnix + i * 86400, price, compositeRisk: risk });
  }

  const bt = runMovingAverageBacktest(series, "SMA", 20, { feeBps: 10 });
  assert.ok(bt.maxDrawdownPct > bt.buyHoldMaxDrawdownPct, "Trend MA should reduce max drawdown vs buy & hold");
  assert.ok(bt.equityCurve.length > 10);

  const dca = runDcaSimulation(series, {
    weeklyUsd: 100,
    startTime: startUnix,
    buyCutoffRisk: 0.6,
    enableStagedExits: true,
    sellStartRisk: 0.75,
  });
  assert.ok(dca.totalInvestedUsd > 0);
  assert.ok(dca.riskWeightedRoiPct > dca.standardRoiPct, "Risk-weighted DCA with exits should outperform static DCA in boom/bust cycle");
  assert.ok(dca.riskWeightedSoldUsd > 0, "Staged exits should realize cash proceeds above sellStartRisk");
  assert.ok(dca.maxRiskInWindow !== null && dca.maxRiskInWindow >= 0.75);
});

test("risk scores are causal: appending future data never changes past values (no look-ahead)", () => {
  const rows = syntheticHistory(1600);
  const full = buildEnrichedSeries(rows);
  for (const k of [900, 1200, 1450]) {
    const truncated = buildEnrichedSeries(rows.slice(0, k + 1));
    assert.equal(truncated[k].date, full[k].date);
    assert.ok(full[k].priceRisk !== null, `priceRisk populated at ${k}`);
    assert.ok(full[k].compositeRisk !== null, `compositeRisk populated at ${k}`);
    assert.equal(truncated[k].priceRisk, full[k].priceRisk, `priceRisk repainted at index ${k}`);
    assert.equal(truncated[k].compositeRisk, full[k].compositeRisk, `compositeRisk repainted at index ${k}`);
  }
  const pr = computeCausalPriceRisk(rows.map((r) => r.price as number));
  assert.ok(pr.every((v) => v === null || (v >= 0 && v <= 1)));
});

test("Puell threshold label and row highlight always agree", () => {
  // 365d avg issuance implying $72,642 at Puell 1.0 (live value observed 2026-12-16) -> $37k ≈ 0.509
  const res = buildPuellScenarioTables(43800, 32_688_755, 450);
  for (const row of res.priceLadder) {
    assert.equal(row.isThreshold, row.status === "Threshold", `mismatch at $${row.btcPrice}`);
  }
  const row37k = res.priceLadder.find((r) => r.btcPrice === 37000);
  assert.ok(row37k && row37k.isThreshold && row37k.status === "Threshold");
  // Just below 0.5 must not be labelled "Green zone" while highlighted as threshold
  assert.equal(classifyPuellStatus(0.495).status, "Threshold");
  assert.equal(classifyPuellStatus(0.473).status, "Green zone");
  assert.equal(classifyPuellStatus(0.541).status, "Near green zone");
  assert.equal(classifyPuellStatus(0.608).status, "Low");
});

test("MA backtest supports Gerhard-style fast/slow crossover; single-MA mode unchanged", () => {
  const start = Date.UTC(2020, 0, 1) / 1000;
  const series = [];
  for (let i = 0; i < 700; i++) {
    const price = 10000 + 4000 * Math.sin(i / 40) + i * 20;
    series.push({ time: start + i * 86400, price });
  }
  const single = runMovingAverageBacktest(series, "SMA", 116);
  const singleExplicit = runMovingAverageBacktest(series, "SMA", 116, { fastPeriod: 1 });
  assert.deepEqual(single, singleExplicit);
  assert.equal(single.fastPeriod, 1);

  const cross = runMovingAverageBacktest(series, "SMA", 116, { fastPeriod: 2 });
  assert.equal(cross.fastPeriod, 2);
  assert.equal(cross.period, 116);
  const fast2 = computeSMA(series.map((s) => s.price), 2);
  const slow = computeSMA(series.map((s) => s.price), 116);
  const n = series.length - 1;
  assert.equal(cross.currentSignal, (fast2[n] as number) > (slow[n] as number) ? "Long BTC" : "Cash");
  assert.ok(Math.abs(cross.currentFastPrice - (fast2[n] as number)) < 0.01);
  assert.ok(cross.trades >= 1 && cross.equityCurve.length > 10);
});

test("YouTube feed parser builds safe links from videoId, decodes entities, flags BTC titles", () => {
  const xml = `<?xml version="1.0"?><feed><title>Bitcoin Strategy</title>
    <entry><id>yt:video:AAAAAAAAAAA</id><yt:videoId>AAAAAAAAAAA</yt:videoId>
      <title>Bitcoin Tops Vs The Power Law &amp; Risk</title>
      <link rel="alternate" href="https://evil.example/phish"/>
      <published>2026-12-15T10:00:00+00:00</published></entry>
    <entry><yt:videoId>BBBBBBBBBBB</yt:videoId><title>Kaspa&#39;s &quot;Supply&quot; Question</title>
      <published>2026-12-16T10:00:00+00:00</published></entry>
    <entry><yt:videoId>bad id!</yt:videoId><title>Broken</title><published>2026-12-16T11:00:00+00:00</published></entry>
  </feed>`;
  const items = parseYouTubeFeed(xml);
  assert.equal(items.length, 2, "invalid videoId entries are skipped");
  assert.equal(items[0].videoId, "BBBBBBBBBBB", "newest first");
  assert.equal(items[0].title, `Kaspa's "Supply" Question`);
  assert.equal(items[0].isBtc, false);
  assert.equal(items[1].title, "Bitcoin Tops Vs The Power Law & Risk");
  assert.equal(items[1].isBtc, true);
  assert.equal(items[1].url, "https://www.youtube.com/watch?v=AAAAAAAAAAA");
  assert.equal(items[1].thumbnail, "https://i.ytimg.com/vi/AAAAAAAAAAA/mqdefault.jpg");
  assert.equal(isBtcTitle("🚀 The Bitcoin Risk Gauge Just Hit A Record Low"), true);
  assert.equal(isBtcTitle("BTC halving math"), true);
  assert.equal(isBtcTitle("XRP Chart: Not Bullish"), false);
  assert.equal(decodeXmlEntities("a &amp;lt; b"), "a &lt; b");
  assert.equal(decodeXmlEntities("bad &#99999999; &#x110000; ok"), "bad &#99999999; &#x110000; ok");
});

test("buildDrawdownProfiles aligns cycles at their peak and measures drawdown", () => {
  const start = Date.UTC(2021, 5, 1) / 1000;
  const series = [];
  for (let i = 0; i < 400; i++) {
    // peak of 100 at day 100, falls to 30 at day 300, then recovers
    const price = i <= 100 ? 50 + i * 0.5 : i <= 300 ? 100 - (i - 100) * 0.35 : 30 + (i - 300) * 0.1;
    const t = start + i * 86400;
    series.push({ date: new Date(t * 1000).toISOString().slice(0, 10), time: t, price });
  }
  const profiles = buildDrawdownProfiles(series);
  const p2021 = profiles.find((p) => p.id === "2021");
  assert.ok(p2021);
  assert.equal(p2021.peakPrice, 100);
  assert.equal(p2021.daysPeakToBottom, 200);
  assert.ok(Math.abs(p2021.maxDrawdownPct - -70) < 0.2);
  assert.equal(p2021.points[0].day, 0);
  assert.equal(p2021.daysToRecover, null);
  assert.ok(p2021.points.every((pt) => pt.drawdownPct <= 0));

  // A cycle that reclaims its peak ends the profile at the recovery day (never plots above 0%)
  // (recovery crosses 100 on index 399 = 2022-07-05, just after the 2021 peak-search window ends 2022-06-30)
  const rec = series.map((s, i) => ({ ...s, price: i <= 300 ? s.price : 30 + (i - 300) * 0.71 }));
  const pRec = buildDrawdownProfiles(rec).find((p) => p.id === "2021");
  assert.ok(pRec && pRec.peakPrice === 100, `peak ${pRec?.peakPrice}`);
  assert.ok(pRec.daysToRecover === 299, `recovery day ${pRec.daysToRecover}`);
  assert.ok(pRec.points.every((pt) => pt.drawdownPct <= 0));
});
