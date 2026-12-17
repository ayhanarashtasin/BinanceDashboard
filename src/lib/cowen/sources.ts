/**
 * Free, keyless data sources for the Cowen Lab. Every fetch is disk-cached (.cache/) and queued per host,
 * so a cold start makes a few dozen spaced requests once and later loads read from disk.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { getOrFetchCached } from "../cache";
import type { LabCandle, LabSourceStatus, Pt } from "./types";

const UA = "BtcFundamentalTerminal/1.0 (Internal Team Research)";
const HOUR = 3600_000;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const dayTs = (iso: string): number => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 1000;
export const isoDay = (ts: number): string => new Date(ts * 1000).toISOString().slice(0, 10);

async function getText(url: string, timeoutMs = 25000, headers?: Record<string, string>): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": UA, Accept: "application/json, text/csv, */*", ...(headers ?? {}) },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function getJson<T>(url: string, timeoutMs = 25000, headers?: Record<string, string>): Promise<T> {
  return JSON.parse(await getText(url, timeoutMs, headers)) as T;
}

/** One request at a time per host, with a gap, so cold starts never burst a free API. */
function makeQueue(gapMs: number) {
  let tail: Promise<void> = Promise.resolve();
  return function enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const run = tail.then(() => sleep(gapMs)).then(fn);
    tail = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  };
}
const fredQueue = makeQueue(350);
const yahooQueue = makeQueue(200);
const cmQueue = makeQueue(700);
const binanceQueue = makeQueue(120);

// ───────────────────────────── source health ─────────────────────────────
const health = new Map<string, LabSourceStatus>();
function mark(name: string, ok: boolean, note: string) {
  health.set(name, { name, ok, note });
}
export function sourceHealth(): LabSourceStatus[] {
  return Array.from(health.values()).sort((a, b) => a.name.localeCompare(b.name));
}
async function tracked<T>(name: string, okNote: (v: T) => string, run: () => Promise<T>): Promise<T | null> {
  try {
    const v = await run();
    mark(name, true, okNote(v));
    return v;
  } catch (err) {
    mark(name, false, err instanceof Error ? err.message : "failed");
    return null;
  }
}

// ───────────────────────────── Bitview (on-chain, CC BY 4.0) ─────────────────────────────
const BITVIEW_SERIES = [
  "date",
  "balanced_price",
  "terminal_price",
  "transferred_price",
  "cvdd",
  "coindays_destroyed_sum_24h",
  "sth_realized_price",
  "lth_realized_price",
  "true_market_mean",
  "supply_in_profit_share",
  "supply_in_loss_share",
  "rhodl_ratio",
  "reserve_risk",
  "thermo_cap",
  "fees_sum_24h",
  "balance_1k_to_10k_btc_supply",
  "balance_10k_to_100k_btc_supply",
  "balance_over_100k_btc_supply",
] as const;
export type BitviewKey = Exclude<(typeof BITVIEW_SERIES)[number], "date">;
export type BitviewData = Record<BitviewKey, Pt[]>;

async function fetchBitview(): Promise<BitviewData> {
  type Row = { start: number; end: number; data: Array<number | string | null> };
  // Bitview caps the weight of one request at about three full-history daily series, so fetch in threes
  const rows: Row[] = [];
  for (let i = 0; i < BITVIEW_SERIES.length; i += 3) {
    const names = BITVIEW_SERIES.slice(i, i + 3);
    const part = await getJson<Row[]>(`https://bitview.space/api/series/bulk?series=${names.join(",")}&index=day1`, 60000);
    if (!Array.isArray(part) || part.length !== names.length) throw new Error("Unexpected Bitview response");
    rows.push(...part);
    await sleep(300);
  }
  const dates = rows[0];
  const timeOf = (idx: number): number | null => {
    const iso = dates.data[idx - dates.start];
    return typeof iso === "string" ? dayTs(iso) : null;
  };
  const out = {} as BitviewData;
  BITVIEW_SERIES.forEach((name, k) => {
    if (name === "date") return;
    const r = rows[k];
    const pts: Pt[] = [];
    for (let i = 0; i < r.data.length; i++) {
      const v = r.data[i];
      if (typeof v !== "number" || !Number.isFinite(v)) continue;
      const t = timeOf(r.start + i);
      if (t !== null) pts.push([t, v]);
    }
    out[name] = pts;
  });
  return out;
}
export function getBitview(): Promise<BitviewData | null> {
  return tracked(
    "Bitview (on-chain, CC BY 4.0)",
    (v) => `${Object.keys(v).length} series to ${isoDay(v.balanced_price[v.balanced_price.length - 1]?.[0] ?? 0)}`,
    async () => (await getOrFetchCached("lab_bitview_v1", 6 * HOUR, fetchBitview)).data
  );
}

