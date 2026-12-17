import { getOrFetchCached } from "./cache";
import {
  buildDrawdownProfiles,
  buildEnrichedSeries,
  buildHalvingCycles,
  buildPuellScenarioTables,
  buildRiskCheckpoints,
  classifyCompositeRisk,
  classifyPuellStatus,
} from "./indicators";
import { parseYouTubeFeed, youtubeFeedUrl, YT_CHANNELS } from "./youtube";
import type {
  Candle,
  DashboardDataPayload,
  KlineInterval,
  LivePricePayload,
  MacroSnapshot,
  RawDailyOnChain,
  SourceHealth,
  VideoFeed,
} from "./types";

const USER_AGENT = "BtcFundamentalTerminal/1.0 (Internal Team Research)";

async function fetchJson<T>(url: string, options?: { timeoutMs?: number; headers?: Record<string, string> }): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options?.timeoutMs ?? 15000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
        ...(options?.headers ?? {}),
      },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url: string, timeoutMs = 12000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": USER_AGENT, Accept: "application/atom+xml, application/xml, text/xml" },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchVideoFeed(key: keyof typeof YT_CHANNELS): Promise<VideoFeed> {
  const ch = YT_CHANNELS[key];
  const xml = await fetchText(youtubeFeedUrl(ch.channelId));
  const videos = parseYouTubeFeed(xml);
  if (videos.length === 0) throw new Error(`Empty YouTube feed for ${ch.channelName}`);
  return {
    channelId: ch.channelId,
    channelName: ch.channelName,
    channelUrl: ch.channelUrl,
    fetchedAt: new Date().toISOString(),
    videos,
  };
}

/** Daily ETH/BTC closes from Binance Vision since Aug 2017 (free, no key). */
async function fetchEthBtcHistory(): Promise<Array<{ time: number; value: number }>> {
  const out: Array<{ time: number; value: number }> = [];
  let startTime = Date.UTC(2017, 7, 1);
  for (let guard = 0; guard < 8; guard++) {
    const rows = await fetchJson<Array<Array<string | number>>>(
      `https://data-api.binance.vision/api/v3/klines?symbol=ETHBTC&interval=1d&limit=1000&startTime=${startTime}`,
      { timeoutMs: 12000 }
    );
    for (const k of rows) {
      const close = Number(k[4]);
      if (Number.isFinite(close) && close > 0) {
        out.push({ time: Math.floor(Number(k[0]) / 1000), value: close });
      }
    }
    if (rows.length < 1000) break;
    startTime = Number(rows[rows.length - 1][0]) + 86_400_000;
  }
  if (out.length === 0) throw new Error("Empty ETH/BTC history");
  return out;
}

function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

const VALID_INTERVALS: Record<KlineInterval, { kraken: number; coinbase: number }> = {
  "1m": { kraken: 1, coinbase: 60 },
  "5m": { kraken: 5, coinbase: 300 },
  "15m": { kraken: 15, coinbase: 900 },
  "1h": { kraken: 60, coinbase: 3600 },
  "4h": { kraken: 240, coinbase: 21600 },
  "1d": { kraken: 1440, coinbase: 86400 },
};

export function normalizeInterval(raw: string | null): KlineInterval {
  if (raw && raw in VALID_INTERVALS) {
    return raw as KlineInterval;
  }
  return "1m";
}

async function fetchLiveFromBinanceVision(interval: KlineInterval, limit: number): Promise<LivePricePayload> {
  const [klines, ticker] = await Promise.all([
    fetchJson<Array<Array<string | number>>>(
      `https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=${interval}&limit=${limit}`,
      { timeoutMs: 10000 }
    ),
    fetchJson<{
      lastPrice: string;
      priceChangePercent: string;
      highPrice: string;
      lowPrice: string;
      volume: string;
    }>("https://data-api.binance.vision/api/v3/ticker/24hr?symbol=BTCUSDT", { timeoutMs: 10000 }),
  ]);

  const candles: Candle[] = klines
    .map((k) => ({
      time: Math.floor(Number(k[0]) / 1000),
      open: Number(k[1]),
      high: Number(k[2]),
      low: Number(k[3]),
      close: Number(k[4]),
      volume: Number(k[5]),
    }))
    .filter((c) => Number.isFinite(c.close) && c.close > 0);

  if (candles.length === 0) throw new Error("Empty Binance Vision klines");

  return {
    symbol: "BTC/USDT",
    interval,
    source: "binance-vision",
    spotPrice: toNum(ticker.lastPrice) ?? candles[candles.length - 1].close,
    change24hPct: toNum(ticker.priceChangePercent),
    high24h: toNum(ticker.highPrice),
    low24h: toNum(ticker.lowPrice),
    volume24hBtc: toNum(ticker.volume),
    fetchedAt: new Date().toISOString(),
    candles,
  };
}

