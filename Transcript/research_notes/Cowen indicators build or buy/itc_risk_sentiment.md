# ITC risk metrics, dashboards and tools, and Cowen's sentiment measures: obtain or replicate? (research notes, 17 Dec 2026)

Conventions used throughout. **Effort**: S = up to 2 dev-days, M = about 1-2 weeks, L = multi-week or new infrastructure (own node or indexer). **Recommendation**: BUILD (open replica from free data), USE FREE SOURCE, BUY (only via a paid service) or SKIP. **Transcript citations** link to Cowen's YouTube videos at the timestamp. Auto-captions often drop the leading "0." of a reading ("7.8" means about 0.78 on the 0-1 scale), so readings are given as approximate 0-1 values, preferring the normalized figures in the local catalog. **Endpoint tests** marked "verified 17 Dec 2026" were run directly with curl on that date.

## Overview: verdict per item

### Takeaway
None of ITC's metrics or dashboards can be obtained programmatically. ITC sells Standard (from $49/month on sale) and Pro (from $109/month on sale) subscriptions, and no plan lists an API, export or data feed. Every item can be approximated from free data except ITC's exact readings. The best-specified and cheapest builds are price risk (already built), the business-cycle chart (formula stated on video), the recession and liquidity dashboards (FRED and OECD inputs), and the DCA and presidential tools. Social risk and the whale score can only be partly rebuilt, because their key inputs have no free history.