// ───────────────────────────── Yahoo Finance (unofficial, personal use) ─────────────────────────────
async function fetchYahoo(symbol: string, fromIso: string, interval: "1d" | "1mo"): Promise<Pt[]> {
  const p1 = Math.max(0, dayTs(fromIso));
  const p2 = Math.floor(Date.now() / 1000) + 86400;
  const json = await yahooQueue(() =>
    getJson<{
      chart?: { result?: Array<{ timestamp?: number[]; indicators?: { quote?: Array<{ close?: Array<number | null> }> } }> };
    }>(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?period1=${p1}&period2=${p2}&interval=${interval}`,
      20000,
      { "User-Agent": "Mozilla/5.0" }
    )
  );
  const r = json.chart?.result?.[0];
  const ts = r?.timestamp ?? [];
  const closes = r?.indicators?.quote?.[0]?.close ?? [];
  const out: Pt[] = [];
  for (let i = 0; i < ts.length; i++) {
    const c = closes[i];
    if (typeof c !== "number" || !Number.isFinite(c) || c <= 0) continue;
    const t = Math.floor(ts[i] / 86400) * 86400;
    if (out.length && out[out.length - 1][0] === t) out[out.length - 1][1] = c;
    else out.push([t, c]);
  }
  if (out.length === 0) throw new Error(`No Yahoo data for ${symbol}`);
  return out;
}
export const YAHOO_SYMBOLS = {
  spx: "^GSPC",
  ndx: "^IXIC",
  dow: "^DJI",
  rut: "^RUT",
  hsi: "^HSI",
  kospi: "^KS11",
  gold: "GC=F",
  silver: "SI=F",
  palladium: "PA=F",
  wti: "CL=F",
  brent: "BZ=F",
  xle: "XLE",
  mstr: "MSTR",
  coin: "COIN",
  dxy: "DX-Y.NYB",
  rsp: "RSP",
  spy: "SPY",
} as const;
export type YahooKey = keyof typeof YAHOO_SYMBOLS;
export type YahooData = Partial<Record<YahooKey, Pt[]>>;

export async function getYahooAll(): Promise<YahooData> {
  const keys = Object.keys(YAHOO_SYMBOLS) as YahooKey[];
  const out: YahooData = {};
  let ok = 0;
  await Promise.all(
    keys.map(async (k) => {
      try {
        const res = await getOrFetchCached(`lab_yahoo_${k}_v1`, 6 * HOUR, () => fetchYahoo(YAHOO_SYMBOLS[k], "2010-01-01", "1d"));
        out[k] = res.data;
        ok++;
      } catch {
        /* one symbol failing must not sink the rest */
      }
    })
  );
  mark("Yahoo Finance (unofficial)", ok > 0, `${ok}/${keys.length} symbols, daily since 2010`);
  return out;
}
export function getSpxMonthly(): Promise<Pt[] | null> {
  return tracked(
    "Yahoo S&P 500 monthly",
    (v) => `${v.length} months`,
    async () => (await getOrFetchCached("lab_yahoo_spx_monthly_v1", 24 * HOUR, () => fetchYahoo("^GSPC", "1970-01-01", "1mo"))).data
  );
}

// ───────────────────────────── FRED ─────────────────────────────
async function fetchFred(id: string, fromIso: string): Promise<Pt[]> {
  const key = process.env.FRED_API_KEY;
  if (key) {
    const json = await fredQueue(() =>
      getJson<{ observations?: Array<{ date: string; value: string }> }>(
        `https://api.stlouisfed.org/fred/series/observations?series_id=${id}&api_key=${key}&file_type=json&observation_start=${fromIso}`
      )
    );
    const out: Pt[] = [];
    for (const o of json.observations ?? []) {
      const v = Number(o.value);
      if (Number.isFinite(v)) out.push([dayTs(o.date), v]);
    }
    if (out.length === 0) throw new Error(`Empty FRED series ${id}`);
    return out;
  }
  const csv = await fredQueue(() => getText(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${fromIso}`));
  const out: Pt[] = [];
  const lines = csv.split(/\r?\n/);
  for (let i = 1; i < lines.length; i++) {
    const [d, raw] = lines[i].split(",");
    if (!d || raw === undefined || raw === "." || raw === "") continue;
    const v = Number(raw);
    const t = dayTs(d);
    if (Number.isFinite(v) && Number.isFinite(t)) out.push([t, v]);
  }
  if (out.length === 0) throw new Error(`Empty FRED series ${id}`);
  return out;
}
export const FRED_SERIES = {
  FEDFUNDS: "1990-01-01",
  DFEDTARU: "2008-12-01",
  WALCL: "2008-01-01",
  WTREGEN: "2008-01-01",
  RRPONTSYD: "2013-01-01",
  CPIAUCSL: "1989-01-01",
  CPILFESL: "1989-01-01",
  PCEPI: "1989-01-01",
  PPIFIS: "2009-01-01",
  UNRATE: "1990-01-01",
  SAHMREALTIME: "1990-01-01",
  PAYEMS: "1999-01-01",
  JTSJOL: "2000-12-01",
  JTSHIL: "2000-12-01",
  ICSA: "2000-01-01",
  T10Y2Y: "1990-01-01",
  T10Y3M: "1990-01-01",
  DGS2: "2000-01-01",
  DGS10: "2000-01-01",
  DGS30: "2000-01-01",
  M2SL: "1989-01-01",
  BAA10Y: "2000-01-01",
  NFCI: "2000-01-01",
  USEPUINDXM: "2000-01-01",
  RECPROUSM156N: "1990-01-01",
  GDPC1: "1999-01-01",
  CUUR0000SA0R: "1990-01-01",
  CFNAIMA3: "2000-01-01",
  IRSTCI01JPM156N: "2000-01-01",
} as const;
export type FredKey = keyof typeof FRED_SERIES;
export type FredData = Partial<Record<FredKey, Pt[]>>;

export async function getFredAll(): Promise<FredData> {
  const ids = Object.keys(FRED_SERIES) as FredKey[];
  const out: FredData = {};
  let ok = 0;
  await Promise.all(
    ids.map(async (id) => {
      try {
        const res = await getOrFetchCached(`lab_fred_${id}_v1`, 24 * HOUR, () => fetchFred(id, FRED_SERIES[id]));
        out[id] = res.data;
        ok++;
      } catch {
        /* skip a failed series */
      }
    })
  );
  mark(
    process.env.FRED_API_KEY ? "FRED API (keyed)" : "FRED CSV (keyless; add FRED_API_KEY for the official API)",
    ok > 0,
    `${ok}/${ids.length} series, cached 24h`
  );
  return out;
}

// ───────────────────────────── DefiLlama stablecoins ─────────────────────────────
export interface StableData {
  total: Pt[];
  usdt: Pt[];
  usdc: Pt[];
}
async function fetchStableSeries(query: string): Promise<Pt[]> {
  const rows = await getJson<Array<{ date: string; totalCirculatingUSD?: { peggedUSD?: number } }>>(
    `https://stablecoins.llama.fi/stablecoincharts/all${query}`,
    30000
  );
  const out: Pt[] = [];
  for (const r of rows) {
    const v = r.totalCirculatingUSD?.peggedUSD;
    const t = Math.floor(Number(r.date) / 86400) * 86400;
    if (typeof v === "number" && v > 0 && Number.isFinite(t)) out.push([t, v]);
  }
  if (out.length === 0) throw new Error("Empty DefiLlama stablecoin series");
  return out;
}
export function getStablecoins(): Promise<StableData | null> {
  return tracked(
    "DefiLlama stablecoins",
    (v) => `total, USDT, USDC since ${isoDay(v.total[0][0])}`,
    async () =>
      (
        await getOrFetchCached("lab_defillama_stables_v1", 6 * HOUR, async () => {
          const total = await fetchStableSeries("");
          const usdt = await fetchStableSeries("?stablecoin=1");
          const usdc = await fetchStableSeries("?stablecoin=2");
          return { total, usdt, usdc };
        })
      ).data
  );
}