async function fetchLiveFromKraken(interval: KlineInterval, limit: number): Promise<LivePricePayload> {
  const krakenInt = VALID_INTERVALS[interval].kraken;
  const json = await fetchJson<{
    error: string[];
    result: Record<string, Array<Array<string | number>>>;
  }>(`https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=${krakenInt}`, { timeoutMs: 10000 });

  const key = Object.keys(json.result || {}).find((k) => k !== "last");
  if (!key) throw new Error("Missing Kraken pair key");
  const rows = json.result[key].slice(-limit);
  const candles: Candle[] = rows.map((r) => ({
    time: Number(r[0]),
    open: Number(r[1]),
    high: Number(r[2]),
    low: Number(r[3]),
    close: Number(r[4]),
    volume: Number(r[6]),
  }));

  const last = candles[candles.length - 1];
  const first = candles[0];
  return {
    symbol: "BTC/USD",
    interval,
    source: "kraken",
    spotPrice: last.close,
    change24hPct: first.open > 0 ? ((last.close - first.open) / first.open) * 100 : null,
    high24h: Math.max(...candles.map((c) => c.high)),
    low24h: Math.min(...candles.map((c) => c.low)),
    volume24hBtc: null,
    fetchedAt: new Date().toISOString(),
    candles,
  };
}

async function fetchLiveFromCoinbase(interval: KlineInterval, limit: number): Promise<LivePricePayload> {
  const gran = VALID_INTERVALS[interval].coinbase;
  const rows = await fetchJson<Array<number[]>>(
    `https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=${gran}`,
    { timeoutMs: 10000 }
  );
  const candles: Candle[] = rows
    .slice(0, limit)
    .reverse()
    .map((r) => ({
      time: Number(r[0]),
      low: Number(r[1]),
      high: Number(r[2]),
      open: Number(r[3]),
      close: Number(r[4]),
      volume: Number(r[5]),
    }));

  if (candles.length === 0) throw new Error("Empty Coinbase candles");
  const last = candles[candles.length - 1];
  return {
    symbol: "BTC/USD",
    interval,
    source: "coinbase",
    spotPrice: last.close,
    change24hPct: null,
    high24h: Math.max(...candles.map((c) => c.high)),
    low24h: Math.min(...candles.map((c) => c.low)),
    volume24hBtc: null,
    fetchedAt: new Date().toISOString(),
    candles,
  };
}

export async function getLivePrice(
  interval: KlineInterval = "1m",
  limit = 240,
  forceRefresh = false
): Promise<LivePricePayload> {
  const clampedLimit = Math.max(30, Math.min(500, limit));
  const { data } = await getOrFetchCached<LivePricePayload>(
    `live_klines_${interval}_${clampedLimit}`,
    15_000, // 15s server dedup TTL; UI polls every 60s
    async () => {
      try {
        return await fetchLiveFromBinanceVision(interval, clampedLimit);
      } catch {
        try {
          return await fetchLiveFromKraken(interval, clampedLimit);
        } catch {
          return await fetchLiveFromCoinbase(interval, clampedLimit);
        }
      }
    },
    { forceRefresh }
  );
  return data;
}

