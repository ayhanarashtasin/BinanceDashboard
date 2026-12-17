# Cowen cycle-timing frameworks and strategies: find online, or build and backtest

Research date 17 Dec 2026. Scope: 18 cycle frameworks and 10 strategies taken from Benjamin Cowen's 2025-26 videos.

**Legend**
- **Rec** is exactly one of BUILD, USE FREE SOURCE, BUY or SKIP, with any qualifier in parentheses.
- **Effort:** S is under 1 day, M is 1-3 days, L is more than 3 days, all for one developer on this codebase. **Confidence** is High, Medium or Low.
- **Type** is one of three kinds:
  - *Descriptive*: a chart or table with no trading claim.
  - *Event study*: windows aligned on dated events, where n is tiny.
  - *Tradable*: a rule that needs a backtest with costs and risk controls.

**Local sources**
- [Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json) covers Cowen's usage across 164 videos from Dec 2025 to Dec 2026. Its figures are his statements, not verified facts.
- L1, L2 and L3 are pure-Python computations I ran on 17 Dec 2026. They use our cached CoinMetrics Community daily BTC series (`E:/EC/BinanceDashboard/.cache/coinmetrics_btc_daily_v1.json`, 2010-07-18 to 2026-12-16, last close $43,946.87).
- The scripts and outputs are in `E:/EC/BinanceDashboard/Transcript/research_notes/Cowen indicators build or buy/cycle_strategy_scripts/`:
  - [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt) (`cycle_stats.py`): seasonality and phase tests, cycle timing, Fed hikes, the first DCA comparison.
  - [L2](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/strategy_checks_output.txt) (`strategy_checks.py`): risk at extremes, half-year DCA, the cycle exit, confirmed-low signals.
  - [L3](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/dca_variants_output.txt) (`dca_variants.py`): equal-budget DCA variants at two end dates.
- **Date convention:** cycle extremes use daily closes (UTC reference rate), so dates can differ by days from intraday-based dates quoted elsewhere.
- **Project constraint:** we have no ITC subscription. Dashboard metrics must come from public data and be labelled as open approximations, so the "risk" in our tests is our own proxy, not ITC's.
- Code references point to [indicators.ts](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts).

## Per-item assessment: where each item exists, how to build or backtest it, recommendation

### Takeaway
- **Frameworks:** nearly all 18 are descriptive charts. We already compute several (midterm YTD, monthly heatmap, drawdowns at tops, ROI after bottoms, halving ROI), and the rest take under a day each from data we already cache. Free sites, mainly Bitbo plus CoinGlass and TradingView Seasonals, cover most of them.
- **Strategies:** this is where the work is. Our backtests give five results:
  - Selling weekly through Q4 of the post-halving year gained BTC in all 4 cycles.
  - DCA in the second half of the midterm year was positive at 12 and 24 months in all 3 past cycles.
  - Both of those windows were chosen with hindsight from the same cycles.
  - A naive "+25% off the low" entry fired 12 false signals against 3 true ones.
  - On equal budgets, the dashboard's mild risk tilt ends within ±5% of plain DCA. A strict buy-only-below-0.3 ladder, Cowen's 2026 rule measured on our open risk proxy, trailed plain DCA in 21 of 24 start-date, end-date and sizing combinations.

### Cited Findings
Evidence base for the per-item blocks below.

**Cycle extremes on daily closes** ([L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt); halving dates 2012-11-28, 2016-07-09, 2020-05-11 and 2024-04-20 as in `buildHalvingCycles`, lines 655-661 of [indicators.ts](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts))

| Event | Date | Close | Days from previous extreme | Change | Days after halving |
|---|---|---|---|---|---|
| Low | 2011-11-18 | $2.11 | - | - | - |
| Top | 2013-12-04 | $1,134.93 | 747 after low | +53,814% | 371 |
| Low | 2015-01-14 | $175.64 | 406 after top | -85% | 777 |
| Top | 2017-12-16 | $19,640.51 | 1,067 after low | +11,082% | 525 |
| Low | 2018-12-15 | $3,185.07 | 364 after top | -84% | 889 |
| Top | 2021-11-08 | $67,541.76 | 1,059 after low | +2,021% | 546 |
| Low | 2022-11-09 | $15,758.29 | 366 after top | -77% | 912 |
| Top | 2025-10-06 | $124,824.45 | 1,062 after low | +692% | 534 |
| Low so far (not confirmed) | 2026-12-05 | $42,835.44 | 425 after top | -66% | 959 |

- On 16 Dec 2026, BTC was 436 days past the top and down 64.8%.
- Low-to-low spans were 1,153, 1,431 and 1,425 days, and 1,487 so far ([L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt)).

**Calendar-year returns by four-year phase** ([L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt))
- Halving years: 2012 +187%, 2016 +126%, 2020 +305%, 2024 +121%.
- Post-halving years: 2013 +5,286%, 2017 +1,337%, 2021 +60%, 2025 -6%.
- Midterm years: 2014 -56%, 2018 -74%, 2022 -64%. 2026, also a midterm year, was -49.8% to 16 Dec.
- Pre-halving years: 2011 +1,471%, 2015 +34%, 2019 +94%, 2023 +155%.
- A permutation ANOVA on log annual returns by phase gives p=0.045 for 2011-25 (n=15) and p=0.024 with 2026 (n=16).
- First and second halves of midterm years: 2014 -12% then -50%; 2018 -54% then -42%; 2022 -58% then -15%; 2026 -33% then -25% (to 16 Dec).

**Q4 returns, 30 Sep to 31 Dec** ([L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt))
- Mean Q4 by phase: halving years +71%, post-halving +171%, pre-halving +29%, midterm -26%.
- Midterm Q4s: 2014 -18%, 2018 -44%, 2022 -15%. Q4 2026 to 16 Dec was -47.4%.
- The last two post-halving Q4s were modest or negative: 2021 +6% and 2025 -23%.

**Calendar months, 191 months from Jan 2011 to Nov 2026** ([L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt))
- There is no month-of-year effect: permutation ANOVA p=0.71.
- The worst month by mean log return (-4.1% a month) is not unusual once you allow for picking the worst of 12 (p=0.49). Likewise the best month (p=0.56).
- Means are driven by outliers: April and November average +32%, but their medians are +10% and +7.5%.
- September has the lowest mean (-3.1%) and August the lowest median (-7.5%). July rose in 11 of 16 years.

**Weekday and day-of-month effects** ([L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt))
- Weekday shows no effect over the full sample (p=0.48), but a significant one for 2019-26 (p=0.004).
- The pattern changed between the periods: Tuesday averaged +74 bp a day in 2011-18 and -5 bp in 2019-26, while Thursday went from +40 bp to -42 bp.
- Day-of-month buckets show no effect (p=0.35).

**After Fed rate hikes** ([L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt); base is the close on decision day)

| Hike | Base close | +30 days | +90 days | +180 days | +365 days | Lowest close within 365 days |
|---|---|---|---|---|---|---|
| 16 Dec 2015 (first hike) | $454 | -19% | -9% | +55% | +71% | -19% |
| 16 Mar 2022 (first hike) | $41,102 | -1% | -46% | -46% | -39% | -62% (9 Nov 2022) |
| Sep 2026 (16 Sep assumed) | $76,082 | +7% | -42% | not yet | not yet | -44% so far (5 Dec) |

- The September 2026 date is an assumption. Our cached FRED monthly fed funds rate rose from 3.63% in August to 3.75% in September and 3.88% in October 2026 ([FEDFUNDS cache](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/sources/fred/fred_FEDFUNDS.csv)).

**DCA arms on an equal budget** ([L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt), [L3](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/dca_variants_output.txt))
- **Setup:** every arm gets $100 a week into a cash account (0% yield, no fees) and buys on Mondays. Risk is a port of our causal price-risk (SMA374, exponent 0.395, expanding min/max). Results are wealth as a multiple of fixed DCA's wealth.
- **Arms:**
  - "Dashboard rule": our simulator's multipliers 2.0, 1.5, 1.0, 0.5 and 0 by band ([indicators.ts](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts), lines 904-911).
  - "Cowen $ ladder": $300, $200 or $100 a week below 0.1, 0.2 or 0.3 risk ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)), funded from accumulated cash.
  - "Cowen % ladder": spends 30%, 20% or 10% of the cash balance in those same bands.
  - "All-in below 0.3": spends all cash whenever risk is under 0.3.

| End date | Start | Dashboard rule | Cowen $ ladder (cash left) | Cowen % ladder | All-in below 0.3 |
|---|---|---|---|---|---|
| 16 Dec 2026 (near the low) | 2014-01-06 | 0.97x | 0.70x (52%) | 0.67x | 0.72x |
| 16 Dec 2026 | 2018-01-01 | 1.04x | 0.97x (51%) | 0.92x | 1.06x |
| 16 Dec 2026 | 2020-01-06 | 1.03x | 0.91x (55%) | 0.77x | 0.83x |
| 16 Dec 2026 | 2022-01-03 | 0.99x | 1.12x (56%) | 0.88x | 0.81x |
| 6 Oct 2025 (the top) | 2014-01-06 | 0.97x | 0.69x (56%) | 0.66x | 0.72x |
| 6 Oct 2025 | 2018-01-01 | 1.03x | 0.84x (57%) | 0.88x | 1.04x |
| 6 Oct 2025 | 2020-01-06 | 1.01x | 0.65x (64%) | 0.67x | 0.77x |
| 6 Oct 2025 | 2022-01-03 | 0.95x | 0.72x (70%) | 0.68x | 0.68x |

- **Scored the dashboard way instead,** as ROI on each arm's own invested total, every dynamic arm "wins". From 2014, fixed DCA shows +2,860%, the dashboard rule +3,752% and the Cowen $ ladder +5,388% ([L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt)).

