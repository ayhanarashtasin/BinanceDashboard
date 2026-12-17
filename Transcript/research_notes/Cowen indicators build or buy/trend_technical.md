# Trend and technical-analysis indicators used by Benjamin Cowen: free sources and build-or-buy

Scope: the trend and technical-analysis items in the Cowen catalog (`count` = number of the 164 videos that mention the item). Web facts were checked on 17 Dec 2026.

"Probed" means a live call to the named public endpoint on 17 Dec 2026, about 12:00 UTC. The probe scripts were throwaway, so each probe cites the endpoint URL it called. Local evidence is cited by file path.

Abbreviations used below:
- **CM:** CoinMetrics community `PriceUSD`, daily, from 2010.
- **TV:** TradingView.
- **BMSB:** Bull Market Support Band.

## Q0. Per indicator: is it available online (free/paid), and can we build it from free data?

### Takeaway
None of these needs to be bought. Every item is arithmetic on free price data.

The dashboard already computes six of them from CM: the 20W SMA, 21W EMA, 200W SMA, 50D SMA, 200D SMA and Pi Cycle, plus the golden-cross state. Recomputing from CM reproduces Cowen's quoted values to within about 0.1%. Examples: 50W SMA $80,341 against his $80,361 on 6 Sep 2026, and 200W SMA $61,819 against his "about $61.8K" in June 2026.

The remaining items fall into four groups:
- **Small additions on CM (effort S):** the other moving averages, RSI, MACD, realized volatility, Fibonacci, and the weekly/monthly closes.
- **Need OHLCV data:** Heikin-Ashi and capitulation volume. Bitstamp is the one free venue with daily OHLCV back to 2011-08-18.
- **Build only as approximations:** support/resistance and market structure, via pivot or zigzag detection.
- **Skip:** trendlines and patterns stay manual. CME gaps are skipped: one mention, which Cowen dismissed, and the data needed to track them is now unclear.

### Cited Findings

#### Shared facts (codebase and data)
- **Weekly indicators in the codebase:** `computeWeeklyIndicators` builds the 20W SMA, 21W EMA, 200W SMA and the 200W 4-week rate of change.
  - A week closes on the Sunday-dated daily row ("weeks end Sunday UTC").
  - The in-progress week uses today's price, so values do not repaint.
  - The 21W EMA is seeded with the SMA of the first 21 weekly closes.
  - Source: [indicators.ts L215-287](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts)
