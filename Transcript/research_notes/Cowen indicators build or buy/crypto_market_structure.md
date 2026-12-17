# Crypto market structure, dominance, ratio and flow indicators (Cowen / ITC): build or buy

_Checked 17 Dec 2026. "Live test" means a direct HTTP call made on 17 Dec 2026 with no API key. The citation is the endpoint itself, and the quoted status or error text is what it returned. Every series we build ourselves is an open approximation of Cowen's chart, never his official number. Each item section opens with one standard line: `Recommendation | Confidence | Effort | Access`. Access is one of: API (free), API (paid), CSV (manual), chart-only, or unofficial (an undocumented website endpoint or a scrape; terms-of-service risk, and it can break without notice)._

## Q0. Provider free tiers in Dec 2026: which free sources give historical total market cap and dominance?

### Takeaway
No documented free API gives full-history total crypto market cap or dominance. Free tiers stop at about one year: CMC's free Basic key returns one year of daily global metrics, while CoinGecko's global chart is paid-only and its coin history is capped at 365 days. CoinPaprika and CoinLore offer current global values only; I found no free history endpoint for either. Full history from 2013 costs $79/mo (CMC Startup) or $129/mo (CoinGecko Analyst). The only free full history is CMC's undocumented website endpoint, which is unofficial. CoinCap v2 and Messari v1 are gone, and CryptoCompare/CoinDesk now requires a key (its free tier was reported retired in May 2026).