async function fetchCoinMetricsHistory(): Promise<RawDailyOnChain[]> {
  const metrics = [
    "PriceUSD",
    "CapMrktCurUSD",
    "CapMVRVCur",
    "IssTotUSD",
    "IssTotNtv",
    "HashRate",
    "FlowInExNtv",
    "FlowOutExNtv",
    "SplyExNtv",
    "SplyCur",
    "AdrActCnt",
  ].join(",");

  let url: string | undefined =
    `https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=${metrics}&start_time=2010-07-18&page_size=10000`;

  const rows: RawDailyOnChain[] = [];
  let guard = 0;

  while (url && guard < 5) {
    guard++;
    const json: { data?: Array<Record<string, string>>; next_page_url?: string } =
      await fetchJson(url, { timeoutMs: 25000 });
    for (const item of json.data ?? []) {
      const date = String(item.time || "").slice(0, 10);
      if (!date) continue;
      const unix = Math.floor(Date.parse(`${date}T00:00:00Z`) / 1000);
      if (!Number.isFinite(unix)) continue;
      rows.push({
        date,
        time: unix,
        price: toNum(item.PriceUSD),
        marketCap: toNum(item.CapMrktCurUSD),
        mvrv: toNum(item.CapMVRVCur),
        issTotUsd: toNum(item.IssTotUSD),
        issTotNtv: toNum(item.IssTotNtv),
        hashRate: toNum(item.HashRate),
        flowInExNtv: toNum(item.FlowInExNtv),
        flowOutExNtv: toNum(item.FlowOutExNtv),
        supplyExNtv: toNum(item.SplyExNtv),
        supplyCur: toNum(item.SplyCur),
        activeAddresses: toNum(item.AdrActCnt),
      });
    }
    url = json.next_page_url;
  }

  return rows;
}

async function fetchBGeometricsReserveRisk(): Promise<Array<{ date: string; value: number }>> {
  // BGeometrics free tier supports up to 4 years of history and 15 req/day; cached 12h.
  const fourYearsAgo = new Date(Date.now() - 3.9 * 365 * 86400 * 1000).toISOString().slice(0, 10);
  const rows = await fetchJson<Array<{ d: string; reserveRisk?: number | string }>>(
    `https://api.bitcoin-data.com/v1/reserve-risk?startday=${fourYearsAgo}`,
    { timeoutMs: 15000 }
  );
  return rows
    .map((r) => ({ date: r.d, value: Number(r.reserveRisk) }))
    .filter((r) => Boolean(r.date) && Number.isFinite(r.value));
}

interface YahooSeries {
  latest: number | null;
  changePct: number | null;
  byDate: Array<[string, number]>;
}

async function fetchYahooSymbol(symbol: string, range = "5y"): Promise<YahooSeries> {
  const encoded = encodeURIComponent(symbol);
  const json = await fetchJson<{
    chart?: {
      result?: Array<{
        meta?: { regularMarketPrice?: number; chartPreviousClose?: number };
        timestamp?: number[];
        indicators?: { quote?: Array<{ close?: Array<number | null> }> };
      }>;
    };
  }>(`https://query1.finance.yahoo.com/v8/finance/chart/${encoded}?range=${range}&interval=1d`, {
    timeoutMs: 12000,
  });

  const result = json.chart?.result?.[0];
  const timestamps = result?.timestamp ?? [];
  const closes = result?.indicators?.quote?.[0]?.close ?? [];
  const byDate: Array<[string, number]> = [];

  for (let i = 0; i < timestamps.length; i++) {
    const c = closes[i];
    if (typeof c !== "number" || !Number.isFinite(c) || c <= 0) continue;
    const date = new Date(timestamps[i] * 1000).toISOString().slice(0, 10);
    byDate.push([date, c]);
  }

  const latest =
    toNum(result?.meta?.regularMarketPrice) ??
    (byDate.length > 0 ? byDate[byDate.length - 1][1] : null);
  const prev = byDate.length >= 2 ? byDate[byDate.length - 2][1] : null;
  const changePct = latest !== null && prev !== null && prev > 0 ? ((latest - prev) / prev) * 100 : null;

  return { latest, changePct, byDate };
}

async function fetchCoinGeckoGlobal(): Promise<{
  btcDominancePct: number | null;
  ethDominancePct: number | null;
  othersDominancePct: number | null;
  totalMarketCapUsd: number | null;
}> {
  const json = await fetchJson<{
    data?: {
      market_cap_percentage?: Record<string, number>;
      total_market_cap?: Record<string, number>;
    };
  }>("https://api.coingecko.com/api/v3/global", { timeoutMs: 10000 });

  const pct = json.data?.market_cap_percentage ?? {};
  const btc = toNum(pct.btc);
  const eth = toNum(pct.eth);
  const topSum = Object.values(pct).reduce((acc, v) => acc + (Number.isFinite(v) ? v : 0), 0);
  const others = topSum > 0 ? Math.max(0, 100 - topSum) : null;

  return {
    btcDominancePct: btc,
    ethDominancePct: eth,
    othersDominancePct: others,
    totalMarketCapUsd: toNum(json.data?.total_market_cap?.usd),
  };
}