- **Daily output fields:** `sma50`, `sma111`, `sma200`, `sma350x2`, `sma20w`, `ema21w`, `sma200w`, `sma200wMonthlyRoc`, `mayerMultiple` — [indicators.ts L531-539](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts)
- **Dashboard summary:** BMSB top and bottom, Pi Cycle gap % `(sma111 − sma350x2)/sma350x2`, and golden-cross state `sma50 > sma200` — [providers.ts L640-655](file:///E:/EC/BinanceDashboard/src/lib/providers.ts)
- **Price history:** CM is requested from 2010-07-18 — [providers.ts L273](file:///E:/EC/BinanceDashboard/src/lib/providers.ts)
- **Volume:** only the live Binance, Kraken and Coinbase kline fetches carry volume. `src/lib` has no RSI, MACD, Heikin-Ashi, Fibonacci, realized-volatility, pivot/zigzag, 100D, 50W, 100W or 300W code (grep, 17 Dec 2026) — [providers.ts L124-213](file:///E:/EC/BinanceDashboard/src/lib/providers.ts)
- **CM timestamp convention:** the CM row dated D is the close at 00:00 UTC on D+1.
  - Over 12 days it sat 7–254 USD from Binance's day-D close, but up to 3,422 USD from Binance's day-D open — [CM probe](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD&start_time=2026-12-05) vs [Binance 1d probe](https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=15)
  - Coin Metrics describes the daily price as of "the end of the day in UTC" — [Coin Metrics price docs](https://docs.coinmetrics.io/network-data/network-data-overview/market/price)
- **Recomputation from CM data starting 2021-06-01 (the "validation probe" cited below):** [CM validation probe](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD&start_time=2021-06-01&page_size=10000)
  - **Weekly close on Sunday rows:** 6 Sep 2026 close $80,320 and 50W SMA $80,341, against Cowen's $80,360 and $80,361. Both put the close just below the line, as Cowen did.
  - **50D SMA:** $81,703 on 21 Oct 2026, against his "about $81.7K".
  - **200W SMA:** $61,819 on 7 Jun 2026, against his "about $61.8K".
  - **BMSB:** $90.8–94.1K (15 Feb 2026), $78.5–79.7K (5–12 Apr 2026) and $71.1–76.5K (Oct 2026), against his $90–94K, $78–79K and "low-to-mid $70Ks".
  - **200D SMA:** $84,221 on 30 Apr 2026, against his "falling and below $85K".
  - Cowen's figures come from [catalog.json lines 6, 16, 19, 20, 82](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)

#### 1. Bull Market Support Band / Bear Market Resistance Band (count 67)
- **Cowen's use:**
  - The 20-week SMA and 21-week EMA of the weekly close. Support in bull markets; renamed the "Bear Market Resistance Band" after the late-2025 breakdown.
  - He treats each reclaim as a fake-out unless it holds on a retest.
  - Source: [catalog.json line 6](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** not a built-in. Community scripts:
  - "Bull Market Support Band (20W SMA + 21W EMA)" [v6] by **RiccoNewman**. Open-source; published 9 Oct 2025, updated 14 Oct 2025; uses `request.security()` for weekly data — [TV 5Cm4VgCD](https://www.tradingview.com/script/5Cm4VgCD-Bull-Market-Support-Band-20W-SMA-21W-EMA)
  - "Bull Market Support Band 20w SMA 21w EMA" by **zkdev**. Open-source; published 13 Mar 2021, updated 19 Apr 2024 — [TV uSBR7cFa](https://www.tradingview.com/script/uSBR7cFa-Bull-Market-Support-Band-20w-SMA-21w-EMA)
  - "Bull Market Support Band (Customizable)". Open-source — [TV 1JgsKdS9](https://www.tradingview.com/script/1JgsKdS9-Bull-Market-Support-Band-Customizable/)
  - "Ricco Bull Market Support Band". Protected source — [TV Bxg5DSp5](https://www.tradingview.com/script/Bxg5DSp5-Ricco-Bull-Market-Support-Band)
- **Free websites:** none found. Bitbo's free chart list has no BMSB — [charts.bitbo.io](https://charts.bitbo.io/)
- **Paid option:** none identified or needed.
- **Formula:** `SMA20(weekly close)` and `EMA21(weekly close)` with α = 2/22. The band spans the lower to the higher of the two.
- **Free data / endpoint:** CM, already wired.
- **In codebase:** yes.
- **Effort / blockers:** done. Adding the above/below/inside state, consecutive-close counts and a reclaim-then-retest flag is S. No blockers.
- **Check against Cowen's figures:** matches (see Shared facts).

#### 2. Weekly SMAs: 50W, 100W, 200W, 300W (counts 34 / 9 / 39 / 1)
- **Cowen's use:**
  - **50W:** his bull/bear line. The first weekly close below it (week of 10 Nov 2025) confirmed the bear market.
  - **100W:** the middle step of the 50W → 100W → 200W sequence.
  - **200W:** the floor that bear markets reach.
  - It took 22, 29 and 26 weeks from the first weekly close below the 50W to reach the 200W (2014, 2018, 2022).
  - Source: [catalog.json lines 16, 20, 73, 154](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** the built-in moving-average status is not cited (see Q1 Gaps). Any MA can be applied on a 1W chart.
- **Free websites:**
  - Bitbo has free "50 Week MA" (`/50w-ma/`) and "200 Week MA" (`/ma-200w/`) charts but no 100W or 300W chart. The site says "View charts, 100% free" — [charts.bitbo.io](https://charts.bitbo.io/)
  - Glassnode lists the 200W SMA among its technical pricing models; the plan tier was not verified — [Glassnode](https://studio.glassnode.com/charts/btc-technical-pricing-models)
- **Paid option:** Glassnode, tier and price not verified. Not needed.
- **Formula:** `SMA_n(weekly closes)`.
- **Free data / endpoint:** CM.
  - The 300W SMA needs about 5.75 years of history. Binance daily data starts 2017-08-17, so Binance alone gives no 300W value before mid-2023 — [Binance earliest-1d probe](https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1d&startTime=0&limit=1)
- **In codebase:** 200W yes; 50W, 100W and 300W no.
- **Effort / blockers:** S. Generalise `inProgressSma` to a list of periods, and add event statistics (first close below the 50W, weeks to reach the 100W and 200W). Blocker: near-ties fall inside the source tolerance (Q3).
- **Check against Cowen's figures:** 50W and 200W match (see Shared facts).

#### 3. Daily SMAs (50D, 100D, 200D) and golden/death cross (counts 7 / 2 / 34; cross 8)
- **Cowen's use:**
  - Bear-market rallies top at the 200D. In May 2018 BTC peaked at $9,949, just under a 200D near $10K.
  - He watched the 50D in Oct 2026.
  - Golden cross in Sep 2026. Drops after earlier golden crosses: 2023 −12%, 2019 −14 to 15%, 2015 −13%, 2014 −8 to 9%.
  - Source: [catalog.json lines 19, 77, 82, 133](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** built-in status not cited (see Q1 Gaps).
- **Free websites:** Bitbo has a free "50/200 Day MA" chart (`/50-200-day-ma/`) but no dedicated cross chart — [charts.bitbo.io](https://charts.bitbo.io/)
- **Paid option:** none needed.
- **Formula:** `SMA_n(daily close)`. A golden cross is the day `SMA50 − SMA200` turns from negative to positive; a death cross is the reverse.
- **Free data / endpoint:** CM.
- **In codebase:** 50D, 200D and the cross state yes. 100D, cross-event dates and the post-cross drawdown table no.
- **Effort / blockers:** S. No blockers.
- **Check against Cowen's figures:** 50D and 200D match (see Shared facts).

#### 4. RSI, weekly and monthly (count 12)
- **Cowen's use:**
  - A weekly RSI below 30 has marked the bottom area in every cycle; it dipped below 30 in 2026.
  - The monthly RSI never reached the euphoric zone this cycle.
  - He warns against calling bottoms on divergences alone.
  - Source: [catalog.json line 65](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** built-in. `avgGain = rma(gain,14)`, `avgLoss = rma(loss,14)`, `rsi = 100 − 100/(1+rs)` — [TV Help: RSI](https://www.tradingview.com/support/solutions/43000502338-relative-strength-index-rsi/)
- **Free websites:** Bitbo has free "RSI" (`/monthly-rsi/`) and "Daily RSI" (`/daily-rsi/`) charts — [charts.bitbo.io](https://charts.bitbo.io/)
- **Paid option:** none needed.
- **Formula:** as TradingView, applied to weekly (Sunday-row) and monthly (last-day-of-month) closes.
- **Free data / endpoint:** CM.
- **In codebase:** no.
- **Effort / blockers:** S. No blockers.
- **Check against Cowen's figures:** not tested.

#### 5. MACD (count 3)
- **Cowen's use:** the 12/26 EMA difference against a 9-period signal line. Three mentions (Oct–Nov 2026), no levels recorded — [catalog.json line 121](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** built-in. "MACD = Fast MA − Slow MA; Signal = Moving average of MACD". The help article does not state the defaults — [TV Help: MACD](https://www.tradingview.com/support/solutions/43000502344-macd-moving-average-convergence-divergence/)
- **Free websites:** none found.
- **Paid option:** none needed.
- **Formula:** `EMA12 − EMA26`, signal `EMA9`, histogram = MACD − signal.
- **Free data / endpoint:** CM, resampled.
- **In codebase:** no.
- **Effort / blockers:** S. No blockers.
- **Check against Cowen's figures:** not tested.

#### 6. Heikin-Ashi candles (count 4)
- **Cowen's use:** monthly Heikin-Ashi candles stayed red through the 2018 and 2022 bear markets and flipped green in April 2019 — [catalog.json line 114](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** a built-in chart type. Each close averages O/H/L/C, and the current candle is computed only after the previous one closes — [TV Help: Heikin Ashi](https://www.tradingview.com/support/solutions/43000619436-understanding-heikin-ashi-charts/)
- **Free websites:** none found.
- **Paid option:** none needed.
- **npm:** `technicalindicators` includes Heikin-Ashi — [npm technicalindicators](https://www.npmjs.com/package/technicalindicators)
- **Formula:** HAclose = (O+H+L+C)/4, as in TradingView's help. The rest is the standard definition: HAopen = (HAopen[1] + HAclose[1])/2, HAhigh = max(H, HAopen, HAclose), HAlow = min(L, HAopen, HAclose).
- **Free data / endpoint:** needs real OHLC, and CM is close-only.
  - Bitstamp `GET /api/v2/ohlc/btcusd/?step=86400&limit=1000`, daily from 2011-08-18 — [Bitstamp probe](https://www.bitstamp.net/api/v2/ohlc/btcusd/?step=86400&limit=1000&end=1325376000)
  - Aggregate the daily rows into calendar months and weeks.
- **In codebase:** no.
- **Effort / blockers:** S–M, because it needs a new OHLC backfill. No other blockers.
- **Check against Cowen's figures:** not tested.

#### 7. Fibonacci retracement and extension (count 5)
- **Cowen's use:** bear-market rallies often stall at the 0.382 retracement of the decline (2014, 2018, 2022). In 2026 that level sat in the mid-$80Ks — [catalog.json line 104](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** auto-Fibonacci community scripts that use a ZigZag to find their anchors:
  - "Fib Retracement (AUTO)", open-source — [TV HdVXYTjV](https://www.tradingview.com/script/HdVXYTjV-Fib-Retracement-AUTO)
  - "Auto Fib Retracement [victhoreb]", open-source — [TV Pv9yc2mz](https://in.tradingview.com/script/Pv9yc2mz-Auto-Fib-Retracement-victhoreb)
  - "ZigZag++ Fibonacci", open-source — [TV SDSUbcya](https://www.tradingview.com/script/SDSUbcya-ZigZag-Fibonacci)
  - The built-in drawing tool's status is not cited (see Q1 Gaps).
- **Free websites:** none found.
- **Paid option:** none needed.
- **Formula:** for a decline, `level_r = Low + r × (High − Low)` with r ∈ {0.236, 0.382, 0.5, 0.618, 0.786}.
- **Free data / endpoint:** CM.
  - CM anchors: the highest close since 2025 was $124,824 on 2025-10-06, and the lowest close from then to 31 May 2026 was $63,495 on 2026-02-05. That gives a 0.382 level of $86,923.
  - Measured to today's lowest close ($42,835 on 2026-12-05), the 0.382 level is $74,155.
  - Source: [CM validation probe](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD&start_time=2021-06-01&page_size=10000)
- **In codebase:** no.
- **Effort / blockers:** S. Choosing the anchors is the only judgement call (see Inferences).
- **Check against Cowen's figures:** with Feb–May 2026 anchors the level is $86.9K, matching his "mid-$80Ks".

#### 8. Volume and capitulation volume (count 14)
- **Cowen's use:**
  - Every bear market has ended on a big volume spike (2014, 2018, 2022).
  - The final low came 1 to a few weeks after the spike. In 2022 the high-volume candle was near $15.5K and the low came about two weeks later; in 2018 the spike was near $3,400.
  - Source: [catalog.json line 56](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** built-in status not cited (see Q1 Gaps).
- **Free websites:** none found. Bitbo lists only on-chain transaction volume — [charts.bitbo.io](https://charts.bitbo.io/)
- **Paid option:** aggregated volume from CoinDesk Data (formerly CryptoCompare).
  - Its free tier was retired on 21 May 2026 — [CoinDesk Data blog](https://data.coindesk.com/blogs/changes-to-coindesk-data-indices-api-free-tier-access)
  - Keyless calls to both `min-api.cryptocompare.com/data/v2/histoday` and `data-api.coindesk.com` now return HTTP 401 "API key required" — [CryptoCompare probe](https://min-api.cryptocompare.com/data/v2/histoday?fsym=BTC&tsym=USD&limit=3)
  - CoinGecko's free Demo plan has only 1 year of history; Basic costs $35/mo ($29/mo billed yearly) for 2 years — [CoinGecko pricing](https://www.coingecko.com/en/api/pricing)
- **Formula (proposed):** flag a weekly candle whose volume is at least k × its 20-week average (or z-score ≥ 3) and which closes down at least X%. Then measure the weeks from the flag to the cycle low.
- **Free data / endpoint:** Bitstamp is the only free venue whose daily OHLCV covers all three capitulations (2014–15, 2018, 2022) — [Bitstamp API](https://www.bitstamp.net/api/)
  - Binance BTCUSDT starts 2017-08-17 — [Binance probe](https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1d&startTime=0&limit=1)
  - Coinbase BTC-USD starts 2015-07-20 — [Coinbase probe](https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=86400&start=2015-07-15T00:00:00Z&end=2015-08-15T00:00:00Z)
  - Kraken publishes full-history CSV files — [Kraken support](https://support.kraken.com/hc/en-us/articles/360047124832-Downloadable-historical-OHLCVT-Open-High-Low-Close-Volume-Trades-data)
- **In codebase:** live volume only; no history and no rule.
- **Effort / blockers:** M, for the backfill and threshold calibration. Blocker: possible venue-specific distortions (see Gaps).
- **Check against Cowen's figures:** not tested.

#### 9. Volatility: realized 30, 60 and 180 days (count 7)
- **Cowen's use:** heavy volatility early in a midterm year, very low volatility in the summer after the June low, and a return of volatility in Q4. Long quiet stretches have usually come before a large move — [catalog.json line 91](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:**
  - Built-in Historical Volatility: not cited, because the help URL returned 404 (Q1 Gaps).
  - Community HV scripts annualise with √365 for crypto and √252 for trading-day markets — [TV Historical Volatility scripts](https://cn.tradingview.com/scripts/historicalvolatility/)
- **Free websites:** none for BTC. Bitbo lists only VIX — [charts.bitbo.io](https://charts.bitbo.io/)
- **Paid option:** none needed.
- **Formula:** `RV_n = 100 × stdev(ln(P_t/P_{t−1}), n) × √365`. A compression flag is the 30D realized volatility's percentile within the trailing 365 days.
- **Free data / endpoint:** CM.
- **In codebase:** no.
- **Effort / blockers:** S. No blockers.
- **Check against Cowen's figures:** not tested.

#### 10. Pi Cycle Top indicator (count 3)
- **Cowen's use:** it never triggered this cycle, and it also failed at the 2019 top, so its silence does not rule out a top — [catalog.json line 127](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** open-source community scripts.
  - "Pi Cycle Top Indicator" by **FreeFly787** (published 28 Feb 2021; credits Philip Swift as creator) — [TV elqHbZ9a](https://www.tradingview.com/script/elqHbZ9a-Pi-Cycle-Top-Indicator)
  - Other versions: [TV nBunwvCE](https://www.tradingview.com/script/nBunwvCE-Pi-Cycle-Top-Indicator), [TV heCGb2LL](https://tradingview.com/script/heCGb2LL-Pi-Cycle-Top-Indicator-for-BTCUSD), [TV hlFRdCKO oscillator](https://in.tradingview.com/script/hlFRdCKO-Pi-Cycle-Top-Bottom-Oscillator)
- **Free websites:**
  - **LookIntoBitcoin.** Bitcoin Magazine Pro has reverted to the LookIntoBitcoin name; `bitcoinmagazinepro.com/charts/pi-cycle-top-indicator/` now redirects (301) there — [LookIntoBitcoin chart](https://www.lookintobitcoin.com/charts/pi-cycle-top-indicator/), [lookintobitcoin.com](https://lookintobitcoin.com/)
  - **Blockchain.com:** free chart, credited to Philip Swift — [blockchain.com](https://www.blockchain.com/explorer/charts/pi-cycle-top-indicator)
  - **Bitbo:** `/pi-cycle-top/` — [charts.bitbo.io](https://charts.bitbo.io/)
  - **CoinMarketCap:** market-cycle indicators page — [CMC](https://coinmarketcap.com/charts/crypto-market-cycle-indicators)
- **Paid option:** the LookIntoBitcoin API is part of its Professional plan. Commercial use needs an annual Enterprise licence, price on request — [LookIntoBitcoin API](https://www.lookintobitcoin.com/api/)
- **Formula:** the signal fires when `SMA111(daily)` crosses above `2 × SMA350(daily)`.
- **Free data / endpoint:** CM.
- **In codebase:** yes, including the gap %. Cross markers are not built.
- **Effort / blockers:** done. Cross markers are S.
- **Check against Cowen's figures:** not tested (he gives no values).

#### 11. Market structure: higher highs and lower lows (count 42)
- **Cowen's use:**
  - A bear market is a series of lower highs and lower lows; he wants a confirmed higher low.
  - He compared 2026's swings with 2018 and 2022.
  - Below about $83K, BTC stayed in a lower-high structure (Mar 2026).
  - Source: [catalog.json line 13](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** the built-in Zig Zag is built on pivot highs and lows and draws a swing only when a percentage threshold is passed — [TV Help: Zig Zag](https://www.tradingview.com/support/solutions/43000591664-zig-zag/)
- **Free websites:** none found.
- **Paid option:** none.
- **Formula:** percentage or ATR zigzag pivots. Label each confirmed pivot against the previous one of the same type (Q4).
- **Free data / endpoint:** CM weekly closes, or Bitstamp highs and lows.
- **In codebase:** no.
- **Effort / blockers:** M. Blocker: confirmation lag (Q4).
- **Check against Cowen's figures:** not tested.

#### 12. Key support and resistance levels (count 63)
- **Cowen's use:**
  - Earlier lows and highs, plus round numbers.
  - $80K and then $60K (Feb 2026); $74–75K turned from support into resistance (Mar 2026); $83K was the Q4 pivot.
  - The 2018 $6K precedent.
  - Source: [catalog.json line 7](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** no built-in support/resistance detector cited. Community scripts treat pivots as future support/resistance (Q4).
- **Free websites:** none found.
- **Paid option:** none.
- **Formula:** cluster the pivot prices into bands and score them by touches and recency. Add round numbers and prior cycle highs (Q4).
- **Free data / endpoint:** pivots from item 11.
- **In codebase:** no.
- **Effort / blockers:** M–L. Blocker: subjective, so an automatic list will not match his levels.
- **Check against Cowen's figures:** not tested.

#### 13. Trendlines and chart patterns (count 18)
- **Cowen's use:**
  - He uses them sparingly: the "unfortunate pattern" (BTC dominance and stablecoin dominance) and bear flags.
  - He dismisses head-and-shoulders calls ("should stick with shampoos").
  - Source: [catalog.json line 44](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** manual drawing tools; built-in status not cited.
- **Free websites:** none found.
- **Paid option:** none.
- **Formula:** none deterministic.
- **Free data / endpoint:** n/a.
- **In codebase:** no.
- **Effort / blockers:** L. Blocker: subjective.
- **Check against Cowen's figures:** n/a.

#### 14. Weekly and monthly candle closes (count 24)
- **Cowen's use:**
  - He trusts breaks only on weekly and monthly closes.
  - A second weekly close below $83K in Oct 2026 "largely confirmed" the fake-out.
  - Source: [catalog.json line 35](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** native 1W and 1M bars (Q3).
- **Free websites:** none needed.
- **Paid option:** none.
- **Formula:**
  - Weekly close = the Sunday-dated CM row.
  - Monthly close = the row for the last day of the month.
  - Counters of consecutive closes above or below a level.
- **Free data / endpoint:** CM.
- **In codebase:** built internally but not exposed — [indicators.ts L270-283](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts)
- **Effort / blockers:** S. Blocker: about 0.5% source tolerance on near-ties (Q3).
- **Check against Cowen's figures:** 6 Sep 2026 close $80,320 vs his $80,360 (see Shared facts).

#### 15. CME futures gaps (count 1)
- **Cowen's use:**
  - "I'm not a huge fan of the next indicator. I call them the gap boys." The 2019 gap near $9,600 never filled during the bull run.
  - Both 2026 rallies filled gaps, but "gaps by themselves don't mean that the bear market has to continue".
  - The transcript text does not let the 2026 gaps he pointed to be dated.
  - Source: [transcript 050, 55:10–56:56](file:///E:/EC/BinanceDashboard/Transcript/transcripts_164/050_2026-09-09_v-36sjL7KSs_Bitcoin_Bull_Case_Vs_Bear_Case.txt)
- **TradingView:** open-source community script "Bitcoin CME Gap Tracker" by **Yaroslav_Krasko** (published 19 Aug 2023; the page does not name a ticker) — [TV Jt98nEya](https://www.tradingview.com/script/Jt98nEya-Bitcoin-CME-Gap-Tracker). There is also a protected ClearViewLabs script — [TV VxuOttlu](https://cn.tradingview.com/script/VxuOttlu-CMEGap-Daily-Gap-Levels-for-Bitcoin-by-ClearViewLabs)
- **Free websites:** a CoinGlass CME page exists; its content and tier were not verified — [CoinGlass](https://www.coinglass.com/pro/cme/chart)
- **Paid option:** CME market data was not researched.
- **Formula:** gap = Monday open − Friday close. A gap is "filled" when price later trades through that range.
- **Free data / endpoint:** Yahoo `BTC=F` (unofficial endpoint; history from 2017-12-18). See Q5 for 24/7-trading caveats.
- **In codebase:** no.
- **Effort / blockers:** M. Blocker: the post-May-2026 data meaning is unresolved (Q5).
- **Check against Cowen's figures:** n/a.

#### 16. Momentum and trend persistence (count 2)
- **Cowen's use:** "Tendency of an established price trend to keep going in the same direction for a while before eventually reversing". No "how" or levels recorded — [catalog.json line 143](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json). A related principle item is "Momentum Investing (Don't Sell Winners to Buy Losers)" — [catalog.json line 193](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **TradingView:** not applicable (no specific indicator).
- **Free websites:** none.
- **Paid option:** none.
- **Formula (proposed):**
  - Streaks of consecutive weekly closes above or below the 50W SMA or the BMSB.
  - Sign of the 52-week rate of change.
  - The 200W SMA's 4-week rate of change.
- **Free data / endpoint:** CM.
- **In codebase:** partly. `sma200wMonthlyRoc` exists — [indicators.ts L266-268](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts)
- **Effort / blockers:** S. Blocker: the definition is vague.
- **Check against Cowen's figures:** n/a.

### Inferences

**Per-item recommendations**

| # | Item | Recommendation | Confidence | Effort | In code? | Free data source |
|---|---|---|---|---|---|---|
| 1 | Bull Market Support Band / Bear Market Resistance Band | **BUILD** (done; add state, consecutive closes, reclaim-then-retest flag) | High | S | Yes | CM |
| 2 | 50W / 100W / 300W SMA | **BUILD** | High | S | No | CM (2010+; needed for 300W) |
| 2b | 200W SMA | **BUILD** (done) | High | – | Yes | CM |
| 3 | 50D / 200D SMA and cross | **BUILD** (done; add cross dates and post-cross drawdown table) | High | S | Yes (state only) | CM |
| 3b | 100D SMA | **BUILD** | High | S | No | CM |
| 4 | RSI, weekly and monthly | **BUILD** | High | S | No | CM, resampled |
| 5 | MACD | **BUILD** (low priority) | High | S | No | CM, resampled |
| 6 | Heikin-Ashi, monthly and weekly | **BUILD** | Medium-high | S–M | No | Bitstamp OHLC (2011+) |
| 7 | Fibonacci (0.382 of the decline) | **BUILD** (auto-anchor, with manual override) | Medium-high | S | No | CM, or Bitstamp highs/lows |
| 8 | Volume / capitulation spikes | **BUILD** on Bitstamp only, for history and the indicator's live value | Medium | M | Live volume only | Bitstamp (2011+) |
| 9 | Realized volatility 30/60/180D | **BUILD** | High | S | No | CM |
| 10 | Pi Cycle Top | **BUILD** (done; add cross markers) | High | – | Yes | CM |
| 11 | Market structure (HH/HL/LH/LL) | **BUILD** an approximation (weekly zigzag), with manual review | Medium | M | No | CM weekly, or Bitstamp highs/lows |
| 12 | Key support/resistance | **Hybrid:** BUILD pivot-cluster candidates plus a curated manual list | Medium | M–L | No | Pivots |
| 13 | Trendlines / chart patterns | **SKIP** automation (manual reading or annotations) | Medium-high | L | No | – |
| 14 | Weekly / monthly closes | **BUILD** (expose closes and close-vs-level counters) | High | S | Internal only | CM |
| 15 | CME futures gaps | **SKIP** (one mention, and Cowen dismisses "gap boys"); at most an optional historical overlay | Medium-high | M | No | Yahoo `BTC=F` (unofficial) |
| 16 | Momentum / trend persistence | **BUILD** simple streak and rate-of-change metrics | Medium-low (vague definition) | S | Partial | CM |

**Nothing to buy.** No BUY and no USE FREE SOURCE is needed. The free sites (Bitbo, LookIntoBitcoin, Blockchain.com) are useful as visual cross-checks, not as data feeds.

**Fibonacci anchors.** "Highest close since the cycle began → lowest close since that high" reproduced Cowen's mid-$80Ks level using the Feb–May 2026 anchors. As BTC made new lows, the same rule gives about $74K today. The rule should therefore record the anchor dates it used, and let a user pin the anchors to match a specific video.
- CM closes understate intraday extremes. Cowen's "$60K" February low was likely an intraday wick, while the CM close was $63,495.
- Offer a high/low (Bitstamp) anchor mode next to the close-based one.

**Capitulation volume.** Spikes are judged against the same venue's own trailing average. Bitstamp alone covers the 2014–15, 2018 and 2022 bottoms, so one venue gives a consistent baseline with no stitching. Use Bitstamp for this indicator's live value too, and keep Binance as the dashboard's general live price source.

**EMA seeding.** There are about 850 weekly closes from mid-2010 to Dec 2026, and the seed's weight decays as (1 − 2/22)^850 ≈ 10⁻³⁵. How the 21W EMA is seeded has no effect on current values.

**Monthly RSI warm-up.** RMA uses α = 1/14, and CM has about 197 monthly closes, so warm-up differences against TradingView tickers should now be negligible.

### Gaps
- **Venue distortions:** not checked. In particular, whether Binance's zero-fee BTC trading promotion (reported around mid-2022 to early 2023; not verified here) inflated BTCUSDT volume near the Nov 2022 low. Also not checked: whether Bitstamp's falling market share flattens recent spikes.
- **Script authors:** verified only for 5Cm4VgCD, uSBR7cFa, elqHbZ9a and Jt98nEya. The others are cited by ID and open/protected label only.
- **LookIntoBitcoin:** 2026 plan prices were not found. The fetched page did not render the chart, so its free/paid status is unconfirmed.
- **Cowen's TradingView ticker:** not determined, so exact matches can only be stated within tolerance (Q3).
- **CoinGlass CME page:** contents and tier not verified.

## Q1. Which items are TradingView built-ins, and which have well-known community scripts?

### Takeaway
Confirmed built-ins:
- RSI
- MACD
- Zig Zag
- the Heikin-Ashi chart type

Community scripts only: the Bull Market Support Band, Pi Cycle Top, CME gap trackers and the auto-Fibonacci variants. Most are open-source Pine scripts, so their logic is readable.

TradingView's terms make its market data display-only and ban automated collection. Compute our own values; never scrape TradingView.

### Cited Findings
- **RSI (built-in):** RMA-smoothed over 14 bars, `rsi = 100 − 100/(1+rs)` — [TV Help: RSI](https://www.tradingview.com/support/solutions/43000502338-relative-strength-index-rsi/)
- **MACD (built-in):** "MACD = Fast MA − Slow MA; Signal = Moving average of MACD" — [TV Help: MACD](https://www.tradingview.com/support/solutions/43000502344-macd-moving-average-convergence-divergence/)
- **Zig Zag (built-in):** pivot-based swings with a percentage threshold — [TV Help: Zig Zag](https://www.tradingview.com/support/solutions/43000591664-zig-zag/)
- **Heikin-Ashi (chart type):** [TV Help: Heikin Ashi](https://www.tradingview.com/support/solutions/43000619436-understanding-heikin-ashi-charts/)
- **Bull Market Support Band scripts:**
  - RiccoNewman [v6], open-source, updated 14 Oct 2025 — [TV 5Cm4VgCD](https://www.tradingview.com/script/5Cm4VgCD-Bull-Market-Support-Band-20W-SMA-21W-EMA)
  - zkdev, open-source, updated 19 Apr 2024 — [TV uSBR7cFa](https://www.tradingview.com/script/uSBR7cFa-Bull-Market-Support-Band-20w-SMA-21w-EMA)
  - Customizable version, open-source — [TV 1JgsKdS9](https://www.tradingview.com/script/1JgsKdS9-Bull-Market-Support-Band-Customizable/)
  - "Ricco", protected — [TV Bxg5DSp5](https://www.tradingview.com/script/Bxg5DSp5-Ricco-Bull-Market-Support-Band)
- **Pi Cycle scripts:**
  - FreeFly787, open-source, credits Philip Swift — [TV elqHbZ9a](https://www.tradingview.com/script/elqHbZ9a-Pi-Cycle-Top-Indicator)
  - Further open-source versions — [TV nBunwvCE](https://www.tradingview.com/script/nBunwvCE-Pi-Cycle-Top-Indicator), [TV heCGb2LL](https://tradingview.com/script/heCGb2LL-Pi-Cycle-Top-Indicator-for-BTCUSD), [TV hlFRdCKO](https://in.tradingview.com/script/hlFRdCKO-Pi-Cycle-Top-Bottom-Oscillator), [TV hIkJPWWe](https://in.tradingview.com/script/hIkJPWWe-Pi-Cycle-Top-maxty)
- **Auto-Fibonacci scripts (open-source, ZigZag-anchored):** [TV HdVXYTjV](https://www.tradingview.com/script/HdVXYTjV-Fib-Retracement-AUTO), [TV Pv9yc2mz](https://in.tradingview.com/script/Pv9yc2mz-Auto-Fib-Retracement-victhoreb), [TV SDSUbcya](https://www.tradingview.com/script/SDSUbcya-ZigZag-Fibonacci)
- **Volatility-adaptive ZigZag scripts:** "ZigZag With ATR Filter [vnhilton]" — [TV ls35sRAp](https://www.tradingview.com/script/ls35sRAp-ZigZag-With-ATR-Filter-vnhilton/); "Volatility ZigZag" by brettkind — [TV KhYwBes4](https://in.tradingview.com/script/KhYwBes4/)
- **CME gap scripts:**
  - Yaroslav_Krasko, open-source — [TV Jt98nEya](https://www.tradingview.com/script/Jt98nEya-Bitcoin-CME-Gap-Tracker)
  - ClearViewLabs, protected — [TV VxuOttlu](https://cn.tradingview.com/script/VxuOttlu-CMEGap-Daily-Gap-Levels-for-Bitcoin-by-ClearViewLabs)
- **Terms of use:**
  - Market data is licensed for "display-only use". Non-display or machine-driven use and paid redistribution are restricted — [TradingView Policies](https://in.tradingview.com/policies)
  - Automated data collection (scripts, APIs, screen scraping) is barred — [TV Help: suspicious activity ban](https://www.tradingview.com/support/solutions/43000674726-why-is-my-account-banned-due-to-suspicious-activity/)

### Inferences
- Moving averages, volume, Historical Volatility, Pivot Points High Low and the Fibonacci drawing tools are probably standard TradingView built-ins too. This is inferred from the product, not cited (see Gaps).
- Open-source Pine scripts can serve as reference implementations, for example the band script's weekly `request.security`. Our own computed values avoid TradingView's data-licence limits.
- Because the data is display-only, any check of our numbers against TradingView must be done by eye, not by automated comparison.

### Gaps
- No help articles were located for Historical Volatility, Pivot Points High Low, Auto Fib Retracement, Volume or Moving Average. The guessed `/support/solutions/43000591756-historical-volatility/` returned 404.
- Free-plan indicator limits were not researched.

## Q2. Which free OHLCV sources give long, reliable BTC history, which volume series is meaningful, and what are the limits?

### Takeaway
For close-based maths, CM (2010+) remains the best free daily series. For OHLCV:
- **Bitstamp:** the longest free API, with daily candles from 2011-08-18, 1,000 per request, volume included.
- **Binance:** 2017-08-17 onward, 1,000 per request.
- **Kraken:** the REST API returns only the latest 720 candles, but full-history CSV files are available.
- **Coinbase:** 2015-07-20 onward, about 300 per request.

No free aggregated volume with long history remains. CryptoCompare / CoinDesk Data now returns 401 without a key, and CoinGecko's free plan covers 1 year. Use single-venue volume, preferably Bitstamp alone.

Licence flag: CM community data is published under a Creative Commons licence that links to **CC BY-NC 4.0** (non-commercial).

### Cited Findings
- **CoinMetrics Community:**
  - No API key needed; "10 requests per 6 seconds sliding window for an IP address".
  - The documented root is `https://api.coinmetrics.io/v4`, and the licence link points to CC BY-NC 4.0.
  - The documentation has moved: `docs.coinmetrics.io` now returns a 301 redirect to `kb.talostrading.com`.
  - Source: [Coin Metrics Community Data (Talos KB)](https://kb.talostrading.com/coinmetrics/packages/coin-metrics-community-data)
  - The `community-api.coinmetrics.io/v4` host the codebase uses still returns HTTP 200. One call with `page_size=10000` returned 2,025 daily rows (2021-06-01 to 2026-12-16) with no next page — [CM validation probe](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD&start_time=2021-06-01&page_size=10000)
- **Binance spot klines:**
  - `limit` defaults to 500, maximum 1,000; weight 2; a `timeZone` parameter is available (default UTC).
  - The docs point to `data.binance.vision` for bulk history.
  - Source: [Binance market-data endpoints](https://developers.binance.com/legacy-docs/binance-spot-api-docs/rest-api/market-data-endpoints)
  - The first BTCUSDT daily candle is 2017-08-17 — [Binance probe](https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1d&startTime=0&limit=1)
- **Bitstamp:**
  - `GET /api/v2/ohlc/{market_symbol}/`, with `step` ∈ {60, 180, 300, 900, 1800, 3600, 7200, 14400, 21600, 43200, 86400, 259200} seconds and `limit` 1–1,000, plus `start`, `end` and `exclude_current_candle`.
  - Volume is included.
  - Limits: "400 requests per second" and a default of 10,000 requests per 10 minutes.
  - Source: [Bitstamp API](https://www.bitstamp.net/api/)
  - BTC/USD daily history starts 2011-08-18. An `end`-anchored query works; a `start` dated before the first candle returned an empty array — [Bitstamp probe](https://www.bitstamp.net/api/v2/ohlc/btcusd/?step=86400&limit=1000&end=1325376000)
- **Kraken REST:**
  - "Returns up to 720 of the most recent committed entries, plus the current entry". Older data cannot be reached with `since`.
  - Intervals 1–21,600 minutes; each row includes VWAP, volume and trade count.
  - Source: [Kraken OHLC docs](https://docs.kraken.com/api/docs/rest-api/get-ohlc-data)
  - Daily history only goes back to 2024-12-27 (721 rows). Weekly returns 690 rows from 2013-10-03 — [Kraken daily probe](https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=1440), [Kraken weekly probe](https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=10080)
- **Kraken bulk CSV:**
  - Full-history OHLCVT CSV files, with quarterly incremental ZIP files.
  - Intervals 1–1,440 minutes; no header row; periods without trades are omitted.
  - Localised pages disagree on the coverage end date (30 Sep vs 30 Jun 2026).
  - Source: [Kraken support](https://support.kraken.com/hc/en-us/articles/360047124832-Downloadable-historical-OHLCVT-Open-High-Low-Close-Volume-Trades-data)
- **Coinbase Exchange:**
  - Maximum 300 candles per request — [coinbase-pro-api docs](https://docs.rs/coinbase-pro-api/latest/src/coinbase_pro_api/lib.rs.html)
  - Granularities 60–86,400 seconds — [Bourse hexdocs](https://bourse.hexdocs.pm/Bourse.CoinbaseCandlePagination.html)
  - About 10 public requests per second, from a secondary source — [Firecrawl](https://www.firecrawl.dev/alexandria/api-exchange-coinbase-com)
  - Official reference — [Coinbase get product candles](https://docs.cdp.coinbase.com/api-reference/exchange-api/rest-api/products/get-product-candles)
  - The first BTC-USD daily candle is 2015-07-20. An unbounded request returned 350 candles — [Coinbase probe](https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=86400)
- **CoinDesk Data (formerly CryptoCompare):**
  - "As of May 21, 2026, we will be retiring our free API tier… accounts without a subscription will no longer have API access" (posted 17 Apr 2026) — [CoinDesk Data blog](https://data.coindesk.com/blogs/changes-to-coindesk-data-indices-api-free-tier-access)
  - Keyless calls to `min-api.cryptocompare.com` and `data-api.coindesk.com` both return 401 "API key required" — [CryptoCompare probe](https://min-api.cryptocompare.com/data/v2/histoday?fsym=BTC&tsym=USD&limit=3)
- **CoinGecko:** the Demo plan gives 10,000 calls per month, 100 calls per minute and 1 year of history. Basic costs $35/mo ($29 billed yearly) for 2 years — [CoinGecko pricing](https://www.coingecko.com/en/api/pricing)
- **Yahoo `BTC=F`:** history from 2017-12-18. `range=max` returns about 471 roughly weekly bars; daily bars need `period1`/`period2` — [Yahoo probe](https://query1.finance.yahoo.com/v8/finance/chart/BTC%3DF?range=max&interval=1d)

### Inferences
- **Recommended stack:**
  - CM for every close-based indicator.
  - Bitstamp daily OHLCV for Heikin-Ashi, Fibonacci high/low anchors and capitulation volume. That is about 6 paged calls for 2011 to today, then 1 call per refresh.
  - Binance stays the live price and candle source.
  - Kraken REST as a live fallback only.
- **Volume meaning:** judge spikes relative to one venue's own trailing average. Never compare absolute volumes across venues or eras.
- **Rate limits:** none of them binds for a daily-refresh dashboard.

### Gaps
- **CM licence:** the commercial-use terms are not spelled out beyond the licence link. The exact first date of BTC CM data was not re-verified (the codebase starts at 2010-07-18).
- **Coinbase:** the official rate-limit page was not read, and the 350 vs 300 candle discrepancy is unexplained.
- **Yahoo:** no primary source was found for the terms of its unofficial chart API.
- **Binance bulk files:** the `data.binance.vision` file layout was not inspected.

## Q3. How should weekly candles be aligned so values match what Cowen shows?

### Takeaway
The brief's "Sunday 00:00 UTC close" is off by one day. Crypto weekly candles open on **Monday 00:00 UTC** and close at the end of Sunday UTC, which is Monday 00:00 UTC (Sunday 19:00 EST / 20:00 EDT).

The CM row dated D is the close at 00:00 UTC on D+1. So the dashboard's existing rule, which treats the Sunday-dated row as the weekly close, is correct.

That rule reproduces Cowen's quoted weekly values to within about 0.05–0.1%. A Monday-row alternative misses by about 1.6% on the weekly close.

Do not use exchange-native weekly bars from Kraken (they start on Thursday) or Bitstamp's 3-day buckets (epoch-aligned).

### Cited Findings
- **Binance:** 1w candles open Monday 00:00 UTC and close the next Monday 00:00 UTC (opens 30 Nov, 7 Dec and 14 Dec 2026). 1M candles are calendar months in UTC — [Binance 1w probe](https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1w&limit=3), [Binance 1M probe](https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1M&limit=3)
- **TradingView, daily bars:** for 24/7 crypto, daily bars "still rely on session rules — usually anchored to 00:00 UTC".
- **TradingView, weekly bars:** tied to the calendar year. "The first weekly bar of the new year then starts with the first full week", and leading January days are "folded into the last weekly bar of the previous year". The weekday is not named — [TV Help: How bars are built](https://www.tradingview.com/support/solutions/43000796857/)
- **TradingView community evidence:** a community script marks the crypto week start at Sunday 8 PM ET / Monday 00:00 UTC — [TV lagfeE7w](https://in.tradingview.com/script/lagfeE7w-Weekly-Session-Divider)
- **CM convention:** on 2026-12-09 the CM row was 50,440, against Binance's close of 50,433 and open of 47,328 — [CM probe](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD&start_time=2026-12-05), [Binance 1d probe](https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=15)
- **Check against Cowen (6 Sep 2026; he quoted close $80,360 and 50W $80,361):**
  - Sunday rows: close $80,320, 50W $80,341.
  - Monday rows: close $79,073, 50W $80,590.
  - The 200W SMA on Sunday rows is $61,819 on 7 Jun 2026, against his "about $61.8K"; Monday rows give $62,048.
  - Sources: [CM validation probe](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD&start_time=2021-06-01&page_size=10000); [catalog.json lines 16, 20](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Kraken:** native weekly bars start Thursday 00:00 UTC (3, 10 and 17 Dec 2026) — [Kraken weekly probe](https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=10080)
- **Bitstamp:** 3-day buckets fell on Wed 9, Sat 12 and Tue 15 Dec 2026 — [Bitstamp probe](https://www.bitstamp.net/api/v2/ohlc/btcusd/?step=259200&limit=3)
- **Dashboard:** closes the week when `getUTCDay() === 0` (Sunday row) and uses the current price for the in-progress week — [indicators.ts L270-283](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts)

### Inferences
- **Keep the current rule** for every weekly series: 50W, 100W and 300W SMAs, weekly RSI, MACD and Heikin-Ashi. Monthly close = the last calendar day's row.
- **Year boundaries:** TradingView folds the leading January days into the previous year's last weekly bar. That is the same result as continuous Monday-aligned weeks, so no special case is needed.
- **Tolerance band:** CM and Binance daily closes differed by up to $254 (about 0.5%), and against Cowen's chart the difference was about $20–40 (0.05%).
  - Treat a close-vs-level comparison inside about 0.5% as "too close to call". Cowen's own $80,360 vs $80,361 is the example.
- **In-progress week:** valuing it at today's price matches TradingView's live bar. Mark signals as unconfirmed until the Sunday close.

### Gaps
- No official TradingView statement says crypto weeks start on Monday. The evidence is the close match with Cowen's numbers, Binance's native candles and a community script.

## Q4. For subjective items (support/resistance, trendlines, patterns, market structure), what algorithmic approximations exist, and is a full build realistic?

### Takeaway
Two parts are buildable:
- **Swing points with HH/HL/LH/LL labels:** from an N-bar pivot rule or a percentage/ATR zigzag.
- **Support/resistance candidates:** from clustering the pivot prices.

Two parts are not worth automating: trendlines and chart patterns. They are subjective and low value, and Cowen uses patterns sparingly. Keep them as manual reading or annotations.

### Cited Findings
- **TradingView Zig Zag:** built on pivot highs and lows, with a percentage reversal threshold — [TV Help: Zig Zag](https://www.tradingview.com/support/solutions/43000591664-zig-zag/)
- **ATR / standard-deviation variants:** [ZigZag With ATR Filter](https://www.tradingview.com/script/ls35sRAp-ZigZag-With-ATR-Filter-vnhilton/), [Volatility ZigZag](https://in.tradingview.com/script/KhYwBes4/)
- **npm libraries:**
  - `trading-signals` (TypeScript) includes a Zig Zag indicator, MACD and RSI — [trading-signals README](https://app.unpkg.com/trading-signals@8.2.1/files/README.md)
  - `technicalindicators` has RSI, MACD, Heikin-Ashi and Renko, with batch `calculate` and streaming `nextValue` — [npm technicalindicators](https://www.npmjs.com/package/technicalindicators)
  - `thaw-ta-math` includes zigzag — [npm thaw-ta-math](https://www.npmjs.com/package/thaw-ta-math)
- **Python libraries:**
  - The original `pandas-ta` is rated inactive, with no PyPI release in 12 months — [Snyk advisor](https://snyk.io/advisor/python/pandas-ta)
  - A README notice surfaced in search said it would be archived unless it got significant support by 1 Jul 2026 — [pandas-ta GitHub](https://www.github.com/twopirllc/pandas-ta/issues)
  - The fork `pandas-ta-classic` says it is actively developed — [PyPI pandas-ta-classic](https://pypi.org/project/pandas-ta-classic/)
- **Cowen's use:**
  - Patterns sparingly, and he dismisses head-and-shoulders calls — [catalog.json line 44](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
  - Market structure is read from sequential swing highs and lows — [catalog.json line 13](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)

### Inferences
- **Market structure (M effort).**
  - Run a percentage zigzag (for example 10–15%) on weekly closes, or an ATR zigzag on Bitstamp daily highs and lows.
  - Label each pivot against the previous pivot of the same type. Show "downtrend" while the latest high is LH and the latest low is LL, and flag the first HL as a candidate "confirmed higher low".
  - A pivot confirmed by R right-hand bars arrives R bars late. On weekly data with R = 2–3 that is a 2–3 week lag, which fits Cowen's weekly-close discipline.
  - About 50 lines of our own TypeScript, or `trading-signals` if a maintained dependency is preferred.
- **Support/resistance (M–L effort).**
  - Cluster pivot prices into bands of about ±1.5%, scored by touches and recency.
  - Add round numbers ($60K, $70K, $80K) and prior cycle highs.
  - Mark a level "flipped" after two consecutive weekly closes on the other side, mirroring Cowen's "second weekly close" confirmation.
  - Show the candidates beside a small curated list (for example $83K, $74–75K and $60K from the catalog). An automatic list will not match his exact levels.
- **Trendlines and patterns:** skip. Automated fits are possible, but too subjective to match Cowen's reading.

### Gaps
- Whether `pandas-ta` was actually archived after 1 Jul 2026 was not confirmed.
- The npm libraries' ZigZag and pivot APIs were not inspected beyond their READMEs and listings.
- No benchmark was found comparing automatic support/resistance detection with discretionary levels.

## Q5. CME gaps: where can CME BTC futures daily data be obtained for free, and are there free gap trackers?

### Takeaway
Free options exist: Yahoo `BTC=F` (unofficial endpoint, history from 2017-12-18) and open-source TradingView gap trackers.

CME announced and then launched 24/7 crypto futures trading (scheduled for 29 May 2026; launch release dated 1 Jun 2026). Even so, Yahoo's feed still shows an hourly hole for the whole New York Saturday and Friday-to-Monday jumps of the same size as before the launch. Whether this comes from Yahoo's feed or from real CME behaviour is unresolved.

The recommendation is SKIP, because Cowen mentioned gaps once and dismissed them ("gap boys"). It does not rest on the 24/7 change.

### Cited Findings
- **CME 24/7 launch:**
  - Round-the-clock crypto futures and options were scheduled to start "May 29" 2026, "pending regulatory review" — [The Block, 19 Feb 2026](https://www.theblock.co/news/markets/2026-02-19-cme-group-launch-24-7-crypto-futures-options-trading-may-29-390491)
  - CME's release dated 1 Jun 2026 is titled "CME Group Announces Launch of 24/7 Cryptocurrency Futures and Options Trading" (only the title and snippet were seen; the page timed out) — [CME press release](https://www.cmegroup.com/media-room/press-releases/2026/6/01/cme_group_announceslaunchof247cryptocurrencyfuturesandoptionstra.html)
  - The plan was first announced in Oct 2025 — [The Block, 2 Oct 2025](https://www.theblock.co/post/373240/cme-make-crypto-futures-always-on-24-7-trading-2026)
  - A search snippet attributed to Schwab mentions a daily maintenance window and a two-hour weekend maintenance period (the page returned 403) — [Schwab](https://workplace.schwab.com/story/cme-launches-overnight-crypto-derivatives-trading)
- **Yahoo hourly `BTC=F` bars, same pattern before and after the launch:**
  - Before (16–17 May 2026): Saturday hours 00–03 UTC, Sunday 04–23 UTC.
  - After (5–6 and 12–13 Dec 2026): Saturday 00–04 UTC, Sunday 05–23 UTC.
  - Either way there are no bars for the New York Saturday.
  - Sources: [Yahoo hourly probe, 15–27 May 2026](https://query1.finance.yahoo.com/v8/finance/chart/BTC%3DF?period1=1778803200&period2=1779840000&interval=1h), [Yahoo hourly probe, last 7 days](https://query1.finance.yahoo.com/v8/finance/chart/BTC%3DF?range=7d&interval=1h)
- **Yahoo daily `BTC=F` bars:** weekday-only. Friday-close to Monday-open jumps continue after the launch:
  - After: +2.45% (8 Jun), +2.74% (15 Jun), −5.00% (16 Nov) and +4.80% (23 Nov 2026).
  - Before: −3.87% (20 Apr) and +3.65% (16 Mar 2026).
  - Source: [Yahoo daily probe, 1 Mar – 17 Dec 2026](https://query1.finance.yahoo.com/v8/finance/chart/BTC%3DF?period1=1772323200&period2=1797465600&interval=1d)
- **Trackers:**
  - "Bitcoin CME Gap Tracker" by Yaroslav_Krasko (open-source, published 19 Aug 2023) — [TV Jt98nEya](https://www.tradingview.com/script/Jt98nEya-Bitcoin-CME-Gap-Tracker)
  - ClearViewLabs "CMEGap" (protected) — [TV VxuOttlu](https://cn.tradingview.com/script/VxuOttlu-CMEGap-Daily-Gap-Levels-for-Bitcoin-by-ClearViewLabs)
  - CoinGlass CME page (contents not verified) — [CoinGlass](https://www.coinglass.com/pro/cme/chart)
- **Cowen:** "I call them the gap boys… gaps by themselves don't mean that the bear market has to continue" — [transcript 050](file:///E:/EC/BinanceDashboard/Transcript/transcripts_164/050_2026-09-09_v-36sjL7KSs_Bitcoin_Bull_Case_Vs_Bear_Case.txt)

### Inferences
- **SKIP.** If it is ever wanted, a historical overlay (`Monday open − Friday close` from Yahoo daily bars, marked "filled" when later traded through) is M effort on an unofficial endpoint. Any post-May-2026 gaps should be labelled "meaning uncertain".

### Gaps
- **CME's own data:** not checked. Whether CME bars (CME DataMine or TradingView `CME:BTC1!`) still show weekend gaps after 29 May 2026 is unknown.
- **The Saturday hole:** whether Yahoo's missing Saturday reflects a real CME halt or Yahoo's feed handling is unknown.
- **Trading rules:** CME's text on maintenance windows and on how weekend trades are assigned to trade dates was not read.
- **Cowen's 2026 gaps:** whether either gap he cited on 9 Sep 2026 formed after 29 May cannot be determined from the transcript.

## Q6. Which free websites already show these exact charts?

### Takeaway
- **Bitbo** shows the most of this group for free: 50W MA, 200W MA, 50/200D MA, monthly and daily RSI, and Pi Cycle.
- **LookIntoBitcoin**, back under that name after two years as Bitcoin Magazine Pro, shows Pi Cycle, as do **Blockchain.com** and **CoinMarketCap**.
- **The Bull Market Support Band** exists only as TradingView community scripts.

None of these sites offers free bulk data. The LookIntoBitcoin API is paid, and Bitbo does not state its API terms.

### Cited Findings
- **Bitbo:** free charts at `/50w-ma/`, `/ma-200w/`, `/sma1458/` (1458 Day MA heatmap), `/50-200-day-ma/`, `/monthly-rsi/`, `/daily-rsi/`, `/pi-cycle-top/` and `/pi-cycle-top-estimate/`.
  - Not listed: Bull Market Support Band, 100W MA, BTC volatility, trading volume or CME charts.
  - The site says "View charts, 100% free" and mentions "the API and downloads" without terms.
  - Source: [charts.bitbo.io](https://charts.bitbo.io/)
- **LookIntoBitcoin:**
  - The site says "operating for two years as Bitcoin Magazine Pro… we have now returned to our roots as Look Into Bitcoin" — [lookintobitcoin.com](https://lookintobitcoin.com/)
  - Pi Cycle chart page — [LookIntoBitcoin Pi Cycle](https://www.lookintobitcoin.com/charts/pi-cycle-top-indicator/)
  - The API is part of the Professional plan; commercial use needs an Enterprise licence — [LookIntoBitcoin API](https://www.lookintobitcoin.com/api/)
- **Blockchain.com:** free Pi Cycle Top chart, credited to Philip Swift — [blockchain.com](https://www.blockchain.com/explorer/charts/pi-cycle-top-indicator)
- **CoinMarketCap:** "Crypto Market Cycle Indicators" page (Pi Cycle, Puell, Rainbow) — [CMC](https://coinmarketcap.com/charts/crypto-market-cycle-indicators)
- **Glassnode Studio:** Pi Cycle Top and technical pricing models (200W SMA) pages exist; the plan tier was not verified — [Glassnode Pi Cycle](https://studio.glassnode.com/charts/indicators.PiCycleTop?a=BTC), [Glassnode pricing models](https://studio.glassnode.com/charts/btc-technical-pricing-models)
- **TradingView:** community scripts for the Bull Market Support Band, Pi Cycle and CME gaps (Q1). Data is display-only — [TradingView Policies](https://in.tradingview.com/policies)

### Inferences
- Use Bitbo and LookIntoBitcoin as by-eye cross-checks for our computed Pi Cycle, 50W and 200W values. The dashboard should keep serving its own computed series.

### Gaps
- **CoinGlass:** its Pi Cycle and 200W pages were not verified.
- **Bitbo:** API and download pricing is unknown.
- **LookIntoBitcoin:** whether the Pi Cycle chart is free without login was not confirmed from the rendered page.
