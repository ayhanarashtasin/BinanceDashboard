# Macro and traditional-market data behind Cowen's indicators: sources, licensing, build or buy

Scope: the macro and market series Benjamin Cowen uses alongside Bitcoin (catalog group `macro`, plus the IPO analog), checked on 17 December 2026. Endpoints were tested live that day from this workstation and through WebFetch; a citation marked "probe" links the exact endpoint that was called. Dashboard context comes from [providers.ts](E:/EC/BinanceDashboard/src/lib/providers.ts) and [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json).

Effort scale: S = under a day; M = 2 to 5 days; L = more than a week. Recommendation values: BUILD, USE FREE SOURCE, BUY, SKIP.

## Per-item source map: where to get each series, how to derive the indicator, and the recommendation

### Takeaway
Nearly every series is free from an official source (FRED, NY Fed, Treasury, BLS, BEA, BoJ, ECB, OECD), and every market symbol resolved on Yahoo's unofficial chart API on 17 Dec 2026. Four items are genuinely hard:
- **ISM PMI:** licensed by ISM.
- **High-yield spreads:** long daily history is gone, because ICE cut FRED to 3 years in April 2026.
- **China M2:** no free API was found.
- **Official CME FedWatch odds:** $25/month from CME; free substitutes are Kalshi, Polymarket, or fed funds futures with CME's published method.

### Cited Findings

Each item lists: **Free source** (ID, history and latest value from the probe), **TradingView**, **Paid**, **Licence**, and **Build** (formula and effort). Values are as observed on 17 Dec 2026.

#### Fed policy

**Fed funds rate and FOMC decisions** (catalog `fed-funds`, `rate-hike-analog`, `x-neutral-rate-framework-fed-funds-vs-2-year-yield`)
- Cowen treats FOMC decisions, projections and market odds as the main macro driver. He studies BTC after first hikes (Dec 2015, Mar 2022), and reads policy as restrictive when fed funds is above the 2-year yield — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **Free source, FRED:**
  - `DFF` (daily effective rate): 1954-07-01 to 2026-12-15, last 4.14 — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=DFF,DFEDTARU,DFEDTARL)
  - `DFEDTARU`/`DFEDTARL` (daily target range): from 2008-12-16, 4.25/4.00 on 2026-12-16 — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=DFF,DFEDTARU,DFEDTARL)
  - `FEDFUNDS` (monthly): 1954-07 to 2026-11, last 3.88 — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=FEDFUNDS)