### Cited Findings
- ITC's plan list on 17 Dec 2026 has no mention of "API", "export" or "CSV". The only "download" is the mobile app — [ITC homepage](https://intothecryptoverse.com/)
- Cowen named the constituents of on-chain risk and social risk, and said summary risk combines price, on-chain and social risk — [Cowen, 13 Jun 2026, 30:58](https://www.youtube.com/watch?v=hx_neha7BVQ&t=1858s)
- Summary risk is "made up of like 40 different indicators" — [Cowen keynote, 7 Dec 2026, 40:37](https://www.youtube.com/watch?v=ZOhxuPP4Hk0&t=2437s)
- Cowen listed the whale-score inputs, and his team, not Cowen himself, coded it — [Cowen, 4 Dec 2026, 1:58](https://www.youtube.com/watch?v=RXdyoj1V_mA&t=118s)
- Cowen stated the business-cycle chart formula outright — [Cowen, 26 Mar 2026, 3:43](https://www.youtube.com/watch?v=efzBx985xbU&t=223s)
- He named the liquidity-risk input classes: DXY, global net liquidity and credit spreads — [Cowen keynote, 7 Dec 2026, 15:04](https://www.youtube.com/watch?v=ZOhxuPP4Hk0&t=904s)

### Inferences
Project constraint: the team has no ITC subscription, and every number must come from public data and be labelled an open approximation. So "BUY" below means "obtainable only by paying". It is not a recommendation to subscribe.

| Item | Recommendation | Confidence | Effort | Main blocker |
|---|---|---|---|---|
| ITC Summary Risk | BUILD an open analog (exact ITC value = BUY only) | Medium (feasible), Low (fidelity) | M | ~40 inputs and weights unpublished; social inputs lack free history; our current on-chain composite is mostly price-derived, so an equal-weight summary would be ~53% price |
| Price Risk | BUILD (exists; refine) | Medium | S | ITC formula unpublished; our constants (374 d, 0.395) untraceable, and 374 days is not 50 weeks |
| On-chain Risk | BUILD (realign our composite to Cowen's 7 inputs) | Medium | M | Terminal price and thermocap only via BGeometrics (free: 15 req/day, last 4 years, personal use); "miner cap" undefined; licence terms |
| Fee Risk | BUILD (exploratory) | Low | S | Definition unknown |
| Social Risk | BUILD partial | Medium | M | Google Trends API is a gated alpha (5-yr window); no free history for app rank, YouTube subs, X followers |
| Social Interest | USE FREE SOURCE (Wikipedia; YouTube views via quota-free channel RSS) + BUILD a daily logger | Medium | S-M | Same as above |
| Whale Activity Score / dashboard | BUILD a partial proxy (CoinMetrics flows + BGeometrics balance bands, CDD, mean inflow size); full score = BUY | Low-Medium | M proxy / L full | No free size-banded transfer counts, cohort or coin-age inflow shares, or exchange labels; BGeometrics free tier = 4 years, personal use |
| Liquidity Risk Dashboard | BUILD | Medium | M | Weights unknown; FRED HY spread history cut to 2023+; FX for non-US central banks |
| Recession Risk Dashboard | BUILD | High (feasibility) | S-M | ISM and Conference Board LEI are licensed; use free substitutes |
| Business Cycle chart | BUILD | High | S | Operator grouping ambiguous; FRED S&P 500 only 10 years |
| Workbench | SKIP (USE FREE SOURCE: FRED graphs, TradingView) | High | none | Pro-only, nothing unique |
| DCA simulation tool | BUILD (dynamic DCA backtest); plain DCA = USE FREE SOURCE (ITC free tier) | High | S | None |
| Presidential returns tool | BUILD | High | S | ICE DXY vs free broad-dollar proxy |
| Crypto Fear & Greed | USE FREE SOURCE (already integrated) | High | S | Attribution next to data |
| Crowd sentiment / polls | SKIP as a replica; USE FREE SOURCE proxies (Binance long/short, F&G) | Medium | S | Polls have no feed; long/short history only ~30 days |
| Asset-weighted sentiment | SKIP (or BUY Santiment) | Low | none | Provider unidentified |
| BitInfoCharts rich list | USE FREE SOURCE (link out); SKIP automation | Medium | S | No API found; ToS unchecked |
| ITC platform | BUY only for manual validation; unusable as a data feed | High | none | No API/export; project has no subscription |

### Gaps
- Which ITC tier contains the Whale Watching, Liquidity Risk, Recession Risk and Business Cycle dashboards. The homepage does not say.
- The weights and normalization behind any ITC score. None were found in any public source.

## ITC platform: current plans and prices, and whether any API, export or partner feed exists

### Takeaway
On 17 Dec 2026, ITC's homepage listed Standard ($59/month list, $49 on sale; $449/year on sale) and Pro ($139/month list, $109 on sale; $1,099/year on sale; $12,999 lifetime). Lite and Direct Access tiers were listed without prices. Nothing on the page offers an API, CSV export or data feed, so ITC numbers can only be read by eye.

### Cited Findings
- Standard plan: monthly $59 list / $49 sale; 6 months $299 / $249; yearly $559 / $449 (≈$37.42/month); no lifetime option — [ITC homepage, fetched 17 Dec 2026](https://intothecryptoverse.com/)
- Pro plan: monthly $139 / $109 sale; 6 months $749 / $599; yearly $1,399 / $1,099 (≈$91.58/month); lifetime one-time $12,999 — [ITC homepage](https://intothecryptoverse.com/)
- Standard: "200+ charts and 10 tools", "All risk indicators and historical charts", DCA simulator. Pro: "450+ charts and 15+ tools & dashboards", Workbench (Pro only), Macroeconomics section, private Telegram alerts. Direct Access: Pro plus monthly one-to-one video calls (no price shown). Lite: weekly newsletter, 5 charts, 1 tool (no price shown) — [ITC homepage](https://intothecryptoverse.com/)
- The page never mentions "API", "export" or "CSV". The only "download" is the mobile app, to "check risk, charts and alerts on the go" — [ITC homepage](https://intothecryptoverse.com/)
- The shop also sells a lifetime "Premium" subscription at $12,999 (search-result snippet; page not fetched) — [ITC shop](https://intothecryptoverse.com/shop/); [lifetime product](https://intothecryptoverse.com/product/subscription-to-the-premium-list-lifetime/)
- A third-party directory quotes older prices (Standard $49/month, Pro from $99/month, Lifetime $9,999). These conflict with the official page and are probably outdated — [Finnotes](https://finnotes.org/publications/into-the-cryptoverse)
- Cowen says ITC has a free tier, and equal-amount DCA in the simulator is free — [Cowen, 13 Jun 2026, 19:58](https://www.youtube.com/watch?v=hx_neha7BVQ&t=1198s)
- In mid-2026 he promoted an "Into the Cryptoverse Premium" sale — [Cowen, 27 Jun 2026, 0:13](https://www.youtube.com/watch?v=OYcGIifaO4Q&t=13s)
- ITC video transcripts are republished on Rosetta (text only, not data) — [Rosetta ITC page](https://rosetta.to/u/intothecryptoverse/bitcoin-risk-metric-2022-04-14)

### Inferences
- **Availability**: paid subscription, with charts viewed in the web or mobile app. No programmatic access was found, so buying gets eyes on the charts, not data. **Method known**: n/a. **Effort**: none. **Blockers**: no API; the project has no subscription.
- **Recommendation: BUY only for validation.** One month of Standard ($49 on sale) would be the cheapest way to compare our open approximations against ITC's real risk charts by eye. Standard includes "All risk indicators and historical charts". Otherwise SKIP. **Confidence**: High that there is no public API or export. That is based on the pricing page and the absence of any search hit. It does not prove there are no private partner deals.

### Gaps
- ITC's terms of service and help centre were not retrieved, so it is unverified whether scraping or redistributing ITC charts is prohibited. Assume it is.
- The tier of each dashboard (whale, liquidity, recession, business cycle, presidential) is not stated.
- The Lite tier's price is not shown. It is probably the free tier Cowen mentions, but that is unconfirmed.

## ITC Risk Metric: summary risk and price risk (what ITC has said about the method, and the open replications)

### Takeaway
In the ITC statements found (Rosetta transcripts of 2020 and 2022 videos, plus 2026 videos), price risk is described only as a price-only 0-1 score that "accounts for diminishing returns". The 2020 video adds that the price levels of the risk bands move with "price and volatility and ... time". No source found gives its moving-average window, log transform, normalization, or any volatility input. So "a time-weighted, normalized log ratio to a long moving average" is consistent with ITC's statements but not confirmed by them. Summary risk combines price, on-chain and social risk from "like 40 different indicators", with unpublished weights. Our dashboard's formula, ln(price / 374-day SMA) × t^0.395 with running min/max, is a causal community-style approximation, and none of its constants traces to ITC.

### Cited Findings
- **What ITC said in 2020**:
  - "we've tweaked the risk metric to account for diminishing returns"
  - levels "constantly change depending on bitcoin's price and volatility and ... the time it's taking"
  - "it just automatically adjusts to wherever we are within that phase of bitcoin's life"
  - "this risk metric goes from zero to one"
  - The transcript does not mention moving averages — [ITC video transcript, 24 Nov 2020](https://rosetta.to/u/intothecryptoverse/bitcoin-risk-to-better-time-entries-and-exits)
- **What ITC said in 2022**:
  - The metric "doesn't include any on-chain data" and "doesn't include any social metrics or derivatives data".
  - It "accounts for diminishing returns" and runs 0-1 on daily data (an hourly reading of 0.94 is mentioned).
  - It gives no formula — [ITC video transcript, 14 Apr 2022](https://rosetta.to/u/intothecryptoverse/bitcoin-risk-metric-2022-04-14)
- **What Cowen said in 2026**: "You have your price risk, your onchain risk, and your social risk. And if you combine all of them into a single risk metric, you get what I call the summary risk" — [Cowen, 13 Jun 2026, 31:29](https://www.youtube.com/watch?v=hx_neha7BVQ&t=1889s)
- Summary risk is "made up of like 40 different indicators". About every four years "this risk metric resets below 0.2, which is where we are now" — [Cowen keynote, 7 Dec 2026, 40:37](https://www.youtube.com/watch?v=ZOhxuPP4Hk0&t=2437s)
- **How he uses it**:
  - Below 0.3 is his "ideal zone" this cycle. Risk sat below 0.3 for only about 5 days, in late June and early July 2026, and was in the 0.4s in January 2026.
  - Price risk has reached about 0.1 every cycle before the next bull market.
  - Dynamic DCA: $100 per buy at 0.2-0.3, $200 at 0.1-0.2, $300 at 0-0.1 — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Replication: "Benjamin Cowen's Simplified Risk Metric"** by jacdr, open source, 2 Apr 2022. The author writes: "Originally created by the great Benjamin Cowen. I just put his idea to code." The formula is not shown in the page text — [TradingView](https://www.tradingview.com/script/H4iCbDci-Benjamin-Cowen-s-Simplified-Risk-Metric)
- **Replication: "Bitcoin Risk Metric II"** by oakleywood, 6 Feb 2022, updated 25 Feb 2022.
  - It is "the average of three normalized metrics": (BTC − 4-year MA)/std dev; ln(BTC / 20-week MA); and 50-day MA / 50-week MA.
  - It is normalized "through normalization functions of time", which are not specified.
  - History runs from 2014, and the script makes no claim to be Cowen's — [TradingView](https://www.tradingview.com/script/8HsNtCbh-Bitcoin-Risk-Metric-II)
- **Replication: "Risk Metric"** by PseudoNakamoto21, built on foosmoo's Risk Metric v2.2 (MPL-2.0).
  - It uses a 200-period SMA, with an upper bound of 3.0 × SMA × a scale that decays over time and a lower bound of 0.35 × SMA.
  - Risk is the log position of price between the bounds, clamped to 0-1.
  - The constants are fixed and hand-tuned: "Nothing refits itself to recent price."
  - It does not mention Cowen — [TradingView](https://www.tradingview.com/script/IHAE4oN1-Risk-Metric/)
- **Replication: "BTC Risk"**, protected source. It rescales the log distance between price and a 377-day SMA to 0-1 — [TradingView](https://in.tradingview.com/script/qbFA1YBY-BTC-Risk)
- **Other community attempts**: one divides price by a 400-day SMA and multiplies by an "exponentially increasing variable" for diminishing returns. Its author calls it "definitely not correct" and says they "normalized the data as best as I could" — [TradingView "benjamin" script listing](https://www.tradingview.com/scripts/benjamin/)
- **Regression-based scripts**: panpanXBT's BTC Risk Metric uses a regression fair value plus residuals — [TradingView](https://in.tradingview.com/script/MyMoj4Pg-panpanXBT-BTC-Risk-Metric). "Bitcoin 1-Year Running ROI Risk Metric" fits bounding curves to historical cycle extremes — [TradingView](https://in.tradingview.com/script/o0RPe8Jb-Bitcoin-1-Year-Running-ROI-Risk-Metric/)
- **No GitHub or Python replica**: none of Cowen's metric was found. The closest open-source Python composite is CBBI, a different index that uses MVRV-Z, the 2-year MA and others — [GitHub Zaczero/CBBI](https://github.com/Zaczero/CBBI)
- **Our implementation**:
  - raw_t = ln(P_t / SMA374_t) × (t+1)^0.395, normalized by the running min and max up to day t.
  - The code comment calls the window "50-week (~374 day)".
  - Tests assert that a truncated series and the full series give identical values, so the score does not repaint — [indicators.ts](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts); [indicators.test.ts](file:///E:/EC/BinanceDashboard/src/lib/__tests__/indicators.test.ts)

### Inferences
- **Price risk.**
  - **Availability**: ITC Standard ("all risk indicators"), with no export. **Method known**: ITC states it is price-only, adjusts for diminishing returns and runs 0-1. The MA window, log ratio, normalization and any volatility term are unknown or proprietary.
  - **Inputs**: daily BTC close, free from Binance or CoinMetrics `PriceUSD`. **Effort**: S (already built). **Blockers**: none on data; fidelity to ITC cannot be checked without a subscription. **Recommendation**: BUILD (keep), labelled "open approximation". **Confidence**: Medium.
- **The 374-day window is not 50 weeks.** 50 weeks is 350 days, and 374 days is about 53.4 weeks. The code comment and the task brief both call it a 50-week SMA. The team should decide which window it means and fix either the constant or the label.
- **The time weight depends on where the series starts.** t is the array index, so the score shifts if the history begins on a different date. Pin the start date (CoinMetrics history is requested from 2010-07-18 in [providers.ts](file:///E:/EC/BinanceDashboard/src/lib/providers.ts), line 273) or use days since genesis.
- **Running min/max is causal but has two side effects.** Every new raw extreme is pinned at exactly 0 or 1, and the first years are poorly scaled. A burn-in, for example publishing only from 2013-14, would help.
- **How the replications' normalization affects causality**:
  - Pandas-style full-history min/max repaints.
  - Fixed hand-tuned constants (PseudoNakamoto21) compute causally but bake in hindsight calibration.
  - Regression-fitted bands (the ROI and panpanXBT scripts) repaint unless refit only on data up to each date.
- **What I could not assess**: the Pine source of the TradingView scripts could not be inspected through the fetch tool. Only their described methods were assessed, so their causality is unverified.
- **Summary risk.**
  - **Availability**: ITC only. **Method known**: ITC says it combines price, on-chain and social risk from about 40 indicators; the weights are unknown.
  - **Replica**: an equal-weight average of our causal price, on-chain and social composites (my design, not ITC's). **Effort**: M, gated by the social build. **Recommendation**: BUILD an "open summary risk", labelled as such; the exact ITC value is BUY only.
  - **Caution, price counted twice**: three of the five terms in our current on-chain composite (power-law position, Mayer multiple, 200-week ratio) are price-derived. An equal-weight mean of price, on-chain and social would then be about (1 + 0.6 + 0) / 3 ≈ 53% price-driven. Realign the on-chain composite to Cowen's inputs first (see On-chain risk).
  - **Confidence**: Medium on feasibility, Low on matching ITC.
  - Cowen's thresholds (0.3, 0.2, 0.1) are on ITC's scale. Per the project rule, show our readings at past tops and bottoms rather than calibrating to his numbers.

### Gaps
- I found no public source for the 374-day window or the 0.395 exponent in our code. Searches of TradingView and GitHub found nothing. Do not attribute these constants to ITC.
- ITC has not said (in any source found) whether it uses log ratios, which moving average, how "volatility" enters, or whether past values repaint.
- The full list of about 40 summary-risk inputs and their weights is unknown.
- I could not read the code of jacdr's "Simplified Risk Metric", so its formula and causality are unknown.

## On-chain risk

### Takeaway
Cowen has named all seven inputs: Puell multiple, MVRV, MVRV-Z, transaction fees, terminal price, market cap / thermocap, and miner cap / thermocap. Five can be built from the free CoinMetrics community API. Terminal price needs coin-days-destroyed (CDD) data, which that tier lacks, but BGeometrics serves terminal price, thermocap and CDD directly (free tier: 15 requests a day, last 4 years, personal use). "Miner cap" has no public definition. How ITC combines the inputs is not published, beyond Cowen saying they are combined into one 0-1 score.

### Cited Findings
- The inputs, in Cowen's words: "the onchain risk is made up of the Puell multiple, the market value to realize value, the MVRVZ score, transaction fees, terminal price, market cap to thermal cap ratio, and the miner cap to thermal cap ratio" — [Cowen, 13 Jun 2026, 30:58](https://www.youtube.com/watch?v=hx_neha7BVQ&t=1858s)
- **Usage and levels**:
  - He built it as a 0-1 composite so he does not have to judge each metric separately.
  - Every earlier capitulation low came with on-chain risk below 0.1.
  - Readings: 0.198 (June 2026), about 0.21 (mid-November), 0.175 (20 Nov) and 0.16-0.18 (December) — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- "The terminal price risk is now below 0.1" — [Cowen, 5 Dec 2026, 2:36](https://www.youtube.com/watch?v=5q_YyGSPpf8&t=156s)
- **CoinMetrics community BTC catalog** has 31 metrics (verified 17 Dec 2026), all daily:
  - **Included**: AdrActCnt, AdrBalCnt, BlkCnt, CapMVRVCur, CapMrktCurUSD, CapMrktEstUSD, FeeTotNtv, FlowInExNtv/USD, FlowOutExNtv/USD, HashRate, IssTotNtv/USD, PriceUSD, ROI1yr/30d, SplyCur, SplyExNtv/USD, SplyExpFut10yr, TxCnt, TxTfrCnt, volume_reported_spot_usd_1d.
  - **Missing**: CapRealUSD, CDD, miner-revenue history, size bands and balance bands — [CoinMetrics catalog](https://community-api.coinmetrics.io/v4/catalog-v2/asset-metrics?assets=btc&page_size=10000)
- CoinMetrics community data is licensed CC BY-NC 4.0 (non-commercial). The limit is 10 requests per 6-second sliding window per IP — [Coin Metrics community data docs](https://docs.coinmetrics.io/packages/coin-metrics-community-data); [Coin Metrics Terms](https://coinmetrics.io/?p=16175)
- **BGeometrics free tier**:
  - Limits: 8 requests/hour and 15/day.
  - Permitted use: "personal projects, research, and evaluation".
  - Commercial delivery: "Any platform, application, or service that delivers BGeometrics API data to end users ... requires the Professional plan" — [BGeometrics terms](https://bgeometrics.com/terms)
  - The pricing page (fetched 17 Dec 2026) shows Free at $0 with "10 req/hour, 15/day" (the terms say 8/hour) and "Historical data limited to the last 4 years". Paid tiers hide their prices: Advanced 200/hour, Premium 500/hour, Premium+ 1,000/hour, Business 6,000/hour. Business includes a Commercial Publishing add-on ("Publish charts based on our metrics", but "No reselling or redistributing the underlying data"). Professional (custom price) includes "Commercial redistribution rights". An earlier search snippet gave Advanced as 1,000/hour, which is now Premium+'s limit — [BGeometrics pricing](https://portal.bgeometrics.com/pricing)
  - The free-features page says "last 4 years" of data but labels the plan "Free $8 / month", which conflicts with the pricing page — [BGeometrics free features](https://portal.bgeometrics.com/bguser/free-features.html)
- **BGeometrics endpoint list**: the OpenAPI spec lists 375 `/v1/` paths (verified 17 Dec 2026). They include `terminal-price`, `balanced-price`, `thermo-cap`, `thermocap-multiple`, `puell-multiple`, `mvrv-zscore`, `realized-cap`, `cdd`, `cdd-90dma`, `supply-adjusted-cdd`, `fee-revenue-pct` and `fee-market` — [BGeometrics OpenAPI spec](https://api.bitcoin-data.com/v3/api-docs)
- The dashboard already pulls CoinMetrics community data from 2010-07-18 and BGeometrics reserve risk (free tier, cached 12 h) — [providers.ts](file:///E:/EC/BinanceDashboard/src/lib/providers.ts)

### Inferences
- **Availability**: ITC only. **Method known**: ITC states the inputs; the combination is unknown, though Cowen's whale-score description suggests ITC weights normalized sub-scores.
- **Inputs from free CoinMetrics data** (standard definitions; my derivations):
  - realized cap = CapMrktCurUSD / CapMVRVCur
  - MVRV-Z = (market cap − realized cap) / std(market cap), using an expanding std for causality
  - Puell = IssTotUSD / its 365-day mean
  - fees in USD = FeeTotNtv × PriceUSD
  - thermocap = cumulative sum of (IssTotUSD + fees in USD), giving market cap / thermocap
- Terminal price and thermocap come straight from BGeometrics (`/v1/terminal-price`, `/v1/thermo-cap`, `/v1/thermocap-multiple`). The free tier's 4-year window is too short to normalize against earlier cycles. Use the CoinMetrics-derived thermocap for long history; terminal price needs a paid backfill or our own node. "Miner cap" is undefined and should be skipped.
- **Our existing composite against Cowen's inputs**: the dashboard's on-chain composite (power-law position, MVRV-Z, Puell, Mayer multiple, 200-week ratio) shares only MVRV-Z and Puell with his list. It lacks MVRV, fees, terminal price and both thermocap ratios. Power-law position, Mayer multiple and the 200-week ratio are all price-derived, so the composite is about 60% price. Move those three to the price side (or drop them) and add MVRV, market cap / thermocap and a fee term.
- **Composite**: normalize each input causally (an expanding percentile of the log value, with optional time decay), then take the mean.
- **Effort**: M. **Blockers**: no CDD; licences, since CC BY-NC and BGeometrics' personal-use terms may not cover a dashboard delivered to a client. **Recommendation**: BUILD. **Confidence**: Medium.

### Gaps
- ITC's weights and normalization, and its definition of "miner cap".
- BGeometrics' paid-tier prices (hidden on the pricing page), and its exact free-tier rate (10/hour on the pricing page, 8/hour in the terms).
- Whether showing the dashboard to the client counts as "commercial" under CC BY-NC or BGeometrics' terms. That is a legal question I did not research.

## Fee risk

### Takeaway
Fee risk is an ITC 0-1 score based on network transaction fees, and no definition has been published. Transaction fees are a named on-chain-risk input, so fee risk is probably that component shown alone. That is an inference, not a stated fact. It can be approximated from CoinMetrics' free FeeTotNtv series.

### Cited Findings
- Catalog definition: "ITC's risk score based on transaction fees paid on the network (proprietary)". It has two mentions, September-December 2026 — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- "Transaction fees" is one of the seven on-chain-risk inputs — [Cowen, 13 Jun 2026, 30:58](https://www.youtube.com/watch?v=hx_neha7BVQ&t=1858s)
- FeeTotNtv is available daily on the CoinMetrics community API (fee mean and median are not) — [CoinMetrics catalog](https://community-api.coinmetrics.io/v4/catalog-v2/asset-metrics?assets=btc&page_size=10000)
- BGeometrics serves `fee-revenue-pct` and `fee-market` (free tier: last 4 years, personal use) — [BGeometrics OpenAPI spec](https://api.bitcoin-data.com/v3/api-docs)

### Inferences
- **Availability**: ITC only. **Method known**: unknown. **Inputs**: FeeTotNtv × PriceUSD (CoinMetrics, free).
- **Candidate definitions** to test, none confirmed:
  - (a) causal percentile of log fees in USD, with time decay;
  - (b) fees as a share of miner revenue, fees / (fees + IssTotUSD). BGeometrics serves this directly as `/v1/fee-revenue-pct`; CoinMetrics gives a longer free history.
- **Effort**: S. **Blockers**: the definition. **Recommendation**: BUILD (exploratory, clearly labelled). **Confidence**: Low on matching ITC.

### Gaps
- ITC's formula. The catalog also has no fee-risk readings from Cowen to compare against.
- mempool.space (the free fee and mempool API) timed out from our environment on 17 Dec 2026 (HTTP 000), so its limits could not be verified.

## Social risk and social interest (and free data for the social inputs)

### Takeaway
Cowen has named the social-risk inputs: Google Trends, the Coinbase app ranking, YouTube subscribers and views of crypto channels, X followers of analysts, exchanges and layer-1s, and Wikipedia pageviews. He combines them into one 0-1 metric. Only Wikipedia pageviews has free, long history (per article since July 2015). The official Google Trends API is still an application-gated alpha with a rolling 5-year window, and pytrends is archived. App rank, YouTube and X provide only current snapshots, so a replica has to start logging now. Full history is only available from paid trackers.

### Cited Findings
- **Constituents (three videos)**:
  - "Google Trends, the Coinbase app ranking, YouTube subscribers and views ... Twitter followers to analyst exchanges and layer 1's" — [Cowen, 13 Jun 2026, 31:07](https://www.youtube.com/watch?v=hx_neha7BVQ&t=1867s)
  - The same list plus "Wikipedia page views", with "we can just simply combine them into a single risk metric" — [Cowen, 18 Jun 2026, 4:08](https://www.youtube.com/watch?v=gAf6tPzkcgg&t=248s) and [4:48](https://www.youtube.com/watch?v=gAf6tPzkcgg&t=288s)
  - The same list again — [Cowen, 23 Jul 2026, 2:06](https://www.youtube.com/watch?v=UIv9IQ4uXEA&t=126s)
- YouTube views to the tracked channels averaged "3 to four million views a day" at the peak and "around 358,000" now — [Cowen, 23 Jul 2026, 2:22](https://www.youtube.com/watch?v=UIv9IQ4uXEA&t=142s)
- **Levels from the catalog** — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json):
  - Social risk was about 0.25 in July 2026 (2018: ~0.25; July 2022: ~0.5) and about 0.2 in August 2026. It has trended down since November 2024.
  - Social interest was about 0.099 in December 2026, near the 2018 low (~0.1).
  - Crypto YouTube channels went from gaining 40-60K subscribers a week in 2021 to losing 400-500 a week in 2026.
- **Google Trends API**:
  - Launched as an alpha on 24 Jul 2025, with access opened "on a rolling basis to a limited number of developers".
  - It gives "a rolling window of the last 5 years" with consistent scaling — [Google Search Central blog](https://developers.google.com/search/blog/2025/07/trends-api)
  - The early-access page in Dec 2026 still says "We're now accepting applications for alpha testers" and "As we can't open the API for everyone yet". It offers daily, weekly, monthly and yearly aggregation, and states no quotas — [Google Trends API early access](https://developers.google.com/search/apis/trends)
- **pytrends**: the GitHub repo is archived, its last push was 10 Aug 2024, and it describes itself as a "Pseudo API for Google Trends" (verified 17 Dec 2026) — [GitHub API: GeneralMills/pytrends](https://api.github.com/repos/GeneralMills/pytrends); [repo](https://github.com/GeneralMills/pytrends)
- **YouTube Data API v3**: the default quota is 10,000 units/day. channels.list and videos.list each cost 1 unit; search.list has its own bucket of 100 calls/day — [YouTube quota costs](https://developers.google.com/youtube/v3/determine_quota_cost)
- **YouTube subscriber counts** are abbreviated to 3 significant figures for channels above 1,000 subscribers, including through the public API, since September 2019 — [PPC Land](https://ppc.land/youtube-starts-to-abbreviate-public-64df3ea5e36c17001bef0fd8); [Rival IQ](https://help.rivaliq.com/en/articles/9788197-why-youtube-subscriber-counts-are-rounded); [Social Blade example](https://socialblade.com/blog/abbreviated-subscriber-counts-on-youtube/). This is contradicted by a package note claiming the API returns full integers — [Packagist](https://packagist.org/packages/touchstorm/youtube-subscriber-parser)
- **Wikimedia per-article pageviews** are free (verified 17 Dec 2026): the Bitcoin article had 4,295 user views on 10 Dec 2026 and 3,797 on 11 Dec.
  - The per-article series starts in July 2015 (269,067 views that month) — [Wikimedia pageviews API](https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/Bitcoin/monthly/20150101/20150901)
  - Older "legacy pagecounts" are only aggregated per project, not per article — [legacy endpoint](https://wikimedia.org/api/rest_v1/metrics/legacy/pagecounts/aggregate/en.wikipedia/all-sites/monthly/2013010100/2013030100)
- **YouTube channel RSS without quota**: the channel feed the dashboard already uses carries per-video view counts (`<media:statistics views=...>`) for the latest 15 videos, with no API key or quota. Verified 17 Dec 2026 on the dashboard's Bitcoin Strategy feed — [YouTube channel RSS](https://www.youtube.com/feeds/videos.xml?channel_id=UCfQaLLoJYaxg9ZNJVHCR9Lg); [youtube.ts](file:///E:/EC/BinanceDashboard/src/lib/youtube.ts)
- **Apple app-store rankings**:
  - The legacy iTunes RSS Top Free **Finance** feed (genre 6015) works. It returned 100 entries, updated 17 Dec 2026 04:01 PT, with Coinbase #53 and Robinhood #32 (verified) — [iTunes RSS](https://itunes.apple.com/us/rss/topfreeapplications/limit=200/genre=6015/json)
  - Apple's v2 feed (overall top-100 free, no genre filter) did not include Coinbase on 17 Dec 2026 — [Apple RSS v2](https://rss.marketingtools.apple.com/api/v2/us/apps/top-free/100/apps.json)
- **Paid app-rank trackers**:
  - Sensor Tower bought data.ai in March 2024 — [TechCrunch](https://techcrunch.com/2024/03/18/app-analytics-firm-sensor-tower-acquires-rival-data-ai/)
  - Sensor Tower publishes no rate card. A Vendr estimate puts its API add-on at $5,000-$20,000/year (third-party) — [Creatify blog](https://creatify.ai/de/blog/sensor-tower-pricing-(2026)-plans-credits-and-what-you-ll-actually-pay)
- **X API**:
  - Pricing is pay-per-use with no subscription. Post reads cost $0.005 per resource, user reads $0.010, follower/following reads $0.010, and owned reads $0.001.
  - Post reads are capped at 3M per monthly billing cycle. No free tier is described; promotional credits are offered — [X API pricing docs](https://docs.x.com/x-api/getting-started/pricing)
  - Pay-per-use was formally launched in February 2026, replacing the $200 and $5,000 fixed plans — [Gigazine](https://gigazine.net/gsc_news/en/20260209-x-api-pay-per-use); it was tested from October 2025 — [TechCrunch](https://techcrunch.com/2025/10/21/x-is-testing-a-pay-per-use-pricing-model-for-its-api/)
- **Reddit API**:
  - The Responsible Builder Policy (November 2025) made access approval-gated — [r/redditdev announcement mirror](https://r.datuan.dev/r/redditdev/comments/1oug31u/introducing_the_responsible_builder_policy_new/nrxva1s/?context=3)
  - The free tier is reportedly personal and non-commercial only, at about 100 queries per minute (third-party) — [Activepieces](https://www.activepieces.com/blog/reddit-api-access-in-2026-how-to-get-started)
  - Claims about cut-offs in 2026-27 come from a single vendor source and are unconfirmed — [redditapis.com (vendor)](https://www.redditapis.com/blogs/reddit-api-pricing-2026)
  - Reddit is not among Cowen's named inputs.
- The dashboard already uses Wikimedia daily pageviews for the Bitcoin article — [providers.ts](file:///E:/EC/BinanceDashboard/src/lib/providers.ts)

### Inferences
- **Per-input plan** (my design; costs computed from the cited prices):

  | Input | Free source and limits | History | Plan |
  |---|---|---|---|
  | Wikipedia pageviews | Free, needs a User-Agent | Jul 2015 to now | Keep (long-history anchor) |
  | Google Trends | Alpha API (5-yr window) if accepted; pytrends unreliable | Last 5 years only via API | Apply for alpha; otherwise manual periodic CSV (unverified) |
  | Coinbase iOS rank (Finance) | iTunes RSS, free | None | Log daily from now |
  | YouTube views | channels.list `viewCount`, 1 unit per call (batch up to 50 IDs); or quota-free channel RSS (per-video views, latest 15 videos) | None | Log daily; differences in channel totals give views per day. 30-50 channels cost a few units a day |
  | YouTube subscribers | Same call | None | Low value: 3-sig-fig rounding hides moves of ±500 a week on large channels |
  | X followers | User read at $0.010 each | None | Optional: 50 accounts weekly ≈ $2/month, daily ≈ $15/month |

- Inputs with only a few months of logs cannot be normalized against the 2017 and 2021 peaks. So build two layers: a long-history social risk from Wikipedia (plus Google Trends if available), and a "current-cycle" panel from the logged inputs.
- **Social risk**: **Availability**: ITC only. **Method**: inputs stated, combination unknown. **Effort**: M. **Blockers**: no free history for three of the six inputs; Trends access. **Recommendation**: BUILD partial. **Confidence**: Medium.
- **Social interest**: USE FREE SOURCE (Wikipedia, YouTube views) plus BUILD the logger. Effort S-M. Confidence Medium.

### Gaps
- Quotas for the Google Trends alpha, and whether the team would be accepted.
- A free Google Play rank feed (not checked).
- The exact channels and X accounts ITC tracks. They are not disclosed in text; the channel list appears on screen in the 23 Jul 2026 video.
- Social Blade's API pricing, for historical YouTube data (not checked).
- Whether the Data API's `subscriberCount` is exact or abbreviated today (sources conflict).
- Whether the Trends web UI still offers CSV export (not verified).
- Wikimedia's rate limits and User-Agent policy (not retrieved; requests with a generic User-Agent worked).

## Whale Activity Score and the ITC Whale Watching Dashboard

### Takeaway
Cowen read out most of the inputs (about 20) on video. They fall into four sub-tables (whale transactions, exchange activity, exchange inflow composition, holder positioning), each turned into its own 0-1 sub-score; his team built it. The free CoinMetrics tier covers only aggregate exchange inflows, outflows and balances. BGeometrics' free tier adds address-balance bands, CDD and average exchange inflow size, but only for the last 4 years and for personal use. Size-banded transfer counts, cohort and coin-age inflow shares and exchange labels need a paid vendor or our own node and indexer. A faithful replica is therefore an L-size job, and only a partial proxy is realistic (M).

### Cited Findings
- **Inputs read out by Cowen**:
  - **Whale transactions**: transaction counts above $100K and above $1M; the $1M+ share of $100K+ transactions; average whale transaction size above $100K and above $1M. Others are tracked but not weighted because "it's harder to to come up with a normalized score that makes sense".
  - **Exchange activity**: average exchange inflow size, average outflow size, normalized top-10 net exchange inflow, normalized net exchange inflow, top-10 exchange outflow share.
  - **Exchange inflow composition**: exchange whale ratio; inflow share from 100-1,000 BTC and from 1,000+ BTC holders; exchange-inflow CDD; 90-day CDD; inflow share from coins 1-5 years old and older than 5 years.
  - **Holder positioning**: supply held by 100-1,000 BTC and by 1,000+ BTC addresses; address counts holding 1-1,000 BTC and 1,000+ BTC.
  - "For each of these categories, we've created a risk metric". The whale-transactions sub-score was 0.58 at the time — [Cowen, 4 Dec 2026, 2:47-5:05](https://www.youtube.com/watch?v=RXdyoj1V_mA&t=167s)
- "I was not the one that coded this ... me and my team" — [Cowen, 4 Dec 2026, 2:37](https://www.youtube.com/watch?v=RXdyoj1V_mA&t=157s)
- **Past readings at cycle lows**:
  - About 0.9 at major lows: 2022 near $16-17K, and 2018 at $3,400 — [Cowen, 4 Dec 2026, 10:52](https://www.youtube.com/watch?v=RXdyoj1V_mA&t=652s) and [12:23](https://www.youtube.com/watch?v=RXdyoj1V_mA&t=743s)
  - "All major lows by Bitcoin occurred around a whale activity score of 0.9". It was about 0.72 on 5 Dec 2026 — [Cowen, 5 Dec 2026, 4:05](https://www.youtube.com/watch?v=2dQr6DTwdho&t=245s)
  - **Conflict**: another video puts the 2014 and 2018 spikes at about 0.78 ("spikes up to like 7.8" in captions). Treat the low-zone reading as roughly 0.78-0.9 — [Cowen, 24 Nov 2026, 24:35](https://www.youtube.com/watch?v=L62dFZxfjEk&t=1475s)
- **How he reads it**: not a risk metric, since it spikes at both tops and bottoms. 0.7 in February 2026 did not mark the low, and it read about 0.6 in early December 2026 — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **CoinMetrics community**: FlowInExNtv/USD, FlowOutExNtv/USD and SplyExNtv/USD (daily), plus TxCnt and TxTfrCnt. It has no size-banded transfers, no balance bands and no CDD (verified 17 Dec 2026) — [CoinMetrics catalog](https://community-api.coinmetrics.io/v4/catalog-v2/asset-metrics?assets=btc&page_size=10000)
- **Whale Alert**: no free tier, a 7-day trial, and these plans — [Whale Alert pricing](https://whale-alert.io/pricing.html):
  - Alerts: US$14.95/month
  - Alerts, Analytics & News: US$29.95/month
  - API Access: "from US$29.95/month" (WebSocket and REST, live and historical, 14 blockchains)
  - **Conflict**: an earlier developer-portal listing (now 404) showed a $699/month REST plan, and a competitor's blog claims that tier has 30 days of history — [DEV Community (competitor)](https://dev.to/deepbluealpha/whale-alert-api-pricing-breakdown-2995-to-699mo-and-the-free-alternatives-most-developers-240h)
- **BGeometrics free tier**: 8 requests/hour, 15/day, personal or research use only — [BGeometrics terms](https://bgeometrics.com/terms)
- **BGeometrics whale-relevant endpoints**: `balance-addr-*` bands (1, 1-10, 10-100, 100-1K, 1K-10K and 10K+ BTC), `address-cohorts`, `cdd`, `cdd-90dma`, `exchange-inflow-mean-btc`, `exchange-inflow-tx-count`, `exchange-outflow-tx-count`, `exchange-netflow-btc` and `exchange-reserve-btc`. A search of the path names for "whale", "large" and "transfer" found nothing — [BGeometrics OpenAPI spec](https://api.bitcoin-data.com/v3/api-docs)
- **BitInfoCharts**: Cowen used it in his 2022 whale-watching videos to inspect the largest addresses and when they were last active — [Cowen, 14 Aug 2026, 9:19](https://www.youtube.com/watch?v=3f7iDFfYAeg&t=559s)

### Inferences
- **Availability**: ITC dashboard only (tier unconfirmed). **Method known**: the inputs and the four-sub-score structure are stated; the weights and the way the sub-scores combine are unknown.
- **Free partial proxy** (my design), as causal percentiles mapped to Cowen's four sub-tables:
  - Exchange activity: exchange netflow (CoinMetrics FlowInExNtv − FlowOutExNtv), the 30-day change in exchange balance (SplyExNtv), and average inflow size (BGeometrics `exchange-inflow-mean-btc`).
  - Inflow composition: CDD and 90-day CDD (BGeometrics). Cohort and coin-age inflow shares have no free source.
  - Holder positioning: address counts in the 100-1K, 1K-10K and 10K+ BTC bands (BGeometrics `balance-addr-*`). Supply held per band was not seen.
  - Whale transactions (counts and sizes above $100K and $1M): no free source.
  - Label the result "whale proxy", never "Whale Activity Score". On the BGeometrics free tier it covers only 4 years and is for personal use.
- **mempool.space** serves raw blocks and transactions, not aggregates. It could feed a forward-only logger of size-banded transfers (about 144 blocks a day) but cannot backfill to 2010. In effect it is the own-node path through someone else's API, with limits I could not verify (it timed out in testing). It does not change the verdict.
- **Full replica needs**:
  - a Bitcoin Core node plus an indexer, to compute size-banded transfers, balance bands and CDD daily back to 2010;
  - exchange address labels, which are proprietary and the hardest blocker.
- The 0.9 readings at the 2014, 2018 and 2022 lows cannot be reproduced without that history.
- **Effort**: M for the proxy, L for the full score. **Recommendation**: BUILD the partial proxy; the full score is BUY. **Confidence**: Low-Medium.

### Gaps
- Which ITC plan includes the dashboard, and which data vendor ITC uses for exchange flows (not disclosed).
- The weights across the four sub-scores.
- mempool.space's rate limits (unreachable in testing).
- Whether BGeometrics' `balance-addr-*` endpoints return address counts or supply held.
- Whale Alert's history depth at the $29.95 tier.

## ITC Liquidity Risk Dashboard

### Takeaway
Cowen says the liquidity risk metric is based on the dollar (DXY), global net liquidity and "funding stress proxies like credit spreads", and higher means tighter conditions. Every input class has a free FRED series, with two caveats. FRED's ICE BofA high-yield spread now starts only in December 2023, so long history needs BAA10Y or NFCI. The free dollar series is the Fed's broad index (DTWEXBGS), not ICE's DXY. Weights are unknown, so a replica is reasonable but unverified.

### Cited Findings
- "It's based on the dollar ... Like the Dixie. It's based on global net liquidity. It's based on funding stress proxies like credit spreads ... a lot of different things". "The higher it is, the tighter financial conditions are" — [Cowen keynote, 7 Dec 2026, 15:04](https://www.youtube.com/watch?v=ZOhxuPP4Hk0&t=904s)
- It has been "tight since 2022". It starts dropping with "a deep correction in the stock market", which helps price out rate hikes — [Cowen, 20 Nov 2026, 6:37](https://www.youtube.com/watch?v=ZNy4XdW59dc&t=397s)
- He sees a larger version of 2019, similar to 2006-07. A reset to the 2008 or 2020 lows would tell him the bear market has run its course — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **FRED checks** (verified 17 Dec 2026):
  - WALCL: weekly, millions of USD, from 2002-12-18; 6,743,107 on 2026-12-09 — [FRED WALCL](https://fred.stlouisfed.org/series/WALCL)
  - WTREGEN (TGA): weekly, millions of USD; 867,519 on 2026-12-09 — [FRED WTREGEN](https://fred.stlouisfed.org/series/WTREGEN)
  - RRPONTSYD (reverse repo): daily, **billions** of USD, from 2003-02-07; 9.871 on 2026-12-16 — [FRED RRPONTSYD](https://fred.stlouisfed.org/series/RRPONTSYD)
- **Dollar**: DTWEXBGS (broad dollar) from 2006-01-02; 125.16 on 2026-12-11 — [FRED DTWEXBGS](https://fred.stlouisfed.org/series/DTWEXBGS)
- **Credit spreads**:
  - BAMLH0A0HYM2 (HY OAS) on FRED now starts **2023-12-18**, about 3 years before today, which suggests a rolling ~3-year window — [FRED CSV](https://fred.stlouisfed.org/graph/fredgraph.csv?id=BAMLH0A0HYM2)
  - BAA10Y from 1986-01-02; 1.65 on 2026-12-15 — [FRED BAA10Y](https://fred.stlouisfed.org/series/BAA10Y)
  - NFCI: weekly from 1971; −0.433 on 2026-12-11 — [FRED NFCI](https://fred.stlouisfed.org/series/NFCI)
- **Other central banks**: ECBASSETSW (ECB assets, weekly from 1999) — [FRED](https://fred.stlouisfed.org/series/ECBASSETSW); JPNASSETS (BoJ assets, monthly from 1998) — [FRED](https://fred.stlouisfed.org/series/JPNASSETS)
- **Endpoint used**: all FRED checks in these notes used the keyless CSV endpoint `https://fred.stlouisfed.org/graph/fredgraph.csv?id=<SERIES>`, which returned full history without an API key on 17 Dec 2026 — [example: WALCL](https://fred.stlouisfed.org/graph/fredgraph.csv?id=WALCL)

### Inferences
- **US net liquidity** = WALCL − WTREGEN − 1000 × RRPONTSYD, in $ millions. For December 2026 that is ≈ 6,743,107 − 867,519 − 9,871 ≈ $5.87T (mixing the 9 Dec and 16 Dec dates).
- The rolling HY OAS window is most likely an ICE licensing limit (inference). Archiving it from now on cannot recover the pre-2023 history, so use BAA10Y or NFCI for long history.
- **Global net liquidity**: add the ECB and BoJ balance sheets converted to USD. The FX series (e.g., DEXUSEU, DEXJPUS) were not checked, and the PBoC was not checked.
- **Replica**: causal percentiles of −(YoY change in net liquidity), YoY change in the dollar index, and BAA10Y (or NFCI), averaged so that higher means tighter. Show its readings at 2008, 2019, 2020 and 2022 against Cowen's narrative rather than calibrating to it.
- **Availability**: ITC only (tier unconfirmed). **Method known**: input classes stated; weights unknown. **Effort**: M. **Blockers**: weights; the truncated HY spread; FX conversion. **Recommendation**: BUILD. **Confidence**: Medium.

### Gaps
- ITC's full input list ("a lot of different things"), and whether it uses ICE DXY.
- Which central banks count in its "global" liquidity.
- The units of ECBASSETSW and JPNASSETS (not verified).
- I did not verify whether ICE DXY is available free anywhere with redistribution rights.
- The official FRED API (`api.stlouisfed.org`) needs a free key; its rate limits were not verified.

## ITC Recession Risk Dashboard

### Takeaway
Cowen describes several panels. "Interest rate risk", built on the 10-year minus 3-month spread, is the only one designed to warn early; the others "aren't going to really show concern until after stocks start to drop". Initial claims is also discussed alongside it. Standard recession inputs are free on FRED or the OECD SDMX API: Sahm rule, yield curves, claims, CFNAI, the Philly Fed survey and the OECD leading indicator (CLI). ISM was removed from FRED in 2016 at ISM's request and needs a licence. The Conference Board LEI is proprietary.

### Cited Findings
- The dashboard "shows right now that it's ... kind of low" (Oct 2026). Most panels lag stocks. "The only one ... designed to show a little bit more concern first is the interest rate risk ... the spread on the 10-year and the 3-month" — [Cowen, 16 Oct 2026, 39:35-40:22](https://www.youtube.com/watch?v=H_JhpNaRPl8&t=2375s)
- In the same passage: initial claims are "not recessionary territory historically" — [Cowen, 16 Oct 2026, 39:18](https://www.youtube.com/watch?v=H_JhpNaRPl8&t=2358s)
- He expects a recession in 2026-2028 to end the late cycle, and warns that waiting for confirmation is too late because markets bottom first — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free FRED series** (verified 17 Dec 2026):
  - SAHMREALTIME: monthly from 1959-12; −0.03 for November 2026 — [FRED](https://fred.stlouisfed.org/series/SAHMREALTIME)
  - T10Y3M from 1982: 0.51 on 16 Dec 2026 — [FRED](https://fred.stlouisfed.org/series/T10Y3M)
  - T10Y2Y from 1976: 0.19 — [FRED](https://fred.stlouisfed.org/series/T10Y2Y)
  - ICSA (initial claims): weekly from 1967; 193,000 for the week of 5 Dec 2026 — [FRED](https://fred.stlouisfed.org/series/ICSA)
  - CFNAI from 1967: −0.06 for October 2026 — [FRED](https://fred.stlouisfed.org/series/CFNAI)
  - Philly Fed manufacturing general activity (GACDFSA066MSFRBPHI) from 1968-05: 6.3 for November 2026 — [FRED](https://fred.stlouisfed.org/series/GACDFSA066MSFRBPHI)
- **Discontinued or stale copies**:
  - The Philly Fed US leading index (USSLIND) ends in February 2020 — [FRED](https://fred.stlouisfed.org/series/USSLIND)
  - FRED's copies of the OECD leading indicator (USALOLITONOSTSAM) end in January 2024 — [FRED](https://fred.stlouisfed.org/series/USALOLITONOSTSAM)
- **OECD leading indicator, direct**: the OECD SDMX API works without a key. The US amplitude-adjusted CLI was 100.94 for November 2026 (verified) — [OECD SDMX query](https://sdmx.oecd.org/public/rest/data/OECD.SDD.STES,DSD_STES@DF_CLI/USA.M.LI...AA...H?startPeriod=2026-06&format=csv)
- **ISM**:
  - FRED announced in June 2016 that all 22 ISM series would be deleted — [FRED news](https://news.research.stlouisfed.org/2016/06/institute-for-supply-management-data-to-be-removed-from-fred/)
  - The FRED-MD changelog notes that ISM asked FRED to remove them — [FRED-MD changes](https://files.stlouisfed.org/files/htdocs/uploads/fredmdchanges0324.pdf)
  - ISM forbids users to "create, recreate, distribute, incorporate in other work, or advertise an index or any portion of the ISM PMI Reports" without a licence — [ISM PMI report page](https://www.ismworld.org/supply-management-news-and-reports/reports/ism-pmi-reports/pmi/december)
- **Conference Board LEI**: the Conference Board computes it from ten components, including ISM new orders — [Wikipedia](https://en.wikipedia.org/wiki/Index_of_Leading_Indicators). Its press releases are public — [Conference Board](https://www.conference-board.org/topics/us-leading-indicators)
- Cowen sees the ISM as a business-cycle gauge but rejects using it to call an altseason — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)

### Inferences
- **Replica** (my design): build each panel as a causal 0-1 percentile, then average them.
  - Interest-rate risk: inversion depth of the 10y-3m spread, plus re-steepening after an inversion.
  - Labour: Sahm real-time and the YoY change in ICSA.
  - Activity: CFNAI 3-month average and the Philly Fed survey.
  - Leading: the 6-month change in the OECD CLI.
- ISM should be replaced by the free regional Fed surveys and CFNAI. The Conference Board LEI should be replaced by the OECD CLI.
- **Availability**: ITC only (tier unconfirmed). **Method known**: one panel stated (10y-3m); the rest unknown. **Effort**: S-M. **Blockers**: none on data; licensing excludes ISM and the LEI. **Recommendation**: BUILD. **Confidence**: High on feasibility, Low on matching ITC's panels.

### Gaps
- The full panel list of ITC's dashboard.
- The Conference Board's data-licence terms (not retrieved; assume paid).
- The correct FRED ID for the Empire State survey: GACDINA066MSFRBNY returned no data.
- Whether ITC uses S&P Global PMIs.

## ITC Business Cycle chart

### Takeaway
Cowen has stated the formula on video several times: "S&P 500 divided by the unemployment rate squared multiplied by US inflation rate year-over-year multiplied by US interest rates ... normalized by the money supply or M2". He says it "can be recreated on TradingView". All the inputs are free. The open questions are the operator grouping and which rate series he uses, and FRED's S&P 500 series covers only 10 years.

### Cited Findings
- "This chart is created by taking the S&P 500 divided by the unemployment rate squared multiplied by US inflation rate year-over-year multiplied by US interest rates and normalized by the money supply or M2" — [Cowen, 26 Mar 2026, 3:43](https://www.youtube.com/watch?v=efzBx985xbU&t=223s)
- "You can recreate this on Trading View if you want or you can view it on ... the Into the Cryptoverse platform". There the word order differs: "times US interest rates times US inflation rate year-over-year normalized by the money supply" — [Cowen, 18 Mar 2026, 3:57](https://www.youtube.com/watch?v=Kx7F_EL9ocI&t=237s)
- Same formula; "All prior late business cycle environments have in fact ended" in contraction — [Cowen, 8 Apr 2026, 22:47](https://www.youtube.com/watch?v=4rkqfmzKFpU&t=1367s)
- Why he squares unemployment: "as the unemployment rate continues to go up ... it needs to be punished more. Like it's not a linear effect" — [Cowen, 20 Dec 2025, 12:49](https://www.youtube.com/watch?v=w1dJjaF1g9g&t=769s)
- He used the chart in March-April 2026 to place the economy in a late business cycle like 2019 — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **FRED history** (verified 17 Dec 2026):
  - SP500 only from 2016-12-19 — [FRED SP500](https://fred.stlouisfed.org/series/SP500)
  - UNRATE from 1948 — [FRED](https://fred.stlouisfed.org/series/UNRATE)
  - CPIAUCSL from 1947 — [FRED](https://fred.stlouisfed.org/series/CPIAUCSL)
  - FEDFUNDS from 1954 — [FRED](https://fred.stlouisfed.org/series/FEDFUNDS)
  - M2SL from 1959 — [FRED](https://fred.stlouisfed.org/series/M2SL)

### Inferences
- **Two plausible groupings**, to compare visually against his charts:
  - A = SPX × CPI_yoy × rate / (UNRATE² × M2)
  - B = SPX / (UNRATE² × CPI_yoy × rate × M2)
- Near-zero or negative inflation and zero policy rates (2009-15, 2020-21) would blow up or flip the sign of either form. This suggests his TradingView version uses series or offsets that avoid it. Not verified.
- A long S&P 500 history needs a source other than FRED (e.g., the Shiller dataset or Stooq; neither verified here).
- **Availability**: ITC platform, or self-built on TradingView. **Method known**: ITC-stated, apart from the grouping and the rate series. **Effort**: S. **Recommendation**: BUILD. **Confidence**: High (formula stated), Medium (exact form).

### Gaps
- Which "US interest rates" series he uses (Fed funds or a Treasury yield).
- The exact grouping, and any final normalization (log, z-score).
- The TradingView symbols he uses.

## ITC Workbench

### Takeaway
The Workbench is ITC's custom-chart builder and is Pro-only. Cowen demonstrated it by overlaying the Fed funds rate and the 2-year Treasury yield. FRED graphs, TradingView and our own dashboard already cover this, so there is nothing to buy or replicate.

### Cited Findings
- "We have this workbench on the website ... you can add a lot of different metrics ... interest rates by the Fed ... Treasury yields ... the 2-year" — [Cowen, 23 Sep 2026, 2:55](https://www.youtube.com/watch?v=orda-VyV2rU&t=175s)
- Homepage plan comparison: Workbench is "No" on Standard and "Yes" on Pro — [ITC homepage](https://intothecryptoverse.com/)
- Catalog definition: ITC's custom-chart builder for combining and transforming data series — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)

### Inferences
- **Availability**: ITC Pro ($109/month on sale). **Method known**: n/a (a tool). **Effort**: none. **Recommendation**: SKIP; USE FREE SOURCE (FRED's graph builder or TradingView) for ad-hoc overlays. **Confidence**: High.

### Gaps
- Whether the Workbench can export data (not stated).

## ITC DCA simulation tool

### Takeaway
ITC's DCA simulator is free for equal-amount DCA, and the homepage lists it under Standard. Dynamic DCA may be paid. Cowen's dynamic-DCA rules are public, so a backtester on our causal price risk is a small build.

### Cited Findings
- "This is a Bitcoin DCA simulation tool ... sign up for the free tier. This DCA tool is free for DCAing equal amounts. If you want to do the dynamic DCA, I don't know if that's on the free tier" — [Cowen, 13 Jun 2026, 19:58](https://www.youtube.com/watch?v=hx_neha7BVQ&t=1198s)
- The DCA simulator is listed under Standard — [ITC homepage](https://intothecryptoverse.com/)
- **Rules**:
  - This cycle: $100 at 0.2-0.3, $200 at 0.1-0.2, $300 at 0-0.1.
  - Earlier cycles: from $100 at 0.4-0.5 up to $500 at 0-0.1.
  - Sell in stages at high risk — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)

### Inferences
- **Availability**: ITC free tier (equal DCA). **Method**: public. **Inputs**: our price history and causal price risk. **Effort**: S. **Blockers**: none.
- **Recommendation**: BUILD a dynamic-DCA backtest on our causal risk, so there is no look-ahead. For plain DCA, USE FREE SOURCE (ITC free tier). **Confidence**: High.

### Gaps
- Whether ITC's dynamic DCA uses summary risk or price risk (not stated).

## ITC Presidential returns tool

### Takeaway
The tool overlays BTC (and the dollar) by presidential term. Its inputs are just price histories and inauguration dates, so it is a small build.

### Cited Findings
- Cowen compares BTC's path under Obama (2013) and Trump (2017), which were similar, with Biden's and Trump's second term, which were "like the opposite". He attributes part of the gap to diminishing returns — [Cowen, 27 Jun 2026, 0:41-1:59](https://www.youtube.com/watch?v=OYcGIifaO4Q&t=41s)
- His DXY target of 106-107 came from the dollar's path in Trump's first midterm year (2018) — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- The free broad dollar index DTWEXBGS starts in 2006 — [FRED DTWEXBGS](https://fred.stlouisfed.org/series/DTWEXBGS)

### Inferences
- Align each series at inauguration day (20 Jan 2009, 2013, 2017, 2021, 2025), index it to 1, and plot days since inauguration. BTC prices are free (CoinMetrics PriceUSD from 2010).
- Caveat: his DXY levels are in ICE DXY terms, while DTWEXBGS is a different index. Use percentage paths, not levels.
- **Availability**: ITC. **Method**: obvious. **Effort**: S. **Recommendation**: BUILD. **Confidence**: High.

### Gaps
- Which other assets the ITC tool includes (not stated).

## Crypto Fear & Greed Index

### Takeaway
Alternative.me's index is free with no API key, and commercial use is allowed if the attribution sits next to the data. Our dashboard already uses it. CoinMarketCap publishes its own index on its free Basic plan and on a keyless endpoint, which makes a useful cross-check.

### Cited Findings
- **Methodology**:
  - Volatility 25%, market momentum/volume 25%, social media 15% (Twitter hashtags; Reddit not yet live), surveys 15% (paused), dominance 10%, Google Trends 10%.
  - Bitcoin only — [Alternative.me](https://alternative.me/crypto/fear-and-greed-index/)
- **Terms**:
  - "Commercial use is allowed as long as the attribution is given right next to the display of the data".
  - "You must properly acknowledge the source of the data and prominently reference it accordingly" — [Alternative.me](https://alternative.me/crypto/fear-and-greed-index/)
- **Live** (verified): 8 "Extreme Fear" on 17 Dec 2026 and 6 on 16 Dec 2026 — [Alternative.me API](https://api.alternative.me/fng/?limit=2)
- Cowen's comparison: 9 on 6 Feb 2026 against 8 on 6 Feb 2018. In 2018, February stayed the lowest reading of the bear market even though price fell another 50% — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **CoinMarketCap**: `/v3/fear-and-greed/latest` and `/historical` are on the free Basic plan, and there is a keyless public route — [CMC keyless API docs](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api); [CMC API pricing](https://coinmarketcap.com/api/pricing)
- The dashboard currently fetches `limit=365` — [providers.ts](file:///E:/EC/BinanceDashboard/src/lib/providers.ts)

### Inferences
- **Availability**: free. **Method**: published weights. **Effort**: S, already done. **Recommendation**: USE FREE SOURCE. **Confidence**: High.
- Fetching the full history (`limit=0`) would allow the 2018-versus-2026 comparisons Cowen makes. That the history goes back to February 2018 is implied by his comparison; I did not verify it here.

### Gaps
- Alternative.me's rate limits are not stated on the page.
- How the paused 15% surveys weight is redistributed.

## Crowd sentiment and contrarian polls

### Takeaway
"Crowd sentiment" is Cowen's qualitative read of how lopsided opinion is, from his own polls and observation. He publishes no index. The closest free, quantitative positioning series is Binance's global long/short account ratio. It showed 74.8% of BTCUSDT accounts long on 17 Dec 2026, but only about 30 days of history can be fetched, so it must be logged daily.

### Cited Findings
- His rules of thumb: a 60-70% majority is often right, but at 75-80% the trend usually turns. Talk of BTC "holding up well" has preceded a drop about 70% of the time — [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Binance global long/short account ratio** (BTCUSDT, 1d; verified):
  - longAccount 0.7481 (ratio 2.97) on 17 Dec 2026, and 0.7155 (2.51) on 16 Dec.
  - A request starting 40 days back returned an empty array — [Binance endpoint](https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol=BTCUSDT&period=1d&limit=2)
- Reading poll posts on X costs $0.005 per post — [X API pricing docs](https://docs.x.com/x-api/getting-started/pricing)

### Inferences
- **Availability**: Cowen's polls exist only as posts, with no index or feed. **Method**: qualitative. **Recommendation**: SKIP replicating the polls; USE FREE SOURCE proxies.
- The proxies: the Binance long/short ratio (logged daily, effort S), F&G, and possibly funding rates (endpoint not verified).
- An account ratio is positioning, not opinion. Still, 74.8% long sits in Cowen's "75-80% lopsided" zone, which is worth showing as context, not as a signal. **Confidence**: Medium.

### Gaps
- Whether YouTube community-post polls are reachable through any API (not checked).
- Binance's documented retention period (only observed empirically).
- Funding-rate history depth.

## Crypto asset-weighted sentiment

### Takeaway
Cowen mentioned "crypto asset weighted sentiment" once (23 Jul 2026), as trending down since 2021, without naming a source. It is probably a chart inside ITC (inference). The closest public metric is Santiment's "Weighted Sentiment". Santiment's free API cuts restricted metrics to a short, delayed history, so a multi-year view would need a paid plan.

### Cited Findings
- "If you look at the sentiment metrics for crypto asset weighted sentiment, it's been generally trending down since 2021" — [Cowen, 23 Jul 2026, 6:01](https://www.youtube.com/watch?v=UIv9IQ4uXEA&t=361s)
- Santiment Weighted Sentiment is "an improved version of the Sentiment Balance that also takes into account the Unique Social Volume" — [Santiment Academy](https://academy.santiment.net/metrics/sentiment-metrics/weighted-sentiment-metrics)
- **Santiment free API**:
  - Limits: 1,000 calls/month, 500/hour, 100/minute.
  - Restricted metrics: 1 year of history with the last 30 days cut off — [Santiment API plans](https://academy.santiment.net/products-and-plans/sanapi-plans)
  - Conflicting: another Santiment page says 2 years — [Santiment restrictions](https://academy.santiment.net/sanapi/historical-and-realtime-data-restrictions/)
- No source using the exact phrase "asset-weighted sentiment" was found.

### Inferences
- **Availability**: unknown provider. **Method**: unknown. **Effort**: none. The free Santiment tier cannot show a 2021-2026 trend.
- **Recommendation**: SKIP (BUY Santiment only if it becomes a priority). **Confidence**: Low.

### Gaps
- The provider's identity.
- Santiment's current prices: search results gave both $249/month and $420/month.

## BitInfoCharts rich list

### Takeaway
BitInfoCharts is a free website with no official API found. Cowen used it in 2022-era whale-watching videos to browse the largest addresses and when they were last active. Community scrapers exist, but the terms of service were not checked. Link out rather than automate.

### Cited Findings
- Cowen: in his 2022 whale-watching videos "one of the websites that I would talk about back then was ... bit info charts ... you can look at a lot of the different addresses". Owners are unknown, "and you can see when they were last active" — [Cowen, 14 Aug 2026, 9:19](https://www.youtube.com/watch?v=3f7iDFfYAeg&t=559s) and [10:24](https://www.youtube.com/watch?v=3f7iDFfYAeg&t=624s)
- Community code scrapes the top-100 page with regex or BeautifulSoup; it is old and may be broken — [SlideShare example](https://www.slideshare.net/slideshow/interact-with-information-on-largest-100-btc-accounts-python-skeleton-code/90418347)
- An alternative free rich list exists — [Bitcoin.com explorer](https://www.bitcoin.com/explorer/btc/rich-list/)
- The top addresses are dominated by exchange wallets (secondary coverage citing BitInfoCharts) — [Cointelegraph](https://cointelegraph.com/news/top-100-bitcoin-addresses-accumulated-11b-more-btc-in-the-past-30-days)

### Inferences
- **Availability**: free web page. **Method**: n/a. **Effort**: S for a link. Scraping adds ToS risk and brittle parsing, and gives no history, so it is weak input for the whale proxy.
- **Recommendation**: USE FREE SOURCE (link out); SKIP automation. **Confidence**: Medium.

### Gaps
- BitInfoCharts' terms of service and rate limits.
- Whether it offers balance-distribution history.
