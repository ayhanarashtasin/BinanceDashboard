"""Hand-written synthesis for the main catalog entries.

Every statement here is drawn from the per-video notes (see `python build_data.py --digest KEY`).
Fields per key: how (str), levels (list[str]), chart (chart id from charts.json), chartref (catalog key holding the chart).
"""

APPROACH = [
    {"lead": "The four-year cycle comes first.",
     "text": "He treated 2026 as the bear-market year of the cycle. BTC topped in Q4 2025, as it did in Q4 2013, 2017 and 2021, and he expected the cycle low late in 2026, after the US midterm elections."},
    {"lead": "History is the template.",
     "text": "Almost every call is an analogy: the midterm years 2014, 2018 and 2022 for timing, 2019 for an apathetic top, 2018 for price structure. He lines up year-to-date returns, drawdowns and days since the top against those years."},
    {"lead": "Trend bands define the regime.",
     "text": "The 50-week SMA is his bull/bear line. The 20-week SMA / 21-week EMA band caps bear-market rallies. The 200-week SMA and the 200-day SMA mark where moves have tended to stop."},
    {"lead": "On-chain floors confirm the bottom.",
     "text": "Before calling the cycle low he wants price below the realized price and near the balanced price, an MVRV Z-Score below zero, on-chain risk below 0.1 and a high-volume capitulation. In early December 2026 several of these were still short of their usual bottom readings."},
    {"lead": "Macro sets the timing.",
     "text": "Fed policy (the Fed hiked in September 2026), a rising dollar, higher bond yields, oil and a late-stage business cycle were his reasons to expect a Q4 drop, which in past cycles a stock-market correction set off."},
    {"lead": "Execution is slow and risk-based.",
     "text": "He ignores BTC in the first half of a midterm year, then dollar-cost averages in the second half, sizing buys by his risk score (only below 0.3 this cycle). He favours BTC over altcoins, avoids leverage, and plans to scale out slowly above 0.6 risk in the next bull market."},
]

FOOTER = ("Built 17 Dec 2026 from the auto-generated transcripts of 164 YouTube videos (19 Dec 2025 to 16 Dec 2026). "
          "Charts: CoinMetrics Community API, FRED, Yahoo Finance, Binance and Alternative.me. Independent research summary, "
          "not affiliated with Into The Cryptoverse; not investment advice.")

