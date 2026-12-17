export type KlineInterval = "1m" | "5m" | "15m" | "1h" | "4h" | "1d";

export interface Candle {
  /** Unix timestamp in seconds (UTC) */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface LivePricePayload {
  symbol: string;
  interval: KlineInterval;
  source: "binance-vision" | "kraken" | "coinbase";
  spotPrice: number;
  change24hPct: number | null;
  high24h: number | null;
  low24h: number | null;
  volume24hBtc: number | null;
  fetchedAt: string;
  candles: Candle[];
}

export interface RawDailyOnChain {
  date: string; // YYYY-MM-DD
  time: number; // Unix seconds UTC 00:00
  price: number | null;
  marketCap: number | null;
  mvrv: number | null;
  issTotUsd: number | null;
  issTotNtv: number | null;
  hashRate: number | null;
  flowInExNtv: number | null;
  flowOutExNtv: number | null;
  supplyExNtv: number | null;
  supplyCur: number | null;
  activeAddresses: number | null;
}

export interface ReserveRiskPoint {
  date: string;
  time: number;
  value: number;
}

export type HashRibbonState = "capitulation" | "recovery" | "buy" | "healthy";

export interface EnrichedDailyPoint {
  date: string;
  time: number;
  price: number;
  marketCap: number | null;
  mvrv: number | null;
  realizedCap: number | null;
  realizedPrice: number | null;
  mvrvZScore: number | null;
  nupl: number | null;
  issTotUsd: number | null;
  issTotNtv: number | null;
  puell: number | null;
  hashRate: number | null;
  hashRate30: number | null;
  hashRate60: number | null;
  hashRibbonState: HashRibbonState | null;
  hashRibbonBuy: boolean;
  flowInExNtv: number | null;
  flowOutExNtv: number | null;
  netflowExNtv: number | null;
  netflow30dNtv: number | null;
  supplyExNtv: number | null;
  activeAddresses: number | null;
  // Moving averages & cycle bands (Benjamin Cowen / ITC)
  sma50: number | null;
  sma111: number | null;
  sma200: number | null;
  sma350x2: number | null;
  sma20w: number | null;
  ema21w: number | null;
  sma200w: number | null;
  sma200wMonthlyRoc: number | null;
  mayerMultiple: number | null;
  shortTermBubbleRisk: number | null;
  logRegFair: number | null;
  logRegFloor: number | null;
  logRegUpper: number | null;
  logRegBubble: number | null;
  // Bitcoin Power Law (full-history fit, display only)
  powerLawFair: number | null;
  powerLawFloor: number | null;
  powerLawTop: number | null;
  // Risk & Drawdown (both causal — no look-ahead)
  compositeRisk: number | null; // 0.00 - 1.00 on-chain/valuation composite
  priceRisk: number | null; // 0.00 - 1.00 Cowen-style price risk (50W SMA extension, time-weighted)
  drawdownFromAthPct: number;
  // Merged external series
  reserveRisk: number | null;
  btcQqqRatio: number | null;
  btcSpxRatio: number | null;
}

export interface PuellScenarioRow {
  btcPrice: number;
  estimatedPuell: number;
  status: string;
  zone: "neutral" | "near" | "threshold" | "green" | "bottom" | "capitulation";
  distancePct: number;
  isThreshold: boolean;
  isCurrentBand: boolean;
}

export interface CycleSeriesPoint {
  daysSinceHalving: number;
  roiMultiple: number;
  drawdownFromPeakPct: number;
}

export interface HalvingCycleTrack {
  id: string;
  label: string;
  halvingDate: string;
  halvingPrice: number;
  peakMultiple: number;
  maxDrawdownPct: number;
  points: CycleSeriesPoint[];
}

export interface DrawdownProfile {
  id: string;
  label: string;
  peakDate: string;
  peakPrice: number;
  maxDrawdownPct: number;
  daysPeakToBottom: number;
  daysToRecover: number | null; // days until price reclaimed the old peak (null = not within window)
  latestDay: number;
  latestDrawdownPct: number;
  isCurrent: boolean;
  points: Array<{ day: number; drawdownPct: number }>;
}

export interface RiskCheckpoint {
  label: string;
  kind: "top" | "bottom";
  date: string;
  price: number;
  priceRisk: number | null;
  compositeRisk: number | null;
}

export interface VideoItem {
  videoId: string;
  title: string;
  published: string; // ISO timestamp
  url: string;
  thumbnail: string;
  isBtc: boolean;
}

export interface VideoFeed {
  channelId: string;
  channelName: string;
  channelUrl: string;
  fetchedAt: string;
  videos: VideoItem[];
}

export interface MacroSnapshot {
  spxPrice: number | null;
  spxChangePct: number | null;
  qqqPrice: number | null;
  qqqChangePct: number | null;
  dxyPrice: number | null;
  dxyChangePct: number | null;
  us10yYield: number | null;
  usCpiYoYPct: number | null;
  usCpiDate: string | null;
  fedFundsRate: number | null;
  yieldCurve10y2y: number | null;
  m2Billions: number | null;
  btcDominancePct: number | null;
  ethDominancePct: number | null;
  othersDominancePct: number | null;
  totalMarketCapUsd: number | null;
  fearGreedValue: number | null;
  fearGreedLabel: string | null;
  fearGreedHistory: Array<{ time: number; date: string; value: number; label: string }>;
  wikiDailyViews: number | null;
  wikiViews30dAvg: number | null;
  wikiHistory: Array<{ time: number; date: string; views: number }>;
  soprLatest: number | null;
  supplyInProfitPct: number | null;
  etfNetflowUsd: number | null;
}

export interface SourceHealth {
  name: string;
  status: "live" | "cached" | "optional" | "degraded";
  asOf: string | null;
  note: string;
}

export interface DashboardDataPayload {
  generatedAt: string;
  latestDate: string;
  summary: {
    spotPrice: number;
    change24hPct: number | null;
    athPrice: number;
    drawdownFromAthPct: number;
    puellMultiple: number | null; // live ESTIMATE: spot × 450 BTC/day ÷ 365d avg issuance
    puellStatus: string;
    puellActualDaily: number | null; // actual daily issuance ÷ 365d MA (last closed day)
    puellActualDate: string | null;
    avg365DailyIssuanceUsd: number | null;
    impliedPriceAtPuell1: number | null;
    impliedPriceAtPuell05: number | null;
    mvrvZScore: number | null;
    mvrvRatio: number | null;
    nupl: number | null;
    realizedPrice: number | null;
    reserveRisk: number | null;
    compositeRisk: number | null;
    compositeRiskLabel: string;
    priceRisk: number | null;
    priceRiskLabel: string;
    mayerMultiple: number | null;
    shortTermBubbleRisk: number | null;
    bmsbSma20w: number | null;
    bmsbEma21w: number | null;
    bmsbStatus: "Above band" | "Inside band" | "Below band" | "Unavailable";
    sma200w: number | null;
    piCycleGapPct: number | null;
    goldenCrossActive: boolean | null;
    powerLawFair: number | null;
    powerLawFloor: number | null;
    powerLawRatio: number | null;
    hashRibbonState: HashRibbonState | null;
    hashRateEhs: number | null;
    exchangeNetflow30dBtc: number | null;
    exchangeSupplyBtc: number | null;
    btcQqqRatio: number | null;
    btcSpxRatio: number | null;
  };
  puellTable: PuellScenarioRow[];
  puellCustomLadder: PuellScenarioRow[];
  series: EnrichedDailyPoint[];
  halvingCycles: HalvingCycleTrack[];
  drawdownProfiles: DrawdownProfile[];
  riskCheckpoints: RiskCheckpoint[];
  ethBtc: Array<{ time: number; value: number }>;
  videos: {
    gerhard: VideoFeed | null;
    cowen: VideoFeed | null;
  };
  macro: MacroSnapshot;
  sources: SourceHealth[];
}

export interface MaBacktestResult {
  maType: "SMA" | "EMA";
  period: number; // slow MA length
  fastPeriod: number; // 1 = raw daily close (single-MA mode)
  currentFastPrice: number;
  totalReturnPct: number;
  buyHoldReturnPct: number;
  alphaPct: number;
  cagrPct: number;
  maxDrawdownPct: number;
  buyHoldMaxDrawdownPct: number;
  trades: number;
  winRatePct: number;
  timeInMarketPct: number;
  currentSignal: "Long BTC" | "Cash";
  currentMaPrice: number;
  equityCurve: Array<{ time: number; strategy: number; buyHold: number }>;
}

export interface DcaSimulationResult {
  totalInvestedUsd: number;
  standardFinalUsd: number;
  standardBtc: number;
  standardRoiPct: number;
  riskWeightedInvestedUsd: number;
  riskWeightedFinalUsd: number;
  riskWeightedBtc: number;
  riskWeightedRoiPct: number;
  riskWeightedSoldUsd: number;
  maxRiskInWindow: number | null;
  equityCurve: Array<{
    time: number;
    invested: number;
    standardValue: number;
    riskWeightedValue: number;
  }>;
}