// ───────────────────────────── Bitstamp daily OHLCV (one exchange since 2011) ─────────────────────────────
async function fetchBitstampDaily(): Promise<LabCandle[]> {
  const out: LabCandle[] = [];
  let start = dayTs("2011-08-18");
  const now = Math.floor(Date.now() / 1000);
  for (let page = 0; page < 12 && start < now; page++) {
    const json = await getJson<{
      data?: { ohlc?: Array<{ timestamp: string; open: string; high: string; low: string; close: string; volume: string }> };
    }>(`https://www.bitstamp.net/api/v2/ohlc/btcusd/?step=86400&limit=1000&start=${start}`, 30000);
    const rows = json.data?.ohlc ?? [];
    if (rows.length === 0) break;
    for (const r of rows) {
      const t = Number(r.timestamp);
      const close = Number(r.close);
      if (!Number.isFinite(t) || !(close > 0)) continue;
      if (out.length && t <= out[out.length - 1].time) continue;
      out.push({ time: t, open: Number(r.open), high: Number(r.high), low: Number(r.low), close, volume: Number(r.volume) });
    }
    const last = Number(rows[rows.length - 1].timestamp);
    if (rows.length < 1000 || last + 86400 <= start) break;
    start = last + 86400;
    await sleep(250);
  }
  if (out.length < 1000) throw new Error("Bitstamp OHLC history incomplete");
  return out;
}
export function getBitstampDaily(): Promise<LabCandle[] | null> {
  return tracked(
    "Bitstamp BTC/USD daily OHLCV",
    (v) => `${v.length} days since ${isoDay(v[0].time)}`,
    async () => (await getOrFetchCached("lab_bitstamp_daily_v1", 12 * HOUR, fetchBitstampDaily)).data
  );
}