ITEMS = {
    # ------------------------------------------------------------ cycle
    "midterm-playbook": {
        "chart": "midterm",
        "how": "His main map for 2026. In 2014, 2018 and 2022 BTC made a February low, rallied to a lower high in early March, sold off into April-June, staged a summer counter-trend rally and made its final low in Q4, after the midterm elections. He used that sequence all year to set expectations and to decide when to start buying.",
        "levels": [
            "Early-March lower highs: 3 Mar 2014, 5 Mar 2018, 2 Mar 2022; February lows in all four midterm years including 2026.",
            "Each prior cycle-bottom drop came after the US midterm elections (2014, 2018, 2022).",
            "Ignore BTC in the first half of the midterm year; dollar-cost average in the second half, starting 1 July.",
            "Time invalidation (Aug 2026): if 2026 ended without a lower low he would turn bullish into 2027.",
        ],
    },
    "four-year-cycle": {
        "chart": "fouryear",
        "how": "He treats the four-year cycle as intact: BTC topped in Q4 of every post-halving year and bottoms about a year later, in the midterm year. He rejected 'super-cycle' and 'the cycle is broken' arguments throughout 2026 and used the cycle to time the expected 2026 low.",
        "levels": [
            "Tops in Q4 of every post-halving year: 2013, 2017, 2021 and October 2025.",
            "Counting from each cycle low, tops came on about day 1,050-1,068; this cycle topped on day 1,062.",
            "Most likely window for the 2026 low (Aug 2026 view): late September to mid-December.",
            "Several weekly closes back above the 50-week SMA would make him question the cycle.",
        ],
    },
    "relief-rally": {
        "chartref": "sma200d",
        "how": "He expects bear markets to contain sharp counter-trend rallies that revive bullish narratives and then fail at resistance such as the 50-week SMA, the Bear Market Resistance Band or the 200-day SMA. He calls trading them 'a fool's errand' and uses them as a reason not to chase.",
        "levels": [
            "Big bear-market rallies that still failed: 2014 from $400 to $670; 2018 off the $5,800 low.",
            "Off the summer low BTC rallied a little over 40% in 2018, 2022 and 2026.",
            "Failed breakouts unwound fast: about two to three weeks in 2015, within a week in 2020.",
        ],
    },
    "analog-2019": {
        "how": "His most-used comparison. Like 2019, the 2025 top came on apathy, about two months before the Fed ended quantitative tightening, with no rotation into altcoins. He used 2019 to argue for a slower bear market with fewer panic sellers, while noting that 2019-20 only fully reset through the pandemic crash.",
        "levels": [
            "BTC topped two months before QT ended in both cycles: June 2019 (QT ended August) and October 2025 (QT ended December).",
            "The 2019 decline and this cycle's first decline were both about 54%.",
            "2019 capitulated into day 260 of its bear market.",
        ],
    },
    "midterm-returns": {
        "chartref": "midterm-playbook",
        "how": "He overlays 2026's year-to-date return on 2014, 2018, 2022 and their average, with a one-standard-deviation band, to judge whether 2026 is ahead of or behind the template.",
        "levels": [
            "By early May prior midterm years averaged -30% to -35% from the yearly open; 2026 was only about -10%.",
            "July was green in 2018 (~+38%) and 2022 (~+20%); August and September were red in 2014, 2018 and 2022.",
            "Full-year results (CoinMetrics data): 2014 -56%, 2018 -74%, 2022 -64%.",
        ],
    },
    "ytd-roi": {
        "chartref": "midterm-playbook",
        "how": "Year-to-date return curves, used with the midterm-year average to line up 2026 against earlier years day by day. 2026 tracked 2018 closely, with summer lows on the same day at the end of June.",
        "levels": ["On 4 March the midterm average sat 15-16% below the yearly open, about $87.5K."],
    },
    "seasonality": {
        "chart": "monthly",
        "how": "He maps the calendar: February lows, early-March lower highs, sell-offs into April-June, a July relief rally and a Q4 final drop. He also watches rhythms inside the month, such as local highs around the 21st of July, August and September 2026.",
        "levels": [
            "First 2026 low on 6 Feb, the same date as in 2018 (10 Feb in 2014).",
            "July has brought relief about 70% of the time.",
            "Stocks often bottom in October (1960, 1966, 1974, 1987, 2022).",
        ],
    },
    "q4-weakness": {
        "chartref": "seasonality",
        "how": "From the midterm template he expected a Q4 2026 drop, usually set off by a stock-market correction, and wrote if-then checklists for it (weekly closes below $83K, Fed decisions, PCE inflation, bond yields). The drop came in November and December 2026.",
        "levels": [
            "A close below about $83K made Q4 weakness his base case (Sept 2026).",
            "The Q4 lows of 2014, 2018 and 2022 came with stock-market corrections.",
        ],
    },
    "time-from-top": {
        "chartref": "drawdown",
        "how": "He counts days and weeks since the cycle top and compares them with earlier bear markets, which lasted about a year. This is the basis for his October-to-December 2026 low window.",
        "levels": [
            "Past bear markets lasted about 59 weeks (2013-15), 53 weeks (2017-18) and 54 weeks (2021-22).",
            "Prior lows came 364 and 377 days after their tops.",
            "This bear market was about 58 weeks old on 20 Nov 2026.",
        ],
    },
    "drawdown": {
        "chart": "drawdown",
        "how": "He compares the depth of the fall from the October 2025 high with earlier cycles. For most of 2026 this bear was milder (around 50-54%) than the 77-84% declines that followed euphoric tops, which he puts down to the apathetic top.",
        "levels": [
            "Down 44% by early February 2026 and about 50% by mid-February.",
            "Earlier cycles, top to low: -84% (2014-15), -84% (2018), -77% (2022).",
        ],
    },
    "time-capitulation": {
        "chartref": "drawdown",
        "how": "His base case for how this bear market ends: holders give up over time rather than in one dramatic crash, about a year after the top. Without a pandemic-style shock he deferred to it all year, which pointed to an October 2026 low.",
        "levels": [
            "A bear market of about one year from the October 2025 top.",
            "If $60K was the low, expect repeated retests, as $6K was retested through 2018.",
        ],
    },
    "price-capitulation": {
        "chartref": "drawdown",
        "how": "The other way a bear market ends: a sharp, high-volume crash that resets the on-chain metrics. He said a June 2026 crash like March 2020 would have made him change his timing, and from mid-November he argued BTC had entered its final capitulation phase.",
        "levels": [
            "After past fake-outs BTC fell about 40% in a week (2015) and about 50% in a week (2019-20).",
            "In early December 2026 he described BTC as 'in capitulation mode', like March 2022.",
        ],
    },
    "apathetic-top": {
        "how": "His thesis for this cycle: the 2025 top came without retail euphoria, with no terminal-price hit, no altcoin rotation and weak social interest, as in 2019. He argues this means fewer panic sellers and a slower bear, but rejects the idea that it rules out a deep reset.",
        "levels": [
            "Terminal price was about $275K against a top of about $120-126K, roughly half, as in 2019.",
            "MVRV-based risk peaked at only about 0.5-0.6 in the last bull market.",
        ],
    },
    "bear-stages": {
        "chartref": "drawdown",
        "how": "He describes three stages: disbelief right after the top, a middle phase when half the market accepts the bear market, and a final stage when everyone is bearish, which is when to turn bullish. He placed BTC in the third stage from June 2026.",
    },
    "lengthening": {
        "chartref": "roi-bottom",
        "how": "Each cycle's gains are smaller, and he accepts that losses may shrink too. Cycle lows came in January 2015, December 2018 and November 2022, about a month earlier each time, which he extrapolated, cautiously, to October 2026.",
    },
    "roi-bottom": {
        "chart": "bottomroi",
        "how": "He counts days from each cycle low: tops came on about day 1,050-1,068 and the next lows on about day 1,432-1,436. This cycle topped on day 1,062, which pointed to a low around late September or October 2026.",
    },
    "analog-2018": {
        "chartref": "midterm-playbook",
        "how": "His closest structural match for 2026: a February low, a higher low in March-April, a lower high in May, a sweep of the low in late June or early July, a rally to the 50-week SMA, then a Q4 low.",
        "levels": ["2018: about $6K February low and a $5,700 summer sweep. 2026: about $60K February low and a $57K summer sweep."],
    },
    "presidential": {
        "how": "He compares BTC, stocks and the dollar by year of each presidential term. The dollar in Trump's second term tracked his first, and BTC was at the same drawdown as at this point of Biden's term.",
        "levels": ["His DXY target of 106-107 came from the dollar's path in Trump's first midterm year (2018)."],
    },

    # ------------------------------------------------------------ trend
    "bmsb": {
        "chart": "bmsb",
        "how": "In bull markets the band is support. After the late-2025 breakdown he renamed it the Bear Market Resistance Band, because in midterm years rallies stall there. He tracked where it sat through 2026 and treated every reclaim as a likely fake-out unless it held on a retest, as in 2023.",
        "levels": [
            "Every prior midterm March rallied back to the band (2014, 2018, 2022).",
            "Band level: about $90-94K (Feb 2026), $78-79K (8 Apr 2026), low-to-mid $70Ks (Oct 2026).",
            "A durable reclaim usually waits for the pre-halving year, so 2027.",
        ],
    },
    "sma50w": {
        "chart": "wma",
        "how": "His line between bull and bear markets. The first weekly close below it (week of 10 Nov 2025) confirmed the bear market, bear rallies tend to come back and test it, and several weekly closes back above it would end the bear case.",
        "levels": [
            "Just above $100K in late December 2025, the expected target of the first relief rally.",
            "Losing it ended bull markets in 2014, 2018, late 2021 and late 2025; reclaiming it began 2015, 2019 and 2023.",
            "Reclaims came in pre-halving years (Oct 2015, Apr 2019, Mar 2023), never in a midterm year.",
            "6 Sep 2026: weekly close of $80,360 against a 50-week SMA of $80,361.",
        ],
    },
    "sma200w": {
        "chartref": "sma50w",
        "how": "He treats the 200-week SMA as the floor bear markets gravitate to: every bear market has tagged it and the last two went below it. Through mid-2026 he described BTC as squeezed between the 200-week SMA below and the Bear Market Resistance Band above.",
        "levels": [
            "About $57K in December 2025 and about $61.8K when BTC tagged it in June 2026.",
            "After the first weekly close below the 50-week SMA, BTC took 22, 29 and 26 weeks to reach the 200-week (2014, 2018, 2022).",
        ],
    },
    "sma100w": {
        "chartref": "sma50w",
        "how": "The middle step of his sequence: after losing the 50-week SMA, BTC has gone to the 100-week and then the 200-week every cycle. BTC reached the 100-week in December 2025 and bounced off it.",
        "levels": ["From the first weekly close below the 100-week, BTC reached the 200-week in 15 weeks (2014), 4 weeks (2018) and 6 weeks (2022)."],
    },
    "sma200d": {
        "chart": "dma",
        "how": "On the daily chart, bear-market rallies tend to top out at the 200-day SMA. He flagged in April 2026 that BTC would probably tag it and be rejected; the rejection came in May, as in May 2018 when BTC peaked at $9,949 just under a 200-day near $10K.",
        "levels": [
            "The 200-day was falling and below $85K in late April 2026.",
            "Bullish test: holding the 200-day as support on a pullback for about two weeks.",
            "It gave no support on the November 2026 drop, which he read as a market giving up.",
        ],
    },
    "sma50d": {
        "chartref": "sma200d",
        "how": "A short-term line he watched closely in October 2026: BTC held above it while ETH, TOTAL2 and TOTAL3 had lost theirs. A daily close below it was a 'warning shot', and he called the retest after the FOMC a critical level.",
        "levels": ["About $81.7K on 21 Oct 2026."],
    },
    "cross": {
        "chartref": "sma200d",
        "how": "He studied what follows a golden cross: an initial dump, a rally, then a test of whether the next high is higher or lower. BTC printed a textbook golden cross in September 2026.",
        "levels": ["Drops after past golden crosses: 2023 -12%, 2019 -14 to 15%, 2015 -13%, 2014 -8 to 9%."],
    },
    "sr-levels": {
        "how": "He marks the levels that define the bear-market range, mostly earlier lows and highs, and watches how price behaves when it returns to them: whether broken support turns into resistance and how long a round number holds.",
        "levels": [
            "2026 lows of about $80K and then $60K (February); $74-75K turned from support into resistance in March.",
            "The May 2026 high (about $82.8K wick) and $83K became the bull/bear pivot for Q4.",
            "2018 precedent: $6K held for months, then broke into the cycle low; he applied the same logic to $60K.",
        ],
    },
    "structure": {
        "how": "He reads trend from the sequence of highs and lows: a bear market is a series of lower highs and lower lows, and he wants a confirmed higher low before calling a counter-trend rally. He compared 2026's swings with 2018 and 2022 one by one.",
        "levels": [
            "Below about $83K BTC stayed in a lower-high structure (March 2026).",
            "A bounce that makes a new local high within weeks favours the bull case; a lower high, as in 2014-15, means the low is still ahead.",
        ],
    },
    "candle-close": {
        "how": "He only trusts breaks on weekly (and monthly) closes. One weekly close above a level is not enough, and a second weekly close below $83K in October 2026 'largely confirmed' the fake-out.",
    },
    "chart-patterns": {
        "how": "He uses patterns sparingly: his 'unfortunate pattern' (a multi-year base, a breakout, a pullback, then a durable breakout) seen in BTC dominance and stablecoin dominance, bear flags in bear markets, and he dismisses popular head-and-shoulders calls ('should stick with shampoos').",
    },
    "volume": {
        "how": "Every bear market has ended on a big volume spike (2014, 2018, 2022). He watched for a high-volume capitulation candle in Q4 2026 and noted that in past cycles the final low still came one to a few weeks after it.",
        "levels": ["2022: a high-volume candle near $15.5K, final low about two weeks later; 2018: the final low came weeks after the volume spike near $3,400."],
    },
    "rsi": {
        "how": "He checks weekly and monthly RSI but warns against calling bottoms on RSI or MACD divergences alone. The monthly RSI never reached the euphoric zone this cycle, which he links to the missing alt season.",
        "levels": ["A weekly RSI below 30 has marked the bottom area in every cycle; it dipped below 30 in 2026."],
    },
    "volatility": {
        "how": "He expects heavy volatility early in a midterm year, very low volatility through the summer after the June low, and a return of volatility in Q4. Long low-volatility stretches have usually preceded a large move.",
    },
    "heikin-ashi": {
        "how": "Monthly Heikin-Ashi candles stayed red through the 2018 and 2022 bear markets, hiding the counter-trend rallies, and flipped green in April 2019. He uses them to filter out noise on the monthly chart.",
    },

    # ------------------------------------------------------------ valuation
    "realized-price": {
        "chart": "realized",
        "how": "His main on-chain bottom marker. BTC went below the realized price in every bear market (2011, 2014-15, 2018, 2020, 2022), so while BTC stayed above it he argued the 2026 low was not in. He said a dip below it would be a good time to begin dollar-cost averaging; BTC fell below it in early December 2026.",
        "levels": [
            "Realized price: about $55K (Feb 2026), about $54K (Mar-Nov 2026), below $53K (Dec 2026).",
            "After every euphoric top BTC first fell below the realized price, then toward the balanced price.",
        ],
    },
    "balanced-price": {
        "how": "A deeper on-chain floor below the realized price. BTC bottomed at or below it in 2011, 2015, 2018, 2020 and 2022 but stayed there only briefly. With the realized price it marks the zone a full price-based capitulation would reach.",
        "levels": [
            "About $40K (Feb-Mar 2026), $38-39K (Apr-Jun 2026), $30-40K (Dec 2026).",
            "2022 bottomed near it, at about $15.6K after FTX.",
        ],
    },
    "terminal-price": {
        "how": "He uses it as the ceiling that euphoric tops reach. BTC hit it in 2011, 2013, 2017 and early 2021 but not in 2019 or 2025, which is his main evidence that the 2025 top was apathetic.",
        "levels": ["This cycle's top of about $120-126K was roughly half the terminal price of about $275K."],
    },
    "mvrv-z": {
        "chart": "mvrvz",
        "how": "Cycle lows have come after the MVRV Z-Score fell below zero (2011, 2015, 2018-19, 2020, 2022). It stayed above zero for most of 2026 on his data, which he cited as a reason the bottom was not confirmed.",
        "levels": [
            "His readings: about 0.35 (June), 0.25 (late June), 0.565 (November), just above zero (early December 2026).",
            "Cycle peaks have fallen from about 10 (2013) to 7 (2021) to 3-4 (2024-25).",
            "Sub-zero spells lasted months: November 2018 to April 2019, June 2022 to January 2023.",
        ],
    },
    "supply-profit": {
        "how": "A bottom checklist item: the supply-in-profit and supply-in-loss lines cross in every bear market, and cycle lows have followed one to four months later.",
        "levels": ["The lines crossed by early June 2026 (2014: September cross, January low; 2018: November cross, December low)."],
    },
    "puell": {
        "chart": "puell",
        "how": "Mentioned in December 2026 as one of the few holdouts: still somewhat elevated compared with its readings at earlier cycle lows, so not fully reset.",
    },
    "quantiles": {
        "chart": "quantiles",
        "how": "Covered in his May 2026 'asymmetric tail curvature' video: percentile lines fitted to log price over log time show peaks falling each cycle while support keeps rising. He finds it no better than the power law at lows but useful for spotting euphoric highs.",
        "levels": [
            "BTC sat at about the 9.4th percentile in May 2026, with the lowest band near $62K.",
            "Projection: the lowest band reaches $1M around 2041 and the median around 2036.",
        ],
    },
    "log-regression": {
        "chartref": "quantiles",
        "how": "His regression bands put crypto well below fair value through 2026. Only euphoric rallies (2011, 2013, 2017, partly 2021) stayed above fair value for long, and he plans to refit the models once 2026 ends.",
        "levels": ["Lower band for the total crypto market about $1-1.5 trillion by summer 2026."],
    },
    "whale-score": {
        "how": "Not a risk metric: it spikes at both tops and bottoms. He looks for a large spike together with high volume and four-year-cycle timing; past cycle lows came with readings near 0.9.",
        "levels": ["About 0.6 in early December 2026, after lower highs since March 2024; 0.7 in February 2026 did not mark the low."],
    },
    "etf-flows": {
        "how": "He tracks spot ETF holdings and flows, including how flows behaved around large IPOs (SpaceX, Anthropic). ETF holdings peaked at the October 2025 top and kept making lower highs.",
        "levels": ["November 2026 saw daily outflows of about $400M several times."],
    },

    # ------------------------------------------------------------ risk & sentiment
    "itc-risk": {
        "how": "His 0-1 risk score drives his buying: below 0.3 is his 'ideal zone' this cycle. BTC spent only about five days below 0.3, in late June and early July 2026, so he bought some but was not fully allocated.",
        "levels": ["Risk was in the 0.4s in January 2026; price risk has reached about 0.1 every cycle before the next bull market."],
    },
    "onchain-risk": {
        "how": "His composite of on-chain metrics on a 0-1 scale, built so he does not have to judge each metric separately. Every earlier capitulation low came with on-chain risk below 0.1; it read about 0.16-0.21 through late 2026.",
        "levels": ["0.198 (June 2026), about 0.21 (mid-November), 0.175 (20 Nov), 0.16-0.18 (December)."],
    },
    "social-risk": {
        "how": "ITC's attention-based risk score. It has trended down since November 2024 and never reached euphoric levels this cycle; he wants it to bottom, ideally in late 2026 or early 2027, before it turns up.",
        "levels": ["About 0.25 in July 2026 (2018: ~0.25; July 2022: ~0.5) and about 0.2 in August 2026."],
    },
    "social-interest": {
        "how": "He uses public attention to tell euphoric tops from apathetic ones. Social interest has trended down since 2021, crypto YouTube channels are losing subscribers, and retail never came back, which he reads as no fuel for an alt season.",
        "levels": [
            "Crypto YouTube channels that gained 40-60K subscribers a week in 2021 were losing about 400-500 a week in 2026.",
            "About 0.099 in December 2026, near the 2018 low (~0.1).",
        ],
    },

    # ------------------------------------------------------------ relative
    "btc-dominance": {
        "how": "He calls this whole cycle a 'Bitcoin dominance bull market': altcoins kept bleeding to BTC even after the 2025 top, with no rotation. He expected dominance to keep rising while monetary policy tightened.",
        "levels": ["Dominance was approaching 61% in October 2026; it bottomed near 35% in late 2017 to early 2018."],
    },
    "btc-dominance-xs": {
        "how": "He prefers dominance without stablecoins, because surging stablecoin share pulled the headline figure down while altcoins were still losing to BTC.",
        "levels": ["Bottomed near 60% in September 2025 and was back near 68% by April 2026."],
    },
    "usdt-dominance": {
        "how": "Rising stablecoin dominance (USDT + USDC) means money moving to the sidelines. He tracked its breakout from a multi-year base as a bearish signal for crypto.",
        "levels": ["Rose from about 5% to almost 11%, taking about six points of share from altcoins (April 2026)."],
    },
    "total-caps": {
        "how": "He uses TOTAL2 and TOTAL3 to judge the altcoin market, which has made lower highs since 2021 when priced in BTC.",
        "levels": ["March 2026: total crypto about $2.2-2.3 trillion, altcoins about $940 billion. Long-run target for the asset class about $10 trillion."],
    },
    "alt-btc": {
        "chart": "ethbtc",
        "how": "Alt/BTC pairs have fallen four years in a row. He expects many altcoins to bleed toward zero against BTC and does not trust calls for an imminent alt season.",
        "levels": ["By February 2026 many large altcoins (LINK, LTC, AVAX, UNI, ADA) were back at their 2022 USD lows."],
    },
    "btc-gold": {
        "chart": "btcgold",
        "how": "He measures BTC in gold to show its real progress. BTC/gold topped in December 2024, bled through 2026 and was back to its 2017 valuation; he treats bounces in the ratio as unreliable, as in March 2018 and March 2022.",
        "levels": ["Down about 16.5% against gold in 2026 by mid-November."],
    },
    "btc-spx": {
        "chart": "markets",
        "how": "He tracks BTC against the S&P 500 and Nasdaq to show crypto's relative weakness: BTC/SPX fell back to its 2021 level, and BTC kept falling while stocks rallied on AI.",
        "levels": [
            "BTC was down 13% against stocks by mid-March 2026.",
            "In midterm years BTC/SPX often gets rejected at its own 20-week SMA / 21-week EMA band.",
        ],
    },

    # ------------------------------------------------------------ macro
    "fed-funds": {
        "chart": "inflation",
        "how": "He follows FOMC decisions, projections and market-implied odds as the main macro driver for crypto, which he says needs loose monetary policy. In 2026 the Fed turned from cutting to hiking; he studied BTC after first rate hikes (2015, 2022): a drop, a bounce, then another drop.",
        "levels": [
            "After first hikes BTC fell about 32% on average, against about 22% so far in November 2026.",
            "The 2018 low came around the December FOMC; the December 2026 FOMC was his next marker.",
        ],
    },
    "cpi": {
        "chartref": "fed-funds",
        "how": "He tracks inflation surprises for what they mean for Fed policy. Inflation returning in 2026, driven by oil, war, tariffs and AI spending, is why the Fed hiked instead of cutting as in 2019.",
        "levels": ["CPI 2.7% in December 2025; about 3.7% headline in December 2026, against about 2% in 2018."],
    },
    "fed-balance": {
        "how": "He ties cycle turns to the Fed's balance sheet: in 2019 and 2025 BTC topped about two months before quantitative tightening ended. In his view the end of QT alone is not enough to start the next bull market.",
    },
    "spx": {
        "chartref": "btc-spx",
        "how": "He watches stocks as the trigger for crypto's Q4 lows: in 2014, 2018 and 2022 a stock correction late in the midterm year took BTC to its cycle low. The AI-led 2026 rally did not reach crypto.",
        "levels": ["In midterm years the S&P 500 topped around 19 Sep (2014) and 21 Sep (2018)."],
    },
    "dxy": {
        "chart": "dxy",
        "how": "He called a rising dollar for 2026 against consensus, based on its path in Trump's first term (down in year one, up in the midterm year). A stronger dollar was part of his case for Q4 weakness.",
        "levels": ["Called the rally from about 98-99; target 105-107, reached in Q4 2026."],
    },
    "unemployment": {
        "chart": "unemployment",
        "how": "One of his main recession signals: BTC stalled whenever unemployment was rising (2023, 2024, 2025-26) and broke out when it moved sideways.",
    },
    "liquidity": {
        "chart": "m2",
        "how": "He rejects the popular M2 argument: US and global M2 were at all-time highs in 2014, 2018, 2022 and 2026 while BTC fell. He ties BTC to excess liquidity, not M2 itself.",
    },
    "yield-curve": {
        "chart": "yieldcurve",
        "how": "An inverted yield curve that un-inverts has almost always led to recession within a year or two; it happened before the 2020 crash and again in this cycle. He lets the 10Y-3M spread lead his recession dashboard but notes its false positives.",
    },
    "recession-risk": {
        "chartref": "yield-curve",
        "how": "He expects a recession within a couple of years (2026-2028) to end the late business cycle, and warns that waiting for a confirmed recession is too late because markets bottom first.",
    },
    "ten-year": {
        "how": "Rising long-term yields, pushed up by energy prices, were part of his Q4 bear checklist. The 10-year has tended to peak in October-November and fall after the midterms, when BTC's cycle lows formed.",
        "levels": ["About 5.1% in late September 2026."],
    },
    "business-cycle": {
        "how": "He places 2026 in a late business cycle like 2019, which explains altcoins bleeding to BTC, BTC to stocks and stocks to gold. Every earlier late-cycle period ended in contraction.",
    },
    "oil": {
        "how": "Oil spiking late in a business cycle is bearish in his view: nearly every cycle since the 1960s ended with an oil spike. He listed higher oil as part of the 2026 Q4 bear case.",
        "levels": ["WTI near $105 and Brent about $117-118 in late October 2026."],
    },
    "ism": {
        "how": "He rejects using the ISM to call an alt season or BTC rally: in 2014 the ISM rose while BTC fell, as it did in 2026.",
    },
    "silver": {
        "chartref": "btc-spx",
        "how": "He uses silver's path after its 2011 top (a long range, a big upside fake-out, then a breakdown) as a template for BTC, and watched silver's Q4 2026 breakdown as a lead.",
    },
    "gold": {
        "chartref": "btc-spx",
        "how": "He believes metals lead BTC's turns: gold bottomed in August 2018 and September 2022, a few months before BTC. Metals were his best holdings in 2025.",
    },

    # ------------------------------------------------------------ strategies
    "dca": {
        "how": "His default execution: ignore BTC in the first half of a midterm year, then dollar-cost average through the second half instead of trying to catch the exact bottom. He accepts that Q4 can bring lower prices, as in 2018 and 2022, because those buys were fine six to twelve months later.",
        "levels": [
            "He started buying below about $60K in July 2026.",
            "Summer 2022 buyers at $18-20K were fine despite the later drop to $15.5K.",
        ],
    },
    "dynamic-dca": {
        "how": "His preferred buying method: the lower the risk score, the larger the purchase. This cycle he buys only below 0.3 risk, after using 0.5 and then 0.4 in earlier cycles.",
        "levels": [
            "This cycle: $100 per buy at 0.2-0.3 risk, $200 at 0.1-0.2, $300 at 0-0.1.",
            "Earlier cycles: from $100 at 0.4-0.5 up to $500 at 0-0.1.",
            "On-chain risk below 0.2 is normally the zone to scale in; past bottoms came below 0.1.",
        ],
    },
    "profit-taking": {
        "how": "Sell into strength in stages rather than at the exact top. His plan: buy below 0.3 risk, do nothing between 0.3 and 0.6, and scale out slowly above 0.6.",
        "levels": ["Old scheme: split holdings into 15ths and sell 1/15 at 0.5-0.6 risk, rising to 5/15 at 0.9-1.0."],
    },
    "bear-accumulation": {
        "how": "'Bull markets make you money, bear markets make you rich.' He urges viewers to stay through the midterm year and build positions quietly in its second half, putting most money in near the end of the midterm year and early in the pre-halving year.",
    },
    "rotate-btc": {
        "how": "He advised fading alt-season calls and sticking with BTC: altcoins, miners and crypto treasury companies all bleed to bitcoin, and he calls altcoins 'this generation's penny stocks'.",
    },
    "avoid-countertrend": {
        "how": "He does not try to trade counter-trend rallies in a bear market; past attempts gave mixed results. His aim is one good macro entry once he thinks the bear market is ending.",
    },
    "cash": {
        "how": "Build a cash position at the end of the post-halving year and deploy it in the second half of the midterm year. In midterm years 'the name of the game' is preserving capital, keeping something back for year-end.",
    },
    "risk-mgmt": {
        "how": "He does not recommend leverage: the sharpest rallies come in bear markets and liquidate late traders, so you can be right on direction and still lose.",
    },

    # ------------------------------------------------------------ tools
    "itc-whale": {"how": "He walked through its sub-scores and tables (whale transactions, exchange activity, inflow composition, holder positioning) to judge whether whales were capitulating in Q4 2026."},
    "itc-business-cycle": {"how": "Used in March-April 2026 to show a late business-cycle environment, which he says explains why risk was rolling down the curve rather than up it."},
    "itc-liquidity": {"how": "Shown as confirmation that liquidity was very tight, a larger version of 2019 and similar to 2006-07. A reset of liquidity risk to the 2008 or 2020 lows would tell him the bear market has run its course."},
    "itc-platform": {"how": "He pulled charts from his site during the analysis: dominance with and without stablecoins, social risk, volatility, on-chain risk and ROI from the bottom."},
    "tradingview": {"how": "Used for price and dominance charts and Heikin-Ashi candles. He warns that TradingView's dominance figure includes stablecoins, which hides how much altcoins are bleeding."},
}