- **Free source, NY Fed:** the Markets API returns EFFR with percentiles, volume and target range, with no key: 4.14% on 2026-12-15, range 4.00-4.25, volume $87bn — [NY Fed API probe](https://markets.newyorkfed.org/api/rates/unsecured/effr/last/1.json)
- **FOMC calendar and projections:** these are HTML pages, not an API. The calendar and the 9 Dec 2026 projections table both returned HTTP 200 — [FOMC calendar](https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm), [SEP 2026-12-09](https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20261209.htm)
- **Dot-plot medians on FRED:** `FEDTARMD` gives 2026 4.1, 2027 4.6, 2028 4.1, 2029 3.6 — [FRED probe](https://fred.stlouisfed.org/series/FEDTARMD)
- **Licence:** apps using the FRED API must display "This product uses the FRED® API but is not endorsed or certified by the Federal Reserve Bank of St. Louis" — [FRED API terms](https://fred.stlouisfed.org/docs/api/terms_of_use.html)
- **Build:**
  - Decision dates: the days on which `DFEDTARU` changes (covers 2008-12 onward).
  - Neutral-rate gauge: `DFF − DGS2`, restrictive when above 0 (`DGS2` is in the 2Y/10Y/30Y item below).
  - Rate-hike analog: BTC indexed to 100 on each first-hike date (Dec 2015, Mar 2022, Sep 2026), averaged by day. Effort S for decisions and gauge, M for the analog.

**Market-implied FOMC odds** — see the last key question for the full comparison.
- **Free sources:**
  - Kalshi `KXFED` series and open markets (e.g. `KXFED-27APR`) answer without a key — [Kalshi series probe](https://api.elections.kalshi.com/trade-api/v2/series/KXFED), [Kalshi markets probe](https://api.elections.kalshi.com/trade-api/v2/markets?series_ticker=KXFED&status=open&limit=5)
  - Polymarket's Gamma search returns "Fed Decision in January?" without a key — [Polymarket probe](https://gamma-api.polymarket.com/public-search?q=fed%20decision&limit_per_type=5)
  - Yahoo serves individual fed funds futures months, e.g. `ZQF27.CBT` at 95.835 — [Yahoo probe](https://query1.finance.yahoo.com/v8/finance/chart/ZQF27.CBT?range=max&interval=1mo)
- **TradingView:** `CBOT:ZQ1!` exists — [TradingView](https://www.tradingview.com/symbols/CBOT-ZQ1!/)
- **Paid:** CME FedWatch API, End-of-Day tier at $25/month — [CME FedWatch API](https://www.cmegroup.com/market-data/market-data-api/fedwatch-api.html), [CME catalog](https://www.cmegroup.com/market-data/browse-data/catalog/fedwatch-data.html)

**Fed balance sheet / QT / QE** (`fed-balance`)
- **Free source, FRED** (weekly, Wednesday level, $ millions, from 2002-12-18; latest 2026-12-09) — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=WALCL,WSHOTSL,WSHOMCB,WRESBAL):
  - `WALCL` (total assets): 6,743,107
  - `WSHOTSL` (Treasuries held): 4,602,286
  - `WSHOMCB` (MBS held): 1,869,590
  - `WRESBAL` (reserves): 2,992,295
- **Free source, NY Fed:** the SOMA summary JSON gives weekly holdings by type from 2003-07-09, with no key — [NY Fed SOMA probe](https://markets.newyorkfed.org/api/soma/summary.json)
- **Fed Board Data Download Program (DDP) retirement:**
  - "Build Your Package" was removed on 12 Nov 2026, and DDP URLs (`datadownload/Output.aspx?...`) stop working on 31 Mar 2027.
  - FRED and the FRED API are the replacement — [Fed DDP retirement FAQ](https://www.federalreserve.gov/data/ddp-retirement-frequently-asked-questions.htm)
- **TradingView:** `FRED:WALCL` and `ECONOMICS:USCBBS` both exist — [TV FRED:WALCL](https://www.tradingview.com/symbols/FRED-WALCL/), [TV USCBBS](https://www.tradingview.com/symbols/ECONOMICS-USCBBS/)
- **Build:** QT/QE pace = 4-week and 13-week change in (`WSHOTSL` + `WSHOMCB`); QT end = first sustained non-negative 13-week change. Effort S.

**Bank of Japan policy rate / yen carry** (`boj`)
- **Free source, BoJ API:**
  - Launched 18 Feb 2026, serving JSON and CSV — [BoJ notice](https://www.boj.or.jp/en/statistics/outline/notice_2026/not260218a.htm)
  - Needs no API key, according to a community R package — [bojapi on CRAN](https://cran.r-project.org/web/packages/bojapi/index.html)
  - Probe: `FM01/STRDCLUCON` ("Call Rate, Uncollateralized Overnight, Average (Daily)") was 1.228% on 2026-12-15, last updated 2026-12-17 — [BoJ API probe](https://www.stat-search.boj.or.jp/api/v1/getDataCode?format=json&lang=en&db=FM01&code=STRDCLUCON)
- **Free source, FRED:**
  - `IRSTCI01JPM156N` (Japan call rate, monthly, 1985-07 to 2026-11, last 1.228) — [FRED probe](https://fred.stlouisfed.org/series/IRSTCI01JPM156N)
  - `DEXJPUS` (USD/JPY, daily, to 2026-12-11, 161.33) — [FRED probe](https://fred.stlouisfed.org/series/DEXJPUS)
- **Build:** carry stress = change in the BoJ call rate together with a USD/JPY drawdown. Effort S.

#### Inflation

**CPI and core CPI** (`cpi`)
- **Free source, FRED:** `CPIAUCSL` (1947-01 to 2026-11, 337.196) and `CPILFESL` (1957-01 to 2026-11, 340.732) — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCSL,CPILFESL)
- **Free source, BLS:** the v2 API answered for `CUSR0000SA0` without a key, returning November 2026 = 337.196 — [BLS v2 probe](https://api.bls.gov/publicAPI/v2/timeseries/data/CUSR0000SA0)
- **Limits:** see the official-APIs question below. The dashboard currently calls the v1 path (`publicAPI/v1`) — [providers.ts](E:/EC/BinanceDashboard/src/lib/providers.ts)
- **Build:** YoY = CPI_t / CPI_(t−12) − 1; 3-month annualised = (CPI_t / CPI_(t−3))^4 − 1. Effort S.

**PCE** (`pce`)
- **Free source:** FRED `PCEPI` and `PCEPILFE`, 1959-01 to 2026-10 (November not yet published at probe time) — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=PCEPI,PCEPILFE)
- **BEA API:** needs a free 36-character UserID — [BEA API guide, 20 Apr 2026](https://apps.bea.gov/api/_pdf/bea_web_service_api_user_guide.pdf)
- **Build:** same as CPI. Effort S.

**PPI** (`x-ppi-producer-price-index`)
- **Free source:** FRED `PPIFIS` (final demand, 2009-11 to 2026-11, 159.731) and `PPIACO` (all commodities, from 1913) — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=PPIFIS,PPIACO). Effort S.

#### Labour

**Unemployment rate** (`unemployment`)
- **Free source:** `UNRATE`, 1948-01 to 2026-11, last 4.0 — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=UNRATE). The dashboard already uses it.

**Sahm rule**
- **Free source:** `SAHMREALTIME` (1959-12 to 2026-11, last −0.03) and `SAHMCURRENT` — [FRED probe](https://fred.stlouisfed.org/series/SAHMREALTIME)
- **Definition:** the 3-month average of U3 minus its minimum over the prior 12 months; a reading of 0.50 or more is a signal — [FRED SAHMREALTIME](https://fred.stlouisfed.org/series/SAHMREALTIME)
- **Build:** recompute from `UNRATE` only if intramonth alerts are wanted. Effort S.

**Nonfarm payrolls** (`payrolls`)
- **Free source:** `PAYEMS`, 1939-01 to 2026-11, last 159,209 thousand — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=PAYEMS)
- **Build:** monthly change = PAYEMS_t − PAYEMS_(t−1). Effort S.

**JOLTS** (`jolts`)
- **Free source:** `JTSJOL` (openings, 2000-12 to 2026-10, 7,739 thousand) and `JTSQUR` (quits rate, 2.1) — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=JTSJOL,JTSQUR). Effort S.

**Initial jobless claims** (`jobless-claims`)
- **Free source, FRED:**
  - `ICSA`: 1967-01-07 to week ending 2026-12-05, last 193,000
  - `IC4WSA`: 191,750
  - `CCSA`: 1,661,000 (week ending 2026-11-28) — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=ICSA,CCSA,IC4WSA)
- **Free source, Department of Labor:** state-level weekly claims CSV (`ar539.csv`, 13 MB, from 1986) — [DOL probe](https://oui.doleta.gov/unemploy/csv/ar539.csv)
- **Build:** 4-week average versus its 52-week low, as a recession flag. Effort S.

#### Business cycle and recession

**ISM manufacturing PMI** (`ism`)
- **Licence:**
  - ISM: "you or the organization you represent may not create, recreate, distribute, incorporate in other work, or advertise an index or any portion of the ISM® PMI® Reports" — [ISM PMI reports page](https://www.ismworld.org/supply-management-news-and-reports/reports/ism-pmi-reports/services/november/)
  - ISM has sold historical Report On Business data by subscription since 2014 — [PR Newswire 2014](https://www.prnewswire.com/news-releases/institute-for-supply-management-to-offer-subscription-access-to-historical-and-recent-ism-manufacturing-and-non-manufacturing-report-on-business-starting-march-1-245203881.html)
  - Thomson Reuters obtained an exclusive machine-readable redistribution arrangement, per an older (undated in this research) article — [Waters Technology](https://www.waterstechnology.com/data-management/2196743/thomson-reuters-expands-algo-news-feed-with-supply-management-data)
- **TradingView:** `ECONOMICS:USBCOI` is "United States ISM Purchasing Managers Index (PMI)", sourced from ISM — [TradingView](https://www.tradingview.com/symbols/ECONOMICS-USBCOI/)
- **Free proxies, FRED** — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=GACDFSA066MSFRBPHI,CFNAI,INDPRO):
  - `GACDFSA066MSFRBPHI` (Philadelphia Fed manufacturing activity, 1968-05 to 2026-11, last 6.3)
  - `CFNAI` (1967-03 to 2026-10, −0.06)
  - `INDPRO` (1919 to 2026-11)
- **Build:** a regional-Fed manufacturing composite as the ISM stand-in. Effort M.

**Business cycle, recession risk, real GDP** (`business-cycle`, `recession-risk`, `x-real-gdp-growth`)
- **Free source, FRED** — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=USREC,RECPROUSM156N,GDPC1,A191RL1Q225SBEA):
  - `USREC` (NBER recession flag, 1854-12 to 2026-11, 0)
  - `RECPROUSM156N` (smoothed recession probability, 1967-06 to 2026-10, 1.18%)
  - `A191RL1Q225SBEA` (real GDP growth, Q3 2026, 4.3%)
  - `GDPC1`
- **OECD composite leading indicator:** current via OECD SDMX without a key — [OECD SDMX probe](https://sdmx.oecd.org/public/rest/data/OECD.SDD.STES,DSD_STES@DF_CLI,4.1/USA.M.LI...AA...H?lastNObservations=2&format=csvfilewithlabels). FRED's copy `USALOLITONOSTSAM` stops at 2024-01 — [FRED probe](https://fred.stlouisfed.org/series/USALOLITONOSTSAM)
- **Financial conditions:** `NFCI` (weekly to 2026-12-11, −0.433) and `STLFSI4` — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=NFCI,STLFSI4)
- **Build:** a recession dashboard combining:
  - `T10Y3M` (leading signal)
  - `SAHMREALTIME`
  - claims 4-week average versus its 52-week low
  - CFNAI 3-month average
  - NFCI
  - OECD CLI
  - Business cycle phase = sign and slope of the OECD CLI and ISM proxy.
  - Effort M.

**Credit spreads (high yield)** (`credit-spreads`)
- **FRED `BAMLH0A0HYM2`:**
  - FRED notes: "Starting in April 2026, this series will only include 3 years of observations" — [FRED BAMLH0A0HYM2](https://fred.stlouisfed.org/series/BAMLH0A0HYM2)
  - The probe returned data from 2023-12-18 only, last 3.91 on 2026-12-15; `BAMLC0A0CM` (investment grade) has the same window — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=BAMLH0A0HYM2,BAMLC0A0CM)
  - ICE notes: the data is "for internal use only", and reproduction requires ICE's prior written permission — [FRED BAMLH0A0HYM2](https://fred.stlouisfed.org/series/BAMLH0A0HYM2)
- **Long-history alternatives:**
  - `BAA10Y` (Baa minus 10-year), daily from 1986-01-02, 1.65 — [FRED probe](https://fred.stlouisfed.org/series/BAA10Y)
  - Exchange-traded fund (ETF) proxies on Yahoo: HYG (from 2007) and LQD (from 2002) — [Yahoo probe](https://query1.finance.yahoo.com/v8/finance/chart/HYG?range=max&interval=1mo)
- **Build:** high-yield option-adjusted spread level and 13-week change; for a long history, splice `BAA10Y` or HYG/IEF. Effort S.

**Economic policy uncertainty and world uncertainty indexes** (`uncertainty`)
- **Free source, FRED** — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=USEPUINDXD,USEPUINDXM,GEPUCURRENT,WUIGLOBALWEIGHTAVG):
  - `USEPUINDXD` (daily, 1985-01-01 to 2026-12-15, 339.90)
  - `USEPUINDXM` (185.9, Nov 2026)
  - `GEPUCURRENT` (global, 1997-01 to 2026-11, 308.1)
  - `WUIGLOBALWEIGHTAVG` (World Uncertainty Index, quarterly, 1990 to Q3 2026)
- **Originating sites:** daily CSV from 1985-01-01 — [policyuncertainty.com probe](https://www.policyuncertainty.com/media/All_Daily_Policy_Data.csv); [WUI data page](https://worlduncertaintyindex.com/data/). Effort S.

#### Rates and dollar

**Yield curve** (`yield-curve`)
- **Free source:** `T10Y2Y` (1976 onward, 0.19) and `T10Y3M` (1982 onward, 0.51) on 2026-12-16 — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=T10Y2Y,T10Y3M). The dashboard already uses both.

**2-year, 10-year and 30-year Treasury yields** (`two-year`, `ten-year`, `x-30-year-treasury-yield`)
- **Free source, FRED:** `DGS2` 4.67, `DGS10` 4.84, `DGS30` 5.24 on 2026-12-15 (from 1976, 1962 and 1977) — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=DGS2,DGS10,DGS30)
- **Free source, Treasury:** the par yield CSV needs no key and was one day fresher: 2026-12-16 gave 2Y 4.71, 10Y 4.90, 30Y 5.30 — [Treasury CSV probe](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/2026/all?type=daily_treasury_yield_curve&field_tdr_date_value=2026&page&_format=csv)
- **Yahoo:** `^TNX` 4.895 and `^TYX` 5.298. There is no 2-year index on Yahoo; `^IRX` is the 13-week bill — [Yahoo probe](https://query1.finance.yahoo.com/v8/finance/chart/%5ETNX?range=max&interval=1mo). Effort S.

**DXY** (`dxy`)
- **Yahoo:** `DX-Y.NYB` = 106.267 (exchange "NYB", ICE Futures U.S.) — [Yahoo probe](https://query1.finance.yahoo.com/v8/finance/chart/DX-Y.NYB?range=max&interval=1mo)
- **TradingView:** `TVC:DXY` — [TradingView](https://www.tradingview.com/symbols/TVC-DXY/)
- **Licence:** ICE says the USDX formulation, components, weightings, values and calculation are the exclusive property of ICE Data Indices, and "USDX" and "U.S. Dollar Index" are its marks — [ICE USDX brochure](https://www.ice.com/publicdocs/ICE_USDX_Brochure.pdf)
- **Licence-clean proxies:**
  - Fed broad dollar index `DTWEXBGS` (2006 to 2026-12-11, 125.16) — [FRED probe](https://fred.stlouisfed.org/series/DTWEXBGS)
  - UUP ETF (from 2007) — [Yahoo probe](https://query1.finance.yahoo.com/v8/finance/chart/UUP?range=max&interval=1mo)
- Effort S.

#### Liquidity

**M2 and global M2** (`liquidity`)
- Cowen rejects M2 as a BTC driver (US and global M2 were at highs while BTC fell in 2014, 2018, 2022 and 2026) and ties BTC to excess liquidity instead — [catalog.json](E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)
- **US:** `M2SL` (1959-01 to 2026-10, $23,532.8bn) and `WM2NS` (weekly, to the week of 2026-11-02, $23,489.1bn) — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=M2SL,WM2NS)
- **Global M2:** see the global-M2 key question below.

**Net liquidity (WALCL − TGA − RRP)**
- **Units:**
  - `WALCL` and `WDTGAL` are Wednesday levels in $ millions.
  - `WTREGEN` is a week average in $ millions.
  - `RRPONTSYD` is daily in $ billions.
  - Source: the FRED download README — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=WALCL,WTREGEN,WDTGAL,RRPONTSYD)
- **Latest values:** 6,743,107 − 823,025 − 281 (RRP $0.281bn) = **$5.920 trillion** on 2026-12-09; $5.792tn on 2026-12-02 — computed from the [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=WALCL,WDTGAL,RRPONTSYD)
- **Daily inputs, no key:**
  - Treasury General Account (TGA) opening balance $847,773m on 2026-12-15 — [FiscalData Daily Treasury Statement probe](https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/dts/operating_cash_balance?sort=-record_date&page[size]=3)
  - Overnight reverse repo (RRP) accepted $9.871bn on 2026-12-16 — [NY Fed reverse repo probe](https://markets.newyorkfed.org/api/rp/reverserepo/propositions/search.json?startDate=2026-12-10&endDate=2026-12-17)
- **TradingView:** `FRED:WALCL`, `FRED:WTREGEN` and `FRED:RRPONTSYD` all exist — [TV WTREGEN](https://www.tradingview.com/symbols/FRED-WTREGEN/), [TV RRPONTSYD](https://www.tradingview.com/symbols/FRED-RRPONTSYD/)
- **Build:** NetLiq_t = WALCL_t − WDTGAL_t − 1000 × RRPONTSYD_t (all in $m, Wednesday alignment). Effort S.

#### Markets
All Yahoo values below are from the [Yahoo chart API probe](https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?range=max&interval=1mo); 30 of 30 symbols resolved with no errors or 429s. The probe used `range=max&interval=1mo`, so "from" dates are the earliest monthly bars returned.

| Item (catalog key) | Yahoo symbol (value; earliest monthly bar) | ETF proxy (earliest bar) | Other free sources and TradingView |
|---|---|---|---|
| S&P 500 (`spx`) | `^GSPC` (6,974.08 on 2026-12-16) | SPY (1993) | FRED `SP500` only from 2016-12-19, and copyrighted — [FRED SP500](https://fred.stlouisfed.org/series/SP500) |
| Nasdaq (`nasdaq`) | `^IXIC` (23,448.50) | QQQ (1999) | FRED `NASDAQCOM` full history from 1971-02-05; `NASDAQ100` from 1986 — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=NASDAQCOM,NASDAQ100) |
| Dow (`dow`) | `^DJI` (47,916.42) | DIA (1998) | FRED `DJIA` only from 2016-12-19 — [FRED probe](https://fred.stlouisfed.org/series/DJIA) |
| Russell 2000 (`russell`) | `^RUT` (2,606.77; 1987) | IWM (2000) | none |
| Hang Seng (`hang-seng`) | `^HSI` (21,872.67 on 2026-12-17; 1986) | EWH (1996) | none |
| KOSPI (`x-south-korea-stock-market`) | `^KS11` (5,153.66; 1996) | EWY (2000) | none |
| Breadth (`x-market-breadth-...`) | `^SPXEW` (8,443.19; from 2007) | RSP (2003) | TradingView `SP:SPXEW` — [TradingView](https://www.tradingview.com/symbols/SP-SPXEW/) |
| Gold, silver, palladium (`gold`, `silver`, `x-palladium`) | `GC=F` 3,700; `SI=F` 43.44; `PA=F` 903 (front-month futures) | not probed | none |
| Oil (`oil`) | `CL=F` 80.04, `BZ=F` 86.66 (2026-12-17) | none | EIA spot via FRED `DCOILWTICO` 77.73 and `DCOILBRENTEU` 83.33 (2026-12-15; from 1986/1987) — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=DCOILWTICO,DCOILBRENTEU) |
| Energy stocks (`energy`) | none | XLE (57.19; 1999) | none |

- **S&P 500 on FRED:** notes include "Reproduction of S&P 500 in any form is prohibited except with the prior written permission of S&P Dow Jones Indices LLC", and FRED carries 10 years of daily history for S&P and Dow Jones series — [FRED SP500](https://fred.stlouisfed.org/series/SP500)
- **Breadth build:** ratio `^SPXEW / ^GSPC` (or RSP/SPY) and its 50-day trend. Effort S.
- **Gold/silver ratio build:** `GC=F / SI=F`. Effort S.
- **Energy build:** BTC/XLE ratio. Effort S.

#### Event data

**US government shutdown history** (`gov-shutdown`)
- **Funding gaps since FY1977:** the Congressional Research Service (CRS) report RS20348, Table 1, lists 21. Each entry has a start date, end date and full days. Recent ones:
  - FY2014: 10/01/13 to 10/17/13 (16 days)
  - FY2018: 01/20/18 to 01/22/18 (2 days)
  - FY2019: 12/22/18 to 01/25/19 (34 days)
  - FY2026: 10/01/25 to 11/12/25 (42 full days) — [CRS RS20348 (Dec 2025)](https://www.everycrsreport.com/files/2025-12-18_RS20348_5a6d658a2c85f7cce62d05d4655dc13bf3c5031f.html)
- **2026 Homeland Security (DHS) lapse:** ran 14 Feb 2026 to 30 Apr 2026, 75 full days per the May 2026 CRS update — [CRS RS20348 (May 2026)](https://www.everycrsreport.com/files/2026-05-26_RS20348_07052cf62f659c4b684f1ad762c81b435dedb6e4.pdf); news counts it as 76 days — [Atlanta News First](https://www.atlantanewsfirst.com/2026/12/09/1995-2026-federal-shutdowns-that-disrupted-american-life/)
- **12 Dec 2026 deadline:** averted. A stopgap signed on 12 Dec 2026 funds most of the government through 19 Mar 2027 — [Al Jazeera](https://www.aljazeera.com/news/2026/12/12/trump-signs-spending-bill-averting-last-minute-government-shutdown), [WABE/AP](https://www.wabe.org/trump-signs-bill-that-keeps-the-government-open-and-averts-shutdown-the-next-deadline-is-in-march/)
- **Build:** a static events table plus a BTC path averaged from −30 days to the end of each gap. Effort S.

**Major IPO dates** (`ipo-analog`)
- **Free source:** Nasdaq's unofficial IPO-calendar JSON (no key) — [Nasdaq API probe, Jun 2026](https://api.nasdaq.com/api/ipo/calendar?date=2026-06), [Nov 2026](https://api.nasdaq.com/api/ipo/calendar?date=2026-11):
  - SpaceX (`SPCX`) priced 6/12/2026 at $135, offer $74,999,999,925
  - Anthropic (`ANT`) priced 11/19/2026 at $83, offer $81,340,000,000
- **Paid:** Financial Modeling Prep's (FMP) IPO calendar is "Not available" on the free plan and included from Starter ($29/month) — [FMP pricing](https://site.financialmodelingprep.com/api/pricing-md)
- **Build:** a curated list of mega-IPOs plus BTC −30/+30-day paths. Effort S.

### Inferences

| Item | Recommendation | Primary source | Effort | Internal / public use | Confidence |
|---|---|---|---|---|---|
| Fed funds rate | USE FREE SOURCE | FRED `DFF`/`FEDFUNDS`; NY Fed EFFR | S | Yes / Yes (public data; keep FRED notice) | High |
| FOMC decisions + calendar | BUILD | `DFEDTARU`/`DFEDTARL` changes + Fed calendar page | S | Yes / Yes | High |
| Dot plot (SEP) | USE FREE SOURCE | FRED `FEDTARMD` (medians); SEP HTML for full dots (parse is M) | S | Yes / Yes | High |
| Market-implied odds | BUILD free (Kalshi + fed funds futures maths); BUY CME FedWatch API ($25/mo) only if exact FedWatch numbers are required | Kalshi `KXFED`, Yahoo `ZQ*.CBT` | M | Yes / check terms | Medium |
| Fed balance sheet, QT/QE | USE FREE SOURCE + BUILD pace | `WALCL`, `WSHOTSL`, `WSHOMCB`; NY Fed SOMA | S | Yes / Yes | High |
| BoJ policy rate | USE FREE SOURCE | BoJ API `STRDCLUCON`; FRED `IRSTCI01JPM156N` | S | Yes / probably (BoJ terms not checked) | High |
| CPI, core CPI | USE FREE SOURCE | FRED `CPIAUCSL`/`CPILFESL`; BLS v2 with key | S | Yes / Yes | High |
| PCE | USE FREE SOURCE | FRED `PCEPI`/`PCEPILFE` | S | Yes / Yes | High |
| PPI | USE FREE SOURCE | FRED `PPIFIS` | S | Yes / Yes | High |
| Unemployment | USE FREE SOURCE (already used) | `UNRATE` | S | Yes / Yes | High |
| Sahm rule | USE FREE SOURCE | `SAHMREALTIME` | S | Yes / Yes | High |
| Nonfarm payrolls | USE FREE SOURCE + BUILD monthly change | `PAYEMS` | S | Yes / Yes | High |
| JOLTS | USE FREE SOURCE | `JTSJOL`, `JTSQUR` | S | Yes / Yes | High |
| Initial claims | USE FREE SOURCE | `ICSA`, `IC4WSA` | S | Yes / Yes | High |
| ISM manufacturing PMI | SKIP storing ISM values; view `ECONOMICS:USBCOI` on TradingView; BUILD regional-Fed proxy. BUY an ISM licence only if raw ISM values must be stored or charted | Philly Fed `GACDFSA066MSFRBPHI`, `CFNAI` | M | Proxy: Yes / Yes; ISM: No without licence | Medium |
| Business cycle | BUILD composite | `CFNAI`, OECD CLI (SDMX), Philly Fed, `INDPRO`, `T10Y3M` | M | Yes / Yes | Medium |
| Recession risk | USE FREE SOURCE (+ light BUILD) | `RECPROUSM156N`, `SAHMREALTIME`, `T10Y3M`, `USREC` | S | Yes / Yes | High |
| Credit spreads | USE FREE SOURCE (internal only for ICE); BAA10Y/HYG for long history | `BAMLH0A0HYM2` (3 yrs), `BAA10Y` | S | ICE: internal only / No | Medium |
| EPU / WUI | USE FREE SOURCE | `USEPUINDXD`, `GEPUCURRENT`, `WUIGLOBALWEIGHTAVG` | S | Yes / probably with citation | High |
| Yield curve | USE FREE SOURCE (already used) | `T10Y2Y`, `T10Y3M` | S | Yes / Yes | High |
| 2Y/10Y/30Y yields | USE FREE SOURCE | `DGS2`/`DGS10`/`DGS30`; Treasury par CSV | S | Yes / Yes | High |
| DXY | USE FREE SOURCE (Yahoo `DX-Y.NYB` internally; `DTWEXBGS` or UUP if published) | Yahoo; FRED | S | Yes (Yahoo personal-use caveat) / use `DTWEXBGS` | Medium |
| Neutral-rate gauge | BUILD | `DFF − DGS2` | S | Yes / Yes | High |
| US M2 | USE FREE SOURCE (already used) | `M2SL` | S | Yes / Yes | High |
| Global M2 | BUILD (US + euro area + Japan + UK; China manual or omitted); low priority, since Cowen dismisses M2 | FRED, ECB API, BoJ API | M (L with China) | Yes / Yes for official inputs | Medium |
| Net liquidity | BUILD | `WALCL − WDTGAL − RRPONTSYD`; FiscalData/NY Fed daily | S | Yes / Yes | High |
| S&P 500 | USE FREE SOURCE (Yahoo `^GSPC` internally; SPY if published) | Yahoo | S | Internal: Yes with caveat / No without S&P DJI licence | Medium |
| Nasdaq | USE FREE SOURCE | Yahoo `^IXIC`; FRED `NASDAQCOM` | S | Yes / check notes | High |
| Dow | USE FREE SOURCE | Yahoo `^DJI`; DIA | S | Internal yes / No without licence | Medium |
| Russell 2000 | USE FREE SOURCE | Yahoo `^RUT`; IWM | S | Internal yes / licence unknown | Medium |
| Hang Seng | USE FREE SOURCE | Yahoo `^HSI`; EWH | S | Internal yes / licence unknown | Medium |
| KOSPI | USE FREE SOURCE | Yahoo `^KS11`; EWY | S | Internal yes / licence unknown | Medium |
| Market breadth | BUILD | `^SPXEW / ^GSPC` or RSP/SPY | S | Internal yes / ETF version safer | High |
| Gold, silver, palladium (+ gold/silver ratio) | USE FREE SOURCE + BUILD ratio | Yahoo `GC=F`, `SI=F`, `PA=F` | S | Internal yes / licence unknown | Medium |
| WTI / Brent | USE FREE SOURCE | FRED `DCOILWTICO`/`DCOILBRENTEU` (EIA); Yahoo `CL=F`/`BZ=F` | S | Yes / Yes (EIA) | High |
| XLE | USE FREE SOURCE | Yahoo XLE | S | Internal yes | High |
| Shutdown history | BUILD static table | CRS RS20348 + 2026 updates | S | Yes / Yes | High |
| Major IPO dates | BUILD curated list | Nasdaq calendar JSON (unofficial) | S | Yes / Yes (dates are facts) | Medium |
| Real GDP growth | USE FREE SOURCE | `A191RL1Q225SBEA` | S | Yes / Yes | High |
| Rate-hike analog | BUILD | `DFEDTARU` hike dates + BTC | M | Yes / Yes | Medium |
| Macro bubble composite | BUILD | `^GSPC`, `UNRATE`, CPI YoY, `FEDFUNDS` | S | Internal yes | Medium (exact formula uncertain) |
| Peak dovishness / hawkishness | BUILD later | implied 12-month rate path (Kalshi/ZQ) | M | Yes | Low |

Two further inferences:
- **Net liquidity:** RRP was about $0.3bn at end-2026 (versus trillions in 2022–23), so net liquidity now moves almost entirely with WALCL and TGA. A daily version can use FiscalData TGA and NY Fed RRP between weekly H.4.1 prints.
- **Where to source macro series:** the FRED copy is the simplest path, but the originating agencies (BLS, BEA, Treasury, NY Fed, BoJ, ECB) avoid FRED's terms entirely if they become a concern (see the licensing question).

### Gaps
- `JTSLDL` (JOLTS layoffs) was not confirmed. A batch request that included it and the Empire State survey ID (`GACDINA066MSFRBNY`) returned 404, so one of them is wrong.
- **FRED's LBMA gold series:** whether it was removed (`GOLDAMGBD228NLBM`) was not confirmed; the probe hung before reaching it.
- **ETF proxies:** GLD, SLV and PALL were not probed.
- **Dow Transports:** the Dow Theory sell signal needs it, but `^DJT` on Yahoo was not probed.
- **Index licences:** licence terms for the Russell 2000 (FTSE Russell), Hang Seng (Hang Seng Indexes) and KOSPI (KRX) were not researched.
- **Macro bubble composite:** the exact inflation and rate inputs Cowen uses were not given beyond the catalog description.
- **Shutdown analog:** Cowen's "last seven shutdowns" sample could not be reconciled. CRS shows only four government-wide gaps since 2013 plus the 2026 DHS-only lapse, so he may count differently or use pre-BTC events with other assets.

## Which official free APIs cover these, and what are their key requirements and limits?

### Takeaway
All the official sources checked are free and, apart from FRED's API, BLS v2 (registered) and BEA, need no key. The practical risks are FRED's keyless CSV (terms and throttling), BLS v1's 25-queries-per-day cap (which the dashboard uses), OECD's tight download cap, and the Fed Board's DDP URLs disappearing on 31 Mar 2027.

### Cited Findings

**FRED (St. Louis Fed)**
- **API key:** required. Apps must show the FRED API notice, may not replicate FRED, and must respect owners' copyrights; copyrighted series carry the word "Copyright" in their notes — [FRED API terms](https://fred.stlouisfed.org/docs/api/terms_of_use.html)
- **Rate limit:** 120 requests per minute per key, with HTTP 429 on excess. This appears only in third-party documentation, not in FRED's terms page — [apis.io FRED rate limits](https://apis.io/rate-limits/fred/fred-rate-limits/), [R `fred` client](https://rdrr.io/cran/fred/src/R/request.R)
- **General terms:**
  - Personal, non-commercial downloads are allowed.
  - The FAQ says "Don't do any data mining, scraping or extraction of FRED data", and the full terms prohibit "Store, cache, or archive any portion of the FRED® Services or FRED® Content".
  - "Create an app using a subset of FRED data through the free API" is allowed.
  - Using FRED in AI or model training is prohibited.
  - Series labelled citation required or citation requested "may be used for internal commercial uses" — [FRED legal terms](https://fred.stlouisfed.org/legal/terms_of_use.html)
- **Keyless `fredgraph.csv` still works** from a cloud fetcher (`UNRATE` through 2026-11) — [WebFetch probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=UNRATE). Observed on 17 Dec 2026:
  - Only the first 12 IDs of a 25-ID request were returned.
  - Mixed-frequency requests return a ZIP with one CSV per frequency.
  - After a burst of about 100 requests at 8-way concurrency from this workstation, every FRED data URL (`fredgraph.csv`, `/data/*.txt`, `/series/*`) reset the TLS connection for the rest of the research session, while the FRED home page still returned 200 (probe; cause not confirmed).
- **Possible endpoint migration:** a MathWorks Answers reply (14 Apr 2026) says "FRED is moving away from this URL for its data retrieval to a new API" — [MathWorks Answers](https://de.mathworks.com/matlabcentral/answers/2183350-unable-to-connect-to-given-url)

**Fed Board Data Download Program (DDP)**
- "Build Your Package" was removed on 12 Nov 2026, and preformatted packages and bookmarked URLs are removed on 31 Mar 2027.
- Release XML stays on each release's landing page, and the FRED API is the recommended automated route — [Fed DDP FAQ](https://www.federalreserve.gov/data/ddp-retirement-frequently-asked-questions.htm)

**BLS Public Data API**
- **Registered (v2):** 500 queries per day, 50 series per query, 20 years per query.
- **Unregistered:** 25 queries per day, 25 series per query, 10 years per query.
- **Both:** 50 requests per 10 seconds.
- **Key:** "Registration is required for Version 2.0", and registration must be renewed at least once a year — [BLS API FAQ](https://www.bls.gov/developers/api_faqs.htm)
- v2 adds net and percent changes over 1, 2, 6 and 12 months — [BLS API features](https://www.bls.gov/bls/api_features.htm)
- A keyless v2 call succeeded in the probe — [BLS v2 probe](https://api.bls.gov/publicAPI/v2/timeseries/data/CUSR0000SA0)
- The dashboard calls `https://api.bls.gov/publicAPI/v1/timeseries/data/CUSR0000SA0` — [providers.ts](E:/EC/BinanceDashboard/src/lib/providers.ts)

**BEA API**
- 36-character UserID from apps.bea.gov/api/signup.
- Throttles at 100 requests per minute, 100 MB per minute or 30 errors per minute; returns HTTP 429 with a Retry-After header; the timeout is "currently one minute" (user guide dated 20 Apr 2026) — [BEA API guide](https://apps.bea.gov/api/_pdf/bea_web_service_api_user_guide.pdf)

**Treasury**
- FiscalData's Daily Treasury Statement operating-cash-balance endpoint answered without a key, with values in $ millions (TGA opening balance $847,773m on 2026-12-15) — [FiscalData probe](https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/dts/operating_cash_balance?sort=-record_date&page[size]=3)
- Daily par yield curve CSV, also keyless — [Treasury CSV probe](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/2026/all?type=daily_treasury_yield_curve&field_tdr_date_value=2026&page&_format=csv)

**NY Fed Markets Data API**
- Keyless JSON for:
  - EFFR, with percentiles, target range and volume — [EFFR](https://markets.newyorkfed.org/api/rates/unsecured/effr/last/1.json)
  - reverse repo operations — [RRP](https://markets.newyorkfed.org/api/rp/reverserepo/propositions/search.json?startDate=2026-12-10&endDate=2026-12-17)
  - weekly SOMA holdings from 2003-07-09 — [SOMA](https://markets.newyorkfed.org/api/soma/summary.json)

**BoJ statistics API**
- Launched 18 Feb 2026 — [BoJ notice](https://www.boj.or.jp/en/statistics/outline/notice_2026/not260218a.htm)
- Endpoints `getDataCode`, `getMetadata` and layer queries, in JSON or CSV; the community `bojapi` package says no key is needed — [bojapi](https://cran.r-project.org/web/packages/bojapi/index.html)
- Probe: call rate (`FM01/STRDCLUCON`) and the 158-series money-stock database (`MD02`), including M2 `MAM1NAM2M2MO` (monthly, 2003-04 to 2026-11, updated 2026-12-09) — [BoJ metadata probe](https://www.stat-search.boj.or.jp/api/v1/getMetadata?format=json&lang=en&db=MD02)

**OECD Data API (SDMX)**
- A keyless request for the US composite leading indicator succeeded — [OECD SDMX probe](https://sdmx.oecd.org/public/rest/data/OECD.SDD.STES,DSD_STES@DF_CLI,4.1/USA.M.LI...AA...H?lastNObservations=2&format=csvfilewithlabels)
- **Rate limits conflict between OECD pages:**
  - One explainer (rate limiting introduced Nov 2024): 20 queries per minute and 20 data downloads per hour, with a temporary block on excess and VPN or anonymised traffic disallowed — [OECD API best practices (read.oecd-ilibrary)](https://read.oecd-ilibrary.org/en/data/insights/data-explainers/2024/11/Api-best-practices-and-recommendations.html)
  - Another version and the FAQ: 60 data downloads per hour — [OECD explainer](https://www.oecd.org/en/data/insights/data-explainers/2024/11/Api-best-practices-and-recommendations.html), [OECD FAQ](https://www.oecd.org/en/data/insights/data-explainers/2024/09/OECD-DE-FAQ.html)
- A March 2026 notice restricts some query parameters on large datasets — [OECD restricted parameters](https://www.oecd.org/en/data/insights/data-explainers/2026/03/Restricted-API-parameter.html)

**Other keyless official sources**
- ECB Data Portal API (CSV), e.g. euro-area M2 — [ECB probe](https://data-api.ecb.europa.eu/service/data/BSI/M.U2.Y.V.M20.X.1.U2.2300.Z01.E?format=csvdata&lastNObservations=2)
- DOL ETA weekly claims CSV — [DOL probe](https://oui.doleta.gov/unemploy/csv/ar539.csv)
- EPU daily CSV — [EPU probe](https://www.policyuncertainty.com/media/All_Daily_Policy_Data.csv)

### Inferences
| Source | Key | Limits | Internal dashboard | Public redistribution |
|---|---|---|---|---|
| FRED API | Free key | about 120/min (third-party) | Yes (show FRED notice) | Public-domain series yes; copyrighted series need the owner's permission |
| FRED `fredgraph.csv` (current dashboard) | None | undocumented; 12 IDs/request; burst-throttled | Works, but outside the API terms (scraping clause); fragile | No |
| BLS v2 | Free key, renewed yearly | 500/day, 50 series, 20 yrs | Yes | Yes (public domain) |
| BLS v1 (current dashboard) | None | 25/day, 25 series, 10 yrs | Fragile at scale | Yes |
| BEA | Free UserID | 100 req/min, 100 MB/min, 30 errors/min | Yes | Yes |
| Treasury FiscalData + par yields | None | not stated | Yes | Yes |
| NY Fed Markets API | None | not stated | Yes | Yes |
| BoJ API | None | not stated | Yes | probably (terms not read) |
| ECB API | None | not stated | Yes | probably (terms not read) |
| OECD SDMX | None | 20/min and 20 or 60 downloads/hour (conflicting) | Yes, with caching | probably with citation (terms not read) |

Recommended changes for the dashboard:
- **FRED:** make `FRED_API_KEY` mandatory and move the keyless FRED CSV downloads (UNRATE, CPIAUCSL, FEDFUNDS, T10Y2Y, T10Y3M, M2SL) to `api.stlouisfed.org` with request pacing of 1/second or slower. This fixes both the throttling risk and the terms issue.
- **BLS:** switch to v2 with a registered key.
- **Fed Board:** anything pointing at `federalreserve.gov/datadownload` must move to FRED before 31 Mar 2027.

### Gaps
- FRED's official per-minute limit, and whether `fredgraph.csv` will be formally retired, are unconfirmed; only the MathWorks staff statement exists.
- FRED's general terms ban caching, while the API terms are silent; how that applies to an internal cache of API responses was not resolved and may need legal review.
- Rate limits for FiscalData, the NY Fed API, the BoJ API and the ECB API were not found in documentation read for this note.
- Terms of use for the BoJ, ECB and OECD were not read.

## Which free market-data APIs are reliable for daily index, commodity and ETF prices, and what are the terms?

### Takeaway
Yahoo remains the only free source that covers every index, future and ETF Cowen uses, but it is unofficial, personal-use only and rate-limited without notice. Stooq is no longer keyless. Among official APIs, Tiingo's free tier is the most useful ETF fallback and EODHD at $19.99/month is the cheapest broad indices-plus-history plan. Most individual plans forbid showing data to other people, which matters even for a team dashboard.

### Cited Findings

**Yahoo Finance (unofficial chart API)**
- All 30 probed symbols resolved with no 429s on 17 Dec 2026:
  - indices: `^GSPC`, `^IXIC`, `^DJI`, `^RUT`, `^HSI`, `^KS11`, `^SPXEW`, `^VIX`
  - futures: `DX-Y.NYB`, `GC=F`, `SI=F`, `PA=F`, `CL=F`, `BZ=F`, `ZQ=F`, `ZQF27.CBT`
  - yields: `^TNX`, `^TYX`, `^IRX`
  - ETFs: SPY, QQQ, IWM, DIA, RSP, EWH, EWY, UUP, XLE, HYG, LQD
  - [Yahoo probe](https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?range=max&interval=1mo)
- The yfinance README: "the Yahoo! finance API is intended for personal use only", and users should refer to Yahoo's terms "for details on your rights to use the actual data downloaded" — [yfinance](https://github.com/ranaroussi/yfinance)
- Users report `YFRateLimitError` / HTTP 429 and IP blocks lasting over 24 hours in 2026; Yahoo publishes no thresholds — [yfinance discussion #2431](https://github.com/ranaroussi/yfinance/discussions/2431)

**Stooq**
- The probe of `stooq.com/q/d/l/?s=^spx&i=d` returned an HTML JavaScript proof-of-work page ("This site requires JavaScript to verify your browser") instead of CSV — [Stooq probe](https://stooq.com/q/d/l/?s=^spx&i=d)
- pandas-datareader users reported in March 2026 that Stooq returns an HTML page telling users to request an API key — [pandas-datareader #1012](https://github.com/pydata/pandas-datareader/issues/1012)
- An April 2026 guide describes getting the key through a CAPTCHA and appending `apikey=` — [Qiita](https://qiita.com/katafuchix/items/c74793e5041e1b5e3051)

**Alpha Vantage**
- Free: 25 requests per day.
- Premium: $49.99 (75/min), $99.99 (150/min), $149.99 (300/min), $199.99 (600/min) and $249.99 (1,200/min) per month.
- Realtime and 15-minute-delayed US market data and historical index data are for "personal use" — [Alpha Vantage premium](https://www.alphavantage.co/premium/)

**Twelve Data**
- Basic (free): 8 credits per minute, 800 per day.
- Grow: $29 (55/min), $49 (144/min) or $79 (377/min); Pro from $99.
- Individual plans are personal or internal only, and showing data to outsiders needs a business plan.
- Basic is "internal non-display"; Grow includes internal display; commodities and global end-of-day data start at Grow — [Twelve Data pricing](https://twelvedata.com/pricing)

**Massive (formerly Polygon.io)**
- Stocks Basic: $0, 5 API calls per minute, 2 years of history, end-of-day data — [Massive pricing](https://massive.com/pricing), [Massive knowledge base](https://massive.com/knowledge-base/article/what-is-the-request-limit-for-massives-restful-apis)
- The indices page lists a 5 calls/minute, "1+ Year" history tier — [Massive indices](https://massive.com/indices)
- Stocks Advanced is $199/month; individual plans are "Individual use only", with business pricing separate — [Massive pricing](https://massive.com/pricing)

**Tiingo**
- Free Starter: 50 requests per hour, 1,000 per day, 500 unique symbols per month, 1 GB per month, 30+ years of prices.
- Power: $30/month; internal commercial use: $50/month ($499/year).
- The licence is "Internal Use Only": "you may not display or share the data with another person or organization" — [Tiingo pricing](https://www.tiingo.com/about/pricing)

**Financial Modeling Prep (FMP)**
- Plans:
  - Basic: free, 250 calls per day, 5 years, end of day.
  - Starter: $29/month (300/min).
  - Premium: $69/month (750/min, 30+ years).
  - Ultimate: $139/month (3,000/min).
  - All four are "Licence - Personal".
- Index quotes and index end-of-day history are limited to "^GSPC, ^DJI, ^IXIC (+6 more)" below Ultimate.
- Treasury rates and economic indicators are available on every plan; the IPO calendar starts at Starter — [FMP pricing](https://site.financialmodelingprep.com/api/pricing-md)

**EODHD**
- Free: 20 calls per day, 1 year of end-of-day history.
- Historian (end of day, all world): $19.99/month or $199/year, 100,000 calls per day, 30+ years.
- All-in-one: $99.99/month.
- Separate personal and commercial pricing tracks — [EODHD pricing](https://eodhd.com/pricing)

### Inferences
- **Keep Yahoo as the primary source**, but cache daily bars server-side, request each symbol at most every few hours, and add a fallback.
- **Fallback, ETF series:** Tiingo free covers SPY, QQQ, IWM, DIA, RSP, UUP, XLE, EWH, EWY, HYG and LQD within 50 requests per hour.
- **Fallback, indices and futures:** EODHD Historian ($19.99/month) is the cheapest paid option with 30+ years. FMP's sub-Ultimate plans cover only nine indices, and Alpha Vantage's free 25 requests per day is too small.
- **Team use:**
  - Tiingo (individual), Twelve Data Basic, FMP and Massive individual plans all bar showing data to other people. A team dashboard therefore needs a business or internal-commercial licence: Tiingo at $50/month is the cheapest stated one, and Twelve Data Grow includes internal display.
  - Yahoo's personal-use framing is a grey area for team use.
- **Drop Stooq** as a keyless fallback.

### Gaps
- Massive's free indices tier, and the exact date of the Polygon-to-Massive rebrand (a search summary said 30 Oct 2025), were not confirmed on a primary page.
- Whether EODHD's Historian plan includes index symbols (`^HSI`, `^KS11`, `^RUT`) and futures, and its display terms for teams, were not checked.
- Yahoo's own terms page was not read directly; the personal-use statement comes from the yfinance README.

## Licensing: can ISM PMI, S&P/Dow Jones index values, ICE DXY or MSCI data be stored and displayed on an internal dashboard, and what are the free proxies?

### Takeaway
None of the four (ISM, S&P DJI, ICE, MSCI) grants storage or display rights by default. ISM and MSCI explicitly forbid redistribution or recreation without authorisation, and S&P DJI and ICE require written permission for reproduction. An internal team dashboard is defensible only with licence-free proxies:
- Fed broad dollar index for DXY
- regional Fed surveys for ISM
- ETFs for indices
- EIA oil and Fed/Treasury rates

Public redistribution of the index values themselves requires licences.

### Cited Findings
- **ISM:**
  - "...may not create, recreate, distribute, incorporate in other work, or advertise an index or any portion of the ISM® PMI® Reports" — [ISM](https://www.ismworld.org/supply-management-news-and-reports/reports/ism-pmi-reports/services/november/)
  - Historical data has been paid since 2014 — [PR Newswire](https://www.prnewswire.com/news-releases/institute-for-supply-management-to-offer-subscription-access-to-historical-and-recent-ism-manufacturing-and-non-manufacturing-report-on-business-starting-march-1-245203881.html)
  - TradingView displays it as `ECONOMICS:USBCOI` — [TradingView](https://www.tradingview.com/symbols/ECONOMICS-USBCOI/)
- **S&P DJI (S&P 500 and Dow):**
  - FRED notes: "Reproduction of S&P 500 in any form is prohibited except with the prior written permission of S&P Dow Jones Indices LLC"; FRED tags it "Copyrighted: Pre-Approval Required" and carries only 10 years of S&P and Dow daily history — [FRED SP500](https://fred.stlouisfed.org/series/SP500)
  - The probe confirmed `SP500` and `DJIA` start on 2016-12-19 — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=SP500,DJIA)
  - S&P DJI says its data can be licensed for a wide range of display and internal-use applications, through relationship managers — [S&P DJI data licensing](https://www.spglobal.com/spdji/en/about-us/data-index-licensing), [index data brochure](https://www.spglobal.com/spdji/en/documents/index-policies/index-data-capabilities-brochure.pdf)
  - CME acts as S&P DJI's licensing agent for real-time index data — [CME licensing FAQ](https://www.cmegroup.com/articles/faqs/sp-indices-and-dow-jones-indices-licensing-faq.html)
- **ICE:**
  - The USDX values and marks are ICE Data Indices property, and use is restricted — [ICE USDX brochure](https://www.ice.com/publicdocs/ICE_USDX_Brochure.pdf)
  - ICE publishes a form index data licence agreement — [ICE index data licence form](https://www.ice.com/publicdocs/ICE_Data_Form_of_Index_Data_License_Agreement.pdf)
  - On FRED, ICE BofA data is "for internal use only", third-party publication needs ICE's written approval, and history has been cut to 3 years since April 2026 — [FRED BAMLH0A0HYM2](https://fred.stlouisfed.org/series/BAMLH0A0HYM2)
- **MSCI:**
  - Index data is "for your informational, non-commercial purposes only" unless licensed.
  - "reproduction, redistribution or any other form of copying or transmission of the Data without MSCI's prior written consent is strictly prohibited".
  - One terms page bars using "any system or software to extract the Index Data from the web site" — [MSCI index terms](https://www.msci.com/legal/index-terms), [MSCI index terms (alt)](https://www.msci.com/index-terms)
- **FRED in general:**
  - Copyrighted series require the owner's permission, and FRED "cannot provide permission(s) on behalf of copyright holders"; citation-required or citation-requested series "may be used for internal commercial uses" — [FRED legal terms](https://fred.stlouisfed.org/legal/terms_of_use.html)
  - FRED downloads carry "This data may be copyrighted" in their README — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=WALCL)
- **Free proxies verified on 17 Dec 2026:**
  - Fed broad dollar index `DTWEXBGS` — [FRED](https://fred.stlouisfed.org/series/DTWEXBGS)
  - Philly Fed manufacturing `GACDFSA066MSFRBPHI` and `CFNAI` — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=GACDFSA066MSFRBPHI,CFNAI)
  - `NASDAQCOM` (full history from 1971; availability verified, but its FRED copyright notes were not checked) — [FRED probe](https://fred.stlouisfed.org/series/NASDAQCOM)
  - ETFs SPY, QQQ, IWM, DIA, RSP, UUP, EWH, EWY, XLE and HYG on Yahoo — [Yahoo probe](https://query1.finance.yahoo.com/v8/finance/chart/SPY?range=max&interval=1mo)
  - EIA oil `DCOILWTICO` and `DCOILBRENTEU` — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=DCOILWTICO,DCOILBRENTEU)

### Inferences
- **Internal dashboard:**
  - Showing `^GSPC`, `^DJI` or `DX-Y.NYB` pulled from Yahoo is common practice, but it rests on Yahoo's personal-use terms and the index owners' rights; neither grants team display.
  - The lowest-risk internal design uses index values for charts viewed by the team and keeps the stored history in licence-free proxies (SPY, DIA, UUP, `DTWEXBGS`).
  - ISM numbers should not be stored at all; show TradingView's `USBCOI` chart for viewing and store a regional-Fed composite instead.
- **Public redistribution:**
  - Use only public-domain government series (BLS, BEA, Fed, Treasury, EIA) and ETF-based proxies, sourced from a vendor whose plan allows display.
  - Avoid S&P DJI, ICE, MSCI and ISM values unless licensed.
- **ETF proxies:**
  - Ratios (RSP/SPY, HYG/IEF, BTC/XLE) behave almost identically to the index ratios for Cowen's purposes.
  - The exception is long pre-ETF history (e.g. `^SPXEW` before 2003), which is only available as the index.

### Gaps
- No published price was found for an ISM data licence, an S&P DJI end-of-day display licence, an ICE USDX display licence or an MSCI end-of-day licence; each requires contacting the vendor.
- Whether ETF price data itself carries exchange or vendor display fees depends on the chosen vendor's plan (see the market-data question); exchange fee schedules were not researched.
- FTSE Russell, Hang Seng Indexes and KRX terms were not researched.

## How can global M2 / global liquidity be built from free central-bank data, and which TradingView ECONOMICS symbols mirror it?

### Takeaway
A free, official global M2 covering the US, euro area, Japan and the UK is buildable from FRED, the ECB API and the BoJ API, with FX conversion. China, the largest non-US component, has no free API that was verified: FRED's IMF copy ended in 2019. TradingView's ECONOMICS symbols mirror every component and the central-bank balance sheets, but they are view-only.

### Cited Findings
- **US M2:** `M2SL` monthly through Oct 2026, $23,532.8bn; `WM2NS` weekly — [FRED probe](https://fred.stlouisfed.org/graph/fredgraph.csv?id=M2SL,WM2NS)
- **Euro-area M2:** ECB key `BSI.M.U2.Y.V.M20.X.1.U2.2300.Z01.E` gave Sep 2026 €16,505,484m and Oct 2026 €16,540,653m (status P = provisional) — [ECB probe](https://data-api.ecb.europa.eu/service/data/BSI/M.U2.Y.V.M20.X.1.U2.2300.Z01.E?format=csvdata&lastNObservations=2)
- **Japan M2:** BoJ `MD02` `MAM1NAM2M2MO` (average outstanding), with a seasonally adjusted variant `MAM1XAM2M2MO`; monthly, 2003-04 to 2026-11, updated 2026-12-09 — [BoJ metadata probe](https://www.stat-search.boj.or.jp/api/v1/getMetadata?format=json&lang=en&db=MD02)
- **China M2:**
  - FRED's IMF series `MYAGM2CNM189N` stops at 2019-08 — [FRED probe](https://fred.stlouisfed.org/series/MYAGM2CNM189N)
  - FRED's Japan broad money `MABMM301JPM189S` stops at 2023-11 — [FRED probe](https://fred.stlouisfed.org/series/MABMM301JPM189S)
- **FX for conversion:** FRED `DEXJPUS` daily through 2026-12-11 — [FRED probe](https://fred.stlouisfed.org/series/DEXJPUS)
- **TradingView M2 symbols:** all returned live symbol pages:
  - `ECONOMICS:USM2` — [TV](https://www.tradingview.com/symbols/ECONOMICS-USM2/)
  - `ECONOMICS:EUM2` — [TV](https://www.tradingview.com/symbols/ECONOMICS-EUM2/)
  - `ECONOMICS:JPM2` — [TV](https://www.tradingview.com/symbols/ECONOMICS-JPM2/)
  - `ECONOMICS:CNM2` — [TV](https://www.tradingview.com/symbols/ECONOMICS-CNM2/)
  - `ECONOMICS:GBM2` — [TV](https://www.tradingview.com/symbols/ECONOMICS-GBM2/)
- **TradingView central-bank balance sheet symbols:** all live:
  - `ECONOMICS:USCBBS` — [TV](https://www.tradingview.com/symbols/ECONOMICS-USCBBS/)
  - `ECONOMICS:EUCBBS` — [TV](https://www.tradingview.com/symbols/ECONOMICS-EUCBBS/)
  - `ECONOMICS:JPCBBS` — [TV](https://www.tradingview.com/symbols/ECONOMICS-JPCBBS/)
  - `ECONOMICS:CNCBBS` — [TV](https://www.tradingview.com/symbols/ECONOMICS-CNCBBS/)
  - TradingView documents its central bank balance sheet (CBBS) series — [TradingView CBBS help](https://br.tradingview.com/support/solutions/43000650952/)
- **Community global-M2 scripts:**
  - One converts China, Japan and euro-area M2 to USD with FX rates and adds US M2 — [M2 Global Liquidity Index](https://cn.tradingview.com/scripts/m2moneysupply/)
  - Another adds the UK — [Global M2 Days Offset](https://www.tradingview.com/script/pWlURLU0-Global-M2-Money-Supply-Days-Offset)
  - A GDP-weighted variant sources all M2 from ECONOMICS — [Global M2 Growth GDP-Weighted](https://in.tradingview.com/script/H2HWKJem-Global-M2-Money-Supply-Growth-GDP-Weighted)
  - A China-excluded variant also exists — [Global M2 ex-China](https://www.tradingview.com/script/zVSRWB0k-Global-M2-ex-China-Monitor)
  - Scripts warn that countries publish M2 at different times and frequencies — [M2 Global Liquidity Index](https://cn.tradingview.com/scripts/m2moneysupply/)
  - A central-bank-assets script uses `ECBASSETSW`, `CNCBBS`, `USCBBS` and `JPNASSETS` — [Major Central Bank Assets](https://www.tradingview.com/script/1LGLR4Cd-Major-Central-Bank-Assets-tedtalksmacro)

### Inferences
- **Build formula:** GlobalM2_USD(t) = US_M2 + EZ_M2 × EURUSD + JP_M2 / USDJPY + UK_M2 × GBPUSD [+ CN_M2 × USD per CNY].
  - Use month-end FX from FRED H.10 or the ECB.
  - Forward-fill the latest available month per country; the euro area and Japan lag about 4–6 weeks.
  - Check BoJ M2 units (typically 100 million yen) before summing.
- **Effort:** M without China. Adding China means a manual monthly entry from the People's Bank of China (PBoC) release or a paid feed (L if automated).
- **Global liquidity** (balance-sheet version) = Fed `WALCL` + ECB weekly Eurosystem assets (ECB API `ILM` dataset; reachable, but the value was not parsed in this session) + BoJ assets + PBoC assets, each converted to USD. Subtract TGA and RRP for a US net-liquidity adjustment.
- **Priority:** Cowen explicitly dismisses M2 as a timing signal, so global M2 is a low-priority chart. A TradingView-embedded view is adequate unless the team wants to back-test against it.

### Gaps
- No free, documented China M2 API was verified; PBoC and National Bureau of Statistics web data were not probed.
- The Bank of England series for UK M2 or M4 was not probed.
- TradingView offers no documented data export for ECONOMICS symbols, and its terms on programmatic extraction were not read, so treat it as view-only.
- The BoJ balance-sheet series code was not looked up.

## What is the cheapest reliable way to get market-implied FOMC odds programmatically?

### Takeaway
The cheapest reliable option is free: Kalshi's public `KXFED` markets API, with official documentation and no key, gives per-meeting rate-outcome prices directly. Polymarket's Gamma API is a free cross-check. If the numbers must match CME FedWatch exactly, CME's FedWatch API costs $25/month (end of day); the free alternative is to replicate CME's published method from fed funds futures prices, which Yahoo serves per contract month.

### Cited Findings
- **CME FedWatch API:** REST/JSON, End-of-Day tier at $25/month, ordered through the CME Data Services Portal — [CME FedWatch API](https://www.cmegroup.com/market-data/market-data-api/fedwatch-api.html), [CME catalog](https://www.cmegroup.com/market-data/browse-data/catalog/fedwatch-data.html). Both pages timed out or were blocked when fetched directly; the figures come from search snippets of these pages.
- **CME methodology:**
  - Implied rate = 100 − futures price.
  - For a meeting month, the change in expected EFFR from the start to the end of the month, divided by 25bp, gives the move probability.
  - The model anchors on adjacent non-meeting months, chains meetings in a probability tree, and assumes 25bp steps and month-end EFFR = next month's start — [CME methodology](https://www.cmegroup.com/articles/2023/understanding-the-cme-group-fedwatch-tool-methodology.html), [CME probability-tree calculator](https://www.cmegroup.com/education/fed-funds-futures-probability-tree-calculator.html)
  - An open-source Python port (pyfedwatch) reproduces the website's probabilities — [pyfedwatch](https://github.com/hackingthemarkets/pyfedwatch)
- **Inputs for a free replication:**
  - Yahoo serves explicit contract months such as `ZQF27.CBT` (95.835, CBOT) as well as `ZQ=F` — [Yahoo probe](https://query1.finance.yahoo.com/v8/finance/chart/ZQF27.CBT?range=max&interval=1mo)
  - NY Fed EFFR gives the starting rate — [NY Fed EFFR](https://markets.newyorkfed.org/api/rates/unsecured/effr/last/1.json)
  - The Fed calendar gives meeting dates — [FOMC calendar](https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm)
- **Kalshi:**
  - The `KXFED` series and markets (e.g. `KXFED-27APR` strikes) were returned without authentication — [Kalshi probe](https://api.elections.kalshi.com/trade-api/v2/markets?series_ticker=KXFED&status=open&limit=5)
  - Kalshi documents public market-data endpoints needing no key — [Kalshi quick start](https://docs.kalshi.com/getting_started/quick_start_market_data)
  - Basic tier: 200 read tokens per second at about 10 tokens per request, and "Unauthenticated public requests are subject to separate limits" — [Kalshi rate limits](https://docs.kalshi.com/getting_started/rate_limits)
- **Polymarket Gamma:**
  - Keyless; returned "Fed Decision in January?" and "How many Fed rate cuts in 2026?" — [Polymarket probe](https://gamma-api.polymarket.com/public-search?q=fed%20decision&limit_per_type=5)
  - Limits: 4,000 requests per 10 seconds overall, `/events` 500, `/markets` 300, `/public-search` 350, enforced by Cloudflare throttling — [Polymarket rate limits](https://docs.polymarket.com/api-reference/rate-limits.md)
- **Atlanta Fed Market Probability Tracker:**
  - Distributions implied by CME options on three-month SOFR, updated daily, with downloadable historical data and source code — [Atlanta Fed MPT](https://www.atlantafed.org/research-and-data/data/market-probability-tracker)
  - It covers the four nearest quarterly contracts, not individual FOMC meetings — [Atlanta Fed MPT](https://atlantafed.org/cenfis/market-probability-tracker?d=1)

### Inferences
| Option | Cost | Effort | Fidelity to "FedWatch" | Notes |
|---|---|---|---|---|
| Kalshi `KXFED` API | Free | S | Different source (prediction market) but per-meeting | Official, documented API; best free default |
| Polymarket Gamma | Free | S | Different source; thinner, crypto-native | Good cross-check; slugs change per meeting |
| Replicate FedWatch from Yahoo `ZQ*.CBT` + NY Fed EFFR | Free | M | Close to CME (same method) | Yahoo is unofficial; month-ticker hygiene needed |
| CME FedWatch API (EOD) | $25/month | S | Exact | Licence terms for internal display not read |
| Atlanta Fed MPT | Free | M | Not per meeting | Good for "peak hawkishness" path analysis |

- **Recommendation:** BUILD on Kalshi now, with Polymarket as a fallback.
- **When to buy:** BUY the $25/month CME API only if the team wants the exact FedWatch numbers Cowen quotes on screen; it is cheaper than maintaining the futures replication.
- **Peak hawkishness/dovishness:** the 12-month-ahead implied rate from either source gives Cowen's "peak dovishness top / peak hawkishness bottom" gauge (catalog `x-peak-dovishness-top-peak-hawkishness-bottom`).

### Gaps
- CME's FedWatch API licence terms (internal display, redistribution), its higher-frequency tier price, and whether $25 excludes exchange fees were not confirmed; the CME pages blocked direct fetching.
- Kalshi's unauthenticated limits and data-redistribution terms were not found.
- Polymarket's terms on commercial display of market data were not read.
- No worked comparison of Kalshi versus FedWatch probabilities for the same meeting was made.