**Our open price-risk at past extremes** ([L2](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/strategy_checks_output.txt))
- Tops read 0.944 (2013), 1.000 (2017), 0.564 (Nov 2021) and 0.478 (Oct 2025).
- Lows read 0.000, 0.000, 0.020 and 0.087 (5 Dec 2026). The reading on 16 Dec 2026 is 0.108.
- Cycle maxima were 0.910 on 21 Feb 2021 and 0.709 on 13 Mar 2024.

**Weekly DCA over half-years** ([L2](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/strategy_checks_output.txt); average cost, then return 12 and 24 months after the window ends)

| Window | Average cost | +12 months | +24 months |
|---|---|---|---|
| Midterm H2 2014 | $425 | +1% | +126% |
| Midterm H2 2018 | $5,620 | +28% | +413% |
| Midterm H2 2022 | $19,407 | +118% | +377% |
| Midterm H1 2014 / 2018 / 2022 | | -55% / +24% / -13% | |
| Pre-halving H1 2015 / 2019 / 2023 | | +163% / +92% / +146% | +945% / +651% / +338% |
| Post-halving H2 2017 / 2021 | | -19% / -64% | |
| Midterm H2 2026 | $68,211 | 36% under water on 16 Dec 2026 | not yet |

**Cycle-timed exit** ([L2](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/strategy_checks_output.txt); sell all BTC in the post-halving year, rebuy by weekly DCA from July to December of the midterm year)
- Selling on 1 October gave a BTC multiple of 0.30x (2013), 0.78x (2017), 2.48x (2021) and 1.74x (2025, with the rebuy window only to 16 Dec 2026).
- Selling weekly across Q4 gave 1.17x, 1.67x, 2.83x and 1.47x.

**"Buy after a confirmed low"** ([L2](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/strategy_checks_output.txt); first close at or above 1.25 times the running minimum since the top, re-armed after each new low)
- The rule fired 15 times across four bear markets: 3 true and 12 false.
- True signals: 21 Jan 2015 ($228), 20 Dec 2018 ($4,068), 13 Jan 2023 ($19,869).
- The 2026 false signals came on 4 May ($79,826) and 21 Aug ($78,359). Buyers at those prices were about 45% under water at the 5 Dec low ($42,835), and 44-45% under water on 16 Dec.

**How Cowen uses these items**
- Usage, thresholds and dates for every item come from the [Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json).
- The midterm playbook first appears there on 30 Dec 2025 and the four-year cycle on 19 Dec 2025. So 2026 is out of sample for rules he had stated in advance. The catalog only starts in Dec 2025, so he may have stated them earlier.

### Inferences
**Summary** (details per item below)

| # | Item | Type | Rec | Effort | Confidence | Best free source today |
|---|---|---|---|---|---|---|
| F1 | Four-year cycle | Descriptive | BUILD (extend) | S | High | Bitbo Cycle Repeat and Market Cycles |
| F2 | Midterm-year playbook | Descriptive | BUILD (annotate the existing chart) | S | High | none |
| F3 | Midterm-year returns | Descriptive | BUILD (done; polish) | S | High | Bitbo Yearly ROI |
| F4 | Year-to-date ROI overlays | Descriptive | BUILD (generalize) | S | High | TradingView Seasonals (free status unverified) |
| F5 | Presidential-cycle returns | Descriptive | BUILD (fold into the phase table) | S | Medium | none |
| F6 | Monthly and quarterly seasonality | Descriptive | USE FREE SOURCE (CoinGlass or Bitbo; keep our heatmap and add statistics) | S | High | CoinGlass, Bitbo |
| F7 | Q4 weakness | Descriptive (by phase) | BUILD | S | Medium | CoinGlass and Bitbo (unconditional only) |
| F8 | Intra-month and weekday patterns | Descriptive | SKIP | - | High | Bitbo Avg Daily Returns |
| F9 | Halving-cycle ROI | Descriptive | BUILD (done; add markers) | S | High | Bitbo Price After Halving |
| F10 | ROI after cycle bottom | Descriptive | BUILD (done; add a low-to-low counter) | S | High | Bitbo Cycle Low Multiple |
| F11 | Drawdown from all-time high | Descriptive | BUILD (done) | S | High | Bitbo Drawdown From High |
| F12 | Time from cycle top or bottom | Descriptive | BUILD (cycle clock) | S | High | none dedicated |
| F13 | Time-based vs price-based capitulation | Interpretive | BUILD (annotations only) | M | Low | none |
| F14 | Bear-market stages | Interpretive | SKIP (label it inside F12) | S | Medium | none |
| F15 | Relief rallies and bull traps | Descriptive | BUILD (rally table) | M | Medium | none |
| F16 | Lengthening cycles and diminishing returns | Descriptive | BUILD | S | High | Bitbo Cycle Low Multiple |
| F17 | Historical analogs and fractals | Descriptive | BUILD (multi-analog panel) | M | Medium | Bitbo Cycle Repeat |
| F18 | BTC after the first Fed hike | Event study | BUILD | S | Medium | none |
| S1 | Dollar-cost averaging | Tradable (benchmark) | USE FREE SOURCE (calculators; our fixed arm stays as the benchmark) | S | High | Bitbo DCA, dcaBTC, Coinlore |
| S2 | Dynamic DCA | Tradable | BUILD (fix the simulator; ITC is an optional reference purchase) | M | High | none equivalent; ITC is paid |
| S3 | Accumulate in the second half of the midterm year | Tradable | BUILD | S | Medium | none |
| S4 | Risk-based profit taking | Tradable | BUILD | M | Medium | none free |
| S5 | Cycle-timed selling in Q4 of the post-halving year | Tradable | BUILD | S | Medium | none |
| S6 | Rotate altcoins into BTC | Portfolio | BUILD (ETH/BTC and dominance view only) | S | Medium | TradingView ETHBTC |
| S7 | Holding cash | Tradable component | BUILD (inside the simulator) | S | High | TradingView DCA vs cash script |
| S8 | Buy after a confirmed low | Tradable | BUILD | M | Medium | none |
| S9 | Avoid counter-trend trades | Tradable (filter) | BUILD (reuse the MA backtester) | S | Medium | none |
| S10 | Diversify beyond crypto | Portfolio | BUILD | M | Medium | Bitbo BTC vs Gold, Stocks vs BTC |

**F1. Four-year cycle** (halvings, tops in Q4 of post-halving years, lows in midterm years). Type: Descriptive, used as a timing hypothesis.
- **Cowen's use:** he treats the cycle as intact. Tops came in Q4 of every post-halving year (2013, 2017, 2021, Oct 2025), on about day 1,050-1,068 after the low. His August 2026 window for the low was late September to mid-December ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** Bitbo's free charts cover it: Cycle Repeat, Advanced Cycle Repeat, Cycle Repeat Scenarios, Market Cycles, Halving Spiral, Price After Halving and Compare Bull Markets. LookIntoBitcoin has a "Market Cycle Charts" category. Paid: ITC Standard at $49/month.
- **Ours today:** halving-aligned ROI (`buildHalvingCycles`), drawdowns aligned at tops (`buildDrawdownProfiles`) and ROI after bottoms.
- **Build and data:** a "cycle clock" panel showing days since the halving, top and low against the historical ranges in the table above. Data is the CoinMetrics cache.
- **Evidence and caveats:**
  - Tops came 1,059-1,067 days after lows, and 371-546 days after halvings.
  - This cycle's low so far came 425 days after the top, beyond the 364-406 day range.
  - n is 3-4 cycles, the timing rules were fitted on the cycles they predict, and the 2026 low is unconfirmed.