// ───────────────────────────── Alternative.me Fear & Greed (full history) ─────────────────────────────
export function getFearGreedAll(): Promise<Pt[] | null> {
  return tracked(
    "Alternative.me Fear & Greed",
    (v) => `${v.length} days since ${isoDay(v[0][0])}`,
    async () =>
      (
        await getOrFetchCached("lab_fng_all_v1", HOUR, async () => {
          const json = await getJson<{ data?: Array<{ value: string; timestamp: string }> }>(
            "https://api.alternative.me/fng/?limit=0&format=json"
          );
          const out: Pt[] = (json.data ?? [])
            .map((d): Pt => [Math.floor(Number(d.timestamp) / 86400) * 86400, Number(d.value)])
            .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))
            .sort((a, b) => a[0] - b[0]);
          if (out.length === 0) throw new Error("Empty Fear & Greed history");
          return out;
        })
      ).data
  );
}

// ───────────────────────────── Binance weekly pairs + futures positioning ─────────────────────────────
export const BINANCE_WEEKLY = ["ETHUSDT", "SOLBTC", "XRPBTC", "ADABTC", "LINKBTC", "LTCBTC", "BNBBTC", "DOGEBTC", "AVAXBTC"] as const;
export type BinanceWeeklyKey = (typeof BINANCE_WEEKLY)[number];

async function fetchBinanceWeekly(symbol: string): Promise<Pt[]> {
  const rows = await binanceQueue(() =>
    getJson<Array<[number, string, string, string, string]>>(
      `https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=1w&limit=1000`
    )
  );
  // Binance weeks open Monday 00:00 UTC; stamp each bar with its Sunday so it lines up with our weekly closes
  const out: Pt[] = rows.map((r): Pt => [Math.floor(r[0] / 1000) + 6 * 86400, Number(r[4])]).filter((p) => p[1] > 0);
  if (out.length === 0) throw new Error(`No Binance data for ${symbol}`);
  return out;
}
export async function getBinanceWeeklyAll(): Promise<Partial<Record<BinanceWeeklyKey, Pt[]>>> {
  const out: Partial<Record<BinanceWeeklyKey, Pt[]>> = {};
  let ok = 0;
  await Promise.all(
    BINANCE_WEEKLY.map(async (s) => {
      try {
        out[s] = (await getOrFetchCached(`lab_binance_w_${s}_v1`, 6 * HOUR, () => fetchBinanceWeekly(s))).data;
        ok++;
      } catch {
        /* skip */
      }
    })
  );
  mark("Binance weekly pairs", ok > 0, `${ok}/${BINANCE_WEEKLY.length} pairs`);
  return out;
}