async function fetchFearAndGreed(): Promise<{
  current: number | null;
  label: string | null;
  history: Array<{ time: number; date: string; value: number; label: string }>;
}> {
  const json = await fetchJson<{
    data?: Array<{ value: string; value_classification: string; timestamp: string }>;
  }>("https://api.alternative.me/fng/?limit=365", { timeoutMs: 10000 });

  const history = (json.data ?? [])
    .map((d) => {
      const ts = Number(d.timestamp);
      return {
        time: ts,
        date: new Date(ts * 1000).toISOString().slice(0, 10),
        value: Number(d.value),
        label: d.value_classification,
      };
    })
    .filter((d) => Number.isFinite(d.time) && Number.isFinite(d.value))
    .reverse();

  const latest = history[history.length - 1];
  return {
    current: latest?.value ?? null,
    label: latest?.label ?? null,
    history,
  };
}

async function fetchWikiPageviews(): Promise<{
  latest: number | null;
  avg30d: number | null;
  history: Array<{ time: number; date: string; views: number }>;
}> {
  const end = new Date();
  const start = new Date(Date.now() - 365 * 86400 * 1000);
  const fmt = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");
  const json = await fetchJson<{
    items?: Array<{ timestamp: string; views: number }>;
  }>(
    `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/Bitcoin/daily/${fmt(start)}/${fmt(end)}`,
    { timeoutMs: 10000 }
  );

  const history = (json.items ?? []).map((item) => {
    const raw = item.timestamp;
    const date = `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
    return {
      time: Math.floor(Date.parse(`${date}T00:00:00Z`) / 1000),
      date,
      views: Number(item.views),
    };
  });

  const last30 = history.slice(-30);
  const avg30d =
    last30.length > 0 ? Math.round(last30.reduce((a, b) => a + b.views, 0) / last30.length) : null;
  return {
    latest: history[history.length - 1]?.views ?? null,
    avg30d,
    history,
  };
}

async function fetchBlsCpiYoY(): Promise<{ yoyPct: number | null; asOf: string | null }> {
  const json = await fetchJson<{
    Results?: {
      series?: Array<{
        data?: Array<{ year: string; period: string; value: string }>;
      }>;
    };
  }>("https://api.bls.gov/publicAPI/v1/timeseries/data/CUSR0000SA0", { timeoutMs: 12000 });

  const items = (json.Results?.series?.[0]?.data ?? [])
    .filter((d) => /^M(0[1-9]|1[0-2])$/.test(d.period))
    .map((d) => ({
      ym: `${d.year}-${d.period.slice(1)}`,
      val: Number(d.value),
    }))
    .filter((d) => Number.isFinite(d.val))
    .sort((a, b) => a.ym.localeCompare(b.ym));

  if (items.length < 13) return { yoyPct: null, asOf: null };
  const latest = items[items.length - 1];
  const prevYear = items[items.length - 13];
  const yoyPct = prevYear.val > 0 ? ((latest.val - prevYear.val) / prevYear.val) * 100 : null;
  return {
    yoyPct: yoyPct !== null ? Number(yoyPct.toFixed(2)) : null,
    asOf: latest.ym,
  };
}

async function fetchOptionalFredSeries(seriesId: string): Promise<number | null> {
  const apiKey = process.env.FRED_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const json = await fetchJson<{ observations?: Array<{ value: string }> }>(
      `https://api.stlouisfed.org/fred/series/observations?series_id=${seriesId}&api_key=${encodeURIComponent(apiKey)}&file_type=json&sort_order=desc&limit=5`,
      { timeoutMs: 10000 }
    );
    const valid = (json.observations ?? []).find((o) => o.value !== "." && Number.isFinite(Number(o.value)));
    return valid ? Number(valid.value) : null;
  } catch {
    return null;
  }
}