- **Rec: BUILD (extend) · Effort S · Confidence High.** Sources: [Bitbo index](https://charts.bitbo.io/), [Bitbo Cycle Repeat](https://bitbo.io/cycle-repeat/), [Bitbo Market Cycles](https://bitbo.io/market-cycles/), [LookIntoBitcoin charts](https://www.lookintobitcoin.com/charts/), [ITC](https://intothecryptoverse.com/), [indicators.ts](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts) (lines 655 and 960), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt).

**F2. Midterm-year bear-market playbook.** Type: Descriptive template; it implies strategy S3.
- **Cowen's use:** a February low, a lower high in early March, a sell-off from April to June, a summer counter-trend rally, then the final low in Q4 after the midterm election. He ignores the first half of the year and starts DCA on 1 July ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** no dedicated tool. Binance Research, as reported by Cointelegraph, gave midterm-year declines of 56% (2014), 73% (2018) and 64% (2022). There is also a TradingView idea comparing BTC with midterm elections.
- **Ours today:** midterm-year YTD returns are already computed.
- **Build and data:** mark the five playbook events in each midterm year (date and % from the yearly open), and score 2026 against them. Data is the CoinMetrics cache.
- **Evidence and caveats:**
  - 2026 was -33% in H1, -25% in H2 to 16 Dec, and -47% in Q4 to date.
  - The low so far (5 Dec) came after the 3 Nov 2026 election, consistent with the template.
  - n is 3 prior years, and the events are defined after the fact.
  - 2018, 2022 and 2026 all coincided with Fed tightening.
- **Rec: BUILD (annotate the existing chart) · Effort S · Confidence High.** Sources: [Cointelegraph](https://cointelegraph.com/news/us-midterm-elections-crypto-stock-recovery-binance), [TradingView idea](https://de.tradingview.com/chart/BTCUSD/sb19Jldu-Bitcoin-Price-Correlation-Presidential-Midterm-Elections/), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt).

**F3. Midterm-year returns.** Type: Descriptive.
- **Cowen's use:** overlays 2026 YTD on 2014, 2018, 2022 and their average with a ±1σ band. Full years: 2014 -56%, 2018 -74%, 2022 -64% ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:**
  - The Binance Research figures above. The same coverage also quotes an "average decline of 56%", which does not match those three years.
  - Bitbo has Yearly ROI and Yearly Candles.
- **Ours today:** built.
- **Build and data:** add n labels and draw 2026 as an explicit out-of-sample line. Replace the ±1σ band with a min/max envelope. Data is the CoinMetrics cache.
- **Evidence and caveats:**
  - Our numbers are 2014 -56%, 2018 -74%, 2022 -64% and 2026 -49.8% to date, which match Cowen.
  - n is 3 plus 1, and a ±1σ band from 3 points means nothing.
- **Rec: BUILD (done; polish) · Effort S · Confidence High.** Sources: [CoinMarketCap Academy](https://coinmarketcap.com/academy/article/bitcoin-and-stocks-may-rally-after-2026-midterms-says-binance-research), [Bitbo Yearly ROI](https://bitbo.io/yearly-roi/), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt).

**F4. Year-to-date ROI overlays.** Type: Descriptive.
- **Cowen's use:** lines up 2026 day by day against earlier years; 2026 tracked 2018 closely ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:**
  - TradingView's built-in Seasonals tab shows year-by-year curves with an average line, a table view and the full history on its standalone page. Whether it needs a paid plan is not stated.
  - Bitbo has YoY Price Change and Yearly ROI.
- **Ours today:** midterm years only.
- **Build and data:** generalize to any set of years with a phase filter, using leap-year-safe day-of-year alignment. Data is the CoinMetrics cache.
- **Evidence and caveats:** 1 January is an arbitrary anchor, and overlays invite picking the closest-looking year (see F17).
- **Rec: BUILD (generalize) · Effort S · Confidence High.** Sources: [TradingView Seasonals help](https://www.tradingview.com/support/solutions/43000745201-seasonals/), [TradingView average-line blog](https://www.tradingview.com/blog/en/average-line-on-seasonality-charts-52871), [Bitbo index](https://charts.bitbo.io/).

**F5. Presidential-cycle returns.** Type: Descriptive.
- **Cowen's use:** compares BTC, stocks and the dollar by year of the presidential term. His DXY target of 106-107 came from Trump's first midterm year ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** no BTC-specific tool. Crypto-media reports of post-midterm BTC gains conflict: one set gives +24.5%, +44.9% and +92.3%, another an "average 53.9%".
- **Ours today:** the phase table in L1 uses the same grouping.
- **Build and data:** relabel the phase table by term year, and add the S&P 500 and DXY by term year from the Yahoo cache, or longer ^GSPC history for equities.
- **Evidence and caveats:** every halving (2012, 2016, 2020, 2024) fell in a US presidential-election year. For BTC the presidential cycle and the halving cycle are the same split of years and cannot be separated statistically.
- **Rec: BUILD (fold into the phase table; no separate signal) · Effort S · Confidence Medium.** Sources: [Cointelegraph](https://cointelegraph.com/news/us-midterm-elections-crypto-stock-recovery-binance), [BIT research](https://www.bit.com/research/us-midterm-elections-sp500-bitcoin-returns), [indicators.ts](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts) (halving dates, lines 655-661).

**F6. Monthly and quarterly seasonality.** Type: Descriptive.
- **Cowen's use:** February lows, early-March lower highs, a July relief rally "about 70% of the time", and rhythms within the month ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now (free):**
  - CoinGlass shows a daily, weekly, monthly and quarterly returns grid.
  - Bitbo has Monthly Price & Returns and Quarterly Returns.
  - TradingView offers Seasonals and two open-source Pine scripts, one with BTC monthly win rates and LuxAlgo's Seasonality Chart.
- **Ours today:** the monthly heatmap is built.
- **Build and data:** add n, median, % positive and the permutation p-value under the heatmap. Data is the CoinMetrics cache.
- **Evidence and caveats:**
  - There is no month effect (p=0.71), and the worst month is not unusual given 12 choices (p=0.49).
  - July rose in 11 of 16 years, which matches "about 70%", but that is a frequency, not a significant effect.
  - Each month has only 15-16 observations, with heavy tails.
- **Rec: USE FREE SOURCE (CoinGlass or Bitbo; keep our heatmap and add statistics) · Effort S · Confidence High.** Sources: [CoinGlass](https://www.coinglass.com/today), [Bitbo monthly](https://bitbo.io/monthly-performance/), [Bitbo quarterly](https://bitbo.io/bitcoin-quarterly-price-performance/), [TradingView BTC monthly seasonality script](https://www.tradingview.com/script/o2toJ6Ez-Bitcoin-Monthly-Seasonality-Alpha-Extract), [LuxAlgo seasonality script](https://in.tradingview.com/script/M3V8NCvv-Seasonality-Chart-LuxAlgo), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt).

**F7. Q4 seasonal weakness.** Type: Descriptive, conditional on cycle phase.
- **Cowen's use:** Q4 of a midterm year brings the final low, usually with an equity correction ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** CoinGlass and Bitbo quarterly grids, unconditional only.
- **Ours today:** not split by phase.
- **Build and data:** a Q4-by-phase table from the CoinMetrics cache.
- **Evidence and caveats:**
  - Q4 is not weak in general: post-halving Q4s averaged +171% and halving-year Q4s +71%.
  - Every midterm Q4 fell (-18%, -44%, -15%), and Q4 2026 to date is -47%, an out-of-sample hit.
  - n is 3 plus 1, and the phase label was chosen from the same history.
- **Rec: BUILD · Effort S · Confidence Medium.** Sources: [CoinGlass](https://www.coinglass.com/today), [Bitbo quarterly](https://bitbo.io/bitcoin-quarterly-price-performance/), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt).

**F8. Intra-month and weekday patterns.** Type: Descriptive, a candidate tradable signal.
- **Cowen's use:** in 2026, lows came mid-month, rallies ended around the 21st, and early-week rallies faded ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** Bitbo has Avg Daily Returns, Daily Price Performance and Profitable Days. CoinGlass has daily and weekly grids.
- **Ours today:** none.
- **Build and data:** at most a statistics footnote from the CoinMetrics cache.
- **Evidence and caveats:**
  - The academic literature finds these effects unstable (see the significance section).
  - Our weekday test is null over the full sample (p=0.48) and significant only for 2019-26, with a different pattern (p=0.004). Day-of-month shows nothing (p=0.35).
  - An iid permutation overstates significance under volatility clustering, and weekday labels depend on the UTC cut of the daily close.
- **Rec: SKIP · Confidence High.** Sources: [Bitbo Avg Daily Returns](https://bitbo.io/avg-daily-returns/), [Mueller 2024](https://ideas.repec.org/a/eee/finlet/v64y2024ics1544612324004598.html), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt).

**F9. Halving-cycle ROI.** Type: Descriptive.
- **Cowen's use:** the low comes around day 900-924 after the halving; in late October 2026 he called it the "bottoming window" ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:**
  - Bitbo has Price After Halving, Halving Spiral, 500-Day Halving Window and Reward Era Compare.
  - CoinCodex says tops typically came 6-12 months after a halving. That conflicts with close data, where tops came 371-546 days after.
- **Ours today:** built (`buildHalvingCycles`).
- **Build and data:** add markers for the top and low days. Data is the CoinMetrics cache.
- **Evidence and caveats:**
  - Lows came on day 777 (2015, counted from the 2012 halving), 889, 912, and 959 so far.
  - The 900-924 window was missed by at least 35 days.
  - Halving dates follow block height, so the calendar date varies.
- **Rec: BUILD (done; add markers) · Effort S · Confidence High.** Sources: [Bitbo Price After Halving](https://bitbo.io/price-after-halving/), [CoinCodex](https://coincodex.com/article/22929/bitcoin-halving-), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt).

**F10. ROI after cycle bottom.** Type: Descriptive.
- **Cowen's use:** tops came on about day 1,050-1,068 after the low, and the next low on about day 1,432-1,436 ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** Bitbo Cycle Low Multiple and Compare Bull Markets.
- **Ours today:** built.
- **Build and data:** add a low-to-low counter from the CoinMetrics cache.
- **Evidence and caveats:**
  - Multiples from low to top were 539x, 112x, 21x and 7.9x.
  - Low-to-low spans were 1,153, 1,431 and 1,425 days, and 1,487 so far.
  - Lining up on a low needs hindsight, so this is descriptive only.
- **Rec: BUILD (done; add a low-to-low counter) · Effort S · Confidence High.** Sources: [Bitbo Cycle Low Multiple](https://bitbo.io/cycle-low-multiple/), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt).

**F11. Drawdown from all-time high.** Type: Descriptive.
- **Cowen's use:** for most of 2026 he expected a milder bear (around 50-54%) than the 77-84% falls after euphoric tops ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** Bitbo Drawdown From High and Bear Markets.
- **Ours today:** built (`buildDrawdownProfiles`).
- **Build and data:** only a marker for the 2026 low so far. Data is the CoinMetrics cache.
- **Evidence and caveats:** drawdowns were -85%, -84% and -77%, and -66% so far. That is deeper than the "milder" view, but still the shallowest bear.
- **Rec: BUILD (done) · Effort S · Confidence High.** Sources: [Bitbo Drawdown From High](https://bitbo.io/price-drawdown-from-all-time-high/), [Bitbo Bear Markets](https://bitbo.io/bear-markets/), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt).

**F12. Time from cycle top or bottom.** Type: Descriptive.
- **Cowen's use:** past bears lasted 53-59 weeks, and prior lows came 364 and 377 days after the top ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** implicit in Bitbo's cycle charts; no dedicated cycle clock.
- **Ours today:** implicit in the drawdown and ROI profiles.
- **Build and data:** counters plus a percentile against history, from the CoinMetrics cache.
- **Evidence and caveats:**
  - On close data, top-to-low spans were 406, 364 and 366 days, and 425 to this cycle's low so far.
  - Cowen's 377 is about 11 days longer than our 366, which suggests his dates are intraday-based.
- **Rec: BUILD (cycle clock) · Effort S · Confidence High.** Sources: [Bitbo Market Cycles](https://bitbo.io/market-cycles/), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt).

**F13. Time-based vs price-based capitulation.** Type: Interpretive.
- **Cowen's use:** his base case was a time-based end about a year after the top. Price-based means a sharp high-volume crash. In December 2026 he said BTC was "in capitulation mode" ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** none.
- **Ours today:** none.
- **Build and data:** an annotation layer with causal rules. Data is the CoinMetrics cache, plus exchange volume.
  - Price-based: a fall of at least 30% within 14 days to a new cycle low.
  - Time-based: at least 330 days since the top, with 90-day realized volatility in its lowest quintile.
- **Evidence and caveats:** the classification is post hoc, the thresholds are arbitrary and n is 4. Do not backtest it.
- **Rec: BUILD (annotations only) · Effort M · Confidence Low.** Sources: [Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json).

**F14. Bear-market stages.** Type: Interpretive.
- **Cowen's use:** three stages: disbelief, then half the market accepting the bear, then everyone bearish, which is when to turn bullish. He put BTC in stage 3 from June 2026 ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** none.
- **Ours today:** only 365 days of the Alternative.me Fear & Greed index (`.cache/alternative_fng_365.json`), too short for cycle comparisons.
- **Build and data:** labels inside the F12 cycle clock, based on drawdown depth, time since the top and sentiment.
- **Evidence and caveats:** none computed; the stages are sentiment judgments.
- **Rec: SKIP (label it inside F12) · Effort S · Confidence Medium.** Sources: [Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json).

**F15. Relief rallies and bull traps.** Type: Descriptive table.
- **Cowen's use:** rallies fail at the 50-week SMA, the Bear Market Resistance Band or the 200-day SMA. Summer rallies were about +40% in 2018, 2022 and 2026 ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** none dedicated.
- **Ours today:** none.
- **Build and data:** a table of every rally of 20% or more off a running low during bears: size, duration, the moving average it failed at and the decline that followed. Data is the CoinMetrics cache.
- **Evidence and caveats:** rallies of 25% that later failed happened 12 times in four bears. Whether a rally "failed" is only known in hindsight.
- **Rec: BUILD (rally table) · Effort M · Confidence Medium.** Sources: [L2](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/strategy_checks_output.txt).

**F16. Lengthening cycles and diminishing returns.** Type: Descriptive.
- **Cowen's use:** each cycle's gains are smaller. Lows have come about a month earlier each time (Jan 2015, Dec 2018, Nov 2022), which pointed to about October 2026 ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** Bitbo Cycle Low Multiple, ROI From Peaks and Compare Bull Markets.
- **Ours today:** partly, through ROI after bottom.
- **Build and data:** a cycle statistics table, plus a fit of the log multiple against cycle number. Data is the CoinMetrics cache.
- **Evidence and caveats:**
  - Multiples shrank from 539x to 112x, 21x and 7.9x.
  - Low-to-low spans grew from 1,431 and 1,425 days to 1,487 so far.
  - The 5 Dec 2026 low so far broke the "a month earlier" drift.
  - 2025 was the first negative post-halving year (-6%).
  - With four points, extrapolation is a guess.
- **Rec: BUILD · Effort S · Confidence High (as a description; Low as a forecast).** Sources: [Bitbo index](https://charts.bitbo.io/), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt).

**F17. Historical analogs and fractals (2014, 2018, 2019, 2022).** Type: Descriptive.
- **Cowen's use:** 2018 is his closest structural match for 2026, and 2019 his analog for the apathetic top. He warns that no single fractal is reliable, since 2018, 2019 and 2022 all look alike off their lows ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** Bitbo Cycle Repeat, Advanced Cycle Repeat and Cycle Repeat Scenarios, all free.
- **Ours today:** overlays aligned at tops, bottoms, halvings and calendar years (F3, F9-F11).
- **Build and data:** a panel showing every candidate analog with a trailing similarity score and the spread of their forward paths, not just the best match. Data is the CoinMetrics cache.
- **Evidence and caveats:** choosing the best-fitting analog after the fact is selection bias, and the alignment choice changes the conclusion.
- **Rec: BUILD (multi-analog panel) · Effort M · Confidence Medium.** Sources: [Bitbo Cycle Repeat](https://bitbo.io/cycle-repeat/), [Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json).

**F18. BTC after the first Fed rate hike.** Type: Event study.
- **Cowen's use:** after first hikes BTC fell about 32% on average, in a drop, bounce, drop pattern. He also lined up September hikes in midterm years, and said the path after the September 2026 hike matched ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** no tool. Motley Fool reported that after the 16 Dec 2015 hike BTC fell about 16% over the next month, then was up 63% at six months and 73% at a year.
- **Ours today:** none.
- **Build and data:** an event-study chart from the CoinMetrics cache, using FRED's daily target-rate series DFEDTARU for exact decision dates (not fetched this session).
- **Evidence and caveats:**
  - The two completed first-hike episodes diverged: +71% versus -39% a year later.
  - Our measures for them are: largest drawdown within a year -19% and -62% (mean -40%); +90 days -9% and -46% (mean -28%); +30 days -19% and -1%.
  - None of these reproduces "about 32%" (see Gaps). Both episodes are also confounded with cycle phase.
- **Rec: BUILD · Effort S · Confidence Medium.** Sources: [Motley Fool](https://www.fool.com/investing/2026/10/14/the-fed-hiked-rates-for-the-first-time-since-july/), [FRED DFEDTARU](https://fred.stlouisfed.org/series/DFEDTARU), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt).

**S1. Dollar-cost averaging.** Type: Tradable benchmark.
- **Cowen's use:** his default way to buy. He ignores the first half of the midterm year and buys through the second; he started buying below about $60K in July 2026 ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now (free):**
  - Bitbo DCA Calculator.
  - dcaBTC: the site is live, but its page is rendered by script, so its features were not verifiable.
  - Coinlore, which compares DCA with a lump sum of the same total.
  - Bitsgap, which needs no sign-up.
  - Spark, using CoinGecko data.
  - Newhedge, which compares with gold and the S&P 500 and upsells a Pro plan.
  - LookIntoBitcoin's DCA tool.
  - The open-source Pine script "DCA Simulator [QuantAlgo]".
- **Ours today:** the fixed arm of `runDcaSimulation`.
- **Build and data:** keep it as the benchmark arm and add a fee parameter. Swan is reported at 0.99% per recurring buy (waived on the first $10K); River is reported to have dropped recurring fees in 2025, but sources conflict. Data is the CoinMetrics cache.
- **Evidence and caveats:** for equities, a lump sum beat 3-month cost averaging about two-thirds of the time from 1976 to 2022, but cost averaging did better in the worst markets.
- **Rec: USE FREE SOURCE (calculators; our fixed arm stays as the benchmark) · Effort S · Confidence High.** Sources: [Bitbo DCA](https://bitbo.io/dca/), [dcaBTC](https://dcabtc.com/), [Coinlore](https://coinlore.com/crypto-dca-calculator), [Bitsgap](https://bitsgap.com/tools/dca-calculator), [Spark](https://www.spark.money/tools/dca-calculator), [Newhedge](https://newhedge.io/bitcoin/dollar-cost-averaging-calculator), [LookIntoBitcoin](https://www.lookintobitcoin.com/charts/), [QuantAlgo DCA Simulator](https://www.tradingview.com/script/U2geA4LU-DCA-Simulator-QuantAlgo/), [Spark River vs Swan](https://www.spark.money/tools/river-vs-swan-bitcoin-dca-comparison), [Vanguard 2023](https://corporate.vanguard.com/content/dam/corp/research/pdf/cost_averaging_invest_now_or_temporarily_hold_your_cash.pdf), [Vanguard 2012](https://corporate.vanguard.com/content/dam/corp/research/pdf/lump_sum_vs_cost_averaging.pdf).

**S2. Dynamic (risk-based) DCA.** Type: Tradable.
- **Cowen's use:** this cycle he buys only below 0.3 risk: $100 at 0.2-0.3, $200 at 0.1-0.2 and $300 at 0-0.1. Earlier cycles started at 0.5 and then 0.4 ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:**
  - ITC's DCA simulator, on the Standard plan at $49/month or $449/year, uses ITC's proprietary risk. Cowen videos from 2023-24 said it was free with an email; the current page lists it under Standard.
  - panpanXBT's live backtest of dynamic DCA with a risk metric uses private indicators.
  - Hypertrial is an MIT-licensed Python package with `backtest_dynamic_dca`, sats-per-dollar scoring, analysis across cycles, and a rule that every strategy keeps the same total investment.
  - The open-source Pine script "Smart DCA Strategy (Public)" runs an A/B test against standard DCA.
- **Ours today:** the risk-weighted arm of `runDcaSimulation` (lines 857-954).
- **Build and data:** rebuild the comparison on equal budgets, from the CoinMetrics cache plus FRED DTB3:
  - a cash account earning the T-bill rate;
  - terminal wealth, money-weighted IRR and maximum drawdown;
  - fees, rolling start and end dates, and a sensitivity grid over thresholds;
  - thresholds chosen walk-forward, one cycle at a time.
- **Evidence and caveats:**
  - On equal budgets, the dashboard rule ended at 0.95-1.04x of plain DCA.
  - The buy-only-below-0.3 ladder ended at 0.65-1.12x, below plain DCA in 21 of 24 combinations.
  - The ladder's shortfall is not just idle cash. Variants that deploy all cash (the % ladder and all-in below 0.3) also mostly trailed, at 0.66-1.06x, beating plain DCA only for the 2018 start.
  - The mechanism: readings below 0.3 cluster in bear years (52-81% of days in 2014, 2015, 2018, 2022 and 2026). They are nearly absent in the years after a low: 0% in 2016, 2017, 2021 and 2024, and 11-12% in 2020 and 2023 ([L3](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/dca_variants_output.txt)). So the rule skips early-bull buying at prices the next bear mostly never revisited.
  - The ROI-on-invested metric hides all of this: every dynamic arm "wins" on it.
  - Caveats: our proxy is not ITC's metric. Cowen's thresholds moved from 0.5 to 0.4 to 0.3, which is hindsight. The yield on cash is 0%.
- **Rec: BUILD (fix the simulator; ITC Standard at $449/year is only an optional reference purchase, to calibrate against Cowen's numbers, since the dashboard must use public data) · Effort M · Confidence High.** Sources: [ITC](https://intothecryptoverse.com/), [2023 transcript](https://rosetta.to/u/intothecryptoverse/bitcoin-dca-simulation-2023-08-04), [panpanXBT](https://www.tradingview.com/chart/BTCUSD/aLQ6HJx4-How-to-Dynamic-DCA-with-Risk-Metric-Live-Backtest), [Hypertrial](https://pypi.org/project/hypertrial/), [Smart DCA](https://de.tradingview.com/script/XwU6FTCV-Smart-DCA-Strategy-Public), [indicators.ts](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt), [L3](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/dca_variants_output.txt).

**S3. Bear-market accumulation in the second half of the midterm year.** Type: Tradable calendar rule.
- **Cowen's use:** put most of the money in near the end of the midterm year and early in the pre-halving year ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** none.
- **Ours today:** none.
- **Build and data:** an event-window backtest comparing midterm-H2 DCA, continuous DCA and pre-halving DCA, reported cycle by cycle. Data is the CoinMetrics cache.
- **Evidence and caveats:**
  - Midterm-H2 buyers were up 1-118% a year later and 126-413% two years later. Midterm-H1 buyers did worse.
  - Pre-halving windows did as well or better, so the edge is "buy within roughly 18 months around the low", not midterm H2 specifically.
  - At the final low, H2 buyers were 19-59% under water: average cost $425 against a $176 low, $5,620 against $3,185, $19,407 against $15,758. The 2026 H2 buyers are 36% under water now.
  - n is 3, and the window was chosen from those same cycles.
- **Rec: BUILD · Effort S · Confidence Medium.** Sources: [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt), [L2](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/strategy_checks_output.txt).

**S4. Risk-based profit taking and scaling out.** Type: Tradable.
- **Cowen's use:** buy below 0.3, hold between 0.3 and 0.6, scale out above 0.6. His older scheme sold 1/15 at 0.5-0.6, rising to 5/15 at 0.9-1.0 ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** ITC, paid and proprietary. LookIntoBitcoin Pro ($99/month, billed annually) offers strategy alerts and trade logs, but not this rule.
- **Ours today:** staged exits in `runDcaSimulation` trim 2% a week above the start threshold and 5% above 0.85 (lines 918-924).
- **Build and data:** the exit ladder, with a re-entry rule, taxes, fees and threshold sensitivity. Data is the CoinMetrics cache.
- **Evidence and caveats:**
  - Our open risk read only 0.564 at the 2021 top and 0.478 at the 2025 top, and peaked at 0.910 (Feb 2021) and 0.709 (Mar 2024).
  - A fixed "above 0.6" rule would have sold early in those cycles and never at the actual tops.
  - Expanding min/max normalization combined with diminishing returns compresses the scale over time.
- **Rec: BUILD · Effort M · Confidence Medium.** Sources: [LookIntoBitcoin subscribe](https://www.lookintobitcoin.com/subscribe), [indicators.ts](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts), [L2](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/strategy_checks_output.txt).

**S5. Cycle-timed selling in Q4 of the post-halving year.** Type: Tradable calendar rule.
- **Cowen's use:** he sold in late 2025 on timing alone, and never sells everything ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** none.
- **Ours today:** none.
- **Build and data:** a backtest with partial-sale variants (for example 1/3 a month through Q4, keeping a core holding), taxes and fees. Data is the CoinMetrics cache.
- **Evidence and caveats:**
  - Selling on 1 October gave 0.30x, 0.78x, 2.48x and 1.74x the BTC; the 2013 and 2017 tops came in December.
  - Selling weekly across Q4 gave 1.17x, 1.67x, 2.83x and 1.47x, more BTC in all four cycles.
  - n is 4, and the window was inferred from those cycles. 2025 was the first true out-of-sample test, and it worked.
- **Rec: BUILD · Effort S · Confidence Medium.** Sources: [L2](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/strategy_checks_output.txt).

**S6. Rotate altcoins into BTC.** Type: Portfolio rule.
- **Cowen's use:** altcoins bleed against BTC, so fade alt-season calls ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** TradingView ETHBTC and dominance charts. Blockchaincenter's Altcoin Season Index was not verified this session.
- **Ours today:** Binance ETHBTC daily data is cached (`.cache/binance_ethbtc_1d_v1.json`).
- **Build and data:** a descriptive ETH/BTC and dominance view from the Binance ETHBTC cache. Skip a backtest of an alt basket: it would need a universe that includes dead coins (effort L).
- **Evidence and caveats:** none computed. Today's top-N list leaves out dead and delisted coins, which flatters altcoins.
- **Rec: BUILD (ETH/BTC and dominance view only) · Effort S · Confidence Medium.** Sources: [Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json).

**S7. Holding cash (dry powder).** Type: Tradable component.
- **Cowen's use:** build cash at the end of the post-halving year and deploy it in the second half of the midterm year ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** an open-source TradingView script compares a DCA position with holding cash.
- **Ours today:** none; idle cash is not modelled.
- **Build and data:** a cash account inside the simulator, earning the 3-month T-bill rate (FRED DTB3).
- **Evidence and caveats:** the Cowen $ ladder held 51-70% of the budget in cash at the end dates, so the yield on cash changes the verdict.
- **Rec: BUILD (inside the simulator) · Effort S · Confidence High.** Sources: [TradingView DCA vs cash](https://in.tradingview.com/script/boyLzzB8-DCA-Position-vs-Cash-Holding), [L3](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/dca_variants_output.txt).

**S8. Buy after a confirmed low.** Type: Tradable.
- **Cowen's use:** buying 20-30% above the low is fine, as at $5K in 2019 or $20-23K in 2023 ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** none.
- **Ours today:** none.
- **Build and data:** the rule plus filters (time since the top, reclaiming the 50-week SMA, a higher low), comparing entry prices with DCA. Data is the CoinMetrics cache.
- **Evidence and caveats:**
  - A plain "+25% off the running low" gave 3 true signals and 12 false ones.
  - Requiring at least 300 days since the top leaves about 3 true and 2 false (Nov 2014, Aug 2026). That is my approximation from the same output.
  - Summer relief rallies of about 40% trip naive confirmation rules.
- **Rec: BUILD · Effort M · Confidence Medium.** Sources: [L2](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/strategy_checks_output.txt).

**S9. Avoid trading counter-trend rallies.** Type: Tradable filter.
- **Cowen's use:** he calls trading bear-market rallies "a fool's errand" ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** none.
- **Ours today:** an MA backtester with next-day execution and 10 bp fees (lines 714-850).
- **Build and data:** run a 50-week (350-day) SMA trend filter against buy-the-rally variants. Data is the CoinMetrics cache.
- **Evidence and caveats:** none computed. MA-period choice overfits easily, so run a grid and report the median.
- **Rec: BUILD (reuse the MA backtester) · Effort S · Confidence Medium.** Sources: [indicators.ts](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts).

**S10. Diversify beyond crypto.** Type: Portfolio rule.
- **Cowen's use:** he holds metals, stocks and index funds alongside crypto; most of his 2025 gains came from metals ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Online now:** Bitbo BTC vs Gold Returns, Stocks vs BTC and Returns Comparison. Newhedge compares DCA with gold and the S&P 500.
- **Ours today:** weekly S&P 500, gold, silver, Nasdaq and DXY cached from Yahoo (`Transcript/cowen_catalog/sources/yahoo`).
- **Build and data:** a fixed-weight portfolio with calendar or threshold rebalancing, in `bt` or pandas, from the Yahoo and CoinMetrics caches.
- **Evidence and caveats:** none computed. Rebalancing results depend on the period and frequency, so test several.
- **Rec: BUILD · Effort M · Confidence Medium.** Sources: [Bitbo BTC vs Gold](https://bitbo.io/btc-vs-gold-returns/), [Newhedge](https://newhedge.io/bitcoin/dollar-cost-averaging-calculator), [bt CapitalFlow](https://github.com/pmorissette/bt/blob/master/bt/algos.py).

### Gaps
- The 2026 cycle low is not confirmed as of 16 Dec 2026, so the 2026 timing figures and the S3 and S5 outcomes are provisional.
- Cowen's "about 32%" average drop after first hikes could not be reproduced. Two first hikes give -19% and -62% as largest drawdowns within a year, and -28% as the mean at 90 days. He may have also averaged September hikes in midterm years, as the catalog says he lined those up, or used intraday lows or another window. His exact method is unknown.
- The DCA tests used only our open price-risk, not our composite risk or ITC's metric. Cash earned 0% and fees were zero.
- The exact 2026 hike date was not verified: 16 Sep was assumed from the monthly fed funds step.
- Blockchaincenter's cycle and altcoin-season pages were not found or verified.

## Which free sites and tools already show these?

### Takeaway
- **Free coverage:**
  - Bitbo's free chart library is the broadest match: cycle repeat, halving, cycle-low multiple, drawdown, bear markets, monthly, quarterly and daily returns, and a DCA calculator.
  - CoinGlass and TradingView Seasonals cover calendar returns.
  - LookIntoBitcoin (bitcoinmagazinepro.com now redirects there) is mainly valuation charts plus a DCA tool.
- **Paid:** Cowen's own DCA simulator and risk metric sit behind ITC Standard at $49/month or $449/year.
- **Not covered anywhere I found:** the midterm or presidential playbook, the Fed-hike event study, relief-rally tables, and equal-budget dynamic-DCA backtests.

### Cited Findings
- **Bitbo** (free; the index marks no chart as paid). The relevant charts are listed at [charts.bitbo.io](https://charts.bitbo.io/):
  - Halving: Halving Spiral, Halving Progress, With/Without Halving, Price After Halving, 500-Day Halving Window, Reward Era Compare.
  - Cycles: Cycle Repeat, Advanced Cycle Repeat, Cycle Repeat Scenarios, Cycle Low Multiple, Cycle Extreme Indicators, Market Cycles, MA 200W vs Cycles, Compare Bull Markets.
  - Returns: ROI From Peaks, Yearly ROI, CAGR Scenarios, Monthly Price & Returns, Quarterly Returns, Daily Price Performance, Avg Daily Returns, Profitable Days, YoY Price Change, Yearly Candles.
  - Drawdowns: Drawdown From High, Bear Markets.
  - DCA: DCA Calculator and Backtest Calculator.
  - Comparisons: Returns Comparison, BTC vs Gold or Silver Returns, Stocks vs BTC.
  - The listed Backtest Calculator URL returned HTTP 404 on 17 Dec 2026 ([bitbo.io/backtest](https://bitbo.io/backtest/)).
- **Bitcoin Magazine Pro / LookIntoBitcoin:**
  - `bitcoinmagazinepro.com/charts/` returned a 301 redirect to `lookintobitcoin.com/charts/` on 17 Dec 2026. The site is branded "Look Into Bitcoin" and does not mention a rebrand ([LIB charts](https://www.lookintobitcoin.com/charts/)).
  - The chart index shows a Market Cycle Charts category and a Dollar Cost Averaging tool under BTC Portfolio Tools. No halving, cycle-repeat or seasonality chart names were visible in the fetched index.
  - Plans ([LIB subscribe](https://www.lookintobitcoin.com/subscribe)):
    - Free, $0: limited chart view.
    - Advanced: $29/month billed annually or $35 monthly; 40 alerts, 10 private TradingView indicators, 3 strategies.
    - Pro: $99/month, annual billing only; 100 alerts, all strategies, CSV downloads and an API.
- **Into the Cryptoverse** ([ITC](https://intothecryptoverse.com/)):
  - Standard is $49/month (regular price $59), $249 for 6 months or $449/year. It includes "Log regression, DCA simulator and crypto heatmap" and "All risk indicators and historical charts".
  - Pro is $109/month, $599 for 6 months or $1,099/year; lifetime access is $12,999.
  - The page also mentions a "Lite plan" (weekly newsletter, 5 charts, 1 tool) and a Direct Access tier, neither with a price.
  - The homepage risk chart is labelled "a simplified stand-in, not the proprietary ITC risk metric".
  - Earlier Cowen videos (2023-24) said the DCA simulation tool was on a free tier that only needed an email ([transcript](https://rosetta.to/u/intothecryptoverse/bitcoin-dca-simulation-2023-08-04), [transcript](https://rosetta.to/u/intothecryptoverse/bitcoin-dca-simulation)). That conflicts with the current page.
- **CoinGlass** has a returns heatmap at [coinglass.com/today](https://www.coinglass.com/today) with daily, weekly, monthly and quarterly grids; each cell is the change from the previous period's last close. Crypto media cite its tables ([CryptoSlate](https://cryptoslate.com/?p=442446)).
- **TradingView:**
  - The built-in Seasonals tab on a symbol page shows the last 3 years in preview, and the full history with a year slider, an average line and a table view on its standalone page ([help](https://www.tradingview.com/support/solutions/43000745201-seasonals/), [launch blog](https://www.tradingview.com/blog/en/tradingview-seasonality-charts-49444)). A separate built-in Seasonality indicator also exists ([help](https://www.tradingview.com/support/solutions/43000723025-seasonality/)).
  - Open-source community scripts: BTC monthly seasonality with win rates ([script](https://www.tradingview.com/script/o2toJ6Ez-Bitcoin-Monthly-Seasonality-Alpha-Extract)), LuxAlgo's seasonality chart ([script](https://in.tradingview.com/script/M3V8NCvv-Seasonality-Chart-LuxAlgo)), DCA Simulator [QuantAlgo] ([script](https://www.tradingview.com/script/U2geA4LU-DCA-Simulator-QuantAlgo/)), Smart DCA Strategy (Public) ([script](https://de.tradingview.com/script/XwU6FTCV-Smart-DCA-Strategy-Public)) and DCA Position vs Cash Holding ([script](https://in.tradingview.com/script/boyLzzB8-DCA-Position-vs-Cash-Holding)).
- **DCA calculators:**
  - dcaBTC is live (page title "Dollar Cost Averaging Bitcoin - dcaBTC"), but its content is rendered by script, so its features could not be read ([dcabtc.com](https://dcabtc.com/)).
  - Other free calculators: Coinlore, compared with a lump sum of the same total ([Coinlore](https://coinlore.com/crypto-dca-calculator)); Bitsgap ([Bitsgap](https://bitsgap.com/tools/dca-calculator)); Spark, using CoinGecko data and warning about fees and spread ([Spark](https://www.spark.money/tools/dca-calculator)).
  - Bitcoin Well describes its calculator as an educational simulation built on a simplified four-year cycle model ([Bitcoin Well](https://bitcoinwell.com/tools/bitcoin-dca-calculator)).
  - Newhedge compares DCA with gold and the S&P 500 and advertises Pro with a first week for $1 ([Newhedge](https://newhedge.io/bitcoin/dollar-cost-averaging-calculator)).
- **Swan and River:** I found no calculator published by Swan or River themselves. A third-party comparison gives their recurring-buy fees: Swan 0.99% plus spread (waived on the first $10K), River no recurring fees since 2025. The pages disagree on River's fees ([Spark: River vs Swan](https://www.spark.money/tools/river-vs-swan-bitcoin-dca-comparison), [Spark: DCA platforms](https://www.spark.money/tools/dca-platform-comparison)).
- **CoinCodex** has a halving-dates article that puts the next halving around Q2 2028 and says tops typically came 6-12 months after a halving ([CoinCodex](https://coincodex.com/article/22929/bitcoin-halving-)).
- **Glassnode Studio** has a public workbench on BTC quarterly, monthly and weekly price performance ([Glassnode](https://studio.glassnode.com/workbench/btc-quarterly-monthly-weekly-price-performance)).

### Inferences
- **Coverage map:**

| Need | Covered by |
|---|---|
| Cycle alignment (F1, F9, F10, F16, F17) | Bitbo, well covered |
| Drawdowns and bear durations (F11, F12) | Bitbo |
| Calendar returns (F4, F6, F7 unconditional, F8) | CoinGlass, Bitbo, TradingView Seasonals |
| Plain DCA (S1) | Many free calculators |
| Phase-conditional views: midterm playbook, Q4 by phase, presidential cycle (F2, F3, F5, F7) | None |
| Fed-hike event study (F18) | None |
| Rally tables and capitulation annotations (F13-F15) | None |
| Fair dynamic-DCA and exit backtests (S2-S5, S8) | None |
| Portfolio and rotation backtests (S6, S10) | None |

- The uncovered areas are exactly where our own data and code add value.
- **Buying:** the only purchase that buys something we cannot rebuild is ITC Standard ($449/year), for Cowen's own risk metric and DCA simulator. Under the project constraint it could only serve as a reference for calibrating our open proxy, not as a dashboard input. LookIntoBitcoin's paid tiers are valuation and strategy products that do not map to these cycle items.
- **CoinCodex's timing claim** (6-12 months) disagrees with our close data (12-18 months), so third-party cycle summaries should be checked against our own series before we quote them.

### Gaps
- Whether TradingView Seasonals needs a paid plan is not stated in the help article.
- ITC's Lite plan price, and whether the DCA simulator is still free in any form, are unknown.
- Newhedge Pro's price was not verified.
- LookIntoBitcoin chart pages for halving and cycle repeat were not visible on the fetched index, which may be rendered by script.
- No Blockchaincenter cycle chart was found.
- dcaBTC's features could not be read.

## What open-source backtesting frameworks fit, and are there published backtests?

### Takeaway
- **Frameworks:** our strategies involve one asset, weekly cash flows, calendar rules and about 6,000 daily bars.
  - A plain pandas or TypeScript loop is the simplest and most transparent fit.
  - Among libraries, `bt` (CapitalFlow) and backtrader (`add_cash` plus fund mode) model periodic contributions natively, without distorting returns.
  - backtesting.py has no documented deposit support. The open-source vectorbt docs do not show deposits, though VectorBT PRO advertises them.
- **Published backtests:** DCA versus dynamic DCA appears only in community tools (Hypertrial, TradingView scripts, ITC's own simulator). I found no peer-reviewed BTC study of dynamic DCA, halving timing or midterm-year timing.

### Cited Findings
- **backtrader:** `self.broker.add_cash(1000.0)` inside `next()` is the canonical way to add cash, and `cerebro.broker.set_fundmode(True)` tracks fund-share value so deposits do not distort performance. The example adds 1,000 on the 15th of each month with a timer ([backtrader blog](https://backtrader.com/blog/posts/2017-06-19-fund-tracking/fund-tracking/)).
- **bt:** `bt.algos.CapitalFlow(amount)` is documented as "Used to model capital flows... a pension fund might have inflows every month... External flows are excluded from investment returns". `StrategyBase.adjust(amount, update=True, flow=True, fee=0.0)` excludes flows from the strategy's performance index. I read this in the source on master on 17 Dec 2026 ([bt algos.py](https://github.com/pmorissette/bt/blob/master/bt/algos.py), [bt core.py](https://github.com/pmorissette/bt/blob/master/bt/core.py)).
- **vectorbt:** the VectorBT PRO (paid) features page says its portfolio accounting tracks deposits ([vectorbt.pro](https://vectorbt.pro/features/portfolio/)). The community README covers `init_cash` and order-based simulation ([README](https://raw.githubusercontent.com/polakowo/vectorbt/master/README.md)).
- **backtesting.py:** a GitHub discussion asks whether recurring investments can be backtested and points to a community DCA tutorial as a workaround ([discussion #653](https://github.com/kernc/backtesting.py/discussions/653)).
- **QuantConnect:** the forum suggests Schedule-based deposit handling ([QC forum](https://www.quantconnect.com/forum/discussion/12258/accounting-for-deposits-amp-withdrawals-in-backtests-and-live-trading/)).
- **Hypertrial (PyPI):** a Bitcoin DCA backtesting package with `backtest_dynamic_dca`, a CLI `dynamic_dca` strategy, bundled BTC data, custom strategy registration and sats-per-dollar scoring with analysis across cycles. It is MIT-licensed, and it defines dynamic DCA as "varying the purchase amounts strategically while maintaining the same total investment" ([PyPI](https://pypi.org/project/hypertrial/)).
- **Pine and TradingView:**
  - "Smart DCA Strategy (Public)" buys on moving-average triggers with an A/B backtest against standard DCA ([script](https://de.tradingview.com/script/XwU6FTCV-Smart-DCA-Strategy-Public)).
  - panpanXBT publishes a live dynamic-DCA backtest with private risk indicators ([idea](https://www.tradingview.com/chart/BTCUSD/aLQ6HJx4-How-to-Dynamic-DCA-with-Risk-Metric-Live-Backtest)).
- **Lump sum vs DCA (Vanguard, equities):** a lump sum beat 3-month cost averaging about two-thirds of the time from 1976 to 2022, with a bigger edge at higher equity allocations. Cost averaging held more wealth after a year in the worst markets ([Vanguard 2023](https://corporate.vanguard.com/content/dam/corp/research/pdf/cost_averaging_invest_now_or_temporarily_hold_your_cash.pdf)). The 2012 study found the same with rolling 10-year periods ([Vanguard 2012](https://corporate.vanguard.com/content/dam/corp/research/pdf/lump_sum_vs_cost_averaging.pdf)).
- **Overfitting checks:** the probability-of-backtest-overfitting method (CSCV) has an R implementation, `pbo` ([CRAN](https://cran.r-project.org/web/packages/pbo/vignettes/pbo.html)).

### Inferences
- **Dashboard engine:** keep our TypeScript simulator for the live dashboard, but rebuild its accounting first (see the build section).
- **Offline research harness:**
  - Use pandas plus `bt`. `CapitalFlow` handles weekly deposits, and portfolio rebalancing covers S10.
  - Use vectorbt (community edition) only for fast threshold grids on signal rules (S4, S8, S9), where cash flows are not needed.
  - Avoid backtesting.py for DCA.
- **Pine:** strategies run on a fixed initial capital, so DCA scripts there have to emulate deposits. Use them only as visual cross-checks.
- **Hypertrial's** "same total investment" framing is the fairness rule our simulator lacks. Our equal-budget check (L3) applies it and changes the verdict.

### Gaps
- Whether open-source vectorbt has a deposit parameter is unverified.
- Hypertrial's GitHub repository and maintenance status are unverified: the PyPI page did not render when fetched.
- I found no peer-reviewed or independent replication of Cowen's specific risk ladder, or of a dynamic-DCA edge, for BTC.

## What does research say about the statistical significance of the four-year cycle, seasonality and midterm-year effects?

### Takeaway
- **Calendar anomalies:** peer-reviewed work finds that BTC weekday and month effects appear in some samples but are not persistent or robust.
- **Four-year cycle:** there is no peer-reviewed test establishing it.
- **Halving:** whether halvings cause price moves is unsettled. One student synthetic-control study finds an effect for 2024, and a theory paper predicts the opposite sign.
- **Our permutation tests agree:**
  - no month-of-year effect;
  - an unstable weekday effect;
  - a large, consistent four-year phase effect (midterm years -56%, -74% and -64%, and 2026 -50% out of sample; p≈0.02-0.05).
- **Limits of the phase effect:** it rests on 3-4 cycles, the grouping was chosen after the fact, and it is identical to the presidential cycle, so p-values overstate the evidence.

### Cited Findings
- **Baur, Cahill, Godfrey and Liu (2019), Finance Research Letters 31:78-92:** over 15 million observations from seven exchanges show time-specific anomalies in BTC returns and volume, but no effects that persist over time ([IDEAS/RePEc](https://ideas.repec.org/a/eee/finlet/v31y2019icp78-92.html)).
- **Kinateder and Papavassiliou (Finance Research Letters 38, 2021):** a GARCH dummy model on 2013-2019 data finds lower weekend risk, higher early-week volatility, a reverse January effect and lower risk in September ([IDEAS/RePEc](https://ideas.repec.org/a/eee/finlet/v38y2021ics1544612319311316.html)).
- **Caporale and Plastun (2019, Finance Research Letters 31)** are summarized in later work as reporting a "reverse Monday" effect for BTC. I did not read this directly ([Brunel repository copy](https://bura.brunel.ac.uk/bitstream/2438/17208/3/FullText.pdf)).
- **Mueller (2024), "Revisiting seasonality in cryptocurrencies", Finance Research Letters 64, 105429:** the working-paper abstract concludes the evidence on crypto seasonality is not robust, and that the Bitcoin Monday effect does not persist after 2015. Lower weekend trading activity is robust across 500 coins ([journal record](https://ideas.repec.org/a/eee/finlet/v64y2024ics1544612324004598.html), [working paper](https://ideas.repec.org/p/dar/wpaper/159040.html)).
- **A 2020 Applied Finance Letters study** reports May and November effects at only the 10% level ([AUT](https://ojs.aut.ac.nz/applied-finance-letters/article/download/266/85)). A 2024 master's thesis found the evidence insufficient to claim calendar anomalies in BTC returns ([LUT](https://lutpub.lut.fi/bitstream/10024/166377/1/Gradu_Seppala_Ville.pdf)).
- **Sullivan, Timmermann and White (2001), Journal of Econometrics 105(1):249-286:** individual calendar rules have "extremely significant" nominal p-values. Judged against the full universe of rules searched (about 9,500), calendar effects "no longer remain significant" ([RePEc](https://econpapers.repec.org/RePEc:eee:econom:v:105:y:2001:i:1:p:249-286), [working paper](https://www.fmg.ac.uk/sites/default/files/2020-11/dp304.pdf)).
- **Bailey, Borwein, López de Prado and Zhu, "The Probability of Backtest Overfitting"** (Journal of Computational Finance 20(4), doi 10.21314/jcf.2016.322): standard hold-out tests are unreliable for backtests, and they propose CSCV to estimate the probability of overfitting ([SSRN](https://papers.ssrn.com/abstract=2326253), [open copy](https://escholarship.org/content/qt4w1110bb/qt4w1110bb.pdf)).
- **Halving effect:**
  - Virtonen (2025, arXiv 2511.05512, a student paper, not peer-reviewed) uses synthetic control. He finds a positive effect three months after the 2024 halving, but "fails to obtain a statistically significant and robust causal estimate" for 2020 ([arXiv](https://arxiv.org/abs/2511.05512v1)). The author's blog puts the 2024 effect at +24.55% ([Zerion](https://zerion.io/blog/bitcoin-halving-did-it-pump-the-price-this-study-says-yes/)).
  - A game-theoretic paper models a halving as a negative shock to miner revenue that lowers the equilibrium price. It attributes "halving rallies" to speculative, narrative-driven demand ([arXiv 2508.06071](https://arxiv.org/pdf/2508.06071)).
- **The four-year cycle, non-academic analyses:**
  - A Substack fit finds a cycle of about 3.5 years explains price better than 4 years (R² 0.33 vs 0.23), and calls it a crude fit ([Perrenod](https://stephenperrenod.substack.com/p/disproving-4-year-cycle-dominance)).
  - Educational and market commentary notes that only 3-4 completed cycles exist, and that the sample grows by one every four years ([XDRIP Academy](https://xdripacademy.com/learn/S206-03), [SentimenTrader](https://sentimentrader.com/blog/bitcoin-and-the-four-year-cycle)).
  - A Benzinga piece argues the cycle "was never real" ([Benzinga](https://www.benzinga.com/crypto/cryptocurrency/25/11/49113611/bitcoins-four-year-cycle-isnt-broken-it-was-never-real-and-the-data-finally-proves-it)).
- **Midterm years in industry research:** Binance Research (via Cointelegraph) gives BTC declines of 56% (2014), 73% (2018) and 64% (2022) ([Cointelegraph](https://cointelegraph.com/news/us-midterm-elections-crypto-stock-recovery-binance)).
- **Our tests** ([L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt)):
  - month of year p=0.71;
  - worst month p=0.49 after accounting for the search;
  - weekday p=0.48 overall, but p=0.004 for 2019-26 with a pattern that changed;
  - day of month p=0.35;
  - four-year phase p=0.045 (n=15), and p=0.024 with 2026 added.

### Inferences
- **Monthly, weekday and intra-month patterns:** these are almost certainly data mining in the Sullivan, Timmermann and White sense. Present them as descriptive with n and p-values attached, and never as signals.
- **The four-year phase effect** is the only calendar effect with a large, consistent sign: all four midterm years were deeply negative, and Q4 was negative in all four midterm years. Even so, three things limit it:
  - With about 4 cycles, a permutation p of 0.02-0.05 is the best case. The phase hypothesis was built from these same cycles, years are not independent, and the effect cannot be separated from the presidential cycle or from Fed tightening in 2018, 2022 and 2026.
  - The strongest single piece of evidence is 2026: it fell 50%, and it is out of sample for rules Cowen stated in advance ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json), first mention 30 Dec 2025).
  - Treat it as a regime prior for sizing and patience, not a precise timing model.
- **Cowen's 2026 timing:** his point estimates (day 900-924 after the halving, a low 364-377 days after the top, lows about a month earlier each cycle) all missed by roughly 35-60 days in 2026 ([L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt)). Yet the 5 Dec low so far falls inside the late-September to mid-December window he gave in August 2026 ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json)).
- **Halvings:** the claim that halvings cause rallies is weakly supported. The time patterns may be self-fulfilling, as Cowen's own skepticism entry notes ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json), "Cycle Skepticism").
- **Valid analysis designs:**
  - descriptive charts showing every cycle, with n;
  - leave-one-cycle-out checks;
  - label-permutation tests, using block bootstrap for daily data;
  - out-of-sample tags dated from when a rule was first stated;
  - the probability-of-backtest-overfitting check (CSCV) whenever choosing among many threshold variants.

### Gaps
- I found no peer-reviewed statistical test of the BTC four-year cycle, of BTC midterm or presidential-cycle effects, or of BTC behaviour after Fed hikes.
- The Caporale and Plastun finding was taken from secondary summaries.
- Our tests use iid label shuffles. Block-bootstrap versions, which handle volatility clustering, were not run.

## What are the concrete build steps and pitfalls?

### Takeaway
- **Already in place:** we have the data and most of the descriptive engines.
- **Remaining work:**
  1. A cycle-clock and phase layer.
  2. An honest strategy harness: equal budget, a cash yield, fees, IRR, rolling start and end dates, sensitivity tests and walk-forward thresholds.
  3. Labels on every chart showing n and whether hindsight was used.
- **Biggest pitfalls today:**
  - Our DCA simulator's ROI metric always favours selective buying.
  - Fixed risk thresholds on a scale that compresses over time.
  - Cycle anchors that are only known after the fact.

### Cited Findings
- **`runDcaSimulation`** ([indicators.ts](file:///E:/EC/BinanceDashboard/src/lib/indicators.ts), lines 857-954):
  - Weekly rows are chosen by the series index (`idx % 7 === 0`, line 867), not by weekday.
  - A missing risk value defaults to 0.5 (line 898), which buys at the 1.0x multiplier.
  - There is no fee parameter (signature, lines 857-866).
  - Staged-exit proceeds accumulate as cash and are never reinvested (lines 918-924).
  - ROI is computed on each arm's own invested total (lines 944-949), so the two arms are scored on different capital.
- **`runMovingAverageBacktest`** acts on the signal at day i's close on day i+1 (line 804), with a 10 bp default fee (line 720). That is causal.
- **`computeCausalPriceRisk`** uses SMA374 with exponent 0.395 (lines 20-21) and expanding min/max normalization (lines 141-156). The composite risk averages at least two of five clamped parts with fixed scaling constants (lines 458-497). Its MVRV Z-score uses an expanding (Welford) standard deviation (lines 377-390), so the data handling is causal.
- **Effect of these choices:**
  - The ROI metric made every dynamic rule look better, while equal-budget wealth was 0.95-1.04x of plain DCA for the dashboard rule and 0.65-1.12x for buy-only-below-0.3 variants ([L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt), [L3](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/dca_variants_output.txt)).
  - The open risk reached only 0.564 and 0.478 at the 2021 and 2025 tops ([L2](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/strategy_checks_output.txt)).
  - Naive low confirmation gave 12 false signals out of 15 ([L2](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/strategy_checks_output.txt)).
- **Date conventions:** Cowen's "377 days" from top to low compares with 366 days on our daily closes, and the 2022 low by close is 9 Nov 2022 ([Catalog](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/catalog.json), [L1](file:///E:/EC/BinanceDashboard/Transcript/research_notes/Cowen%20indicators%20build%20or%20buy/cycle_strategy_scripts/cycle_stats_output.txt)).
- **Data on hand:**
  - CoinMetrics daily BTC (price, market cap, MVRV, issuance, hash rate, supply, active addresses) from 2010-07-18 to 2026-12-16 (`.cache/coinmetrics_btc_daily_v1.json`).
  - Binance ETHBTC daily (`.cache/binance_ethbtc_1d_v1.json`).
  - 365 days of Fear & Greed.
  - FRED monthly fed funds rate, CPI, M2, 10Y-2Y and 10Y-3M spreads and unemployment (`Transcript/cowen_catalog/sources/fred`).
  - Yahoo S&P 500, Nasdaq, gold, silver and DXY (`Transcript/cowen_catalog/sources/yahoo`).
  - The charts note that BTC comes from the CoinMetrics Community API via the dashboard cache ([build_charts.py](file:///E:/EC/BinanceDashboard/Transcript/cowen_catalog/build_charts.py), line 4).
- **Cost inputs:** Swan's recurring buys are reported at 0.99% (waived on the first $10K), and River's at none since 2025, with sources conflicting ([Spark](https://www.spark.money/tools/river-vs-swan-bitcoin-dca-comparison)). Spark's calculator warns that fees, spread and execution prices change real results ([Spark](https://www.spark.money/tools/dca-calculator)).
- **Contribution accounting** is available in `bt` (CapitalFlow, flows excluded from returns) and backtrader (`add_cash`, fund mode) ([bt](https://github.com/pmorissette/bt/blob/master/bt/algos.py), [backtrader](https://backtrader.com/blog/posts/2017-06-19-fund-tracking/fund-tracking/)).

### Inferences
**Build steps**
1. **Data:** freeze a dated snapshot of the CoinMetrics cache with a UTC daily-close convention. Add FRED DFEDTARU (exact hike dates) and DTB3 (cash yield); neither was fetched in this session.
2. **Cycle layer:**
   - Halving dates come from block height. Label every day with its phase (halving, post-halving, midterm, pre-halving) and its presidential-term year, noting that the two labels are identical for BTC.
   - Hindsight anchors (cycle tops and lows) are for descriptive charts only, and must be flagged as such.
   - Causal detectors are for strategies: running maximum and minimum, drawdown, days since the running maximum, and confirmation rules.
3. **Descriptive outputs:** show every cycle as its own line, plus the median and a min/max envelope, not ±1σ from 3 points. Show n and a permutation p-value next to each seasonality chart, and include 2026 as an explicit out-of-sample series.
4. **Strategy harness (TypeScript for the dashboard, mirrored in Python):**
   - Equal budget, with deposits going into a cash account that earns the T-bill rate.
   - Calendar-aligned buys (for example Monday at 00:00 UTC) executed on the next bar.
   - Fees as a parameter: 10 bp exchange as the base case and 1% for a retail app as a stress case.
   - Outputs: terminal wealth, money-weighted IRR, BTC accumulated, maximum drawdown and time under water.
   - Start dates rolled monthly from 2014 to 2024, and at least two end dates (a top and a low), with results shown per cycle rather than only averaged.
5. **Robustness:**
   - A grid over thresholds and multipliers.
   - Walk-forward by cycle: fit on cycles 1 to k, test on cycle k+1.
   - Leave one cycle out.
   - The probability-of-backtest-overfitting check (CSCV) when picking among variants.
   - Report the variant you would have picked in advance, not the best one.
6. **Fixing `runDcaSimulation` specifically:**
   - Equal-budget accounting with a cash balance, so larger buys are funded from saved cash.
   - Reinvest or report exit proceeds.
   - A fee parameter.
   - Skip, rather than default, when risk is missing.
   - Weekday-based sampling.
   - IRR and terminal wealth as the headline metrics.

**Pitfall checklist**
- **Look-ahead from anchoring on cycle tops and lows.** These are known only after the fact: aligning on the 2022 low assumes you knew it was the low. Our L2 check shows how often apparent lows were not the real one.
- **Parameter look-ahead.** The SMA374, the 0.395 exponent, the composite's clamp constants and Cowen's moving thresholds (0.5, then 0.4, then 0.3) were all chosen with full history. Data-level causality is not enough.
- **Scale drift and regime clustering.** Expanding normalization combined with diminishing returns means fixed high thresholds trigger less in later cycles: readings were 0.564 and 0.478 at the last two tops. Low-risk readings cluster in bear years (52-81% of days) and vanish in early-bull years (0-12%), so buy-only-below-0.3 rules skip early-bull accumulation (L3).
- **Metric bias.** ROI on invested capital rewards buying less often. Use terminal wealth or IRR on equal deposits.
- **Calendar alignment:**
  - Year-to-date overlays need day-of-year handling for leap years.
  - The weekday attached to a daily close depends on its UTC cut.
  - Sampling every 7th row ties buys to whatever weekday the series starts on.
  - Quarter boundaries should use the last close of the quarter.
  - Halving dates come from block height, not a fixed calendar.
- **Close vs intraday data.** Cycle-day counts shift by about 10 days depending on the source: Cowen's 377-day span compares with our 366.
- **Costs and taxes.** Buy fees range from 0.1% to 1%, and staged exits trigger taxable events.
- **Survivorship.** Altcoin rotation backtests need delisted and dead coins in the universe.
- **Small n and multiple testing.** Never summarize 3 cycles as mean ± σ. Count every variant you tried, as Sullivan, Timmermann and White do.
- **End-date sensitivity.** Ending at a cycle low flatters arms that hold cash, and ending at a top penalizes them. In L3 the Cowen $ ladder ranged from 0.65x to 1.12x depending on the end date, so rolling windows are required.

### Gaps
- The best risk input for dynamic DCA is unresolved: our composite risk was not tested in the equal-budget harness, and ITC's metric cannot be reproduced.
- Binance's actual spot fee tier for our use was not verified.
- FRED DFEDTARU and DTB3 availability was assumed, not fetched in this session.