ITEMS.update({
    "fear-greed": {
        "chart": "fng",
        "how": "He compared extreme-fear readings across bear markets: the index hit 9 on 6 Feb 2026 against 8 on 6 Feb 2018, and in 2018 February stayed the lowest reading of the whole bear market even though price fell another 50%.",
    },
    "pi-cycle": {
        "chart": "picycle",
        "how": "It never triggered this cycle, which bulls cite as proof there was no top. He notes it also failed to trigger at the 2019 apathetic top, so its silence does not rule out a cycle top.",
    },
    "puell": {
        "chart": "puell",
        "how": "Every four years or so it has bottomed below 0.4 (2011, 2014-15, 2018, 2022); this cycle it had not by September 2026. In December he called it one of the few holdouts that had not fully reset, though it was falling quickly.",
        "levels": ["Prior lows below 0.4; about 0.43 in 2019-20."],
    },
    "rate-hike-analog": {
        "chartref": "fed-funds",
        "how": "After the Fed's September 2026 hike he lined up BTC's path after earlier hikes: the first hikes of December 2015 and March 2022, and September hikes in midterm years. The average path (pop, drop, bounce, final drop) matched 2026 closely through November.",
        "levels": ["After first hikes BTC traded at least 20% below the hike price; the average drop was about 32%."],
    },
    "narrative-price": {
        "how": "He argues that headlines are written to fit the price move after the fact: the same February-low and early-March rally happened in earlier midterm years with different stories attached, and 'institutions' or an exchange hack did not explain the trend.",
    },
    "risk-curve": {
        "how": "Late in the cycle, money rolls down the risk curve instead of up it: altcoins bleed to BTC, BTC to stocks, stocks to gold. He uses this to explain why crypto weakened first in 2025-26.",
    },
    "alt-season": {
        "how": "Alt seasons came near the end of post-halving years (2013, 2017, 2021) after BTC euphoria and looser policy. In 2025 tight monetary policy and BTC's Q4 top arrived before any euphoria, so no alt season came.",
    },
    "analog-2014": {
        "chartref": "midterm-playbook",
        "how": "The midterm year that skipped a summer low: after its February low, 2014 rallied into June, failed near the 200-day and 0.382 retracement, then fell to its main low in October. He used it in May 2026 as the alternative to the 2018 path.",
    },
    "fractals": {
        "how": "He overlays earlier cycles on the current chart but warns that no single fractal is reliable: off their lows, 2018, 2019 and 2022 all look alike at first.",
    },
    "ad-index": {
        "how": "His breadth measure for the top 100 cryptocurrencies. It has fallen since 2021 (and was falling in 2019), showing narrow, BTC-led participation with no altcoin rotation.",
    },
    "cycle-sell": {
        "how": "He sold BTC in late 2025 on cycle timing rather than on euphoric indicators, because tops come in Q4 of the post-halving year. He never sells everything: keeping a small core position reduces the urge to buy back too early.",
    },
    "diversify": {
        "how": "He holds metals, stocks and index funds alongside crypto, so that BTC's 30-40% drops hurt less. Most of his 2025 gains came from metals.",
    },
    "follow-bull": {
        "how": "'There's always a bull market somewhere.' In 2026 he favoured energy, manufacturing, international stocks and metals over BTC early in the midterm year, and bought manufacturing stocks rather than altcoins.",
        "levels": ["BTC was down about 48% against energy stocks by mid-November 2026."],
    },
    "buy-capitulation": {
        "how": "Do not panic sell at lows: the time to sell was a year earlier, not in a Q4 midterm-year capitulation, 'the one time you don't sell Bitcoin'. Buy into major capitulations while remembering the final low can come later.",
    },
    "ipo-analog": {
        "how": "BTC bled for about 30 days before the June 2026 SpaceX IPO and bottomed shortly after; he expected the same around the Anthropic IPO in November and flagged a likely 2027 OpenAI IPO. He dropped the analog once it became popular on social media.",
    },
    "energy": {
        "how": "Energy was one of the sectors he favoured for 2026, and the first link in his macro chain (energy lifts long-term yields and forces the Fed's hand).",
        "levels": ["BTC was down 34-35% against energy stocks by mid-March and 48% by mid-November 2026."],
    },
    "macro-chain": {
        "how": "His September 2026 thesis: rising energy lifts long-term yields, forces a Fed hike and a stronger dollar, and that hurts BTC. Every step played out, yet BTC broke above the May high anyway, which he openly called being wrong. The breakout later failed and the Q4 drop came.",
    },
    "btc-silver": {
        "how": "He used BTC and altcoins priced in silver to show the shift to hard assets: BTC/silver fell back to its November 2022 lows, and altcoins priced in silver fell below their 2022 lows.",
    },
    "pce": {
        "how": "He watched PCE inflation as a trigger in his Q4 checklist: a hot print the day after an FOMC hold would push long-term yields up and hurt risk assets.",
        "levels": ["Headline PCE 3.4% (September 2026 release); 3.6% expected for the October 29 release."],
    },
    "fibonacci": {
        "how": "Bear-market rallies often stall at the 0.382 retracement of the decline (June 2014, February-March 2018, April 2022, often together with the 200-day SMA). In 2026 that level sat in the mid-$80Ks.",
    },
})