async function fetchOptionalKoteMetric(metricId: string): Promise<number | null> {
  const apiKey = process.env.KOTE_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const json = await fetchJson<Record<string, unknown>>(
      `https://kotecharts.com/api/v1/public/charts/${metricId}?limit=3`,
      {
        timeoutMs: 10000,
        headers: { Authorization: `Bearer ${apiKey}` },
      }
    );
    const dataObj = (json.data as Record<string, unknown> | undefined) ?? json;
    const rows = (dataObj.points ?? dataObj.series ?? dataObj.data) as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const last = rows[rows.length - 1];
    for (const k of ["v", "value", "y", "sopr", "supply_in_profit", "netflow"]) {
      const n = toNum(last[k]);
      if (n !== null) return n;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getDashboardPayload(forceRefresh = false): Promise<DashboardDataPayload> {
  const sources: SourceHealth[] = [];

  // Parallel cached fetches with sensible per-provider TTLs
  const [
    livePriceRes,
    cmRes,
    reserveRiskRes,
    qqqRes,
    spxRes,
    dxyRes,
    tnxRes,
    cgRes,
    fngRes,
    wikiRes,
    cpiRes,
    fredRes,
    koteRes,
    gerhardVideosRes,
    cowenVideosRes,
    ethBtcRes,
  ] = await Promise.all([
    getLivePrice("1m", 60, false).catch(() => null),
    getOrFetchCached("coinmetrics_btc_daily_v1", 3 * 3600_000, fetchCoinMetricsHistory, { forceRefresh }),
    getOrFetchCached("bgeometrics_reserve_risk_v1", 12 * 3600_000, fetchBGeometricsReserveRisk, {
      forceRefresh: false, // respect 15 req/day free quota
    }).catch(() => null),
    getOrFetchCached("yahoo_qqq_5y", 3 * 3600_000, () => fetchYahooSymbol("QQQ", "5y"), { forceRefresh }).catch(
      () => null
    ),
    getOrFetchCached("yahoo_spx_5y", 3 * 3600_000, () => fetchYahooSymbol("^GSPC", "5y"), { forceRefresh }).catch(
      () => null
    ),
    getOrFetchCached("yahoo_dxy_1y", 3 * 3600_000, () => fetchYahooSymbol("DX-Y.NYB", "1y"), { forceRefresh }).catch(
      () => null
    ),
    getOrFetchCached("yahoo_tnx_1y", 3 * 3600_000, () => fetchYahooSymbol("^TNX", "1y"), { forceRefresh }).catch(
      () => null
    ),
    getOrFetchCached("coingecko_global", 15 * 60_000, fetchCoinGeckoGlobal, { forceRefresh }).catch(() => null),
    getOrFetchCached("alternative_fng_365", 60 * 60_000, fetchFearAndGreed, { forceRefresh }).catch(() => null),
    getOrFetchCached("wikimedia_btc_views", 6 * 3600_000, fetchWikiPageviews, { forceRefresh }).catch(() => null),
    getOrFetchCached("bls_us_cpi_yoy", 12 * 3600_000, fetchBlsCpiYoY, { forceRefresh }).catch(() => null),
    process.env.FRED_API_KEY
      ? getOrFetchCached(
          "fred_macro_bundle",
          6 * 3600_000,
          async () => {
            const [fedFundsRate, yieldCurve10y2y, m2Billions] = await Promise.all([
              fetchOptionalFredSeries("FEDFUNDS"),
              fetchOptionalFredSeries("T10Y2Y"),
              fetchOptionalFredSeries("M2SL"),
            ]);
            return { fedFundsRate, yieldCurve10y2y, m2Billions };
          },
          { forceRefresh }
        ).catch(() => null)
      : Promise.resolve(null),
    process.env.KOTE_API_KEY
      ? getOrFetchCached(
          "kote_extra_onchain",
          6 * 3600_000,
          async () => {
            const [soprLatest, supplyInProfitPct, etfNetflowUsd] = await Promise.all([
              fetchOptionalKoteMetric("sopr"),
              fetchOptionalKoteMetric("supply-in-profit"),
              fetchOptionalKoteMetric("etf-flows"),
            ]);
            return { soprLatest, supplyInProfitPct, etfNetflowUsd };
          },
          { forceRefresh }
        ).catch(() => null)
      : Promise.resolve(null),
    getOrFetchCached("youtube_gerhard_v1", 30 * 60_000, () => fetchVideoFeed("gerhard"), { forceRefresh }).catch(
      () => null
    ),
    getOrFetchCached("youtube_cowen_v1", 30 * 60_000, () => fetchVideoFeed("cowen"), { forceRefresh }).catch(
      () => null
    ),
    getOrFetchCached("binance_ethbtc_1d_v1", 6 * 3600_000, fetchEthBtcHistory, { forceRefresh }).catch(() => null),
  ]);

  const rawRows = cmRes.data;
  const reserveRiskByDate = new Map<string, number>();
  for (const item of reserveRiskRes?.data ?? []) {
    reserveRiskByDate.set(item.date, item.value);
  }
  const qqqByDate = new Map<string, number>(qqqRes?.data.byDate ?? []);
  const spxByDate = new Map<string, number>(spxRes?.data.byDate ?? []);

  const enriched = buildEnrichedSeries(rawRows, {
    reserveRiskByDate,
    qqqByDate,
    spxByDate,
  });

  const latest = enriched[enriched.length - 1];
  const spotPrice = livePriceRes?.spotPrice ?? latest?.price ?? 0;
  const athPrice = enriched.reduce((m, p) => (p.price > m ? p.price : m), spotPrice);
  const drawdownFromAthPct = athPrice > 0 ? ((spotPrice - athPrice) / athPrice) * 100 : 0;

  // Compute live 365-day average daily issuance USD for Puell scenarios
  const last365Iss = enriched
    .slice(-365)
    .map((p) => p.issTotUsd)
    .filter((v): v is number => v !== null && v > 0);
  const avg365DailyIssuanceUsd =
    last365Iss.length > 0 ? last365Iss.reduce((a, b) => a + b, 0) / last365Iss.length : null;

  const puellTables = avg365DailyIssuanceUsd
    ? buildPuellScenarioTables(spotPrice, avg365DailyIssuanceUsd)
    : null;

  const livePuell = puellTables?.livePuell ?? latest?.puell ?? null;
  const puellStatus = livePuell !== null ? classifyPuellStatus(livePuell).status : "Unavailable";

  // Bull Market Support Band status
  let bmsbStatus: DashboardDataPayload["summary"]["bmsbStatus"] = "Unavailable";
  if (latest?.sma20w && latest?.ema21w) {
    const top = Math.max(latest.sma20w, latest.ema21w);
    const bot = Math.min(latest.sma20w, latest.ema21w);
    if (spotPrice > top) bmsbStatus = "Above band";
    else if (spotPrice < bot) bmsbStatus = "Below band";
    else bmsbStatus = "Inside band";
  }

  // Pi Cycle gap
  const piCycleGapPct =
    latest?.sma111 && latest?.sma350x2 && latest.sma350x2 > 0
      ? ((latest.sma111 - latest.sma350x2) / latest.sma350x2) * 100
      : null;

  const goldenCrossActive =
    latest?.sma50 !== null && latest?.sma200 !== null ? latest.sma50 > latest.sma200 : null;

  const powerLawRatio =
    latest?.powerLawFair && latest.powerLawFair > 0 ? spotPrice / latest.powerLawFair : null;

  // Source health registry
  sources.push({
    name: livePriceRes?.source === "kraken" ? "Kraken OHLC" : livePriceRes?.source === "coinbase" ? "Coinbase Exchange" : "Binance Vision",
    status: livePriceRes ? "live" : "degraded",
    asOf: livePriceRes?.fetchedAt ?? null,
    note: "1-min BTC candles & spot price (60s auto-refresh)",
  });
  sources.push({
    name: "CoinMetrics Community",
    status: cmRes.fromCache ? "cached" : "live",
    asOf: latest?.date ?? null,
    note: `${enriched.length.toLocaleString()} daily rows since 2010 (Puell, MVRV-Z, NUPL, Hashrate, Exchange Flows)`,
  });
  sources.push({
    name: "BGeometrics",
    status: reserveRiskRes ? (reserveRiskRes.fromCache ? "cached" : "live") : "degraded",
    asOf: reserveRiskRes?.data[reserveRiskRes.data.length - 1]?.date ?? null,
    note: "Reserve Risk daily history (cached 12h for free quota)",
  });
  sources.push({
    name: "Yahoo Finance & BLS",
    status: qqqRes && spxRes ? "live" : "degraded",
    asOf: qqqRes?.data.byDate[qqqRes.data.byDate.length - 1]?.[0] ?? null,
    note: "QQQ, S&P 500, DXY, US 10Y Yield, US CPI YoY",
  });
  sources.push({
    name: "CoinGecko / Alternative.me / Wikimedia",
    status: cgRes || fngRes ? "live" : "degraded",
    asOf: fngRes?.data.history[fngRes.data.history.length - 1]?.date ?? null,
    note: "BTC Dominance, Fear & Greed Index, Wikipedia Social Risk",
  });
  sources.push({
    name: "YouTube channel feeds",
    status: gerhardVideosRes && cowenVideosRes ? (gerhardVideosRes.fromCache && cowenVideosRes.fromCache ? "cached" : "live") : "degraded",
    asOf: gerhardVideosRes?.data.fetchedAt ?? cowenVideosRes?.data.fetchedAt ?? null,
    note: "Latest uploads from Gerhard (Bitcoin Strategy) & Benjamin Cowen (public RSS, refreshed every 30 min)",
  });
  sources.push({
    name: "Binance ETH/BTC",
    status: ethBtcRes ? (ethBtcRes.fromCache ? "cached" : "live") : "degraded",
    asOf: ethBtcRes ? new Date(ethBtcRes.data[ethBtcRes.data.length - 1].time * 1000).toISOString().slice(0, 10) : null,
    note: "Daily ETH/BTC ratio since 2017 (altcoin strength vs BTC)",
  });
  sources.push({
    name: "FRED & Kote Charts",
    status: process.env.FRED_API_KEY || process.env.KOTE_API_KEY ? "live" : "optional",
    asOf: null,
    note:
      process.env.FRED_API_KEY || process.env.KOTE_API_KEY
        ? "Optional API keys active"
        : "Optional free keys (add FRED_API_KEY / KOTE_API_KEY in .env.local for M2, Fed Funds, SOPR, ETF flows)",
  });

  const macro: MacroSnapshot = {
    spxPrice: spxRes?.data.latest ?? null,
    spxChangePct: spxRes?.data.changePct ?? null,
    qqqPrice: qqqRes?.data.latest ?? null,
    qqqChangePct: qqqRes?.data.changePct ?? null,
    dxyPrice: dxyRes?.data.latest ?? null,
    dxyChangePct: dxyRes?.data.changePct ?? null,
    us10yYield: tnxRes?.data.latest ?? null,
    usCpiYoYPct: cpiRes?.data.yoyPct ?? null,
    usCpiDate: cpiRes?.data.asOf ?? null,
    fedFundsRate: fredRes?.data.fedFundsRate ?? null,
    yieldCurve10y2y: fredRes?.data.yieldCurve10y2y ?? null,
    m2Billions: fredRes?.data.m2Billions ?? null,
    btcDominancePct: cgRes?.data.btcDominancePct ?? null,
    ethDominancePct: cgRes?.data.ethDominancePct ?? null,
    othersDominancePct: cgRes?.data.othersDominancePct ?? null,
    totalMarketCapUsd: cgRes?.data.totalMarketCapUsd ?? null,
    fearGreedValue: fngRes?.data.current ?? null,
    fearGreedLabel: fngRes?.data.label ?? null,
    fearGreedHistory: fngRes?.data.history ?? [],
    wikiDailyViews: wikiRes?.data.latest ?? null,
    wikiViews30dAvg: wikiRes?.data.avg30d ?? null,
    wikiHistory: wikiRes?.data.history ?? [],
    soprLatest: koteRes?.data.soprLatest ?? null,
    supplyInProfitPct: koteRes?.data.supplyInProfitPct ?? null,
    etfNetflowUsd: koteRes?.data.etfNetflowUsd ?? null,
  };

  return {
    generatedAt: new Date().toISOString(),
    latestDate: latest?.date ?? "",
    summary: {
      spotPrice,
      change24hPct: livePriceRes?.change24hPct ?? null,
      athPrice,
      drawdownFromAthPct: Number(drawdownFromAthPct.toFixed(2)),
      puellMultiple: livePuell !== null ? Number(livePuell.toFixed(3)) : null,
      puellStatus,
      puellActualDaily: latest?.puell !== null && latest?.puell !== undefined ? Number(latest.puell.toFixed(3)) : null,
      puellActualDate: latest?.puell !== null && latest?.puell !== undefined ? latest.date : null,
      avg365DailyIssuanceUsd: avg365DailyIssuanceUsd ? Math.round(avg365DailyIssuanceUsd) : null,
      impliedPriceAtPuell1: puellTables ? Math.round(puellTables.impliedPriceAtPuell1) : null,
      impliedPriceAtPuell05: puellTables ? Math.round(puellTables.impliedPriceAtPuell05) : null,
      mvrvZScore: latest?.mvrvZScore !== null && latest?.mvrvZScore !== undefined ? Number(latest.mvrvZScore.toFixed(3)) : null,
      mvrvRatio: latest?.mvrv !== null && latest?.mvrv !== undefined ? Number(latest.mvrv.toFixed(3)) : null,
      nupl: latest?.nupl !== null && latest?.nupl !== undefined ? Number(latest.nupl.toFixed(3)) : null,
      realizedPrice: latest?.realizedPrice ? Math.round(latest.realizedPrice) : null,
      reserveRisk: latest?.reserveRisk ?? null,
      compositeRisk: latest?.compositeRisk !== null && latest?.compositeRisk !== undefined ? Number(latest.compositeRisk.toFixed(3)) : null,
      compositeRiskLabel: classifyCompositeRisk(latest?.compositeRisk ?? null),
      priceRisk: latest?.priceRisk !== null && latest?.priceRisk !== undefined ? Number(latest.priceRisk.toFixed(3)) : null,
      priceRiskLabel: classifyCompositeRisk(latest?.priceRisk ?? null),
      mayerMultiple: latest?.mayerMultiple !== null && latest?.mayerMultiple !== undefined ? Number(latest.mayerMultiple.toFixed(3)) : null,
      shortTermBubbleRisk: latest?.shortTermBubbleRisk !== null && latest?.shortTermBubbleRisk !== undefined ? Number(latest.shortTermBubbleRisk.toFixed(3)) : null,
      bmsbSma20w: latest?.sma20w ? Math.round(latest.sma20w) : null,
      bmsbEma21w: latest?.ema21w ? Math.round(latest.ema21w) : null,
      bmsbStatus,
      sma200w: latest?.sma200w ? Math.round(latest.sma200w) : null,
      piCycleGapPct: piCycleGapPct !== null ? Number(piCycleGapPct.toFixed(1)) : null,
      goldenCrossActive,
      powerLawFair: latest?.powerLawFair ? Math.round(latest.powerLawFair) : null,
      powerLawFloor: latest?.powerLawFloor ? Math.round(latest.powerLawFloor) : null,
      powerLawRatio: powerLawRatio !== null ? Number(powerLawRatio.toFixed(3)) : null,
      hashRibbonState: latest?.hashRibbonState ?? null,
      hashRateEhs: latest?.hashRate ? Number((latest.hashRate / 1_000_000).toFixed(1)) : null,
      exchangeNetflow30dBtc: latest?.netflow30dNtv !== null && latest?.netflow30dNtv !== undefined ? Math.round(latest.netflow30dNtv) : null,
      exchangeSupplyBtc: latest?.supplyExNtv ? Math.round(latest.supplyExNtv) : null,
      btcQqqRatio: latest?.btcQqqRatio ? Number(latest.btcQqqRatio.toFixed(2)) : null,
      btcSpxRatio: latest?.btcSpxRatio ? Number(latest.btcSpxRatio.toFixed(2)) : null,
    },
    puellTable: puellTables?.dynamicTargets ?? [],
    puellCustomLadder: puellTables?.priceLadder ?? [],
    series: enriched,
    halvingCycles: buildHalvingCycles(enriched),
    drawdownProfiles: buildDrawdownProfiles(enriched),
    riskCheckpoints: buildRiskCheckpoints(enriched),
    ethBtc: ethBtcRes?.data ?? [],
    videos: {
      gerhard: gerhardVideosRes?.data ?? null,
      cowen: cowenVideosRes?.data ?? null,
    },
    macro,
    sources,
  };
}