### Cited Findings
**CoinGecko**
- `/global/market_cap_chart` returns HTTP 401, error 10005: "This request is limited to PRO API subscribers". It returned the same for `days=max` and for `days=30`. This is the 401 our dashboard hit, so a free Demo key will not fix it. — [live test](https://api.coingecko.com/api/v3/global/market_cap_chart?vs_currency=usd&days=max)
- The docs say the endpoint "is only available to Analyst, Lite, Pro, and Enterprise plan". It returns `market_cap` and `volume` arrays only, with no dominance. Bars are daily for requests of 2 days or more. The last completed UTC day "is available after 00:35 UTC the next day", and values "may be revised for up to 2 days after the date". — [CoinGecko docs](https://docs.coingecko.com/reference/global-market-cap-chart)
- `/coins/bitcoin/market_chart?days=max` returns 401, error 10012: "Public API users are limited to querying historical data within the past 365 days". With `days=365` it returns 200 (366 points, 2025-12-18 to 2026-12-17). `/coins/bitcoin/history?date=01-01-2020` returns the same 10012 error. — [live test](https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=max)
- `/coins/list?status=inactive` returns 401: "InActive coin data access is only available for pro-api users only". — [live test](https://api.coingecko.com/api/v3/coins/list?status=inactive)
- `/global` (free) returned a total market cap of $1,717.8B, with BTC 53.5%, ETH 10.19%, USDT 9.98%, USDC 4.02%, BNB 3.34%, XRP 2.84%, SOL 1.98% and `figr_heloc` 1.71%. That last one is a tokenized real-world-asset (RWA) token counted inside the total. — [live test](https://api.coingecko.com/api/v3/global)
- Without a key, the API returned HTTP 429 (rate limit) after about five quick calls. — [live test](https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&per_page=250)
- **Plans:**
  - Demo: $0, 10k credits/mo, 100 calls/min, 1 year of history, "Attribution required".
  - Basic: $35/mo ($29/mo billed annually), 100k credits, 2 years of history.
  - Analyst: $129/mo ($103.20/mo billed annually), 500k credits, 13 years of history, plus "exclusive data endpoints".
  - Lite: $499/mo. Pro: $999/mo.
  - Source: [CoinGecko pricing](https://www.coingecko.com/en/api/pricing)

**CoinMarketCap (CMC)**
- `pro-api` without a key returns 401: "API key missing." — [live test](https://pro-api.coinmarketcap.com/v1/global-metrics/quotes/historical)
- Global Metrics Quotes Historical (intraday / daily depth) by plan:
  - Basic (free): 1 month / 1 year. 15,000 credits/mo, 50 requests/min.
  - Builder ($29/mo, $348/yr): 1 month / 3 years.
  - Startup ($79/mo, $948/yr): 1 month / daily **from 2013**.
  - Growth ($299/mo) and Professional ($699/mo) have the same daily depth, with longer intraday history.
  - "Rankings Historical (daily)": 1 year on Basic, 3 years on Builder, from 2013 on Startup and above.
  - Source: [CMC API pricing](https://coinmarketcap.com/api/pricing/)
- CMC's license: a commercial license "covers one product with up to 100k users", and you may not redistribute or resell the data as a standalone service. The Builder plan card says "Personal projects", which conflicts with the FAQ's statement that Basic through Professional include commercial rights. — [CMC API pricing](https://coinmarketcap.com/api/pricing/)
- **Unofficial:** the website's own endpoint `api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical?format=chart_altcoin&interval=1d` returns 200 without a key.
  - Daily rows from **2013-04-29 to 2026-12-16**, with `btcDominance`, `ethDominance`, `totalMarketCap`, `altcoinMarketCap` and `totalVolume24H`.
  - At most 2,200 rows per request. A longer window fails with "Too many items requested. Limit is 2200".
  - In the 2019-01-27 sample row, `ethDominance` was 0. — [early-window test](https://api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical?format=chart_altcoin&interval=1d&timeStart=1367107200&timeEnd=1548547200)
  - Latest row (2026-12-16): total $1,631.0B, altcoins $746.4B, BTC dominance 54.24%, 7,691 active cryptocurrencies. — [recent-window test](https://api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical?format=chart_altcoin&interval=1d&timeStart=1748736000&timeEnd=1797465600)

**Other providers**

| Provider | Free endpoint result (live test, 17 Dec 2026) | Historical global series? |
|---|---|---|
| CoinPaprika | `/v1/global` 200: market cap $1,770.2B, BTC dominance 51.92%, all-time-high market cap $4.82T on 2025-10-05. Coin history: 402 "Getting daily historical data before 2025-12-17 … is not allowed in this plan" — [global](https://api.coinpaprika.com/v1/global), [history](https://api.coinpaprika.com/v1/tickers/btc-bitcoin/historical?start=2020-01-01&interval=1d) | No free global history endpoint found |
| CoinLore | `/api/global/` 200: total $1,683.0B, `btc_d` 54.29, `eth_d` 10.43 — [live test](https://api.coinlore.net/api/global/) | No free history endpoint found (none tested) |
| CoinCap | `api.coincap.io` (v2) no longer resolves in DNS. `rest.coincap.io/v3` returns 401 "Unauthorized" without a key — [v3 test](https://rest.coincap.io/v3/assets?limit=2) | v2 discontinued; v3 needs a key |
| Messari | `data.messari.io` (v1) no longer resolves. `api.messari.io/metrics/v2/assets` returns 402 with an x402 pay-per-call offer of `amount` 750000 base units, payable in USDC on Base or Solana, or in USD₮0 on X Layer — [live test](https://api.messari.io/metrics/v2/assets?limit=1) | v1 discontinued; paid per call |
| CryptoCompare / CoinDesk Data | `min-api.cryptocompare.com` and `data-api.coindesk.com` (including the overview market-cap path) return 401 "API key required" — [live test](https://min-api.cryptocompare.com/data/v2/histoday?fsym=BTC&tsym=USD&limit=3). CoinDesk said that from 21 May 2026 "we will be retiring our free API tier" (search snippet) — [CoinDesk Data blog](https://data.coindesk.com/blogs/changes-to-coindesk-data-indices-api-free-tier-access) | Paid only; pricing through sales |
| CoinMetrics Community (free, no key) | Market cap (`CapMrktCurUSD`) for **135 assets**, of which 104 are current. Some stop early: BNB ends 2019-04-22, NEO ends 2025-10-30. `PriceUSD` covers 1,161 assets and `ReferenceRateUSD` covers 1,500 — [catalog](https://community-api.coinmetrics.io/v4/catalog-v2/asset-metrics?metrics=CapMrktCurUSD&page_size=10000) | No total market cap. Market cap starts 2010-07-18 for BTC, 2015-08-08 for ETH, 2014-10-06 for USDT, 2018-09-28 for USDC — [live test](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=CapMrktCurUSD&frequency=1d&paging_from=start&page_size=1) |
| DefiLlama stablecoins | Free with no key: "The free hosts (api.llama.fi, coins.llama.fi, stablecoins.llama.fi, yields.llama.fi) never read a key and are rate limited" — [DefiLlama API docs](https://api-docs.defillama.com/) | Stablecoins only, back to 2017-11-29 (see Item 2) |
| TradingView CRYPTOCAP | Charts are free to view. CSV export is manual, exports only the bars loaded on screen, and needs a paid plan (see Item 3) — [TradingView support](https://www.tradingview.com/support/solutions/43000537255-how-to-export-chart-data/) | Chart-only or manual CSV; no API |

### Inferences
- Providers disagree on the same day:

  | Provider | Total market cap | BTC dominance |
  |---|---|---|
  | CMC | $1,631B | 54.24% |
  | CoinGecko | $1,718B | 53.5% |
  | CoinLore | $1,683B | 54.29% |
  | CoinPaprika | $1,770B | 51.92% |

  The totals spread by about 8.5% and dominance by about 2.4 points. A series must never be stitched from more than one provider, and every stored row should record which provider it came from.
- Messari's price works out to $0.75 per request for the USDC options, because USDC uses 6 decimals (750000 / 10^6).
- **Cheapest legitimate full history:** one month of CMC Startup ($79), whose daily global metrics run back to 2013. CoinGecko Analyst ($129) gives total market cap only, so dominance would also need per-coin market caps.
- **Free path:** store a daily snapshot of CoinGecko `/global`, which the dashboard already calls ([providers.ts](E:/EC/BinanceDashboard/src/lib/providers.ts), line 373). Add one year of daily history from a free CMC Basic key, and the series grows from Dec 2025 onward. That is too short for Cowen's comparisons across cycles.
- The unofficial CMC endpoint is the only free route to history from 2013. Use it only as a clearly labelled stopgap: it has terms-of-service risk and can break at any time.

### Gaps
- I did not verify whether CMC or CoinGecko terms let you keep and use data after cancelling a one-month backfill subscription. Many API licenses require you to delete the data on termination. Check before choosing "buy one month". The guessed terms URL returned 404 ([CMC API terms](https://coinmarketcap.com/api/terms/)), so the terms still have to be found.
- Not verified: CoinPaprika paid plans and prices, CoinCap v3 pricing, DefiLlama Pro pricing, the CoinMetrics Community license (believed to be non-commercial; not re-checked), and whether CMC's terms forbid using `data-api`. On the last point, the endpoint is undocumented, so treat it as not permitted.
- The CMC pricing page does not name the endpoint paths, so it is unconfirmed whether the Pro `global-metrics/quotes/historical` response carries dominance fields as the website endpoint does.

## Item 1. Bitcoin dominance with full history (with and without stablecoins)

### Takeaway
**Recommendation:** BUILD (free daily snapshot from now on, plus one year of free CMC backfill). Add BUY (one month of CMC Startup, $79) if the 2013–2024 history is needed, subject to the cancellation terms. | **Confidence:** Medium-High (CMC + DefiLlama reproduce his levels within ~1 point) | **Effort:** M | **Access:** API (free for 1 year and onward; paid for full history). Free full history exists only through an unofficial endpoint.
The version without stablecoins needs no extra paid data. It is BTC market cap ÷ (TOTAL − stablecoin market cap), with the stablecoin figure from DefiLlama (free). Its accuracy is limited by how consistent the two sources' coverage is.

### Cited Findings
**What Cowen uses**
- He calls this cycle a "Bitcoin dominance bull market". Dominance was approaching 61% in Oct 2026, and it bottomed near 35% in late 2017 to early 2018. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `btc-dominance`)
- He prefers dominance without stablecoins. That version bottomed near 60% in Sep 2025 and was back near 68% by Apr 2026. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `btc-dominance-xs`)
- He warns that TradingView's dominance figure includes stablecoins. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `tradingview`)

**TradingView definitions**
- "BTC.D = BTC / TOTAL * 100%". TOTAL is the top 125 cryptocurrencies.
- TOTALES excludes stablecoins. History before its 19.05.2025 release "is calculated as the difference … between correspondent TOTAL symbol and only three stablecoins: USDT, USDC and DAI".
- Source: [TradingView support](https://www.tradingview.com/support/solutions/43000550480-where-do-i-find-crypto-market-capitalization-and-dominance/)

**Free current values**
- CoinGecko `/global` returns BTC 53.5%, USDT 9.98% and USDC 4.02% in one response. — [live test](https://api.coingecko.com/api/v3/global)

**Free history**
- CMC's free Basic key gives 1 year of daily global metrics history. — [CMC API pricing](https://coinmarketcap.com/api/pricing/)
- CMC's website endpoint (unofficial) has daily `btcDominance` from 2013-04-29. — [live test](https://api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical?format=chart_altcoin&interval=1d&timeStart=1367107200&timeEnd=1548547200)

**Inputs for the version without stablecoins**
- BTC market cap: free from CoinMetrics Community since 2010-07-18. — [live test](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=CapMrktCurUSD&frequency=1d&paging_from=start&page_size=1)
- Stablecoins: free from DefiLlama since 2017-11-29 (see Item 2). — [live test](https://stablecoins.llama.fi/stablecoincharts/all)

**Coverage differences between sources**
- CMC counted 7,691 active cryptocurrencies on 2026-12-16. — [live test](https://api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical?format=chart_altcoin&interval=1d&timeStart=1748736000&timeEnd=1797465600)
- TradingView's TOTAL counts 125. — [TradingView support](https://www.tradingview.com/support/solutions/43000550480-where-do-i-find-crypto-market-capitalization-and-dominance/)
- CoinGecko's total includes RWA tokens such as `figr_heloc`. — [live test](https://api.coingecko.com/api/v3/global)
- DefiLlama lists 477 stablecoins. — [live test](https://stablecoins.llama.fi/stablecoins?includePrices=true)

**Paid options**
- CMC Startup: $79/mo, daily from 2013. CoinGecko Analyst: $129/mo, 13 years of total market cap only. — [CMC pricing](https://coinmarketcap.com/api/pricing/); [CoinGecko pricing](https://www.coingecko.com/en/api/pricing)

**Calibration against Cowen's stated levels** (my computation from CMC's website series, CMC point-in-time listings and DefiLlama `peggedUSD`)

| Measure | Period | Our result | Cowen's level |
|---|---|---|---|
| CMC all-coin `btcDominance` | Oct 2026 | 58.63–60.20% | "approaching 61%" |
| BTC ÷ (CMC total − DefiLlama `peggedUSD`) | Sep 2025 | 60.99–63.27% | bottomed "near 60%" |
| BTC ÷ (CMC total − DefiLlama `peggedUSD`) | Apr 2026 | 66.71–68.23% | "near 68%" |

- **Top 125 versus all coins:** I summed the top 125 coins from CMC's listing for 2026-10-15, mimicking TradingView's TOTAL.

  | Basis | BTC share | Without stablecoins |
  |---|---|---|
  | Top 125 (13 stablecoins worth $282B removed) | 60.38% | 67.34% |
  | CMC all coins (DefiLlama `peggedUSD` removed) | 59.86% | 67.28% |

- Sources: [CMC global series](https://api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical?format=chart_altcoin&interval=1d&timeStart=1748736000&timeEnd=1797465600); [CMC listing 2026-10-15](https://api.coinmarketcap.com/data-api/v3/cryptocurrency/listings/historical?convertId=2781&date=2026-10-15&limit=125&start=1); [DefiLlama](https://stablecoins.llama.fi/stablecoincharts/all); levels from [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)

### Inferences
- **Build recipe:**
  - BTC.D = BTC market cap ÷ TOTAL × 100.
  - BTC.D without stablecoins = BTC market cap ÷ (TOTAL − Σ stablecoin market cap) × 100.
  - Sources:
    - TOTAL: CMC (free for 1 year, paid or unofficial for longer).
    - BTC market cap: the same provider as TOTAL where possible, otherwise CoinMetrics.
    - Stablecoins: DefiLlama `peggedUSD`, with CoinMetrics USDT for 2014–2017.
- **Snapshot today from CoinGecko numbers:**
  - BTC.D without USDT and USDC = 53.5 ÷ (100 − 9.98 − 4.02) = **62.2%**.
  - Without all USD stablecoins (DefiLlama $279.8B ÷ CoinGecko $1,717.8B = 16.3%) = 53.5 ÷ 83.7 = **63.9%**.
  - The choice of definition alone moves the reading by about 1.7 points. Pick one definition and label it.
- **The calibration validates the method.** CMC data with DefiLlama's USD-pegged stablecoins reproduces every Cowen dominance level we checked to within about 1 point. Counting only the top 125 instead of all coins moves BTC.D by only about 0.5 point, so CMC's all-coin series is a valid approximation of his charts.
- **Paid CMC should match too:** CMC Startup is the same provider, so it should give the same levels. That is an inference; the paid response fields were not checked.
- **Cheapest consistent forward method:** compute both versions every day from one fixed-UTC snapshot of CoinGecko `/global` plus the top 250 from `/coins/markets`. Subtracting USDT + USDC mirrors TradingView's pre-2025 shortcut; add a second, all-stablecoin variant using DefiLlama.
- **Chart-only alternatives:** on TradingView, BTC.D and BTC/TOTALES (the version without stablecoins); CMC's and CoinGecko's own website charts. None of these is programmatic.
- **Blockers:** full history costs money or is unofficial, and the providers' coverage of coins differs.

### Gaps
- Cowen's exact definition of the stablecoin-free version (USDT + USDC only, or all stablecoins) and his data source on ITC are not stated in the catalog.
- I could not verify that TradingView history is consistent before and after the 19 May 2025 change.

## Item 2. USDT / USDC / total stablecoin dominance and stablecoin market cap

### Takeaway
**Recommendation:** USE FREE SOURCE (DefiLlama, free, no key) for stablecoin market cap and supply per coin. BUILD the dominance series once TOTAL exists (Items 1 and 3). | **Confidence:** High for market cap, Medium for dominance | **Effort:** S | **Access:** API (free)
DefiLlama returns daily totals and per-coin history back to 2017-11-29, with no key.

### Cited Findings
**What Cowen uses**
- USDT + USDC dominance rose from about 5% to almost 11% (Apr 2026), and he read its breakout from a multi-year base as bearish. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `usdt-dominance`)
- Stablecoin market cap broke below about $305B support to about $293B in Nov 2026. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `stablecoin-cap`)
- He also showed a Stablecoin Supply Ratio (SSR) oscillator: BTC market cap ÷ stablecoin supply. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `x-stablecoin-supply-ratio-ssr-oscillator`)

**DefiLlama `stablecoincharts/all`**
- 3,306 daily rows from **2017-11-29** to 2026-12-17.
- Fields: `totalCirculating`, `totalUnreleased`, `totalCirculatingUSD`, `totalMintedUSD`, `totalBridgedToUSD`, split by peg type.
- Last row: `peggedUSD` $279.79B, `peggedEUR` $1.35B, `peggedRUB` $0.57B.
- Source: [live test](https://stablecoins.llama.fi/stablecoincharts/all)
- Levels from the same series:

  | Date | USD-pegged stablecoin supply |
  |---|---|
  | 2026-05-17 (peak) | $312.3B |
  | 2026-11-15 | $286.2B |
  | 2026-12-17 | $279.8B |

  Source: [live test](https://stablecoins.llama.fi/stablecoincharts/all)

**DefiLlama `stablecoins?includePrices=true`**
- 477 assets. The largest, with DefiLlama id and supply in brackets:
  - USDT (id 1, $171.3B)
  - USDC (id 2, $69.1B)
  - USDe ($4.7B), USDS ($4.4B), DAI ($3.6B), RLUSD ($2.9B), USDG ($2.6B), PYUSD ($2.5B)
- Source: [live test](https://stablecoins.llama.fi/stablecoins?includePrices=true)
- Per-coin history: `stablecoincharts/all?stablecoin=1` (USDT) runs from 2017-11-29, and `?stablecoin=2` (USDC) from 2018-09-11. — [USDT](https://stablecoins.llama.fi/stablecoincharts/all?stablecoin=1); [USDC](https://stablecoins.llama.fi/stablecoincharts/all?stablecoin=2)
- More levels from `peggedUSD`: Oct 2026 ranged $295.7–304.4B. Nov 2026 went from $295.1B on 1 Nov, its high for the month, to $280.4B on 30 Nov, its low. — [live test](https://stablecoins.llama.fi/stablecoincharts/all)
- (USDT + USDC from DefiLlama) ÷ CMC total market cap ranged 10.17–11.34% in Apr 2026 (my computation). — [DefiLlama](https://stablecoins.llama.fi/stablecoincharts/all?stablecoin=1); [CMC global series](https://api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical?format=chart_altcoin&interval=1d&timeStart=1748736000&timeEnd=1797465600)

**Other sources**
- CoinMetrics market cap (`CapMrktCurUSD`) on 2026-12-16: USDT $179.8B and USDC $61.6B. Free history starts 2014-10-06 for USDT and 2018-09-28 for USDC. — [live test](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=usdt&metrics=CapMrktCurUSD&frequency=1d&paging_from=start&page_size=1)
- CoinGecko `/global` gives current dominance for free: USDT 9.98%, USDC 4.02%. — [live test](https://api.coingecko.com/api/v3/global)
- TradingView: STABLE.C and FIATSTABLE.C cover the top 100 stablecoins, and dominance is formed with the `.D` suffix. The help page does not describe USDT.D or USDC.D explicitly. — [TradingView support](https://www.tradingview.com/support/solutions/43000550480-where-do-i-find-crypto-market-capitalization-and-dominance/)

### Inferences
- **Build recipe:**
  - Stablecoin market cap = DefiLlama `peggedUSD`; optionally add all pegs.
  - USDT.D = USDT supply ÷ TOTAL × 100. USDC.D is the same with USDC.
  - Stablecoin dominance = Σ stablecoins ÷ TOTAL × 100.
  - SSR = BTC market cap (CoinMetrics) ÷ stablecoin market cap (DefiLlama). This is a free bonus with no TOTAL needed.
- **Source disagreement:**
  - USDT: CoinMetrics +4.8% versus DefiLlama.
  - USDC: CoinMetrics −10.9% versus DefiLlama.
  - The supply definitions differ, so take all stablecoin inputs from one source.
- **DefiLlama matches Cowen's numbers.** Its Oct 2026 high of $304.4B matches his "~$305B support". It was $295.1B on 1 Nov, so his "~$293B" fits early November, and it fell to $280.4B by 30 Nov. He may well use DefiLlama or an equivalent.
- **Stablecoin dominance also matches:** (USDT + USDC) ÷ CMC total gives 10.17–11.34% in Apr 2026, against his "almost 11%".
- **Blockers:** none for market cap. Dominance inherits the TOTAL history problem from Q0.

### Gaps
- DefiLlama's exact rate limit for the free host is not published on the docs page I fetched.
- Which source Cowen uses for the stablecoin market cap level is unknown.

## Item 3. TOTAL, TOTAL2 and TOTAL3 (total crypto market cap, without BTC, and without BTC and ETH)

### Takeaway
**Recommendation:** BUILD from the same TOTAL source as Item 1. TOTAL2 = TOTAL − BTC market cap, and TOTAL3 = TOTAL2 − ETH market cap. | **Confidence:** Medium | **Effort:** S once TOTAL is solved (M overall) | **Access:** API (paid for full history; free for 1 year), or chart-only on TradingView
TradingView's versions are free to view but only exportable by hand on a paid plan. Our own versions will not match TradingView's levels exactly, because TradingView counts 125 coins and CMC counts all coins.

### Cited Findings
**What Cowen uses**
- He judges altcoins with TOTAL2 and TOTAL3, which have made lower highs since 2021 when priced in BTC. In March 2026 the total crypto market cap was about $2.2–2.3T and altcoins about $940B. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `total-caps`)
- In Oct 2026, ETH, TOTAL2 and TOTAL3 had lost their 50-day SMA while BTC held its own. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `sma50d`)

**TradingView definitions**
- TOTAL: the "top-125 cryptocurrencies". TOTAL2 excludes BTC. TOTAL3 excludes BTC and ETH.
- OTHERS excludes BTC and "some other top cryptocurrencies"; OTHERSBTC is described as "excluding the top-10 by market cap (OTHERS)".
- TOTALES, TOTAL2ES and TOTAL3ES are the same totals without stablecoins.
- TOTALE50 covers ranks 51–125, and TOTALE100 covers ranks 101–125.
- Source: [TradingView support](https://www.tradingview.com/support/solutions/43000550480-where-do-i-find-crypto-market-capitalization-and-dominance/)
- Coins entering or leaving the top 125 can create spikes in these charts (search summary of TradingView help). — [TradingView support](https://cn.tradingview.com/support/solutions/43000743044)

**TradingView export**
- The support page describes a "Download chart data…" option. It exports "what your chart shows you", including indicators, and does not state which plans can use it. — [TradingView support](https://www.tradingview.com/support/solutions/43000537255-how-to-export-chart-data/)
- Which plan can export is unclear: a 2019 TradingView post limited export to PRO+ and Premium ([TradingView blog](https://www.tradingview.com/blog/en/export-chart-data-in-csv-14395)), and a third-party October 2026 check lists Plus, Premium and Ultimate but not Essential ([Pineify](https://pineify.app/tradingview/workflows/export-chart-data)).

**CMC history**
- CMC's website endpoint returns `altcoinMarketCap`, which is CMC's TOTAL2, daily from 2013-04-29. The 2019-01-27 row reads: total $120.18B, altcoins $57.09B, BTC dominance 52.50%, `ethDominance` 0. — [live test](https://api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical?format=chart_altcoin&interval=1d&timeStart=1367107200&timeEnd=1548547200)

**Calibration**
- CMC's March 2026 range: total $2,270–2,556B, altcoins (TOTAL2) $951–1,059B. Cowen's "about $2.2–2.3 trillion, altcoins about $940 billion" sits at the low end of that range, so CMC's all-coin TOTAL and TOTAL2 reproduce his levels within a few percent. — [CMC global series](https://api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical?format=chart_altcoin&interval=1d&timeStart=1748736000&timeEnd=1797465600)
- On 2026-10-15, the top-125 sum from CMC's listing was $2,734B and CMC's all-coin total was $2,739B. That is a 0.2% difference, so TradingView's 125-coin cutoff barely changes TOTAL. — [CMC listing 2026-10-15](https://api.coinmarketcap.com/data-api/v3/cryptocurrency/listings/historical?convertId=2781&date=2026-10-15&limit=125&start=1)

**ETH market cap**
- Free from CoinMetrics since 2015-08-08 ($165.8B on 2026-12-16). — [live test](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=eth&metrics=CapMrktCurUSD&frequency=1d&paging_from=start&page_size=1)

### Inferences
- **Build recipe:**
  - TOTAL2 = TOTAL − BTC market cap. TOTAL3 = TOTAL − BTC market cap − ETH market cap.
  - "Altcoins priced in BTC" = TOTAL2 ÷ BTC price.
  - TOTAL3 cannot rely on CMC's `ethDominance` field, which was 0 in the 2019 sample, so take ETH market cap from CoinMetrics or from the paid CMC data.
- **Mixed-supply error:** CoinMetrics' "current supply" market cap and CMC's circulating-supply market cap differ slightly, so TOTAL3 built from both carries a small error. Store the inputs so the series can be rebuilt when a cleaner source is bought.
- **Moving averages:** the 50-day SMA and similar overlays on TOTAL2 and TOTAL3 are trivial once the daily series exists.
- **Blockers:** the same as Item 1 (TOTAL history). Levels will differ from TradingView by definition, so label ours "all-coin (CMC) TOTAL2/3, approximation".

### Gaps
- TradingView prices for the plans that can export are not verified here, and I found no TradingView terms on whether exported data may be redistributed.
- I did not check how far back `ethDominance` stays zero in CMC's website series.

## Item 4. ETH/BTC, altcoin/BTC pairs and the Ethereum price

### Takeaway
**Recommendation:** BUILD. ETH/BTC is already in the dashboard; add ETHUSDT and a basket of altcoin/BTC pairs from Binance. | **Confidence:** High | **Effort:** S | **Access:** API (free, no key)
Binance's public data host serves daily bars back to listing, including for delisted pairs. CoinMetrics covers anything before Binance.

### Cited Findings
**What Cowen uses**
- Altcoin/BTC pairs have fallen four years in a row. LINK, LTC, AVAX, UNI and ADA were back at their 2022 USD lows by Feb 2026. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `alt-btc`)
- He tracks ETH/USD alongside BTC. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `eth-price`)

**What the dashboard already pulls**
- Daily ETHBTC bars from `data-api.binance.vision`, 1,000 per request, paginated by `startTime`. — [providers.ts](E:/EC/BinanceDashboard/src/lib/providers.ts) (line 83)

**Binance history depth**
- The first daily ETHBTC bar is 2017-07-14. — [live test](https://data-api.binance.vision/api/v3/klines?symbol=ETHBTC&interval=1d&limit=1&startTime=0)
- Delisted pairs still return bars, both from the API and as monthly zip files on `data.binance.vision`:

  | Pair | First daily bar | Monthly zip files |
  |---|---|---|
  | BCCUSDT | 2017-11-11 | 13 (2017-11 to 2018-11) |
  | VENUSDT | 2018-06-22 | — |
  | BCHSVUSDT | 2018-11-16 | — |
  | FTTUSDT | 2019-12-20 | — |

  Sources: [klines test](https://data-api.binance.vision/api/v3/klines?symbol=BCCUSDT&interval=1d&limit=1&startTime=0); [S3 listing](https://s3-ap-northeast-1.amazonaws.com/data.binance.vision?delimiter=/&prefix=data/spot/monthly/klines/BCCUSDT/1d/)

**CoinMetrics**
- `PriceUSD` covers 1,161 assets for free, and ETH market cap starts 2015-08-08, which gives ETH/BTC before Binance listed the pair. — [catalog](https://community-api.coinmetrics.io/v4/catalog-v2/asset-metrics?metrics=PriceUSD&page_size=10000)

### Inferences
- **Build recipe:**
  - ETH/BTC: use Binance ETHBTC (already present), extended back to 2015 with CoinMetrics ETH PriceUSD ÷ BTC PriceUSD.
  - ETH/USD: Binance ETHUSDT or CoinMetrics.
  - Altcoin/BTC basket: Binance `<ALT>BTC` bars, or `<ALT>USDT ÷ BTCUSDT`, for a fixed list (for example LINK, LTC, AVAX, UNI, ADA, SOL, XRP). Normalize each pair to 1 at a base date and plot the median.
  - Overlays such as the 50-day and 200-day SMAs are trivial.
- **No paid data needed.** The only design choice is which basket to use, since it is not stated by Cowen.

### Gaps
- Cowen's exact altcoin basket is not specified in the catalog.

## Item 5. Ratios: BTC/gold, BTC/silver, BTC vs S&P 500 / Nasdaq, and BTC price / USDT dominance

### Takeaway
**Recommendation:** BUILD | **Confidence:** High for gold, silver, S&P 500 and Nasdaq; Medium for BTC/USDT.D | **Effort:** S | **Access:** API (free, unofficial Yahoo endpoint)
The gold, silver, S&P 500 and Nasdaq ratios use the Yahoo chart endpoint the dashboard already calls, with three new symbols added. BTC/USDT.D inherits the TOTAL history problem from Items 1–3.

### Cited Findings
**What Cowen uses**
- BTC/gold topped in Dec 2024 and was back to its 2017 valuation. It was down about 16.5% in 2026 by mid-November. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `btc-gold`)
- BTC/silver fell back to its Nov 2022 lows, and altcoins priced in silver fell below their 2022 lows. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `btc-silver`)
- BTC/SPX fell back to its 2021 level. In midterm years, BTC/SPX is often rejected at its 20-week SMA / 21-week EMA band. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `btc-spx`)
- BTC/USDT.D "falls faster than price because USDT dominance rises in sell-offs". — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `btc-usdt-dom`)

**What the dashboard already does**
- It calls `query1.finance.yahoo.com/v8/finance/chart/{symbol}?range=${range}&interval=1d` with a default range of `5y`. — [providers.ts](E:/EC/BinanceDashboard/src/lib/providers.ts) (lines 327–339)
- It gets BTC from CoinMetrics Community, starting 2010-07-18. — [providers.ts](E:/EC/BinanceDashboard/src/lib/providers.ts) (line 273)

**Yahoo granularity trap**
- `range=5y` and `range=10y` return daily bars.
- `range=max` silently switches to monthly bars (SI=F) or quarterly bars (^IXIC).
- `period1=0&period2=<now>&interval=1d` returns full daily history:

  | Symbol | Daily from | Rows |
  |---|---|---|
  | GC=F (gold) | 2000-08-30 | 6,684 |
  | SI=F (silver) | 2000-08-30 | 6,684 |
  | ^GSPC (S&P 500) | 1970-01-02 | 14,362 |
  | ^IXIC (Nasdaq) | 1971-02-05 | 14,084 |
  | BTC-USD | 2014-09-17 | 4,475 |

- Sources: [range=max test](https://query1.finance.yahoo.com/v8/finance/chart/SI%3DF?range=max&interval=1d); [period test](https://query1.finance.yahoo.com/v8/finance/chart/SI%3DF?period1=0&period2=1797465600&interval=1d)

### Inferences
- **Build recipe:**
  - Ratios: BTC/gold = BTC close ÷ GC=F close (ounces of gold per BTC). The same for SI=F, ^GSPC and ^IXIC.
  - Calendar alignment: BTC trades seven days a week, so align to the stock trading calendar, or forward-fill the TradFi closes onto BTC's days.
  - BTC/USDT.D = BTC price ÷ (USDT supply ÷ TOTAL × 100). Today this can run on CoinGecko `/global` snapshots; history needs TOTAL.
  - Overlays: the 20-week SMA / 21-week EMA band on BTC/SPX is trivial.
- **Futures, not spot:** GC=F and SI=F are continuous front-month COMEX futures. Roll effects make them differ slightly from the spot prices TradingView's TVC:GOLD shows. That is acceptable for an approximation, but label it.
- **Endpoint risk:** Yahoo's chart endpoint is undocumented, so keep CoinMetrics and BTC fallbacks as they are. Never call it with `range=max`.
- **Free charts:** TradingView ratio charts such as BTCUSD/TVC:GOLD and BTCUSD/CRYPTOCAP:USDT.D are free to view but chart-only.

### Gaps
- I did not verify a free spot gold or silver series (LBMA). It may be worth checking if the futures roll matters.
- I did not review Yahoo's terms.
- Whether Cowen uses spot or futures metal prices is unknown.

## Item 6. US spot Bitcoin ETF daily flows and holdings

### Takeaway
**Recommendation:** USE FREE SOURCE (Farside's daily HTML table, scraped once a day) for flows. BUY CoinGlass Hobbyist ($29/mo) only if a supported flows API is needed. Its flows endpoint is confirmed on all plans; whether Hobbyist includes the net-assets endpoint is unverified. For holdings, BUILD an approximation (cumulative flows) or BUY. | **Confidence:** Medium | **Effort:** M (scraper plus revision handling) | **Access:** unofficial (Farside scrape), API (paid: CoinGlass; key-gated: SoSoValue), chart-only (Bitbo)
Farside has every trading day since launch on 11 Jan 2024. No source I could confirm offers a free, supported API for full history.

### Cited Findings
**What Cowen uses**
- He tracks ETF holdings and flows, including around big IPOs. Holdings peaked at the Oct 2025 top and kept making lower highs, and Nov 2026 saw daily outflows of about $400M several times. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `etf-flows`)

**Farside**
- The all-data page returned 200 to a normal browser user agent, with no Cloudflare challenge. — [live test](https://farside.co.uk/bitcoin-etf-flow-all-data/)
- Table contents:
  - 753 trading-day rows from **11 Jan 2024 to 17 Dec 2026**.
  - Columns: Date, IBIT, FBTC, BITB, TBIT, BTCO, EZBC, BRRR, HODL, BTCW, MSBT, GBTC, BTC, Total. Units are US$m, and outflows are shown in parentheses.
  - The current day's row holds "-" and 0.0 until it is filled.
  - Cumulative total: $49,215m (IBIT +$59,575m, GBTC −$28,447m).
- The footer says: "The above table is generated automatically, in real time. Farside Investors is not liable for any errors or inaccuracies in the data." — [Farside](https://farside.co.uk/bitcoin-etf-flow-all-data/)
- The same site returned **403** to an automated fetcher, so its bot filtering is inconsistent. — [Farside /btc/](https://farside.co.uk/btc/)
- Nov 2026 had ten days at or below −$300m, which matches Cowen's "~$400M several times":

  | Date | Net flow |
  |---|---|
  | 2 Nov | −$398.6m |
  | 5 Nov | −$430.2m |
  | 6 Nov | −$411.9m |
  | 18 Nov | −$306.5m |
  | 19 Nov | −$582.3m |
  | 20 Nov | −$669.2m |
  | 23 Nov | −$569.7m |
  | 25 Nov | −$453.0m |
  | 27 Nov | −$389.0m |
  | 30 Nov | −$423.5m |

  Source: [Farside](https://farside.co.uk/bitcoin-etf-flow-all-data/)

**SoSoValue**
- `openapi.sosovalue.com` without a key returns 401, error 400101: "API Key is invalid or does not exist". — [live test](https://openapi.sosovalue.com/openapi/v2/etf/historicalInflowChart)
- v2 is `POST /openapi/v2/etf/historicalInflowChart` with `type` set to `us-btc-spot` or `us-eth-spot` and an `x-soso-api-key` header. It returns daily data for the **past 300 days**. v1 covered 90 days. — [SoSoValue docs](https://sosovalue.gitbook.io/soso-value-api-doc/api-document/get-etf-historical-inflow-chart)
- The API platform launched in April 2025, free for the first 1,000 applicants for a limited time. — [ChainCatcher](https://chaincatcher.com/en/article/2175472)

**CoinGlass**
- v4 without a key returns `{"code":"401","msg":"API key missing."}`. — [live test](https://open-api-v4.coinglass.com/api/etf/bitcoin/flow-history)
- The docs say US Bitcoin ETF Flows History (daily net flows by ticker, plus the BTC price) is available to all API plans. — [CoinGlass docs](https://docs.coinglass.com/reference/etf-flows-history)
- There is also a Net Assets History endpoint. — [CoinGlass docs](https://docs.coinglass.com/reference/bitcoin-etf-netassets-history)
- Plans: Hobbyist $29/mo ($348/yr, 30 requests/min), Startup $79/mo (80/min), Standard $299/mo, Professional $699/mo. The pricing page does not state commercial terms. — [CoinGlass pricing](https://www.coinglass.com/pricing)

**Holdings**
- Bitbo has a free page with a daily inflow/outflow chart and each fund's BTC balance, "updated daily" from issuer websites. I found no API. A cached July 2026 snapshot showed about 1.21M BTC across 13 US ETFs, with IBIT at about 733k BTC (search snippet, stale). — [Bitbo](https://www.bitbo.io/treasuries/us-etfs/)
- The iShares IBIT page on 16 Dec 2026 showed:
  - NAV $24.76, shares outstanding 1,244,080,000, net assets $30,798M.
  - "Basket Bitcoin Amount" 22.63.
  - A `latest-holdings.csv` snapshot, and a "Data Download" Excel file whose contents I could not confirm.
  - Source: [iShares IBIT](https://www.ishares.com/us/products/333011/ishares-bitcoin-trust-etf)
- My call to the old `.ajax?fileType=csv` URL returned HTML instead of CSV. — [live test](https://www.ishares.com/us/products/333011/ishares-bitcoin-trust-etf/1467271812596.ajax?fileType=csv&fileName=IBIT_holdings&dataType=fund)

**Other paid options**
- Glassnode ETF endpoints need an API key, and its holdings lag one day (T+1). — [Glassnode docs](https://docs.glassnode.com/basic-api/endpoints/institutions)
- NewHedge needs a token, has daily resolution only, and "holdings, flows and totals can restate on any day". — [NewHedge docs](https://docs.newhedge.io/api/spot-bitcoin-etf-holdings)
- Apify scrapers that resell SoSoValue and Farside data charge per row. — [Apify](https://apify.com/gochujang/crypto-etf-flow-tracker)

**ETF prices**
- Yahoo has daily IBIT prices from 2024-01-11. — [live test](https://query1.finance.yahoo.com/v8/finance/chart/IBIT?period1=0&period2=1797465600&interval=1d)

### Inferences
- **Build recipe (flows):**
  - Fetch the Farside all-data page once a day, after the US close plus a few hours.
  - Parse each row: map "(x)" to −x and "-" to null, and treat today's 0.0 placeholder as missing.
  - Re-read the last 5 rows each day to catch revisions, and store per-fund and total columns.
  - Effort: M. Blockers: no API, layout changes, bot filtering, and redistribution rights not stated.
- **Holdings (BTC), approximate:** seed each fund with its starting holdings, then add Σ (daily flow $ ÷ BTC close). This drifts because of fees and the creation price versus the close, so label it an approximation.
- **Holdings, better options:** scrape "bitcoin held" daily from 11–12 issuer sites (effort L), or BUY CoinGlass net assets history. Its cheapest plan is $29/mo, but I did not verify that the Net Assets History endpoint is on Hobbyist.
- **Practical split:** Farside alone covers Cowen's flow use, the daily outflow readings. Holdings at the 2025 peak can come from Bitbo by eye (chart-only).

### Gaps
- I found no Farside terms on automated access or redistribution; the page shows only the liability note.
- Not verified: SoSoValue's current key pricing, rate limits and terms, CoinGlass commercial terms, and the contents of the IBIT "Data Download" Excel file.
- The GBTC starting balance and the shares per basket, needed to turn IBIT shares into BTC, were not verified here.

## Item 7. Crypto advance-decline index (top 100, breadth)

### Takeaway
**Recommendation:** BUILD. The daily snapshot going forward is free and simple; the survivorship-free backfill is the hard part. | **Confidence:** Medium for the construction, Low for matching Cowen's line | **Effort:** S going forward; L with a point-in-time backfill | **Access:** API (free going forward). Backfill is paid (CMC Startup) or unofficial (CMC website listings).
A correct backfill needs the top 100 as it was on each date. Free tiers stop at one year, and CoinGecko gates inactive coins behind a paid plan.

### Cited Findings
**What Cowen uses**
- His breadth gauge for the top 100 has fallen since 2021, and was also falling in 2019. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `ad-index`)

**Free data for the daily snapshot**
- CoinGecko `/coins/markets?per_page=250` works without a key. Its fields include `market_cap_rank`, `current_price`, `price_change_percentage_24h`, `market_cap` and `circulating_supply`.
- Today's top 25 include stablecoins (usdt, usdc, usds, usde, dai), an RWA token (`figr_heloc`) and exchange tokens (leo, wbt). These must be filtered out.
- Source: [live test](https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&per_page=250&page=1&price_change_percentage=24h)

**Backfill limits**
- CoinGecko's free access caps history at 365 days, for both market charts and per-date history (error 10012). Inactive (dead) coins need a paid plan (error 10005). — [live test](https://api.coingecko.com/api/v3/coins/bitcoin/history?date=01-01-2020); [live test](https://api.coingecko.com/api/v3/coins/list?status=inactive)
- CMC "Rankings Historical (daily)" covers 1 year free, 3 years on Builder ($29), and from 2013 on Startup ($79). — [CMC pricing](https://coinmarketcap.com/api/pricing/)

**Unofficial point-in-time membership**
- CMC's website endpoint `listings/historical?date=2019-01-06&limit=100` returned 100 rows with `cmcRank`, `circulatingSupply` and `quotes`. In order: BTC, ETH, XRP, BCH, EOS, LTC, XLM, USDT, BSV, TRX, ADA, MIOTA, XMR, BNB, DASH… — [live test](https://api.coinmarketcap.com/data-api/v3/cryptocurrency/listings/historical?convertId=2781&date=2019-01-06&limit=100&start=1)
- The weekly snapshot pages also load. — [CMC historical snapshot](https://coinmarketcap.com/historical/20190106/)

**Free daily prices for a backfill**
- CoinMetrics `ReferenceRateUSD` covers 1,500 assets and `PriceUSD` 1,161. — [catalog](https://community-api.coinmetrics.io/v4/catalog-v2/asset-metrics?metrics=ReferenceRateUSD&page_size=10000)
- Binance keeps bars for delisted pairs. — [klines test](https://data-api.binance.vision/api/v3/klines?symbol=VENUSDT&interval=1d&limit=1&startTime=0)

### Inferences
- **Build recipe:**
  - Universe on day t: the top 100 by market cap *as of t*. Exclude stablecoins, wrapped, bridged and staked derivatives, and RWA tokens. Cowen's own exclusion rule is unknown.
  - A_t = number of coins whose close is above yesterday's (UTC daily); D_t = number below.
  - Advance-decline line: AD_t = AD_{t−1} + (A_t − D_t).
  - Also store the normalized form (A − D) ÷ (A + D), and optionally the share of coins above their 50-day MA.
- **Going forward:** one `/coins/markets?per_page=250` call per day at a fixed UTC time, well within the free Demo key's 10k credits/mo.
  - Store every row.
  - Compute advances and declines from the stored prices of consecutive snapshots, not from `price_change_percentage_24h`, which is a rolling 24 hours ending whenever the call happens.
  - The same snapshot also yields TradingView-style top-125 TOTAL, TOTAL2, TOTAL3 and TOTALES, and the stablecoin shares.
- **Ticker reuse:**
  - The LUNAUSDT monthly files run without a break from 2020-08 to 2026-11 ([S3 listing](https://s3-ap-northeast-1.amazonaws.com/data.binance.vision?delimiter=/&prefix=data/spot/monthly/klines/LUNAUSDT/1d/)). The symbol may splice Terra Classic and Terra 2.0 into one series; verify before use.
  - Renamed tickers break symbol matching: BCC → BCH, BCHSV → BSV, VEN → VET.
  - Map coins by CMC or CoinGecko id, never by ticker.
- **Backfill, cleanest:** one month of CMC Startup ($79) for daily rankings history plus quotes from 2013, subject to the retention terms in Q0.
- **Backfill, free but unofficial:** weekly CMC listings for membership, plus CoinMetrics or Binance daily prices. Gaps remain where neither source covers a coin.
- **Not acceptable:** today's top 100 with one year of CoinGecko history. It covers only a year and is survivorship-biased.
- **Survivorship bias:** using today's list for past dates drops collapsed coins (for example LUNA and FTT in 2022) and includes coins that did not exist then. That overstates past breadth and changes the size of the universe over time. Point-in-time membership is required. Binance's delisted-pair bars help, but only for coins Binance listed after July 2017.
- **Labelling:** call the result "open approximation of ITC's A-D index".

### Gaps
- Cowen's exact construction is not in the catalog: daily or weekly, cumulative or a ratio, and with or without stablecoins. So is the provider ITC uses.
- I did not measure how many historical top-100 coins have no CoinMetrics or Binance prices.

## Item 8. MicroStrategy (MSTR) and crypto stocks as BTC proxies

### Takeaway
**Recommendation:** BUILD | **Confidence:** High | **Effort:** S | **Access:** API (free, unofficial Yahoo endpoint, already in use)
These are only new Yahoo symbols plus ratios to BTC.

### Cited Findings
- Cowen uses Coinbase and MicroStrategy as leading proxies for BTC's trend. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `mstr`)
- He says crypto treasury companies "bleed to bitcoin". — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `rotate-btc`)
- Yahoo daily history: MSTR from 1998-06-11 (7,174 rows), COIN from 2021-04-14, IBIT from 2024-01-11. — [MSTR](https://query1.finance.yahoo.com/v8/finance/chart/MSTR?period1=0&period2=1797465600&interval=1d); [COIN](https://query1.finance.yahoo.com/v8/finance/chart/COIN?period1=0&period2=1797465600&interval=1d)
- The dashboard already has a Yahoo fetcher. — [providers.ts](E:/EC/BinanceDashboard/src/lib/providers.ts) (lines 327–360)

### Inferences
- **Build recipe:** MSTR ÷ BTC and COIN ÷ BTC ratios, plus the stocks' own 50-day and 200-day SMAs. A falling ratio means the proxy is lagging BTC.
- **Range parameter:** use `period1`/`period2` rather than `range=max` (see Item 5).
- **mNAV:** MSTR's market cap ÷ the value of the BTC it holds would need a holdings history (for example from Strategy's own site). It is optional and not verified here.

### Gaps
- Not verified: a free source for MSTR's BTC holdings history, and which crypto stocks besides MSTR and COIN Cowen tracks (miners are not named in the catalog).

## Item 9. Event analogs: BTC around major IPOs (SpaceX, Anthropic) and US government shutdowns

### Takeaway
**Recommendation:** BUILD (a hand-curated date table plus BTC daily closes) | **Confidence:** High for the method; Medium for the event list | **Effort:** S | **Access:** API (free CoinMetrics) plus a date table with sources
My reconstruction gets close to Cowen's "~20% drop" figure: −16.9% on average from 30 days before each shutdown to its end. The result depends a lot on which events are included.

### Cited Findings
**What Cowen uses**
- Shutdowns: before a possible 12 Dec 2026 shutdown, he averaged BTC's path around "the last seven shutdowns". BTC fell about 20% from 30 days before through the shutdown. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `gov-shutdown`)
- IPOs: BTC bled for about 30 days before the June 2026 SpaceX IPO and bottomed shortly after. He expected the same around Anthropic's IPO in November, then dropped the analog once it became popular. — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (key `ipo-analog`)

**IPO dates**
- **SpaceX:** priced on 11 Jun 2026 and began trading on Nasdaq on **12 Jun 2026** as SPCX, at $135 a share. It raised about $75B, the largest IPO on record. — [Wikipedia](https://en.wikipedia.org/wiki/Initial_public_offering_of_SpaceX); [Quantral](https://quantral.com/blog/spacex-ipo)
- **Anthropic:** priced on 18 Nov 2026 at $83 and began trading on Nasdaq on **19 Nov 2026** as ANT. It closed its first day at $97.17 (+17.07%). These come from secondary sources only; one earlier forecast table had 24 Nov, which is superseded. — [Admiral Markets](https://admiralmarkets.com/analytics/traders-blog/anthropic-stock-ant-first-day-trading); [MEXC](https://www.mexc.com/learn/article/anthropic-ipo-news-2026-latest-plans-filings-and-rumors/1); [TMGM](https://www.tmgm.com/en/academy/trading-academy/when-is-anthropic-ipo-everything-you-need-to-know)

**Shutdowns since BTC prices exist**

| Shutdown | Length | Note |
|---|---|---|
| 1–17 Oct 2013 | 16 days | |
| 20–23 Jan 2018 | 3 days | |
| ~8–9 Feb 2018 | brief | Wikipedia supports this only through cited headlines |
| 22 Dec 2018 – 25 Jan 2019 | 35 days | |
| 1 Oct – 12 Nov 2025 | 43 days | |
| 31 Jan – 3 Feb 2026 | 4 days | About half of federal departments |
| from 14 Feb 2026 | 76 days | DHS only; end date not stated |

- Wikipedia mentions no December 2026 shutdown as of its 14 Dec 2026 edit. — [Wikipedia](https://en.wikipedia.org/wiki/Government_shutdowns_in_the_United_States)

**My reconstruction** (CoinMetrics BTC `PriceUSD`; open approximation)
- BTC change from 30 days before each shutdown to its end:

  | Shutdown | BTC change |
  |---|---|
  | 2013 | +10.1% |
  | Jan 2018 | −30.6% |
  | Feb 2018 | −41.0% |
  | Dec 2018 | −17.2% |
  | Oct 2025 | −6.7% |
  | Jan 2026 | −14.7% |
  | Feb 2026 (DHS) | −18.2% |

- Average over all seven: **−16.9%**. From 30 days before to the start: −14.1%. Without the Feb 2018 lapse: −12.9%.
- Source: [CoinMetrics live data](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD&frequency=1d&start_time=2013-01-01&page_size=10000)

**My IPO check** (CoinMetrics BTC and Farside flows)
- **SpaceX:** BTC fell −19.9% in the 30 days to 12 Jun, and its low within ±30 days came on 30 Jun 2026. Spot ETF net flows were −$4,958m over the 20 trading days before, and −$1,929m on the IPO day and the 9 after.
- **Anthropic:** BTC fell −25.4% in the 30 days to 19 Nov and was still −29.0% 27 days later; its low in the window came on 5 Dec 2026. ETF flows were −$3,861m before and −$4,158m after.
- Sources: [CoinMetrics](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD&frequency=1d&start_time=2013-01-01&page_size=10000); [Farside](https://farside.co.uk/bitcoin-etf-flow-all-data/)

### Inferences
- **Build recipe:**
  - A table of events (name, start, end, source URL).
  - BTC daily closes, which we already have.
  - For each event, rebase BTC to 100 at day −30 (or day 0) and plot from −30 to +30 days and to the event's end.
  - Average the paths across events, with a toggle for each event. Add Farside flows for the same windows.
  - Effort: S.
- **What "the last seven" probably means:** the count fits only if the overnight Feb 2018 lapse and the 2026 DHS-only lapse are included. Show the result both with and without them, because one event moves the average by about 4 points.
- **The IPO analog fits SpaceX but not Anthropic:** BTC kept falling after 19 Nov, which agrees with Cowen dropping the analog.

### Gaps
- Not stated: Cowen's exact event list, window and whether he used calendar or trading days.
- Not checked against a primary source: whether the 12 Dec 2026 shutdown happened, and the Anthropic IPO dates (SEC or Nasdaq). The 2027 OpenAI IPO he mentioned was not checked.
- The end date of the 2026 DHS lapse is not stated; 76 days from 14 Feb gives about 1 May 2026 by arithmetic.

## Q-last. Which items need only price data we already have?

### Takeaway
About half of the list can be built now from endpoints the dashboard already calls (Binance, Yahoo and CoinMetrics), with no new provider:
- ETH/BTC, ETH/USD and the altcoin/BTC basket.
- BTC/gold, BTC/silver, BTC/S&P 500 and BTC/Nasdaq (three new Yahoo symbols).
- MSTR and COIN (new Yahoo symbols).
- Both event analogs.

Stablecoin market cap needs one new free source (DefiLlama). Dominance (both versions), USDT/USDC/stablecoin dominance, TOTAL/TOTAL2/TOTAL3 and BTC/USDT.D all depend on historical total market cap, which is paid or unofficial before Dec 2025. The advance-decline index needs point-in-time rankings. ETF flows need a scrape or a paid API.

### Cited Findings
- The dashboard already calls:
  - Binance ETHBTC and BTCUSDT bars (`data-api.binance.vision`).
  - CoinMetrics Community BTC metrics from 2010-07-18.
  - Yahoo v8 chart.
  - CoinGecko `/global`, current values only.
  - Source: [providers.ts](E:/EC/BinanceDashboard/src/lib/providers.ts) (lines 83, 124, 273, 337, 373)
- The extra symbols all work on the same Yahoo endpoint: SI=F, GC=F, ^IXIC, ^GSPC, MSTR, COIN and IBIT (Items 5 and 8). — [live test](https://query1.finance.yahoo.com/v8/finance/chart/MSTR?period1=0&period2=1797465600&interval=1d)
- Results by item:

  | Item | Inputs | New source? | Effort | Recommendation |
  |---|---|---|---|---|
  | ETH/BTC, ETH/USD, altcoin/BTC | Binance bars, CoinMetrics | No | S | BUILD |
  | BTC/gold, silver, S&P 500, Nasdaq | Yahoo (new symbols), BTC | No | S | BUILD |
  | MSTR, COIN | Yahoo | No | S | BUILD |
  | IPO and shutdown analogs | BTC closes, date table | No (plus a curated table) | S | BUILD |
  | Stablecoin market cap and SSR | DefiLlama, CoinMetrics | Yes, free | S | USE FREE SOURCE |
  | BTC.D (both versions), USDT.D, TOTAL/TOTAL2/TOTAL3, BTC/USDT.D | Historical TOTAL | Yes, paid or unofficial | M | BUILD going forward, plus a one-off BUY backfill |
  | ETF flows and holdings | Farside, or CoinGlass | Yes (scrape or $29/mo) | M | USE FREE SOURCE (Farside) or BUY |
  | Advance-decline index | Point-in-time top 100 | Yes (paid or unofficial for history) | S going forward, L for backfill | BUILD |

  Sources: Items 1–9 above.

### Inferences
- **One decision unlocks six series:** how to get historical TOTAL (BTC.D in both versions, USDT.D, stablecoin dominance, TOTAL2, TOTAL3 and BTC/USDT.D). If the user wants cycle-length history before the free year, the cheapest legitimate source is one month of CMC Startup ($79), subject to the retention terms. Otherwise start daily snapshots now and accept a short history.
- **Start storing today:** every day without a stored snapshot is history we cannot get back for free. Two free calls a day, at a fixed UTC time, are the highest-value, lowest-effort step:
  - CoinGecko `/global`: shares and total market cap.
  - The top 250 from `/coins/markets`: price, market cap and rank for each coin.

  Together they feed BTC.D (both versions), USDT.D and USDC.D, TOTAL, TOTAL2 and TOTAL3 (top-125 style), and the advance-decline index.
- **Calibration:** CMC's all-coin series plus DefiLlama reproduces Cowen's dominance, TOTAL and stablecoin levels within about 1 point or a few percent (Items 1–3). Whichever backfill is chosen will look like his charts.
- **Labelling:** per the project's paywall constraint, label all of these series as open approximations, not ITC values.

### Gaps
- The retention and redistribution terms of CMC and CoinGecko after a one-month subscription are unverified. They decide whether "BUY one month" is allowed.