export interface LongShortData {
  source: string;
  rows: Array<{ time: number; longPct: number }>;
}

function normalizeLongShort(rows: Array<{ time: number; longPct: number }>): Array<{ time: number; longPct: number }> {
  const byDay = new Map<number, number>();
  for (const r of rows) {
    if (Number.isFinite(r.time) && Number.isFinite(r.longPct) && r.longPct > 0 && r.longPct < 100) {
      byDay.set(Math.floor(r.time / 86400) * 86400, r.longPct);
    }
  }
  return Array.from(byDay.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([time, longPct]) => ({ time, longPct }));
}

async function fetchLongShortFromBinance(): Promise<LongShortData> {
  const rows = await getJson<Array<{ longAccount: string; timestamp: number }>>(
    "https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol=BTCUSDT&period=1d&limit=30",
    10000
  );
  const out = normalizeLongShort(rows.map((r) => ({ time: Math.floor(r.timestamp / 1000), longPct: Number(r.longAccount) * 100 })));
  if (out.length < 2) throw new Error("Empty Binance long/short ratio");
  return { source: "Binance futures", rows: out };
}

async function fetchLongShortFromOkx(): Promise<LongShortData> {
  const json = await getJson<{ code?: string; data?: Array<[string, string]> }>(
    "https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio?ccy=BTC&period=1D",
    12000
  );
  const out = normalizeLongShort(
    (json.data ?? []).map(([tsMs, ratioStr]) => {
      const ratio = Number(ratioStr);
      return { time: Math.floor(Number(tsMs) / 1000), longPct: ratio > 0 ? (ratio / (1 + ratio)) * 100 : NaN };
    })
  );
  if (out.length < 2) throw new Error("Empty OKX long/short ratio");
  return { source: "OKX futures", rows: out };
}

async function fetchLongShortFromGate(): Promise<LongShortData> {
  const rows = await getJson<Array<{ time: number; lsr_account?: number }>>(
    "https://api.gateio.ws/api/v4/futures/usdt/contract_stats?contract=BTC_USDT&interval=1d&limit=30",
    12000
  );
  const out = normalizeLongShort(
    rows.map((r) => {
      const ratio = Number(r.lsr_account);
      return { time: Number(r.time), longPct: ratio > 0 ? (ratio / (1 + ratio)) * 100 : NaN };
    })
  );
  if (out.length < 2) throw new Error("Empty Gate.io long/short ratio");
  return { source: "Gate.io futures", rows: out };
}

export function getLongShort(): Promise<LongShortData | null> {
  return tracked(
    "Futures long/short accounts",
    (v) => `${v.rows.length} days via ${v.source}`,
    async () =>
      (
        await getOrFetchCached("lab_longshort_v2", HOUR, async () => {
          const errs: string[] = [];
          for (const attempt of [fetchLongShortFromBinance, fetchLongShortFromOkx, fetchLongShortFromGate]) {
            try {
              return await attempt();
            } catch (err) {
              errs.push(err instanceof Error ? err.message : "failed");
            }
          }
          throw new Error(errs.join(" | "));
        })
      ).data
  );
}

// ───────────────────────────── CoinGecko top coins (breadth snapshot) ─────────────────────────────
export interface GeckoCoin {
  id: string;
  symbol: string;
  name: string;
  market_cap: number;
  ch24: number | null;
  ch7d: number | null;
  ch30d: number | null;
}
export function getGeckoMarkets(): Promise<GeckoCoin[] | null> {
  return tracked(
    "CoinGecko top 250 coins",
    (v) => `${v.length} coins`,
    async () =>
      (
        await getOrFetchCached("lab_coingecko_markets_v1", HOUR, async () => {
          const rows = await getJson<
            Array<{
              id: string;
              symbol: string;
              name: string;
              market_cap: number | null;
              price_change_percentage_24h_in_currency?: number | null;
              price_change_percentage_7d_in_currency?: number | null;
              price_change_percentage_30d_in_currency?: number | null;
            }>
          >(
            "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1&price_change_percentage=24h,7d,30d"
          );
          const out: GeckoCoin[] = rows
            .filter((r) => typeof r.market_cap === "number" && (r.market_cap as number) > 0)
            .map((r) => ({
              id: r.id,
              symbol: r.symbol,
              name: r.name,
              market_cap: r.market_cap as number,
              ch24: r.price_change_percentage_24h_in_currency ?? null,
              ch7d: r.price_change_percentage_7d_in_currency ?? null,
              ch30d: r.price_change_percentage_30d_in_currency ?? null,
            }));
          if (out.length === 0) throw new Error("Empty CoinGecko markets");
          return out;
        })
      ).data
  );
}

