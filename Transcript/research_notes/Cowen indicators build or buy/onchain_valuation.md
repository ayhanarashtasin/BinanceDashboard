# On-chain valuation metrics and price models used by Benjamin Cowen: free source, build, or buy

**Scope:** realized price/MVRV, MVRV Z, NUPL, balanced/transferred/terminal price, CVDD, CDD, supply in profit/loss, Puell, thermocap, RHODL, STH realized price, active investor cost basis/true market mean, Reserve Risk, exchange balances/flows, address cohorts, hash ribbons, SSR, stock-to-flow, log regression, power law, quantile regression, and holdings of governments, companies and ETFs.

**Conventions:**
- All provider facts were checked on 17 December 2026.
- "Probed" means I called the endpoint myself on that date. Endpoint URLs are given so the calls can be repeated.
- "CM-derived" means my own computation from CoinMetrics Community data.
- Effort: S is under 1 day, M is 1-3 days, L is more than a week or new infrastructure.
- Every recommendation and confidence rating is an inference and is labelled `[inference]`.
- "Catalog" means [catalog.json](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) (fields `count` = Cowen's own mentions).

## Q1. Which metrics are free with full history, where can we get them, and should we build, use a free source, or buy?

### Takeaway
Every item has a free source except ITC's proprietary exchange-inflow composition and whale score.
- **Build from CoinMetrics (9 items):** realized price and MVRV, MVRV Z, NUPL, Puell, thermocap, hash ribbons, stock-to-flow, exchange balances and flows, and SSR (with DefiLlama). All have full daily history from 2010, taken from the CoinMetrics Community API we already pull. My computations match an independent source within 0.13% (realized price), 0.003 (MVRV Z) and 0.5% (Puell).
- **Bitview for the rest:** **Bitview** (`bitview.space`) serves the coin-days-destroyed and UTXO-age family ready-made, with full daily history (verified back to 2012): CDD, transferred, balanced and terminal price, CVDD, supply in profit/loss, STH realized price, true market mean, RHODL, Reserve Risk and address-balance cohorts. Bitview is the hosted, open-source (MIT) Bitcoin Research Kit; its data is CC BY 4.0, keyless and has no rate limit. Its values match Cowen's quoted levels.
- **Fallback:** BGeometrics (`bitcoin-data.com`) has 4 years free and withholds the last 7 days of the realized-price family.
- **Paid platforms:** Glassnode has no free plan (from $49/mo), CryptoQuant on-chain data starts at $99/mo, and LookIntoBitcoin API/CSV costs $99/mo billed annually. All are optional.

### Cited Findings

#### Provider landscape (verified 2026-12-17)

**CoinMetrics Community**
- **Catalog:** exactly 31 BTC metrics, all daily. The relevant ones, with first dates:
  - AdrActCnt, AdrBalCnt, BlkCnt, FeeTotNtv, SplyCur, TxCnt, TxTfrCnt: from 2009-01-03
  - HashRate, IssTotNtv: from 2009-01-09
  - CapMVRVCur, CapMrktCurUSD, IssTotUSD, PriceUSD: from 2010-07-18
  - FlowInExNtv/USD, FlowOutExNtv/USD, SplyExNtv/USD: from 2011-04-24
  - CapMrktEstUSD: from 2019-06-22
  - Data runs through 2026-12-16, one day behind. ReferenceRate keeps only 7 days of history.
  - There is no CDD, realized cap, address-balance band, STH/LTH or supply-in-profit metric.
  - [CoinMetrics catalog-v2, probed](https://community-api.coinmetrics.io/v4/catalog-v2/asset-metrics?assets=btc)
- **Realized cap is blocked:** `CapRealUSD` returns `forbidden` ("…is not available with supplied credentials"). Headers showed `x-ratelimit-plan: download` and `x-ratelimit-limit: 6000, 6000;w=20;comment="sliding window"` — [CoinMetrics timeseries, probed](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=CapRealUSD,CapMrktCurUSD&start_time=2010-07-18&end_time=2010-07-20)
- **What the dashboard already uses:** it pulls PriceUSD, CapMrktCurUSD, CapMVRVCur, IssTotUSD, IssTotNtv, HashRate, FlowInExNtv, FlowOutExNtv, SplyExNtv, SplyCur and AdrActCnt from 2010-07-18 — [providers.ts lines 257-307](file:///E:/EC/BinanceDashboard/src/lib/providers.ts). Its README lists MVRV Z (0.1 green / 7.0 red), Reserve Risk (BGeometrics), NUPL, price vs realized price, hash ribbons, and exchange netflows and reserves — [README.md line 53](file:///E:/EC/BinanceDashboard/README.md)

**Bitview / Bitcoin Research Kit (BRK)**
- **What it is:** "Bitview is a free, open-source Bitcoin data server: on-chain metrics, blocks, mempool and mining data, with charts and an API, at bitview.space or beside your own Bitcoin Core node".
  - The OpenAPI spec is v0.14.0, with 124 paths. It includes `/api/series/{series}/{index}` with `start`/`end` as index, date or timestamp, `limit`, and `format` (JSON or CSV), plus `/api/series/bulk` and `/api/series/search`.
  - Client libraries exist for JS, Python and Rust, plus "Bitview Studio" charts and an MCP endpoint with "no authentication required".
  - `info.license` is MIT and `termsOfService` is bitview.space/terms/.
  - [Bitview OpenAPI, probed](https://bitview.space/openapi.json)
- **Terms:**
  - Data and charts are "CC BY 4.0"; "You can copy, publish, change and build on the data and charts, for any purpose, commercial included, without asking."
  - "There is no rate limit: scripts, backfills and constant use are all fine", though single responses have size caps.
  - "Republishing charts, or substantial parts of the data in datasets, dashboards, apps or articles, needs credit", given as "Bitview (bitview.space)" plus the licence link.
  - "There is no promise of uptime"; services "can be slow, down, changed or ended at any time, without notice."
  - Some inputs, such as Mt. Gox/Bitfinex prices and pool names, are under other terms.
  - [Bitview terms](https://bitview.space/terms/)
- **Code and history:** the code is at GitHub bitcoinresearchkit/mono (MIT): "The hosted website, API, and MCP endpoint require no account or authentication" — [GitHub](https://github.com/bitcoinresearchkit/mono). An older README snippet says the project was also published at brekit.org, kibo.money and satonomics.xyz and claims "8,000+ metrics across 15 time resolutions" (search snippet). It received an OpenSats grant — [OpenSats](https://opensats.org/projects/bitcoinresearchkit)
- **Series available**, found with `GET /api/series/search?q=...`:
  - Valuation models: terminal_price, transferred_price, balanced_price, cvdd, delta_price, true_market_mean, aviv, active_price, cointime_price
  - Cointime inputs: investor_cap, thermo_cap, liveliness, active_supply
  - Coin-days and coinblocks: coindays_destroyed (+ _cumulative, _sum_24h), coinblocks_destroyed/created/stored
  - Profit/loss and holder cohorts: supply_in_profit, supply_in_profit_share, sth_realized_price, sth_mvrv, sth_nupl, nupl
  - Others: mvrv_z, puell_multiple, rhodl_ratio, reserve_risk, hodl_bank, hashrate_sma_1m, hashrate_sma_2m, balance_* and amount_* bands (e.g. balance_1k_to_10k_btc_supply), age_* HODL-wave shares, and address counts
  - [Bitview search, probed](https://bitview.space/api/series/search?q=terminal)
- **Data depth:**
  - `GET /api/series/terminal_price/day1` returns `"start":0,"end":6560`: daily from 2009, with index 0 = 2009-01-01 and the first non-null value on 2009-01-09. `/latest` = 320378.58 — [Bitview terminal_price day1, probed](https://bitview.space/api/series/terminal_price/day1)
  - A bulk call for 2012-01-01 returned non-null values for all 12 series tested: realized_price 4.92, balanced_price 3.78, cvdd 1.51, supply_in_profit_share 74.57, sth_realized_price 4.31, true_market_mean 6.99, rhodl_ratio 25,760.25, reserve_risk 0.00381, thermo_cap 17,870,912, puell_multiple 0.740, balance_1k_to_10k_btc_supply 1,869,786 BTC, coindays_destroyed_sum_24h 7,208,894 — [Bitview bulk 2012-01-01, probed](https://bitview.space/api/series/bulk?series=realized_price,balanced_price,cvdd,supply_in_profit_share,sth_realized_price,true_market_mean,rhodl_ratio,reserve_risk,thermo_cap,puell_multiple,balance_1k_to_10k_btc_supply,coindays_destroyed_sum_24h&index=day1&start=2012-01-01&end=2012-01-02)
  - `coindays_destroyed` itself is per-block only; one unsupported series makes a whole bulk call fail with HTTP 400.
- **API renames between releases:** an error reads "Written for an earlier release? What it renamed or removed: /changes/" — [Bitview, probed](https://bitview.space/api/openapi.json)

**BGeometrics (bitcoin-data.com)**
- **Free tier:** base URL `https://bitcoin-data.com/v1/`, "last 4 years", "No token required", 10 requests/hour and 15/day. Every endpoint supports `/last`, `/csv`, `?day=`, `?startday=` and `?endday=`. The free plan has 84 endpoints, including:
  - realized-price, mvrv, mvrv-zscore, sth-mvrv, nupl(-sth/-lth)
  - supply-profit/-loss, sth-/lth-realized-price
  - true-market-mean, investor-price/-cap, thermo-cap, terminal-price, aviv
  - cdd, vdd, hodl-waves-supply, realized-cap-hodl-waves
  - puell-multiple, hashrate, hashribbons
  - balance-addr-* and coins-addr-* bands
  - stablecoin-supply, etf-btc-total, etf-flow-btc
  - There is no balanced-price, transferred-price, CVDD, RHODL or reserve-risk endpoint listed.
  - [BGeometrics free features](https://portal.bgeometrics.com/bguser/free-features.html)
- **Rate-limit headers:** `X-RateLimit-Limit-Hour: 10` and `X-RateLimit-Limit-Day: 15`. `api.bitcoin-data.com` and `bitcoin-data.com` return identical data and share one per-IP counter. The terms page says 8/hour, which conflicts — [BGeometrics, probed](https://bitcoin-data.com/v1/terminal-price/last); [terms](https://charts.bgeometrics.com/terms.html)
- **Probed values:**
  - terminal-price/last: 325,499.37 (2026-12-16)
  - reserve-risk/last: 3.22881E-4 (2026-12-16). The endpoint works on both hosts though unlisted.
  - thermo-cap/last: 9.661067613541E10
  - [reserve-risk/last](https://bitcoin-data.com/v1/reserve-risk/last); [thermo-cap/last](https://bitcoin-data.com/v1/thermo-cap/last)
- **7-day delay on the realized-price family:**
  - realized-price/last returned 2026-12-10, 51,349.7, `"delayed":true`, "Real-time data (last 7 days) requires an active subscription" — [realized-price/last, probed](https://bitcoin-data.com/v1/realized-price/last)
  - sth-realized-price/last returned 2026-12-10, 62,882.31, `delayed:true` — [probed](https://bitcoin-data.com/v1/sth-realized-price/last)
  - Changelog: v1.7 (Sep 2026) moved the last 7 days of "MVRV, SOPR, NUPL and Realized Price" to paid; v1.10 (Oct 2026) lifted it only for "SOPR, MVRV, MVRV Z-Score and NUPL (including STH/LTH versions)" — [changelog](https://portal.bgeometrics.com/bguser/changelog)
- **Realized-cap HODL waves look supply-weighted:** realized-cap-hodl-waves/last returned age_1d_1w 0.056, age_1y_2y 0.179 and age_10y 0.178. A 17.8% share for coins older than 10 years is implausible for realized-cap weighting — [probed](https://bitcoin-data.com/v1/realized-cap-hodl-waves/last)
- **Advanced plan:** "$18 / month · $180 / year", 200/hour and 300/day, "Full history", `/csv`. It adds exchange flows (exchange-reserve-*, exchange-inflow-*, exchange-outflow-*, exchange-netflow-btc), miner flows, M2 and bgeometrics-index — [Advanced](https://portal.bgeometrics.com/bguser/advance-features.html)
- **Higher tiers:** Premium 500/h and 1,000/day; Premium+ 1,000/h and 2,000/day; Business 6,000/h and 10,000/day. Their prices did not render. A "Commercial Publishing Add-on" is listed below Business, which conflicts with the Advanced page — [pricing](https://portal.bgeometrics.com/pricing)

**LookIntoBitcoin (formerly Bitcoin Magazine Pro)**
- **Plans:** Free "$0", "Limited chart view only". Advanced "$29 / month paid annually, or $35 monthly", with no API or CSV. Pro "$99 / month, paid annually", "Annual plan only", "API access and CSV downloads"; "CSV downloads are available on every chart" — [subscribe](https://www.lookintobitcoin.com/subscribe/)
- **API:** "API access is included with the Pro plan", for personal use only; commercial use needs an Enterprise annual licence. Coverage is "200+ metrics" with prices from August 2010 — [API](https://www.lookintobitcoin.com/api/). Base URL `https://api.lookintobitcoin.com`, Bearer key, `GET /metrics/{metric_name}?from_date=&to_date=` — [API docs](https://www.lookintobitcoin.com/api/docs/)
- **Rename:** a search snippet reads "Bitcoin Magazine Pro is now Look Into Bitcoin. Same platform, same subscription, original name." Chart pages are JavaScript-rendered, so the list of free charts could not be read — [BM Pro API (search snippet)](https://www.bitcoinmagazinepro.com/api/); [terminal price page](https://www.lookintobitcoin.com/charts/terminal-price/)

**Glassnode**
- **No free plan.** Advanced is "$49/mo, billed annually": 300+ metrics, 24h resolution, 4 years of history, and "API Light: 14 days of history, daily (1d) resolution, 50 calls/downloads per day". Professional is "From $584/mo, billed annually": 15+ years of history, 10-minute resolution, and credit-based API add-on (1 credit per BTC call) — [Glassnode pricing](https://studio.glassnode.com/pricing)
- **Third-party reports:** Advanced is $99 month-to-month, and Professional is quoted at $999/mo, which conflicts with the official figure — [ComparEdge](https://comparedge.com/tools/glassnode/pricing); [CostBench](https://www.costbench.com/software/onchain-analytics/glassnode/free-plan/)

**CryptoQuant**
- **API tiers:** Basic and Advanced have no on-chain data. Professional is 120/min with a 1-year lookback and daily on-chain data. Premium is 800/min with full history and a commercial licence. "On-chain data (205 endpoints) is Professional and above only", including exchange flows and reserves, miner flows, MVRV, SOPR, NUPL and Puell — [plans and limits](https://docs.cryptoquant.com/guides/plans-and-limits)
- **Prices** (search summary of the official page): Professional $99/mo billed yearly ($109 monthly per a review); Premium "$799 /month", annual only — [pricing](https://cryptoquant.com/pricing)

**CheckOnChain and chaindl**
- CheckOnChain offers a free chart suite; no price, terms or API was found — [CheckOnChain](https://charts.checkonchain.com/)
- chaindl (MIT, Python) scrapes chart series from CheckOnChain, ChainExposed, WooCharts, Bitbo, Blockchain.com, Glassnode (T1 only), The Block, Dune and Bitcoin Magazine Pro. Its docs say nothing about the source sites' terms — [chaindl](https://chaindl.readthedocs.io/en/stable/)

**Blockchain.com Charts API**
- Endpoint pattern: `https://api.blockchain.info/charts/{name}?timespan=all&format=json&sampled=false`. Probed 2026-12-17:
  - hash-rate: 6,546 daily points, 2009-01-03 to 2026-12-08
  - miners-revenue: 6,535 points
  - market-price: 6,550 points, to 2026-12-09
  - transaction-fees-usd, n-unique-addresses and difficulty: data to 2026-12-08
  - The data stops about 9 days before the probe date.
  - mvrv, nvt, nvts, bitcoin-days-destroyed, total-bitcoins, market-cap and utxo-count returned 502/503 on two passes. They were unavailable at probe time, probably rate limiting.
  - [hash-rate, probed](https://api.blockchain.info/charts/hash-rate?timespan=all&format=json&sampled=false)

**mempool.space**
- `/api/v1/mining/hashrate/all` failed to connect from the probe host twice. Unverified — [mempool.space](https://mempool.space/api/v1/mining/hashrate/all)
- Bitview offers "Mempool.space compatible" endpoints — [Bitview OpenAPI](https://bitview.space/openapi.json)

**Woobull**
- woobull.com answered HTTP 200, but **charts.woobull.com answered HTTP 526** (Cloudflare invalid-origin-certificate error) on 2026-12-17. The chart site is effectively unavailable; the 2019 article is still online — [woobull.com, probed](https://woobull.com/experiments-on-cumulative-destruction/); [charts.woobull.com, probed](https://charts.woobull.com/)

**Bitcoin Visuals**
- bitcoinvisuals.com answered HTTP 200 ("Bitcoin Visuals - Extensive Charts and Statistics"). Its homepage HTML contains no CSV, download or API link, so it is chart-only as far as checked — [Bitcoin Visuals, probed](https://bitcoinvisuals.com/)
- Bitcoin Is Data offers CSV/XLSX/JSON downloads and an API — [Bitcoin Is Data](https://bitcoinisdata.substack.com/p/brand-new-bitcoin-is-data-interface)

**BitInfoCharts**
- No official API was found. Rich-list and distribution data are web pages only; history has been rebuilt from Archive.org snapshots — [Decrypt](https://decrypt.co/8388/year-reasons-why-bitcoin-wealth-distribution?+ref=BlockBeats)
- CoinMetrics balance-band metrics (e.g. AdrBal1in10BCnt) need a paid key — [CoinMetrics docs](https://docs.coinmetrics.io/network-data/network-data-overview/addresses/address-balances)

**DefiLlama stablecoins**
- Keyless. 3,306 daily points from 2017-11-29 to 2026-12-17; the latest USD-pegged total is $279.79B — [stablecoincharts/all, probed](https://stablecoins.llama.fi/stablecoincharts/all)

**Treasury trackers**
- **CoinGecko public treasury:** keyless snapshot of 181 companies with 1,281,816.67 BTC. Strategy holds 853,500 BTC with `total_entry_value_usd` 64,346,937,680 — [probed](https://api.coingecko.com/api/v3/companies/public_treasury/bitcoin)
- **CoinGecko holdings history:** `holding_chart` covers "Public company or government entity". Keyless/Demo is capped at 1 year (days=7…365); data starts August 2020; full history needs Analyst or higher — [CoinGecko docs](https://docs.coingecko.com/demo/reference/public-treasury-entity-chart.md)
- **bitcointreasuries.net:** no documented API was found; its llms.txt asks for attribution. A cached governments page showed 649,947 BTC across 13 entities, undated. Alternatives: NewHedge (bearer token), Glassnode treasuries (paid), Bitbo Treasuries API (price unverified) — [llms.txt](https://bitcointreasuries.net/llms.txt); [governments](https://bitcointreasuries.net/governments); [NewHedge](https://docs.newhedge.io/api/government-treasuries); [Bitbo](https://bitbo.io/treasuries/api/)

**Reference sets used in the item blocks**
- **Free chart sites:**
  - Bitview Studio — [Bitview OpenAPI](https://bitview.space/openapi.json)
  - BGeometrics charts — [example](https://charts.bgeometrics.com/terminal_price.html)
  - CheckOnChain
  - LookIntoBitcoin's free tier ("Limited chart view only")
  - Coinglass on-chain pages for CVDD, SSR oscillator, thermocap and supply by address balance — [Coinglass CVDD](https://www.coinglass.com/pro/onchain/bitcoin-cvdd-cumulative-value-coin-days-destroyed); [SSR oscillator](https://www.coinglass.com/ar/pro/onchain/bitcoin-ssr-oscillator-stablecoin-buying-power); [thermocap](https://www.coinglass.com/pro/onchain/bitcoin-cumulative-miner-revenue-thermocap); [supply by balance](https://www.coinglass.com/pro/onchain/bitcoin-supply-distribution-by-address-balance)
  - Bitbo charts for Reserve Risk — [Bitbo](https://charts.bitbo.io/de/reserve-risk/)
  - NewHedge for terminal price — [NewHedge](https://newhedge.io/bitcoin/terminal-price)
- **Standard paid set:**
  - Glassnode Advanced ($49/mo billed annually, 4 years, API Light 14 days) or Professional (from $584/mo)
  - LookIntoBitcoin Pro ($99/mo billed annually, CSV/API, personal use)
  - CryptoQuant Professional ($99/mo, 1-year lookback) or Premium ($799/mo, full history)
  - Which metrics each platform covers was not checked one by one unless stated.

#### Item: Realized price and MVRV ratio
- **Cowen use:** catalog count 44 (realized price) and 3 (MVRV). His main bottom marker: about $54K for March-November 2026, below $53K in December; BTC fell below it in early December — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:**
  - CoinMetrics CapMVRVCur, CapMrktCurUSD and SplyCur, from 2010-07-18 — [CM catalog](https://community-api.coinmetrics.io/v4/catalog-v2/asset-metrics?assets=btc)
  - Bitview `realized_price` and `mvrv`, full history — [Bitview](https://bitview.space/api/series/search?q=realized_price)
  - BGeometrics /v1/realized-price, 4 years, 7-day delay.
- **Chart-only / paid:** free chart sites; standard paid set (CryptoQuant lists MVRV explicitly).
- **Formula:** realized price = realized cap / supply; MVRV = market cap / realized cap — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Build inputs:** RC = CapMrktCurUSD / CapMVRVCur; RP = RC / SplyCur (CoinMetrics).
- **Check:**
  - CM-derived: $54,017 (2026-11-01), $52,846 (12-01), $50,300 (12-16).
  - Bitview: $50,363.12 (12-16), a 0.13% difference.
  - BGeometrics: $51,349.7 (12-10).
  - [CM timeseries](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD,CapMrktCurUSD,CapMVRVCur,SplyCur,IssTotUSD,FeeTotNtv&start_time=2010-07-18&page_size=10000); [Bitview bulk Dec 2026, probed](https://bitview.space/api/series/bulk?series=realized_price,mvrv_z,terminal_price,transferred_price,balanced_price,cvdd,coindays_destroyed_sum_24h,sth_realized_price,supply_in_profit_share,true_market_mean,rhodl_ratio,reserve_risk,thermo_cap,puell_multiple,balance_1k_to_10k_btc_supply&index=day1&start=2026-12-14)
- **Effort / blockers:** S. None; the inputs are already ingested.
- **Recommendation [inference]:** BUILD. Confidence high.

#### Item: MVRV Z-Score
- **Cowen use:** catalog count 25. About 0.35 in June, 0.565 in November and just above zero in early December 2026. Peaks of about 10 (2013), 7 (2021) and 3-4 (2024-25) — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** Bitview `mvrv_z` (day1, full history); BGeometrics /v1/mvrv-zscore (4 years, no delay since v1.10).
- **Chart-only / paid:** free chart sites (chaindl's docs use a CheckOnChain MVRV-Z chart as their example); standard paid set.
- **Formula:**
  - Bitview: "market cap minus realized cap, divided by the (population) standard deviation of the daily market cap … from the first priced day (block 74,641) through the represented day, never over all history". Credits: MVRV to Mahmudov and Puell (2018), the Z-score to Awe & Wonder (2018) — [Bitview mvrv_z doc](https://bitview.space/api/series/mvrv_z)
  - Glassnode: the standard deviation is "computed cumulatively from the first available data point to the present day" — [Glassnode (search snippet)](https://docs.glassnode.com/guides-and-tutorials/metric-guides/mvrv/mvrv-z-score)
- **Build inputs:** CoinMetrics CapMrktCurUSD and RC (above); expanding population standard deviation from 2010-07-18.
- **Check:**
  - CM-derived cycle peaks with an expanding standard deviation: 10.66 (2013), 10.09 (2017), 7.15 (2021), 3.35 (2024-25). Troughs: −0.49 (2018-19), −0.36 (2022). These match Cowen.
  - A full-sample standard deviation gives peaks of 0.02 / 0.41 / 1.35 / 2.29, which match no published chart.
  - 2026 path: 0.42 (06-15), 0.78 (11-01), 0.37 (11-15), 0.22 (12-01), −0.29 (12-05), −0.206 (12-16).
  - Bitview: −0.209 (12-16) and −0.3175 on 2022-11-21 — [Bitview bulk 2022-11-21, probed](https://bitview.space/api/series/bulk?series=mvrv_z,balanced_price&index=day1&start=2022-11-21&end=2022-11-22)
- **Effort / blockers:** S. The expanding standard deviation is both causal and the published convention.
- **Recommendation [inference]:** BUILD. Confidence high.

#### Item: NUPL
- **Cowen use:** not in the catalog.
- **Free series:** Bitview `nupl` and `sth_nupl`; BGeometrics /v1/nupl, /v1/nupl-sth and /v1/nupl-lth (4 years, no delay).
- **Chart-only / paid:** free chart sites; standard paid set (CryptoQuant lists NUPL explicitly).
- **Formula:** "net unrealized profit and loss divided by the cohort's market cap … (1 - 1/MVRV in exact arithmetic)" — [Bitview nupl doc](https://bitview.space/api/series/nupl)
- **Build inputs:** CoinMetrics CapMVRVCur.
- **Check:** CM-derived −0.145 (2026-12-16) and 0.113 (2026-12-01). No second-source value was fetched.
- **Effort / blockers:** S. The STH and LTH variants need UTXO age.
- **Recommendation [inference]:** BUILD aggregate NUPL; USE FREE SOURCE (Bitview) for STH and LTH. Confidence high.

#### Item: Balanced price and transferred price
- **Cowen use:** catalog count 29. About $40K (Feb-Mar 2026), $38-39K (Apr-Jun) and $30-40K (December). "2022 bottomed near it, at about $15.6K after FTX" — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** Bitview `balanced_price` and `transferred_price`, full history. Neither is a BGeometrics endpoint.
- **Chart-only / paid:** free chart sites. Glassnode `/v1/metrics/indicators/balanced_price_usd` is paid — [Glassnode indicators docs](https://docs.glassnode.com/basic-api/endpoints/indicators). LookIntoBitcoin Pro CSV.
- **Formula:**
  - TransferredPrice = Σ(CDD × price) / (days × supply); BalancedPrice = RealisedPrice − TransferredPrice — [Woobull, Woo with David Puell, 9 Apr 2019](https://woobull.com/experiments-on-cumulative-destruction/)
  - Days run from 2009-01-03, "the start that reproduces the published CVDD"; balanced price is null where negative — [Bitview transferred_price doc](https://bitview.space/api/series/transferred_price); [balanced_price doc](https://bitview.space/api/series/balanced_price)
- **Build inputs:** Bitview `coindays_destroyed_cumulative` and the value-destroyed series plus our realized price. Fallback: BGeometrics /v1/terminal-price ÷ 21 gives transferred price, then RP − transferred.
- **Check (Bitview):** $15,563.99 on 2022-11-21, matching Cowen. $42,590.83 on 2025-10-06. $35,124.28 on 2026-12-16, inside Cowen's "$30-40K". Transferred price on 2026-12-16 was $15,238.84 — [Bitview bulk 2025-10-06, probed](https://bitview.space/api/series/bulk?series=terminal_price,balanced_price,cvdd,mvrv_z,realized_price&index=day1&start=2025-10-06&end=2025-10-07)
- **Effort / blockers:** S to fetch; L to rebuild independently (Q3).
- **Recommendation [inference]:** USE FREE SOURCE (Bitview). Confidence medium-high.

#### Item: Terminal price
- **Cowen use:** catalog count 13. The ceiling of euphoric tops; "this cycle's top of about $120-126K was roughly half the terminal price of about $275K" — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** Bitview `terminal_price`, full history; BGeometrics /v1/terminal-price, 4 years.
- **Chart-only / paid:** NewHedge chart ("Unlock every chart with Pro"; API documented, price unverified) — [NewHedge](https://newhedge.io/bitcoin/terminal-price); BGeometrics charts; LookIntoBitcoin Pro CSV.
- **Formula:** "Terminal price (Checkmate): the transferred price times 21, as read in David Puell's thread of 2021-11-05" — [Bitview terminal_price doc](https://bitview.space/api/series/terminal_price). Glassnode's "Top Price" (35 × average market cap / supply) is a different model — [Glassnode (search snippet)](https://studio.glassnode.com/charts/btc-onchain-originals)
- **Build inputs:** 21 × Bitview `transferred_price`; or Bitview/BGeometrics `terminal_price` directly.
- **Check:**
  - Bitview: $250,088.60 at the 2025-10-06 top and $320,015.63 on 2026-12-16.
  - BGeometrics: $325,499.37 on 2026-12-16.
  - NewHedge snapshot: about $285,820.
  - Cowen's figure of about $275K is not reproduced exactly.
- **Effort / blockers:** S. Levels differ by about 2% between providers.
- **Recommendation [inference]:** USE FREE SOURCE (Bitview, with BGeometrics as fallback). Confidence medium-high.

#### Item: CVDD
- **Cowen use:** not in the catalog.
- **Free series:** Bitview `cvdd`, full history. No BGeometrics endpoint.
- **Chart-only / paid:** Coinglass CVDD chart; Bitbo CVDD API (plan unverified) — [Bitbo](https://bitbo.io/api/docs/endpoints/cvdd); Glassnode `/v1/metrics/indicators/cvdd` (paid) — [Glassnode docs](https://docs.glassnode.com/basic-api/endpoints/indicators)
- **Formula:** "`sum(coin days destroyed × price) / (days × 6000000)`, the 6 million being the source's own calibration … market's age … from the genesis block's day (2009-01-03)" — [Bitview cvdd doc](https://bitview.space/api/series/cvdd). Woo: "This number is arbitrary" — [Woobull 2019](https://woobull.com/experiments-on-cumulative-destruction/). Glassnode: created by Willy Woo, April 2019 — [Glassnode CVDD chart](https://studio.glassnode.com/charts/indicators.Cvdd?a=BTC)
- **Build inputs:** transferred price × supply / 6,000,000.
- **Check (Bitview):** $51,116.84 on 2026-12-16, above the realized price of $50,363. $39,559.44 on 2025-10-06.
- **Effort / blockers:** S.
- **Recommendation [inference]:** USE FREE SOURCE (Bitview). Confidence medium-high.

#### Item: Coin days destroyed (CDD)
- **Cowen use:** catalog count 2 (September and December 2026) — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:**
  - Bitview `coindays_destroyed` (per block), `coindays_destroyed_sum_24h` (daily) and `coindays_destroyed_cumulative`, with STH, LTH and vintage splits.
  - BGeometrics /v1/cdd, /v1/cdd-90dma, /v1/supply-adjusted-cdd, /v1/vdd and /v1/vdd-multiple (4 years).
  - Not in CoinMetrics Community. Blockchain.com's endpoint was unavailable at probe time.
- **Chart-only / paid:** BGeometrics Advanced $18/mo (full history); standard paid set.
- **Formula:** "sums each spent output's coin amount times its age in fractional days"; use `_cumulative` differences for totals — [Bitview CDD doc](https://bitview.space/api/series/coindays_destroyed_sum_24h)
- **Build inputs:** Bitview series above. Our own computation needs a node (Q3).
- **Check (Bitview, daily):** 30.1M, 75.5M, 58.9M and 72.8M coin-days for Dec 14-17, 2026, and 7.21M on 2012-01-01.
- **Effort / blockers:** S to fetch; L to compute ourselves.
- **Recommendation [inference]:** USE FREE SOURCE (Bitview, with BGeometrics as fallback). Confidence high.

#### Item: Supply in profit / supply in loss (percent of supply in profit)
- **Cowen use:** catalog count 20. The lines cross in every bear market, and lows followed 1-4 months later; they had crossed by early June 2026 — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** Bitview `supply_in_profit`, `supply_in_profit_share` and the loss counterparts (STH/LTH and vintage splits), full history; BGeometrics /v1/supply-profit and /v1/supply-loss (4 years).
- **Chart-only / paid:** free chart sites; standard paid set.
- **Formula:** "Supply in profit: creation price at or below the spot price", as a share of the cohort total — [Bitview doc](https://bitview.space/api/series/supply_in_profit_share)
- **Build inputs:** Bitview series. Building it ourselves needs the full UTXO set with creation prices (Q3).
- **Check (Bitview):** 39.08%, 38.54% and 38.70% for Dec 14-16, 2026, so supply in loss exceeds supply in profit, consistent with Cowen. It was 74.57% on 2012-01-01.
- **Effort / blockers:** S to fetch; L to build.
- **Recommendation [inference]:** USE FREE SOURCE (Bitview). Confidence medium-high.

#### Item: Puell Multiple
- **Cowen use:** catalog count 3. Lows below 0.4 in 2011, 2014-15, 2018 and 2022 (about 0.43 in 2019-20); "one of the few holdouts" in December 2026 — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json). Alex's table implies about 450 BTC/day × price ÷ the 365-day average — [memory note](file:///C:/Users/hp/.claude/projects/E--EC-BinanceDashboard/memory/alex-btc-dashboard-requirements.md)
- **Free series:** CoinMetrics IssTotUSD (from 2010-07-18); Bitview `puell_multiple`; BGeometrics /v1/puell-multiple (4 years).
- **Chart-only / paid:** free chart sites; standard paid set (CryptoQuant lists Puell explicitly).
- **Formula:**
  - Bitview: "365 times trailing-24h claimed subsidy in USD divided by trailing-365-day claimed subsidy … daily issuance / its 365-day moving average" (subsidy only) — [Bitview puell doc](https://bitview.space/api/series/puell_multiple)
  - Glassnode credits David Puell (March 2019) — [Glassnode (search snippet)](https://docs.glassnode.com/guides-and-tutorials/metric-guides/coin-issuance/puell-multiple). The original article, not read, is at [Medium](https://medium.com/unconfiscatable/the-puell-multiple-bed755cfe358).
  - Halvings depress the multiple for a year — [CryptoQuant guide](https://docs.cryptoquant.com/data-guide/network/puell-multiple)
- **Build inputs:** CoinMetrics IssTotUSD / SMA365(IssTotUSD).
- **Check:** CM-derived 0.745 (06-15), 1.074 (09-09), 0.780 (12-01), 0.551 (12-05) and 0.598 (12-16, about 444 BTC issued, $19.50M). Bitview gave 0.601 (12-16), a 0.5% difference.
- **Effort / blockers:** S.
- **Recommendation [inference]:** BUILD. Confidence high.

#### Item: Thermocap and thermocap multiple
- **Cowen use:** catalog count 2 (market cap / cumulative value paid to miners) — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** Bitview `thermo_cap`; BGeometrics /v1/thermo-cap and /v1/thermo-price (4 years).
- **Chart-only / paid:** Coinglass thermocap chart; Glassnode Thermocap / Block Subsidy Model (paid).
- **Formula:**
  - Bitview: cumulative issuance-price USD value of the subsidy, "coinbase output value minus transaction fees" — [Bitview thermo_cap doc](https://bitview.space/api/series/thermo_cap)
  - Glassnode: "cumulative USD value of all coins paid to miners since genesis", "First proposed by Nic Carter". Bands sit at ×2-×64, and BTC "has typically topped out between 32x and 64x" — [Glassnode Thermocap (search snippet)](https://studio.glassnode.com/charts/mining.Thermocap?a=BTC); [Block Subsidy Model](https://studio.glassnode.com/charts/btc-block-subsidy-model)
- **Build inputs:** cumulative CoinMetrics IssTotUSD (optionally plus FeeTotNtv × PriceUSD).
- **Check (2026-12-16):** CM-derived $96.71B, Bitview $96.573B and BGeometrics $96.611B. All three agree within 0.15%, so all exclude fees. With fees it is $101.18B. The multiple is 9.15 without fees and 8.74 with fees.
- **Effort / blockers:** S. Fees in or out is a definitional choice.
- **Recommendation [inference]:** BUILD (issuance-only). Confidence high.

#### Item: RHODL ratio
- **Cowen use:** catalog count 1 (5 December 2026) — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** Bitview `rhodl_ratio`, full history. No BGeometrics endpoint, and its RC HODL waves look supply-weighted.
- **Chart-only / paid:** LookIntoBitcoin chart (Pro CSV) — [LookIntoBitcoin RHODL](https://lookintobitcoin.com/charts/rhodl-ratio/); Glassnode (paid).
- **Formula:**
  - Bitview: "realized cap of the 1d–1w band divided by realized cap of the 1y–2y band … weighted by market age in fractional days since 2009-01-03 UTC … no band-width weighting" — [Bitview rhodl_ratio doc](https://bitview.space/api/series/rhodl_ratio)
  - Created by Philip Swift (December 2020). Glassnode describes the same bands weighted by market age — [Glassnode (search snippet)](https://studio.glassnode.com/charts/indicators.RhodlRatio?a=BTC)
- **Build inputs:** Bitview age-band realized caps.
- **Check (Bitview):** 1,099.8, 997.7, 1,012.7 and 951.5 for Dec 14-17, 2026, and 25,760 on 2012-01-01. A search snippet gives Glassnode at 1,017.89 on 6 March 2026.
- **Effort / blockers:** S to fetch; L to build.
- **Recommendation [inference]:** USE FREE SOURCE (Bitview). Confidence medium.

#### Item: Short-term holder (STH) realized price
- **Cowen use:** catalog count 1 (September 2026), described as the cost basis of coins moved in the last ~155 days — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** Bitview `sth_realized_price`, full history. Bitview's STH is "coins that moved within the last 150 days" — [Bitview doc](https://bitview.space/api/series/sth_realized_price). BGeometrics /v1/sth-realized-price is 4 years and 7-day delayed (probed); /v1/sth-mvrv has no delay.
- **Chart-only / paid:** free chart sites; standard paid set.
- **Formula:** the realized cap of UTXOs younger than the cutoff divided by their supply (Bitview doc above).
- **Build inputs:** Bitview series; or BGeometrics price / sth-mvrv.
- **Check:** Bitview $59,513.11 (2026-12-16). BGeometrics $62,882.31 (2026-12-10, delayed).
- **Effort / blockers:** S to fetch; L to build. The 150 versus 155 day cutoffs differ.
- **Recommendation [inference]:** USE FREE SOURCE (Bitview). Confidence medium-high.

#### Item: Active investor cost basis / true market mean
- **Cowen use:** catalog count 1 (8 December 2026, "Retire the Realized Price"): the cost basis of active participants, excluding lost or dormant coins, plus the ETF and treasury-company cost bases — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** Bitview `true_market_mean`, `investor_cap`, `active_supply`, `liveliness` and `aviv`; BGeometrics /v1/true-market-mean, /v1/investor-price, /v1/investor-cap and /v1/aviv (4 years).
- **Chart-only / paid:** Glassnode Cointime charts (paid); standard paid set.
- **Formula:**
  - True market mean = investor cap / active supply; investor cap = realized cap − thermo cap; active supply = supply × liveliness; liveliness = Σ coinblocks destroyed / Σ coinblocks created — [Bitview true_market_mean doc](https://bitview.space/api/series/true_market_mean); [liveliness doc](https://bitview.space/api/series/liveliness)
  - Glassnode: "True Market Mean Price, or Active-Investor Price … Investor Cap ÷ Active Supply" — [Glassnode docs](https://docs.glassnode.com/basic-api/endpoints/indicators)
  - Liveliness was introduced by Tamás Blummer (2018); Cointime is a Glassnode and ARK framework — [Glassnode (search snippet)](https://studio.glassnode.com/charts/liveliness-vaultedness)
- **Build inputs:** Bitview `liveliness` plus our CoinMetrics RC and thermocap. Treasury cost basis comes from CoinGecko `total_entry_value_usd`; Strategy's is about $75.4K per BTC (64.35B ÷ 853,500).
- **Check (Bitview):** $69,891.92 (2026-12-16) against a price of about $44K, and $6.99 on 2012-01-01.
- **Effort / blockers:** S to fetch; M to rebuild.
- **Recommendation [inference]:** USE FREE SOURCE (Bitview). Add the ETF and treasury cost bases as separate lines. Confidence medium.

#### Item: Reserve Risk
- **Cowen use:** not in the catalog. The dashboard already shows it.
- **Free series:**
  - We already pull BGeometrics `api.bitcoin-data.com/v1/reserve-risk` (4 years, 12h cache) — [providers.ts](file:///E:/EC/BinanceDashboard/src/lib/providers.ts). It works on both hosts though unlisted, and read 3.22881E-4 on 2026-12-16.
  - Bitview `reserve_risk` and `hodl_bank`, full history.
- **Chart-only / paid:** Bitbo Reserve Risk chart; standard paid set.
- **Formula:**
  - "spot price in USD divided by the HODL bank"; HODL bank = "running sum of spot price in USD minus the 30-day VOCDD median, each block weighted by the time since the previous block in days" — [Bitview reserve_risk doc](https://bitview.space/api/series/reserve_risk); [hodl_bank doc](https://bitview.space/api/series/hodl_bank)
  - Created by Hans Hauge (May 2019) — [Glassnode guide](https://docs.glassnode.com/guides-and-tutorials/metric-guides/coin-days-destroyed/reserve-risk)
- **Build inputs:** Bitview `hodl_bank` and price.
- **Check:** Bitview 0.000696 against BGeometrics 0.000323 (2026-12-16), about 2.2× apart. Bitview read 0.00381 on 2012-01-01.
- **Effort / blockers:** S to fetch. Scales differ by provider, so thresholds such as "<0.001" must be recalibrated per source.
- **Recommendation [inference]:** USE FREE SOURCE. Keep BGeometrics and add Bitview for full history and failover. Confidence medium.

#### Item: Exchange balances and inflows/outflows
- **Cowen use:** catalog count 2 ("Exchange Activity and Inflow Composition") plus ITC's Whale Watching dashboard (9) and Whale Activity Score (8) — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** CoinMetrics FlowInExNtv/USD, FlowOutExNtv/USD and SplyExNtv/USD, from 2011-04-24, already ingested.
- **Chart-only / paid:** BGeometrics exchange flows (Advanced, $18/mo); CryptoQuant Professional ($99/mo) or higher; Glassnode (paid).
- **Formula:** exchange balance = SplyExNtv; netflow = inflow − outflow.
- **Build inputs:** CoinMetrics fields above.
- **Check:** n/a.
- **Effort / blockers:** S. The composition by holder size or coin age needs entity-labelled per-transaction data, which is paid or proprietary.
- **Recommendation [inference]:** USE FREE SOURCE (CoinMetrics); SKIP the ITC inflow composition and whale score. Confidence high.

#### Item: Addresses and supply by balance (whale cohorts)
- **Cowen use:** catalog count 1 (August 2026) — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** Bitview `balance_{band}_btc_supply`, address counts and amount bands ("Address balance bands classify addresses by their aggregate balance") — [Bitview doc](https://bitview.space/api/series/balance_1k_to_10k_btc_supply); BGeometrics /v1/balance-addr-* and /v1/coins-addr-* (4 years). CoinMetrics Community has AdrBalCnt and AdrActCnt only.
- **Chart-only / paid:** Coinglass supply by address balance; BitInfoCharts distribution pages (no API); standard paid set.
- **Formula:** BTC held by addresses whose aggregate balance falls in a band.
- **Build inputs:** Bitview series.
- **Check (Bitview):** 1k-10k BTC addresses held 4,144,891.74 BTC (2026-12-16) and 1,869,786 BTC (2012-01-01).
- **Effort / blockers:** S. Address is not the same as entity: exchange wallets distort the bands.
- **Recommendation [inference]:** USE FREE SOURCE (Bitview). SKIP ITC's whale score. Confidence medium.

#### Item: Hash rate and hash ribbons
- **Cowen use:** not in the catalog. The dashboard already shows it.
- **Free series:** CoinMetrics HashRate (from 2009-01-09); Blockchain.com hash-rate (about 9 days behind); Bitview `hashrate_sma_1m` and `hashrate_sma_2m`; BGeometrics /v1/hashribbons (4 years).
- **Chart-only / paid:** Glassnode Hash Ribbon (paid).
- **Formula:** 30D = sma(hash rate, 30) and 60D = sma(hash rate, 60). Capitulation is when the 30-day is at or below the 60-day; recovery is when it crosses back above; the signal is coincident. A common buy filter adds 10-day > 20-day price SMA. No primary Charles Edwards text was found — [Glassnode (search snippet)](https://studio.glassnode.com/charts/indicators.HashRibbon); [TradingView variant](https://in.tradingview.com/script/imI6wCoC-Hash-Ribbons-Live-Data-by-Philippe/)
- **Build inputs:** CoinMetrics HashRate.
- **Check:** n/a.
- **Effort / blockers:** S.
- **Recommendation [inference]:** BUILD. Confidence high.

#### Item: Stablecoin Supply Ratio (SSR) and SSR oscillator
- **Cowen use:** catalog count 1 (SSR oscillator, September 2026) and 6 (stablecoin market cap) — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** DefiLlama total stablecoins from 2017-11-29 (probed); BGeometrics /v1/stablecoin-supply (4 years).
- **Chart-only / paid:** Coinglass SSR oscillator chart; Glassnode (paid).
- **Formula:** SSR = BTC market cap / total stablecoin market cap. The oscillator measures "the 200-day SMA of the SSR … within Bollinger Bands with parameters (200, 2)" and was first proposed by Willy Woo; variants normalize differently — [Glassnode (search snippet)](https://studio.glassnode.com/charts/indicators.SsrOscillator); [Glassnode SSR guide](https://docs.glassnode.com/further-information/metric-guides/stablecoin/ssr-stablecoin-supply-ratio)
- **Build inputs:** CoinMetrics CapMrktCurUSD and DefiLlama `totalCirculatingUSD.peggedUSD`.
- **Check:** n/a.
- **Effort / blockers:** S. Which stablecoins to count is a choice.
- **Recommendation [inference]:** BUILD. Confidence high.

#### Item: Stock-to-flow
- **Cowen use:** catalog count 1 (May 2026) — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** none needed as a ready series. Inputs are CoinMetrics SplyCur and IssTotNtv (from 2009).
- **Chart-only / paid:** many free charts; nothing paid needed.
- **Formula:** PlanB, "Modeling Bitcoin Value with Scarcity" (March 2019): ln(market value) = 3.3·ln(SF) + 14.6, fitted on 111 monthly points (Dec 2009-Feb 2019), R² 0.95. A variant fit is exp(−1.84) × SF^3.36. S2FX followed in April 2020 — [Spark glossary](https://www.spark.money/glossary/stock-to-flow); [Bitcoin Magazine](https://bitcoinmagazine.com/?p=11546); [Finimize](https://finimize.com/content/Q29udGVudFBpZWNlOjMzOTM=)
- **Build inputs:** SF = SplyCur / Σ365(IssTotNtv).
- **Check:** n/a.
- **Effort / blockers:** S.
- **Recommendation [inference]:** BUILD, labelled as a historical reference model. Confidence high.

#### Item: Log regression bands, power law, quantile regression
- **Cowen use:** catalog counts 14 (log regression), 1 (power law) and 2 (quantiles) — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:** price only: CoinMetrics PriceUSD from 2010-07-18.
- **Chart-only / paid:** Porkopolis chart, durdenbtc and bitcoinpowerlaw.app (free). ITC bands are paid and proprietary.
- **Formula:** see Q4 (published coefficients).
- **Build inputs:** PriceUSD and days since 2009-01-03.
- **Check:** n/a. A sanity target is Cowen's ~9.4th percentile in May 2026, with the lowest band near $62K.
- **Effort / blockers:** S-M. ITC coefficients are not public.
- **Recommendation [inference]:** BUILD. Confidence high for the method, medium for matching Cowen.

#### Item: Bitcoin held by governments, public companies and ETFs
- **Cowen use:** catalog count 1 (1 December 2026) and 4 (ETF flows). ETF holdings peaked at the October 2025 top — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free series:**
  - CoinGecko companies snapshot (181 companies, 1,281,816.67 BTC) and `holding_chart` for 1 year on keyless, covering companies and governments.
  - BGeometrics /v1/etf-btc-total and /v1/etf-flow-btc; 4 years covers all US spot-ETF history.
- **Chart-only / paid:** bitcointreasuries.net (web only, attribution requested); NewHedge, Glassnode and Bitbo treasury APIs (paid or unverified).
- **Formula:** n/a (aggregation).
- **Build inputs:** CoinGecko and BGeometrics endpoints above. ETF cost basis can be approximated as Σ daily flow × price.
- **Check:** probed snapshot only.
- **Effort / blockers:** S for companies and ETFs; M for governments (manual curation).
- **Recommendation [inference]:** USE FREE SOURCE. Snapshot daily into our own store to build history. Confidence medium.

### Inferences
- **Summary table for merging:**

| Item | Catalog count | Primary free source → series/endpoint | History | Fallback | Rec. | Conf. |
|---|---|---|---|---|---|---|
| Realized price / MVRV | 44 / 3 | CoinMetrics CapMVRVCur, CapMrktCurUSD, SplyCur | 2010-07-18→ | Bitview `realized_price` | BUILD | High |
| MVRV Z | 25 | CoinMetrics (expanding σ) | 2010-07-18→ | Bitview `mvrv_z` | BUILD | High |
| NUPL | — | CoinMetrics CapMVRVCur | 2010-07-18→ | Bitview `nupl`; BGeo /v1/nupl | BUILD | High |
| Balanced / transferred price | 29 | Bitview `balanced_price`, `transferred_price` | 2009→ | BGeo terminal-price ÷ 21 | USE FREE | Med-high |
| Terminal price | 13 | Bitview `terminal_price` | 2009→ | BGeo /v1/terminal-price (4y) | USE FREE | Med-high |
| CVDD | — | Bitview `cvdd` | 2009→ | transferred × supply / 6e6 | USE FREE | Med-high |
| CDD | 2 | Bitview `coindays_destroyed_sum_24h` | 2009→ | BGeo /v1/cdd (4y) | USE FREE | High |
| Supply in profit / loss | 20 | Bitview `supply_in_profit_share` | 2009→ | BGeo /v1/supply-profit (4y) | USE FREE | Med-high |
| Puell | 3 | CoinMetrics IssTotUSD | 2010-07-18→ | Bitview `puell_multiple` | BUILD | High |
| Thermocap / multiple | 2 | CoinMetrics Σ IssTotUSD | 2010-07-18→ | Bitview `thermo_cap` | BUILD | High |
| RHODL | 1 | Bitview `rhodl_ratio` | 2009→ | none verified | USE FREE | Medium |
| STH realized price | 1 | Bitview `sth_realized_price` | 2009→ | BGeo price / sth-mvrv | USE FREE | Med-high |
| True market mean / active investor | 1 | Bitview `true_market_mean` | 2009→ | BGeo /v1/true-market-mean | USE FREE | Medium |
| Reserve Risk | — | BGeo /v1/reserve-risk (current) | 4y | Bitview `reserve_risk` (full) | USE FREE | Medium |
| Exchange balances / flows | 2 (+17 ITC whale) | CoinMetrics Flow*/SplyEx* | 2011-04-24→ | BGeo Advanced ($18) | USE FREE; SKIP composition | High |
| Address / supply by balance | 1 | Bitview `balance_*_btc_supply` | 2009→ | BGeo /v1/coins-addr-* | USE FREE | Medium |
| Hash rate / ribbons | — | CoinMetrics HashRate | 2009-01-09→ | Blockchain.com, Bitview | BUILD | High |
| SSR / oscillator | 1 (+6) | CoinMetrics + DefiLlama | 2017-11-29→ | BGeo /v1/stablecoin-supply | BUILD | High |
| Stock-to-flow | 1 | CoinMetrics SplyCur, IssTotNtv | 2009→ | — | BUILD | High |
| Log regression / power law / quantiles | 14 / 1 / 2 | CoinMetrics PriceUSD | 2010-07-18→ | — | BUILD | High (method) |
| Gov / company / ETF holdings | 1 (+4) | CoinGecko treasury; BGeo ETF | snapshot; 1y; ETF full | bitcointreasuries.net (web) | USE FREE | Medium |

- **Recommended stack:** CoinMetrics, Bitview (one daily `/api/series/bulk` call; CSV backfill once; credit "Bitview (bitview.space)" under CC BY 4.0), BGeometrics as fallback (inside 10/h and 15/day), DefiLlama and CoinGecko. Total cost $0. No BUY items.
- **Why Bitview is credible:** it matches CoinMetrics on realized price (0.13%), MVRV Z (0.003) and Puell (0.5%), matches BGeometrics on thermocap (0.04%), and reproduces Cowen's 2022 balanced-price low ($15.6K) and the expanding-σ MVRV Z convention.
- **Bitview operational risk:** "no promise of uptime", and series names change between releases. So cache locally, pin series names, watch the `version` field and `/changes/`, keep BGeometrics failover, and self-host `bitviewd` (Q3) only if needed.
- **Optional purchase:** one month of BGeometrics Advanced ($18) gives a second full-history copy for validation. Glassnode, CryptoQuant and LookIntoBitcoin Pro are unnecessary.
- **Cross-provider differences:** terminal price ±2%, Reserve Risk about 2.2×, STH 150 vs 155 days, thermocap with or without fees. Cowen's thresholds (Glassnode or ITC data) are approximate on our sources, consistent with the "open approximation" labelling rule.

### Gaps
- Bitview's uptime record and response size caps (on its support page) were not checked.
- LookIntoBitcoin's free-chart list could not be read (JS-rendered).
- CheckOnChain's pricing and terms, and whether chaindl scraping is allowed, are unknown.
- BGeometrics paid prices above Advanced did not render.
- Whether Bitcoin Visuals offers downloads beyond the homepage is unknown.
- mempool.space was unreachable from the probe host.
- Blockchain.com's mvrv and bitcoin-days-destroyed endpoints were unavailable at probe time.
- The source of Cowen's ~$275K terminal price is unclear.
- Each paid platform's coverage was not verified metric by metric.

## Q2. What are the exact published formulas, and which can we derive from the CoinMetrics data we already have?

### Takeaway
- **From CoinMetrics alone**, with full history: realized cap and price, MVRV, NUPL, MVRV Z, Puell, thermocap and its multiple, hash ribbons, stock-to-flow, and exchange balance and netflow. SSR needs DefiLlama as well. My computations match Bitview within 0.13% (realized price), 0.003 (MVRV Z) and 0.5% (Puell).
- **Needs cumulative coin-days destroyed** or UTXO age since genesis, which CoinMetrics Community lacks: transferred, balanced and terminal price, CVDD, Reserve Risk, liveliness and true market mean, supply in profit, STH realized price, RHODL and address bands. Bitview's documentation gives exact, sourced formulas for all of them.

### Cited Findings
- **Transferred price, balanced price and CVDD** (Woo with Puell, 9 April 2019): TransferredPrice = Σ(CDD × price) / (days × supply); BalancedPrice = RealisedPrice − TransferredPrice; CVDD = Σ(CDD × price) / (days × 6,000,000) — [Woobull](https://woobull.com/experiments-on-cumulative-destruction/)
- **Day count:** days run from 2009-01-03 for both, "the start that reproduces the published CVDD" — [Bitview transferred_price doc](https://bitview.space/api/series/transferred_price)
- **Terminal price** = transferred price × 21 (Checkmate, via David Puell's thread of 2021-11-05) — [Bitview terminal_price doc](https://bitview.space/api/series/terminal_price); [LookIntoBitcoin (search snippet)](https://www.lookintobitcoin.com/charts/terminal-price/)
- **MVRV Z** = (MC − RC) / population σ of daily MC, from the first priced day to the represented day — [Bitview mvrv_z doc](https://bitview.space/api/series/mvrv_z); [Glassnode (search snippet)](https://docs.glassnode.com/guides-and-tutorials/metric-guides/mvrv/mvrv-z-score)
- **NUPL** = 1 − 1/MVRV — [Bitview nupl doc](https://bitview.space/api/series/nupl)
- **Puell** = daily issuance USD / its 365-day moving average (subsidy only) — [Bitview puell doc](https://bitview.space/api/series/puell_multiple)
- **Thermocap** = cumulative issuance-time USD value of the subsidy (coinbase minus fees) — [Bitview thermo_cap doc](https://bitview.space/api/series/thermo_cap). Glassnode: "cumulative USD value of all coins paid to miners" (Nic Carter) — [Glassnode (search snippet)](https://studio.glassnode.com/charts/mining.Thermocap?a=BTC)
- **Cointime:**
  - Investor cap = RC − thermocap
  - Active supply = supply × liveliness
  - Liveliness = Σ coinblocks destroyed / Σ coinblocks created
  - True market mean = investor cap / active supply
  - [Bitview true_market_mean doc](https://bitview.space/api/series/true_market_mean); [liveliness doc](https://bitview.space/api/series/liveliness); [investor_cap doc](https://bitview.space/api/series/investor_cap)
- **Reserve Risk** = price / HODL bank; HODL bank = time-weighted running sum of (price − 30-day median VOCDD) — [Bitview reserve_risk doc](https://bitview.space/api/series/reserve_risk); [hodl_bank doc](https://bitview.space/api/series/hodl_bank)
- **RHODL** = RC(1d-1w) / RC(1y-2y) × market age in days since 2009-01-03 — [Bitview rhodl_ratio doc](https://bitview.space/api/series/rhodl_ratio)
- **STH realized price** = realized cap / supply of UTXOs younger than 150 days (Bitview) — [Bitview doc](https://bitview.space/api/series/sth_realized_price). Cowen's catalog says ~155 days — [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Glassnode Delta Price** = realized price − life-to-date average price. **Top Price** = 35 × average market cap / supply, a different model from terminal price — [Glassnode docs](https://docs.glassnode.com/basic-api/endpoints/indicators); [Glassnode originals](https://studio.glassnode.com/charts/btc-onchain-originals)
- **CM-derived check values** ([CoinMetrics timeseries](https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD,CapMrktCurUSD,CapMVRVCur,SplyCur,IssTotUSD,FeeTotNtv&start_time=2010-07-18&page_size=10000), 5,996 rows from 2010-07-18 to 2026-12-16):

  | Date | Price | Realized price | MVRV | NUPL | MVRV Z (expanding) | Puell | Thermocap multiple (no fees) |
  |---|---|---|---|---|---|---|---|
  | 2026-06-15 | $66,223 | $53,433 | 1.239 | 0.193 | 0.423 | 0.745 | 14.6 |
  | 2026-09-09 | $78,207 | $53,192 | 1.470 | 0.320 | 0.821 | 1.074 | 16.8 |
  | 2026-11-01 | $78,135 | $54,017 | 1.447 | 0.309 | 0.782 | 1.047 | 16.45 |
  | 2026-12-01 | $59,597 | $52,846 | 1.128 | 0.113 | 0.218 | 0.780 | 12.44 |
  | 2026-12-16 | $43,947 | $50,300 | 0.874 | −0.145 | −0.206 | 0.598 | 9.15 |

### Inferences
- **Derivations from free CoinMetrics fields** (C = CapMrktCurUSD, M = CapMVRVCur, S = SplyCur, P = PriceUSD):
  - Realized cap RC = C / M
  - Realized price = RC / S
  - NUPL = 1 − 1/M
  - MVRV Z = (C − RC) / σ_expanding(C), population σ from 2010-07-18
  - Puell = IssTotUSD / SMA365(IssTotUSD)
  - Thermocap = Σ IssTotUSD
  - Thermocap multiple = C / thermocap
  - Hash ribbons: SMA30 vs SMA60 of HashRate
  - S2F = S / Σ365(IssTotNtv)
  - SSR = C / DefiLlama total
  - Exchange balance = SplyExNtv; netflow = FlowInExNtv − FlowOutExNtv
- **Hybrid derivations:**
  - Transferred = terminal / 21
  - Balanced = RP − transferred
  - CVDD = transferred × supply / 6e6. This holds on Bitview's data: 15,238.84 × about 20.13M / 6e6 ≈ 51,117.
  - Active price = RP / liveliness
  - True market mean = (RC − thermocap) / (S × liveliness), using Bitview's liveliness with our RC and thermocap.
- **No look-ahead:** every formula is causal (cumulative sums, trailing windows, expanding σ), so stored history does not change when new data arrive. The exception is provider methodology revisions.

### Gaps
- The original Puell article, Hans Hauge's Reserve Risk paper, Philip Swift's RHODL article and Charles Edwards' hash-ribbon post were not read directly. The definitions come from Bitview's documentation, which quotes sources, and from Glassnode snippets.

## Q3. If CDD and UTXO-age data are not free, what would it take to compute them ourselves?

### Takeaway
CDD and UTXO-age data are free: Bitview with full history and CC BY 4.0, BGeometrics for 4 years. Self-computation is therefore optional. If independence is needed, the realistic path is Bitview's own server (`bitviewd`, MIT) next to a non-pruned Bitcoin Core node. That takes about 760 GB of chain plus about 290 GiB of Bitview data (budget a 2 TB NVMe), 16 GB RAM, Linux or macOS (on this Windows machine that means WSL2 or a VM), and roughly 0.5-2 days for the node's initial sync before Bitview's own indexing. bitcoin-utxo-dump gives only current-state snapshots, and UTXOracle is a price oracle, not a CDD tool.

### Cited Findings
- **Bitcoin Core in 2026:**
  - The chain is "about 760 GB as of mid-2026", growing 60-70 GB/year, and projected at about 1 TB by 2028-29.
  - An NVMe SSD is "effectively required in 2026"; an HDD sync "can take weeks".
  - RAM: 4 GB minimum, 8 GB recommended; raise dbcache during the sync.
  - Initial sync: desktop Ryzen 5 / i5 with 32 GB, 10-14 hours; Intel N100 with 16 GB, 1-2 days; Raspberry Pi 5, 3-5 days; 4 vCPU / 8 GB VPS, 12-24 hours.
  - A pruned node at prune=550 needs about 12 GB.
  - The article cites Jameson Lopp's 2025 tests.
  - [Spark, "Running a Bitcoin Full Node in 2026"](https://www.spark.money/research/bitcoin-full-node-cost-requirements-2026)
  - The Bitcoin Core 31 setup screen reportedly calls for at least 870 GB for an archival node (search snippet) — [Spark storage calculator](https://www.spark.money/tools/bitcoin-node-storage-calculator)
- **Bitview self-hosting:**
  - Needs a "mainnet Bitcoin Core node with RPC and complete `blk*.dat` files from genesis", so pruning is not possible.
  - "16 GB of RAM recommended for a full sync"; "about 290 GiB for Bitview plus Bitcoin Core storage and growth headroom".
  - "The default composition needs Linux or macOS".
  - Install with `cargo install --locked bitviewd`; MIT licence.
  - [GitHub bitcoinresearchkit/mono](https://github.com/bitcoinresearchkit/mono)
  - Its computer crate derives "realized cap, MVRV, SOPR, cohorts" — [docs.rs brk 0.3.3](https://docs.rs/crate/brk/0.3.3)
- **bitcoin-utxo-dump (Go, MIT):**
  - Reads the chainstate LevelDB and writes every current UTXO with count, txid, vout, height ("The height of the block the transaction was mined in"), coinbase, amount, script, type and address.
  - About 20 minutes for about 52M UTXOs; about 7 GB of CSV.
  - "make sure `bitcoind` isn't running", and "This tool may corrupt your chainstate database", so copy it first. Supports Core 0.15.1 and later.
  - [bitcoin-utxo-dump](https://github.com/in3rsha/bitcoin-utxo-dump)
- **UTXOracle:**
  - Derives the USD price from on-chain output patterns only. Released September 2023 by SteveSimple and DanielLHinton (utxo.live); the Python reference needs a local bitcoind with RPC.
  - A Ruby gem (MIT) exists. Bitview ships `brk_oracle` (per-block, Rust). The mariodian fork has restrictive terms.
  - [UTXOracle](https://uithub.com/Unbesteveable/UTXOracle); [Nasdaq/Bitcoin Magazine](https://www.nasdaq.com/articles/utxoracle:-a-decentralized-approach-to-the-oracle-problem); [Ruby gem](https://github.com/Carolina-Bitcoin-Project/UTXOracle); [brk_oracle](https://docs.rs/crate/brk_oracle/0.3.3)

### Inferences
- **What one UTXO snapshot gives:** a bitcoin-utxo-dump snapshot plus per-height prices (block date joined to CoinMetrics PriceUSD) yields today's realized cap, supply in profit, HODL waves, address bands and STH realized price.
- **What it cannot give:** CDD history or any cumulative model (transferred, terminal, CVDD, liveliness, HODL bank). Those need a full replay of every spend since 2009, which is what BRK/Bitview does.
- **DIY from scratch:** writing our own parser plus a UTXO-age replay is L-XL (weeks). It is not justified while Bitview's MIT code and CC BY hosted data exist.
- **Self-host cost:** Bitview self-host is M (1-3 days, mostly unattended) on a Linux box with 16-32 GB RAM and a 2 TB NVMe. It is worthwhile only if the hosted API becomes unreliable.

### Gaps
- Bitview's own indexing time after the Core sync is not stated.
- Google BigQuery's public `crypto_bitcoin` dataset was not researched as a node-free way to compute CDD.
- No primary Bitcoin Core page was fetched for the 870 GB figure.

## Q4. Log regression, power law and quantile regression: published coefficients, papers and causal fitting

### Takeaway
Published coefficients exist for the power law:
- Santostasi and Perrenod (2026): exponent 5.690, with a log10 intercept of −16.509 in a TradingView implementation, days since 2009-01-03.
- Porkopolis: commonly quoted as b ≈ 5.77, a ≈ 1.6e-17.
- The old rainbow regression: 10^(2.66167·ln d − 17.9184).

Cowen's own ITC coefficients are not public. All three models build easily from price history, and they stay causal if each fit uses only data available at that date and its coefficients are stored by date.

### Cited Findings
- **Cowen's usage:**
  - Bands put crypto well below fair value through 2026, and he plans to refit after 2026 ends.
  - Quantile lines (e.g. 1st, 50th, 99th) are fitted to log price over log time. BTC was at about the 9.4th percentile in May 2026, with the lowest band near $62K; the lowest band reaches $1M around 2041 and the median around 2036.
  - He finds quantiles "no better than the power law at lows but useful for spotting euphoric highs".
  - [catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Cowen's band structure** (low-quality third-party summaries): a "non-bubble" band, an upper band, and a "fair value" band fitted to all data. Non-bubble fair value was $21.3K in April 2022. A 2023 claim says each top falls about 2.5 bands below the previous one — [rosetta.to](https://rosetta.to/u/intothecryptoverse/bitcoin-primary-logarithmic-regression-band); [Daily Hodl 2023](https://dailyhodl.com/2023/11/13/heres-a-potential-bitcoin-price-target-for-late-2025-according-to-crypto-analyst-benjamin-cowen)
- **The "10^((a·ln x) − b)" script:** the band script with b offsets of 0.2 is by **CryptoRiskAlert** (2024-12-28), not Cowen, and gives no numeric a or b — [TradingView](https://www.tradingview.com/script/mPyEz3LB-Bitcoin-Logarithmic-Regression-Bands/)
- **Santostasi and Perrenod:** they "report β^=5.690 over a comparable window" (as quoted in a 2026 critique) — [arXiv 2605.21316 (search snippet)](https://arxiv.org/html/2605.21316). A TradingView implementation of "the current published fit" uses a = −16.509 and b = 5.690 with days since 3 Jan 2009 (price = 10^a × days^b) — [TradingView "Giovanni's Power Law Model"](https://www.tradingview.com/script/Qn6edLAP/)
- **Porkopolis (Matthew Mezinskis):** percentiles are "based on a pure quantile regression", with time in days since genesis. A third-party explorer uses "Porkopolis coefficients (a=1.6×10⁻¹⁷, b=5.77)". The porkopolis.io page refused connection — [Porkopolis (search summary)](https://www.porkopolis.io/thechart/); [Bitcoin Power Law Explorer](https://www.bitcoinpowerlaw.app/); [Crypto Voices PE81](https://creators.spotify.com/pod/profile/porkopolis/episodes/PE81-Bitcoins-Power-Growth-Trend-e2boglc)
- **Other quantile implementations:** live quantile-regression bands — [durdenbtc](https://durdenbtc.com/charts/btc-power-law-quantile); a literature review — [btcpowerlaw.nl](https://btcpowerlaw.nl/research/literature-review/)
- **Perrenod:** a 0.9-quantile regression has slope 5.1, against 5.7 from OLS — [Perrenod](https://stephenperrenod.substack.com/p/bitcoins-velocity-power-law)
- **Burger (2019):** an OLS corridor of ln price on ln time; critics call it a spurious regression — [Burger](https://medium.com/burgercrypto-com/debunking-bitcoins-natural-long-term-power-law-corridor-of-growth-c1f336e558f6); [Amdax critique](https://medium.com/amdax-asset-management/bitcoins-power-law-corridor-debunked-1b40783657bf)
- **Formal test:** Clauset-Shalizi-Newman tests reject the power law in 8 of 11 tests (p<0.05), and lognormal fits are preferred where the tests have power — [arXiv 2605.21316](https://arxiv.org/html/2605.21316)
- **Rainbow chart:** originally by "Trolololo" (2014). The 2017 version is price = 10^(2.66167155005961 × ln(days since 2009-01-09) − 17.9183761889864), recalibrated since — [Coin Bureau](https://coinbureau.com/education/bitcoin-rainbow-chart)

### Inferences
- **Causal fitting procedure:**
  1. Use log10 price against log10(days since 2009-01-03) for the power law and quantiles, and against ln(days) for Cowen-style log regression.
  2. On each refit date t (monthly or yearly, as Cowen refits yearly), fit only on data up to t: OLS for the trend, `statsmodels` QuantReg at τ ∈ {0.01, 0.05, 0.5, 0.95, 0.99}.
  3. Store each fit's coefficients with their date, and draw historical bands from the fit in force at each date.
  4. Show the current full-sample fit separately, labelled.
- **Weighting:** daily sampling over-weights recent years in log-time. Consider weighting each observation by 1/days. The Porkopolis discussion mentions log-time weighting and decay functions — [Crypto Voices](https://podbay.fm/p/crypto-voices/e/1776697200)
- **Price history:** CoinMetrics PriceUSD from 2010-07-18 is sufficient, since published fits mostly start mid-2010.
- **Sanity checks:** compare our quantile placement for mid-May 2026 with Cowen's (~9.4th percentile, lowest band ~$62K). Large gaps signal a different genesis date, sample start or weighting.
- **Labelling:** label all three models as descriptive trend fits, not forecasts, given the arXiv critique and the S2F breakdown.

### Gaps
- Cowen's ITC coefficients are proprietary.
- The Porkopolis methodology page was unreachable.
- The Santostasi and Perrenod paper was not opened; the coefficients come via a TradingView implementation and an arXiv quotation.
- Burger's 2019 numeric coefficients were not retrieved.
