# BTC Fundamental Desk

Internal Bitcoin fundamental, on-chain, and cycle analysis dashboard built for team research — live 1-minute BTC price polling, dynamic Puell Multiple scenarios (Alex's $45k → $25k table), Benjamin Cowen (Into The Cryptoverse) style cycle tools, Gerhard (Bitcoin Strategy) BTC videos & trend model, and LookIntoBitcoin-style on-chain valuation — at **\$0/month** with zero required API keys.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

For production:

```bash
npm run build
npm start
```

Run indicator math & backtest verification (30 tests, including the Full Catalog maths and strategy backtests):

```bash
npm run test:math
npm run typecheck
```

To build without disturbing an already-running production server, build into a separate folder:

```bash
NEXT_DIST_DIR=.next-verify npx next build
NEXT_DIST_DIR=.next-verify npx next start --port 3001
```

## Included Workspaces

1. **Overview & Puell**
   - Live BTC/USDT candlestick chart (`1m / 5m / 15m / 1h / 4h / 1d`) polling every **60 seconds** via Binance Vision (`data-api.binance.vision`) with automatic Kraken & Coinbase fallbacks. Live updates keep your zoom/scroll position.
   - **Puell Multiple price scenarios**: Alex's `$45k → $25k` price ladder and his exact Puell targets (`0.608 → 0.338`, `0.500` threshold), recomputed live against the 365-day average daily issuance.
   - Two clearly labelled Puell numbers: the **live estimate** (spot × 450 BTC/day ÷ 365d avg issuance — same method as Alex's table) and the **actual daily close** (real issuance ÷ 365d MA, as plotted in the history chart).
2. **Cowen · Cycles (Into The Cryptoverse)**
   - **BTC risk gauge (0–1), open approximation** — ITC's own Risk Metric is paid/proprietary, so two transparent stand-ins are shown side by side:
     - *Price risk*: `ln(price / 50-week SMA) × time^0.395`, normalized with the running min/max.
     - *On-chain composite*: power-law position (expanding fit), MVRV-Z, Puell, Mayer Multiple, 200W ratio.
     - Both are **causal** (each day uses only data available that day; enforced by a unit test) and a table shows what each read at past cycle tops/bottoms (e.g. neither flagged the 2025 top strongly).
   - Logarithmic regression bands, Bull Market Support Band (`20W SMA + 21W EMA`, live in-progress week), Pi Cycle Top, 50D/200D cross, 4-year halving cycle table, macro backdrop (S&P 500, DXY, US 10Y, BLS CPI, BTC dominance), Wikipedia social-risk proxy.
   - **Latest Benjamin Cowen YouTube videos** (public channel RSS, refreshed every 30 min).
3. **Gerhard · Strategy (Bitcoin Strategy — youtube.com/@bitcoinstrategy)**
   - **Latest BTC-related videos** from Gerhard's channel (BTC-only filter by default; the channel also covers altcoins).
   - **BTC trend-following 2-day × 116-day moving-average crossover** — the BTC rule Gerhard publishes for his trend vault — with live signal and backtest vs buy & hold (MA type not published; SMA assumed).
   - **Bitcoin Power Law** (topic of his "Bitcoin Tops Vs The Power Law"), **ETH/BTC ratio** since 2017, and **cycle drawdown profiles** aligned at each all-time high (his "cycle-by-cycle comparisons / drawdown profiles").
4. **On-Chain · Valuation (LookIntoBitcoin-style)**
   - MVRV Z-Score (`0.1` green / `7.0` red), Reserve Risk (BGeometrics), NUPL, Price vs Realized Price & 200W SMA, Hash Ribbons, Exchange netflows & reserves, BTC/QQQ & BTC/S&P 500, Fear & Greed.
5. **Strategy Tools**
   - **Best Moving Averages decision tool**: single-MA *or* fast/slow crossover mode, one-click Gerhard BTC preset (SMA 2D × 116D), ranked top-10 sweep.
   - **Risk-weighted DCA & staged exit simulator** on either causal risk model, showing the maximum risk reached in the window (so you can see whether exits ever triggered).

6. **Cowen · Full Catalog** (`src/lib/cowen/`, `src/components/cowen/`)
   - All **213 indicators, strategies, frameworks and tools** Benjamin Cowen used in 164 videos (Dec 2025 – Dec 2026), in nine tabs: cycle timing, trend, valuation & on-chain, risk & sentiment, dominance & ratios, macro & markets, strategies, other ideas, tools.
   - About **108 live charts, tables and backtests** cover 198 of the 213 items; the rest are rules, theses or guest-talk items with nothing to compute. Every entry shows what it is, how he uses it, the levels he cites, a live "Now" reading where one exists, and his notes from each video with links to the exact moment.
   - **Cycle & trend:** cycle map with halvings/tops/lows, midterm-year YTD overlay, bear markets aligned at the top, monthly-returns heatmap, returns by cycle phase, ROI after bottoms / halvings / inaugurations, relief-rally table, Bull Market Support Band, 50/100/200/300W and 50/100/200D averages with cross table, weekly/monthly RSI, MACD, Bitstamp volume spikes, monthly Heikin-Ashi, Pi Cycle, swing structure, key levels with Fibonacci.
   - **Valuation & risk:** realized price with holder cost bases, balanced/terminal price and CVDD, MVRV and MVRV-Z, supply in profit/loss, Puell, power-law quantiles, thermocap, RHODL, coin days destroyed, whale proxy, fees, SSR, stock-to-flow, a bottom checklist against the last three cycle lows, and open 0–1 risk scores (price, on-chain, social, summary) with their readings at past tops and bottoms.
   - **Relative & macro:** BTC dominance with and without stablecoins, stablecoin dominance and supply, TOTAL/TOTAL2/TOTAL3, advance-decline line, ETH/BTC and an alt/BTC basket, BTC vs gold/silver/stocks, risk curve, crypto stocks, IPO and shutdown windows, relative-strength table; Fed funds and inflation, FOMC moves, BTC after first hikes, balance sheet and net liquidity, yields and curve, labour data, M2, DXY, equity indexes, metals, oil and energy, a rebuilt business-cycle composite, recession probability, credit spreads, CFNAI, policy uncertainty, GDP, Japan rate.
   - **Strategies:** equal-budget DCA vs dynamic DCA vs lump sum, "what each rule says this week", second-half-of-midterm-year accumulation, cycle-timed selling (Q4 of the post-halving year), risk-band profit ladder, buying after a confirmed low, lump sum vs DCA, trend-filter rules vs buy and hold, diversification.
   - The first load after a restart takes about a minute while free histories download; later loads read `.cache/`. A row of readings that cannot be backfilled (CoinGecko dominance, top-100 breadth, Coinbase app rank, Binance long/short, Fear & Greed) is appended to `data/lab-snapshots.json` each day the dashboard is opened.

## Known limitations

- ITC's risk scores, whale score and dashboards are proprietary and ITC sells no data feed. Everything marked **Open approximation** in the Full Catalog is rebuilt from the inputs Cowen names and will not match his readings; judge the open scores against their own readings at past tops and bottoms (table in the Risk tab), not against his thresholds.
- Dominance and TOTAL charts sum CoinMetrics' estimated market caps for BTC and ~165 tracked coins (history from mid-2019), so levels differ slightly from all-coin trackers and from TradingView.
- ETF flows have no free feed (Farside blocks automated requests); the entry is descriptive unless `KOTE_API_KEY` is set.
- The older DCA simulator in Strategy Tools scores each strategy on the money it spent; use the equal-budget backtest in Full Catalog → Strategies for like-for-like comparisons.
- Licensing: CoinMetrics Community data is non-commercial (CC BY-NC), Yahoo Finance is unofficial/personal-use, Bitview is CC BY 4.0 (credit required). Check these before sharing the dashboard commercially.

- Into The Cryptoverse premium charts and Gerhard's premium tools require paid logins; this dashboard uses public data and open re-implementations, labelled as such.
- BTC dominance *history* needs a paid API (CoinGecko returns 401 on the free tier) — current dominance + ETH/BTC history are shown instead.
- Power-law / log-regression **display bands** are fitted on full history and shift slightly as new data arrives (the risk scores use a causal fit instead).

## Zero-Key Data Stack & Optional Keys

- **Full Catalog sources (\$0, no keys):** Bitview (on-chain, coin-age metrics), CoinMetrics Community estimated market caps for ~165 coins, FRED CSV (29 macro series; set `FRED_API_KEY` to use the official API instead), Yahoo Finance daily history (17 symbols), DefiLlama stablecoins, Bitstamp daily candles since 2011, Binance weekly pairs and futures long/short ratio, CoinGecko top coins and public treasuries, Apple App Store ranks, Wikimedia pageviews, Alternative.me Fear & Greed (full history).
- **Out of the box (\$0, no keys):** Binance Vision (BTC & ETH/BTC), Kraken/Coinbase fallback, CoinMetrics Community v4 (daily history since July 2010), BGeometrics Reserve Risk (cached 12h), Yahoo Finance (`QQQ`, `^GSPC`, `DX-Y.NYB`, `^TNX`), US BLS CPI API, CoinGecko Global, Alternative.me Fear & Greed, Wikimedia Pageviews, YouTube channel RSS feeds.
- **Disk cache:** Stored in `.cache/` so historical data survives restarts and stays far below public rate limits.
- **Optional keys (`.env.local`):** Copy `.env.example` to `.env.local` to optionally enable `FRED_API_KEY` (Fed Funds, 10Y–2Y spread, M2) or `KOTE_API_KEY` (SOPR, Supply in Profit, Spot ETF flows).