export interface TreasuryRow {
  name: string;
  symbol: string;
  country: string;
  btc: number;
  usd: number;
  pctSupply: number;
}
export function getTreasuries(): Promise<{ totalBtc: number; rows: TreasuryRow[] } | null> {
  return tracked(
    "CoinGecko public-company treasuries",
    (v) => `${v.rows.length} companies`,
    async () =>
      (
        await getOrFetchCached("lab_coingecko_treasury_v1", 24 * HOUR, async () => {
          const json = await getJson<{
            total_holdings?: number;
            companies?: Array<{
              name: string;
              symbol: string;
              country: string;
              total_holdings: number;
              total_current_value_usd: number;
              percentage_of_total_supply: number;
            }>;
          }>("https://api.coingecko.com/api/v3/companies/public_treasury/bitcoin");
          const rows = (json.companies ?? []).slice(0, 12).map((c) => ({
            name: c.name,
            symbol: c.symbol,
            country: c.country,
            btc: c.total_holdings,
            usd: c.total_current_value_usd,
            pctSupply: c.percentage_of_total_supply,
          }));
          if (rows.length === 0) throw new Error("Empty treasury list");
          return { totalBtc: json.total_holdings ?? 0, rows };
        })
      ).data
  );
}

// ───────────────────────────── Apple App Store: Finance top-free ranks ─────────────────────────────
export function getAppRanks(): Promise<Array<{ app: string; rank: number }> | null> {
  return tracked(
    "Apple App Store Finance ranks",
    (v) => v.map((r) => `${r.app} #${r.rank}`).join(", ") || "no crypto apps in the top 200",
    async () =>
      (
        await getOrFetchCached("lab_apple_finance_rank_v1", 6 * HOUR, async () => {
          const json = await getJson<{ feed?: { entry?: Array<{ "im:name"?: { label?: string } }> } }>(
            "https://itunes.apple.com/us/rss/topfreeapplications/limit=200/genre=6015/json"
          );
          const entries = json.feed?.entry ?? [];
          if (entries.length === 0) throw new Error("Empty App Store feed");
          const want = ["Coinbase", "Binance", "Kraken", "Crypto.com", "Robinhood", "Gemini", "Phantom"];
          const out: Array<{ app: string; rank: number }> = [];
          entries.forEach((e, i) => {
            const label = e["im:name"]?.label ?? "";
            const hit = want.find((w) => label.toLowerCase().startsWith(w.toLowerCase()));
            if (hit && !out.some((o) => o.app === hit)) out.push({ app: hit, rank: i + 1 });
          });
          return out;
        })
      ).data
  );
}