ITEMS.update({
    "random-walk": {"how": "He treats day-to-day moves as close to random, which is why he calls his short-term views 'dubious speculation' and frames scenarios instead of precise paths. In his view only the larger structure, such as the February and June lows, can be forecast."},
    "x-technicals-vs-macro-divergence": {"how": "In October and November 2026 RSI, MACD and other technicals looked bullish while his macro and cycle charts pointed to a Q4 drop. He gave more weight to the macro side, arguing that pure technical analysis ignores monetary policy."},
    "confirmed-low": {"how": "If the low really is in, buying after a 20-30% rise off it is fine: buying at $5K in 2019 or $20-23K in 2023 missed the exact low but beat chasing counter-trend rallies."},
    "plan-adapt": {"how": "Have a plan for the midterm year, then react to the market instead of predicting it. After being wrong about the May high in September 2026 he set if-then rules around the weekly close; staying a bull in a bear market, or the reverse, is what wrecks portfolios."},
    "bear-psychology": {"how": "He keeps his 'bear goggles' on through a midterm year: bulls feel right for months during rallies while bears look foolish, but the most likely outcome is that each rally rolls over, as in earlier bear markets."},
    "stablecoin-cap": {"how": "Stablecoin market cap made lows together with BTC's February and July lows. In November 2026 it broke below the ~$305B support to about $293B, which he read as liquidity leaving crypto."},
    "gov-shutdown": {"how": "Ahead of a possible US government shutdown on 12 December 2026, close to the 9 December FOMC, he averaged BTC's path around the last seven shutdowns: BTC fell about 20% from 30 days before through the shutdown."},
    "x-south-korea-stock-market": {"how": "He used South Korea's stock market as an example of the Q1 low, summer low and Q4 low sequence he expected for BTC, which it followed even after breaking out to new highs."},
    "russell": {"how": "Small caps falling on rising yields (the Russell 2000 down about 8-10% in September and October 2026 while the S&P 500 held near its highs) were part of his case for a broader Q4 correction."},
    "hang-seng": {"how": "Two uses: an example of his base-breakout pattern (a range, a sweep of the high, a pullback to the band, then a run higher), and in Q4 2026 another market showing a Q1 low, a summer low and a search for a Q4 low."},
    "nasdaq": {"chartref": "btc-spx", "how": "He tracked the Nasdaq for his call of a 10-20% Q4 stock correction: it fell more than 10% by late October and about 15% by mid-November, and its 2026 path matched 2018."},
    "calendar-patterns": {"how": "He tracked date rhythms in 2026: local lows around the middle of the month (August, September, October), rallies ending around the 21st (July to October), and weekly rallies early in the week that faded later."},
    "crowd-sentiment": {"how": "He reads lopsided crowd opinion as contrarian: a 60-70% majority is often right, but at 75-80% the trend usually turns. In his experience, talk of BTC 'holding up well' has come before a drop about 70% of the time."},
    "halving-roi": {"chartref": "four-year-cycle", "how": "Measured from each halving, BTC has found its low around day 900-924; in late October 2026 he described it as being in that 'bottoming window'."},
    "x-ignore-narratives-headlines": {"how": "Narratives follow price: bulls ignore bad news and bears ignore good news. In December 2026 he called the 'AI threat to crypto' the perfect story to make bulls sell, and said he watches risk levels, not the news cycle."},
    "nvidia-analog": {"how": "His bull-case alternative in December 2025: BTC sweeps its low and then rallies to new highs, as Nvidia and Google did. He gave it about 30% odds."},
})

ITEMS.update({
    "jolts": {"chartref": "unemployment"},
    "payrolls": {"chartref": "unemployment"},

    "two-year": {"chartref": "yield-curve"},
})