// ───────────────────────────── Wikipedia pageviews (the only long free social series) ─────────────────────────────
export function getWikiViewsAll(): Promise<Pt[] | null> {
  return tracked(
    "Wikipedia pageviews (Bitcoin article)",
    (v) => `${v.length} days since ${isoDay(v[0][0])}`,
    async () =>
      (
        await getOrFetchCached("lab_wiki_views_all_v1", 12 * HOUR, async () => {
          const end = new Date().toISOString().slice(0, 10).replace(/-/g, "");
          const json = await getJson<{ items?: Array<{ timestamp: string; views: number }> }>(
            `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/Bitcoin/daily/20150701/${end}`,
            30000
          );
          const out: Pt[] = (json.items ?? []).map((it): Pt => {
            const s = it.timestamp;
            return [dayTs(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`), it.views];
          });
          if (out.length === 0) throw new Error("Empty Wikipedia pageviews");
          return out;
        })
      ).data
  );
}

// ───────────────────────────── CoinMetrics: tracked market caps (dominance, TOTAL, breadth) ─────────────────────────────
/**
 * Non-stablecoin, non-wrapped assets whose estimated market cap CoinMetrics Community serves for free.
 * Today's largest ~85 plus ~80 coins that were large in 2019-2023, so past dominance is not flattered by survivorship.
 * Stablecoins come from DefiLlama instead; wrapped and staked duplicates are left out.
 */
const TRACKED_ALTS = [
  "eth", "bnb", "xrp", "sol", "trx", "hype", "zec", "leo", "doge", "xmr", "link", "ada", "xlm", "bch", "ltc", "near", "cc",
  "avax", "uni", "sui", "gram", "hbar", "shib", "cro", "tao_bittensor", "okb", "qnt", "pepe", "aave", "ena", "jst",
  "pieverse", "rain", "htx", "vvv", "aster", "ondo", "morpho", "dot", "algo", "icp", "pump", "etc", "gt", "wld", "arb",
  "mnt", "pol", "jup", "kas", "rndr", "lit_lighter", "render", "nexo", "atom", "bianrensheng", "inj", "xdc", "cake",
  "zro", "bttc", "flr", "strk", "stx", "ethfi", "dash", "drv", "fil", "vet", "apepe", "pyth", "adi", "apt", "ray", "bsv",
  "sun", "trump", "tia", "spx", "grass", "beamx", "stable", "cap", "crv",
  "eos", "xtz", "neo", "luna", "ftt", "ht", "theta", "matic", "mkr", "sand", "mana", "axs", "ape", "ftm", "egld", "flow",
  "miota", "xem", "waves", "zil", "omg", "comp", "snx", "sushi", "yfi", "grt", "cel", "klay", "chz", "enj", "bat", "dcr",
  "qtum", "ont", "zrx", "icx", "rvn", "ksm", "hnt", "ar", "rune", "kcs", "gala", "lrc", "celo", "kava", "xec", "mina",
  "imx", "op", "ldo", "lend", "rep", "btg", "nano", "dgb", "sc", "lsk", "bts", "steem", "iost", "ren", "srm", "tfuel",
  "twt", "bnt", "ankr", "1inch", "dydx", "ens", "gmx", "blur", "sei", "jto", "wif", "bonk", "floki", "fet", "ocean",
  "rpl", "fxs", "cvx", "pendle",
];

export interface CapDay {
  time: number;
  btc: number;
  eth: number;
  /** all tracked non-stable coins other than BTC and ETH */
  alts: number;
  /** tracked coins up / down on the day */
  adv: number;
  dec: number;
  n: number;
}
interface CapStore {
  version: 3;
  updatedAt: number;
  days: Record<string, [number, number, number, number, number, number]>;
}
const CAP_FILE = path.join(process.cwd(), ".cache", "lab_cm_tracked_caps_v3.json");
let capMemory: CapStore | null = null;
let capInflight: Promise<CapStore> | null = null;

async function fetchCapRows(startIso: string): Promise<Map<string, Map<string, number>>> {
  const assets = ["btc", ...TRACKED_ALTS].join(",");
  let url: string | undefined =
    `https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=${assets}&metrics=CapMrktEstUSD&start_time=${startIso}&page_size=10000&paging_from=start`;
  const byAsset = new Map<string, Map<string, number>>();
  for (let page = 0; url && page < 60; page++) {
    const current: string = url;
    const json: { data?: Array<{ asset: string; time: string; CapMrktEstUSD?: string }>; next_page_url?: string } =
      await cmQueue(() => getJson(current, 60000));
    for (const r of json.data ?? []) {
      const v = Number(r.CapMrktEstUSD);
      if (!Number.isFinite(v) || v <= 0) continue;
      let m = byAsset.get(r.asset);
      if (!m) {
        m = new Map();
        byAsset.set(r.asset, m);
      }
      m.set(r.time.slice(0, 10), v);
    }
    url = json.next_page_url;
  }
  return byAsset;
}

function aggregateCaps(byAsset: Map<string, Map<string, number>>, fromIso: string): CapStore["days"] {
  const dates = new Set<string>();
  for (const m of byAsset.values()) for (const d of m.keys()) if (d >= fromIso) dates.add(d);
  const out: CapStore["days"] = {};
  const prevDay = (iso: string) => isoDay(dayTs(iso) - 86400);
  for (const d of Array.from(dates).sort()) {
    const btc = byAsset.get("btc")?.get(d);
    if (!btc) continue;
    const y = prevDay(d);
    let eth = 0;
    let alts = 0;
    let adv = 0;
    let dec = 0;
    let n = 0;
    for (const [asset, m] of byAsset) {
      if (asset === "btc") continue;
      const v = m.get(d);
      if (!v) continue;
      n++;
      if (asset === "eth") eth = v;
      else alts += v;
      const prev = m.get(y);
      if (prev) {
        if (v > prev) adv++;
        else if (v < prev) dec++;
      }
    }
    out[d] = [Math.round(btc), Math.round(eth), Math.round(alts), adv, dec, n];
  }
  return out;
}

async function loadCapStore(): Promise<CapStore | null> {
  if (capMemory) return capMemory;
  try {
    const parsed = JSON.parse(await fs.readFile(CAP_FILE, "utf8")) as CapStore;
    if (parsed.version === 3 && parsed.days) {
      capMemory = parsed;
      return parsed;
    }
  } catch {
    /* no store yet */
  }
  return null;
}

async function refreshCapStore(existing: CapStore | null): Promise<CapStore> {
  const known = existing ? Object.keys(existing.days).sort() : [];
  const lastKnown = known.length ? known[known.length - 1] : null;
  // Backfill once from mid-2019 (when the estimated-cap series begins); afterwards only the recent days
  const startIso = lastKnown ? isoDay(dayTs(lastKnown) - 4 * 86400) : "2019-06-22";
  const rows = await fetchCapRows(startIso);
  const fresh = aggregateCaps(rows, lastKnown ? isoDay(dayTs(lastKnown) - 2 * 86400) : startIso);
  const store: CapStore = { version: 3, updatedAt: Date.now(), days: { ...(existing?.days ?? {}), ...fresh } };
  if (Object.keys(store.days).length < 10) throw new Error("CoinMetrics tracked caps came back empty");
  capMemory = store;
  try {
    await fs.mkdir(path.dirname(CAP_FILE), { recursive: true });
    const tmp = `${CAP_FILE}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(store), "utf8");
    await fs.rename(tmp, CAP_FILE);
  } catch {
    /* memory copy still serves */
  }
  return store;
}

export function getTrackedCaps(): Promise<CapDay[] | null> {
  return tracked(
    "CoinMetrics tracked market caps",
    (v) => `BTC + ${TRACKED_ALTS.length} majors, ${v.length} days since ${isoDay(v[0].time)}`,
    async () => {
      let store = await loadCapStore();
      if (!store || Date.now() - store.updatedAt > 6 * HOUR) {
        if (!capInflight) {
          capInflight = refreshCapStore(store).finally(() => {
            capInflight = null;
          });
        }
        try {
          store = await capInflight;
        } catch (err) {
          if (!store) throw err;
        }
      }
      return Object.keys(store.days)
        .sort()
        .map((d) => {
          const [btc, eth, alts, adv, dec, n] = store!.days[d];
          return { time: dayTs(d), btc, eth, alts, adv, dec, n };
        });
    }
  );
}

// ───────────────────────────── Daily snapshot log (data that cannot be backfilled) ─────────────────────────────
export interface SnapshotRow {
  date: string;
  cgBtcDom?: number | null;
  cgEthDom?: number | null;
  cgTotalCapUsd?: number | null;
  top100Adv?: number | null;
  top100Dec?: number | null;
  coinbaseRank?: number | null;
  longPct?: number | null;
  fng?: number | null;
}
const SNAPSHOT_FILE = path.join(process.cwd(), "data", "lab-snapshots.json");

export async function readSnapshots(): Promise<SnapshotRow[]> {
  try {
    const rows = JSON.parse(await fs.readFile(SNAPSHOT_FILE, "utf8")) as SnapshotRow[];
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

/** Keeps one row per UTC day; later calls on the same day overwrite that day's row. */
export async function logSnapshot(row: SnapshotRow): Promise<SnapshotRow[]> {
  const rows = (await readSnapshots()).filter((r) => r.date !== row.date);
  rows.push(row);
  rows.sort((a, b) => a.date.localeCompare(b.date));
  try {
    await fs.mkdir(path.dirname(SNAPSHOT_FILE), { recursive: true });
    const tmp = `${SNAPSHOT_FILE}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(rows, null, 1), "utf8");
    await fs.rename(tmp, SNAPSHOT_FILE);
  } catch {
    /* logging is best-effort */
  }
  return rows;
}
