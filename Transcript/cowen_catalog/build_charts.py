"""Build charts.json (one chart spec per line) for the Cowen Indicator Catalog page.

All charts are open re-implementations from public data, not Into The Cryptoverse's own charts:
  - BTC daily: CoinMetrics Community API via the dashboard cache (E:/EC/BinanceDashboard/.cache)
  - ETH/BTC: Binance (dashboard cache); Fear & Greed: Alternative.me (dashboard cache)
  - Macro: FRED CSV downloads in sources/fred; markets: Yahoo Finance weekly in sources/yahoo
Run:  python build_charts.py
"""
import csv
import datetime as dt
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = "E:/EC/BinanceDashboard/.cache"
SRC = os.path.join(HERE, "sources")
GENESIS = dt.date(2009, 1, 3)
EPOCH = dt.date(1970, 1, 1)


def day_num(x):
    return (x - EPOCH).days


def sig(v, n=4):
    if v is None or (isinstance(v, float) and not math.isfinite(v)):
        return None
    if v == 0:
        return 0
    return float(f"{v:.{n}g}")


def rnd(v, n=2):
    if v is None or (isinstance(v, float) and not math.isfinite(v)):
        return None
    return round(v, n)


def load_cache(name):
    with open(os.path.join(CACHE, name), encoding="utf-8") as fh:
        obj = json.load(fh)
    return obj.get("data", obj) if isinstance(obj, dict) else obj


def sma(vals, n):
    out, s, q = [], 0.0, []
    for v in vals:
        q.append(v)
        s += v
        if len(q) > n:
            s -= q.pop(0)
        out.append(s / n if len(q) == n else None)
    return out


def ema(vals, n):
    out, k, e = [], 2 / (n + 1), None
    for i, v in enumerate(vals):
        if i < n - 1:
            out.append(None)
            continue
        e = sum(vals[i - n + 1:i + 1]) / n if e is None else v * k + e * (1 - k)
        out.append(e)
    return out


# ------------------------------------------------------------------ BTC daily
rows = [r for r in load_cache("coinmetrics_btc_daily_v1.json") if r.get("price")]
D = [dt.date.fromisoformat(r["date"]) for r in rows]
P = [r["price"] for r in rows]
N = len(rows)
LAST = D[-1]


def idx_on_or_before(day):
    lo, hi, best = 0, N - 1, None
    while lo <= hi:
        mid = (lo + hi) // 2
        if D[mid] <= day:
            best, lo = mid, mid + 1
        else:
            hi = mid - 1
    return best


W = [i for i, x in enumerate(D) if x.weekday() == 6]
if W[-1] != N - 1:
    W.append(N - 1)
WP = [P[i] for i in W]
w20, w21e, w50, w100, w200 = sma(WP, 20), ema(WP, 21), sma(WP, 50), sma(WP, 100), sma(WP, 200)


def wser(vals, start, n=4):
    return [[day_num(D[i]), sig(v, n)] for i, v in zip(W, vals) if D[i] >= start and v is not None]


charts = []


def add(**spec):
    spec.setdefault("kind", "line")
    spec.setdefault("refs", [])
    spec.setdefault("marks", [])
    charts.append(spec)


SRC_CM = f"CoinMetrics Community API, daily BTC data to {LAST.isoformat()}"

# 1. the year of videos (hero): daily BTC, 2025-12-01 onward; video markers are added by the page
add(id="year", title="BTC price while the 164 videos were published",
    subtitle="Daily close, Dec 2025 to Dec 2026; each dot is a video",
    x="time", y="linear", fmt="usd",
    series=[{"name": "BTC daily close", "slot": 1,
             "data": [[day_num(D[i]), sig(P[i], 5)] for i in range(N) if D[i] >= dt.date(2025, 12, 1)]}],
    source=SRC_CM, items=[])

# 2. Bull Market Support Band
s19 = dt.date(2019, 1, 1)
add(id="bmsb", title="Bull Market Support Band", subtitle="BTC weekly close vs 20-week SMA and 21-week EMA, log scale",
    x="time", y="log", fmt="usd", band=[1, 2],
    series=[{"name": "BTC weekly close", "slot": 0, "data": wser(WP, s19, 5)},
            {"name": "20-week SMA", "slot": 1, "data": wser(w20, s19, 5)},
            {"name": "21-week EMA", "slot": 2, "data": wser(w21e, s19, 5)}],
    source=SRC_CM,
    read="Price above the shaded band = bull-market trend; below it the same band acts as resistance (his Bear Market Resistance Band).",
    items=["Bull Market Support Band (20W SMA + 21W EMA)", "Bear Market Resistance Band", "20-Week SMA", "21-Week EMA"])

# 3. 50W / 100W / 200W
s14 = dt.date(2014, 1, 1)
add(id="wma", title="50-, 100- and 200-week moving averages", subtitle="BTC weekly close, log scale",
    x="time", y="log", fmt="usd",
    series=[{"name": "BTC weekly close", "slot": 0, "data": wser(WP, s14, 5)},
            {"name": "50-week SMA", "slot": 1, "data": wser(w50, s14, 5)},
            {"name": "100-week SMA", "slot": 3, "data": wser(w100, s14, 5)},
            {"name": "200-week SMA", "slot": 2, "data": wser(w200, s14, 5)}],
    source=SRC_CM,
    read="His sequence: after BTC loses the 50-week SMA it has gone to the 100-week and then the 200-week SMA in each bear market.",
    items=["50-Week SMA", "100-Week SMA", "200-Week SMA"])

# 4. 50D / 200D with crosses
d50, d200, d100 = sma(P, 50), sma(P, 200), sma(P, 100)
cross_marks = []
for i in range(1, N):
    if None in (d50[i - 1], d200[i - 1], d50[i], d200[i]):
        continue
    if D[i] < dt.date(2023, 1, 1):
        continue
    if d50[i - 1] <= d200[i - 1] and d50[i] > d200[i]:
        cross_marks.append({"x": day_num(D[i]), "y": sig(d50[i], 5), "label": "Golden cross", "kind": "up"})
    elif d50[i - 1] >= d200[i - 1] and d50[i] < d200[i]:
        cross_marks.append({"x": day_num(D[i]), "y": sig(d50[i], 5), "label": "Death cross", "kind": "down"})
s23 = dt.date(2023, 1, 1)
add(id="dma", title="200-day and 50-day moving averages", subtitle="BTC daily close since 2023, log scale; markers = 50D/200D crosses",
    x="time", y="log", fmt="usd",
    series=[{"name": "BTC daily close", "slot": 0, "data": [[day_num(D[i]), sig(P[i], 5)] for i in range(N) if D[i] >= s23]},
            {"name": "50-day SMA", "slot": 1, "data": [[day_num(D[i]), sig(d50[i], 5)] for i in range(N) if D[i] >= s23]},
            {"name": "200-day SMA", "slot": 2, "data": [[day_num(D[i]), sig(d200[i], 5)] for i in range(N) if D[i] >= s23]}],
    marks=cross_marks, source=SRC_CM, markLegend={"up": "Golden cross", "down": "Death cross"},
    items=["200-Day SMA", "50-Day SMA", "Golden Cross / Death Cross (50D vs 200D)"])

# 5. Realized price  /  6. MVRV Z-score
mcap = [r.get("marketCap") for r in rows]
mvrv = [r.get("mvrv") for r in rows]
sply = [r.get("supplyCur") for r in rows]
rcap = [(m / v) if (m and v) else None for m, v in zip(mcap, mvrv)]
rprice = [(rc / s) if (rc and s) else None for rc, s in zip(rcap, sply)]
# MVRV Z-Score, standard convention: std of all market-cap history up to each date (expanding, no look-ahead)
z = []
_n, _mean, _m2 = 0, 0.0, 0.0
for m, rc in zip(mcap, rcap):
    if m:
        _n += 1
        _d = m - _mean
        _mean += _d / _n
        _m2 += _d * (m - _mean)
    sd_t = math.sqrt(_m2 / _n) if _n >= 30 else None
    z.append(((m - rc) / sd_t) if (m and rc and sd_t) else None)
s11 = dt.date(2011, 1, 1)
add(id="realized", title="Realized price", subtitle="BTC weekly close vs realized price (average on-chain cost basis), log scale",
    x="time", y="log", fmt="usd",
    series=[{"name": "BTC weekly close", "slot": 0, "data": wser(WP, s11, 5)},
            {"name": "Realized price", "slot": 1, "data": [[day_num(D[i]), sig(rprice[i], 5)] for i in W if D[i] >= s11 and rprice[i]]}],
    source=SRC_CM + " (realized cap = market cap / MVRV)",
    read="Bear markets of 2011, 2014-15, 2018 and 2022 all pushed price below the realized price; BTC fell below it again in December 2026.",
    items=["Realized Price"])
add(id="mvrvz", title="MVRV Z-Score", subtitle="(Market cap - realized cap) / standard deviation of market cap up to that date, weekly",
    x="time", y="linear", fmt="num1",
    series=[{"name": "MVRV Z-Score", "slot": 1, "data": [[day_num(D[i]), rnd(z[i], 2)] for i in W if D[i] >= s11 and z[i] is not None]}],
    refs=[{"y": 0, "label": "0: price at realized value"}, {"y": 7, "label": "7: historical top zone"}],
    source=SRC_CM + "; standard deviation over all history up to each date (standard convention)",
    read="On weekly closes, cycle peaks reached about 8.6 (2013), 8.9 (2017), 7.2 (2021) and 3.3 (2024-25); bear-market lows came with readings below zero, and the reading fell below zero again in December 2026.",
    items=["MVRV Z-Score"])

# 7. Puell multiple
iss = [r.get("issTotUsd") for r in rows]
iss365 = sma([v or 0.0 for v in iss], 365)
s12 = dt.date(2012, 1, 1)
add(id="puell", title="Puell Multiple", subtitle="Daily miner issuance (USD) / its 365-day average, weekly samples, log scale",
    x="time", y="log", fmt="num2",
    series=[{"name": "Puell Multiple", "slot": 1,
             "data": [[day_num(D[i]), rnd(iss[i] / iss365[i], 3)] for i in W if D[i] >= s12 and iss[i] and iss365[i]]}],
    refs=[{"y": 0.5, "label": "0.5: miner capitulation zone"}, {"y": 4, "label": "4: overheated"}],
    source=SRC_CM, items=["Puell Multiple"])

# 8. Quantile regression in log-log space
qx = [math.log10((D[i] - GENESIS).days) for i in W]
qy = [math.log10(P[i]) for i in W]


def tau_q(vals, tau):
    s = sorted(vals)
    return s[min(len(s) - 1, max(0, int(math.floor(tau * (len(s) - 1) + 0.5))))]


def loss(b, tau):
    res = [y - b * x for x, y in zip(qx, qy)]
    a = tau_q(res, tau)
    return sum((e - a) * (tau - (1 if e - a < 0 else 0)) for e in res), a


def fitq(tau):
    lo, hi = 2.0, 9.0
    g = (math.sqrt(5) - 1) / 2
    c, e = hi - g * (hi - lo), lo + g * (hi - lo)
    fc, fe = loss(c, tau)[0], loss(e, tau)[0]
    for _ in range(80):
        if fc < fe:
            hi, e, fe = e, c, fc
            c = hi - g * (hi - lo)
            fc = loss(c, tau)[0]
        else:
            lo, c, fc = c, e, fe
            e = lo + g * (hi - lo)
            fe = loss(e, tau)[0]
    b = (lo + hi) / 2
    return loss(b, tau)[1], b


TAUS = [0.01, 0.5, 0.99]
fits = {t: fitq(t) for t in TAUS}
qseries = [{"name": "BTC weekly close", "slot": 0, "data": wser(WP, s11, 5)}]
for k, t in enumerate(TAUS):
    a, b = fits[t]
    qseries.append({"name": f"{int(t * 100)}th percentile line", "slot": k + 1,
                    "data": [[day_num(D[i]), sig(10 ** (a + b * x), 5)] for i, x in zip(W, qx) if D[i] >= s11]})
add(id="quantiles", title="Power-law price quantiles", subtitle="Quantile regression of log price on log time since the genesis block, weekly, log scale",
    x="time", y="log", fmt="usd", series=qseries,
    source=SRC_CM + "; fit on weekly closes since Jul 2010",
    read=(f"Slopes: 1st percentile {fits[0.01][1]:.2f}, median {fits[0.5][1]:.2f}, 99th percentile {fits[0.99][1]:.2f}. "
          "The top line rises more slowly than the bottom line, so the range narrows over time."),
    items=["Price Quantiles / Quantile Regression", "Asymmetric Tail Curvature", "Power Law"])

# 9. Drawdown from ATH aligned at cycle tops
def window_max(a, b):
    cand = [i for i in range(N) if a <= D[i] <= b]
    return max(cand, key=lambda i: P[i])


tops = [("2013 top", window_max(dt.date(2013, 1, 1), dt.date(2013, 12, 31))),
        ("2017 top", window_max(dt.date(2017, 1, 1), dt.date(2017, 12, 31))),
        ("2021 top", window_max(dt.date(2021, 1, 1), dt.date(2021, 12, 31))),
        ("2025 top", window_max(dt.date(2024, 1, 1), dt.date(2026, 12, 31)))]
dd_series, cycle_table = [], []
for k, (label, ti) in enumerate(tops):
    pts = []
    for j in range(ti, min(N, ti + 760)):
        if (j - ti) % 2 == 0 or j == N - 1:
            pts.append([j - ti, rnd((P[j] / P[ti] - 1) * 100, 1)])
    lo = min(range(ti, min(N, ti + 600)), key=lambda q: P[q])
    cycle_table.append({"cycle": label, "top": D[ti].isoformat(), "top_price": round(P[ti]), "low": D[lo].isoformat(),
                        "low_price": round(P[lo]), "days": lo - ti, "drawdown": rnd((P[lo] / P[ti] - 1) * 100, 1)})
    dd_series.append({"name": f"{label} ({D[ti].strftime('%b %Y')})", "slot": k + 1, "data": pts})
add(id="drawdown", title="Bear markets aligned at the cycle top", subtitle="Drawdown from each cycle's peak daily close vs days since that peak",
    x="num", xLabel="days since top", y="linear", fmt="pct0", series=dd_series,
    refs=[{"y": -80, "label": ""}], source=SRC_CM, table=cycle_table,
    read="Previous cycle lows came 364-406 days after the top at -77% to -85%.",
    items=["Drawdown from All-Time High", "Time from Cycle Top / Bottom", "Time-Based Capitulation", "Price-Based Capitulation",
           "Bear Market Stages", "Capitulation Spiral (Final Capitulation)", "Cycle Low Timing Drift (Lows ~1 Month Earlier Each Cycle)"])

# 10. Midterm-year YTD ROI
mid = []
for k, yr in enumerate([2014, 2018, 2022, 2026]):
    bi = idx_on_or_before(dt.date(yr - 1, 12, 31))
    pts = []
    for j in range(bi + 1, N):
        if D[j].year != yr:
            break
        doy = D[j].timetuple().tm_yday
        if doy % 2 == 1 or j == N - 1:
            pts.append([doy, rnd((P[j] / P[bi] - 1) * 100, 1)])
    mid.append({"name": str(yr), "slot": k + 1, "data": pts})
add(id="midterm", title="Midterm-year returns", subtitle="BTC year-to-date return in each US midterm year",
    x="doy", y="linear", fmt="pct0", series=mid, refs=[{"y": 0, "label": ""}], source=SRC_CM,
    read="All four midterm years were down for the year: 2014 -56%, 2018 -74%, 2022 -64%, 2026 so far about -50%.",
    items=["Midterm-Year Returns", "Year-to-Date ROI", "Midterm-Year Bear Market Playbook", "Presidential-Cycle Returns"])

# 11. Monthly returns heatmap with Q4 column
hm = []
for yr in range(2013, LAST.year + 1):
    months = []
    for m in range(1, 13):
        start = dt.date(yr, m, 1)
        if start > LAST:
            months.append(None)
            continue
        pi_ = idx_on_or_before(start - dt.timedelta(days=1))
        nxt = dt.date(yr + (1 if m == 12 else 0), 1 if m == 12 else m + 1, 1)
        ei = idx_on_or_before(nxt - dt.timedelta(days=1))
        months.append(rnd((P[ei] / P[pi_] - 1) * 100, 1))
    q4 = None
    if dt.date(yr, 10, 1) <= LAST:
        q4 = rnd((P[idx_on_or_before(dt.date(yr, 12, 31))] / P[idx_on_or_before(dt.date(yr, 9, 30))] - 1) * 100, 1)
    hm.append({"year": yr, "m": months, "q4": q4, "partial": yr == LAST.year})
add(id="monthly", kind="heatmap", title="Monthly returns and Q4", subtitle="BTC % change per calendar month (close to close); 2026 is month-to-date in December",
    rows=hm, source=SRC_CM,
    items=["Monthly / Quarterly Seasonality", "Q4 Seasonal Weakness", "Consecutive Red Monthly Candles", "Weekly / Monthly Candle Close"])

# 12. Four-year cycle overview with halvings, tops and lows
cyc_marks = []
for h in ["2012-11-28", "2016-07-09", "2020-05-11", "2024-04-20"]:
    hi_ = idx_on_or_before(dt.date.fromisoformat(h))
    cyc_marks.append({"x": day_num(D[hi_]), "y": sig(P[hi_], 5), "label": f"Halving {D[hi_].strftime('%b %Y')}", "kind": "info"})
for row in cycle_table:
    t = dt.date.fromisoformat(row["top"])
    cyc_marks.append({"x": day_num(t), "y": row["top_price"], "label": f"Top {t.strftime('%b %Y')}", "kind": "down"})
    lo_ = dt.date.fromisoformat(row["low"])
    cyc_marks.append({"x": day_num(lo_), "y": row["low_price"],
                      "label": f"Low {lo_.strftime('%b %Y')}" + (" (so far)" if row["cycle"] == "2025 top" else ""), "kind": "up"})
add(id="fouryear", title="The four-year cycle", subtitle="BTC weekly close since 2012 with halvings, cycle tops and cycle lows, log scale",
    x="time", y="log", fmt="usd",
    series=[{"name": "BTC weekly close", "slot": 1, "data": wser(WP, s12, 5)}],
    marks=cyc_marks, source=SRC_CM,
    read="Tops came 12-18 months after each halving; lows came about a year after each top, around the end of the US midterm year (Jan 2015, Dec 2018, Nov 2022).",
    markLegend={"info": "Halving", "up": "Cycle low", "down": "Cycle top"},
    items=["4-Year Cycle", "Halving Cycle ROI"])

# 12b. Pi Cycle Top (111D SMA vs 2 x 350D SMA)
s111, s350 = sma(P, 111), sma(P, 350)
pi_marks = []
for i in range(1, N):
    if None in (s111[i - 1], s350[i - 1], s111[i], s350[i]):
        continue
    if s111[i - 1] <= 2 * s350[i - 1] and s111[i] > 2 * s350[i]:
        pi_marks.append({"x": day_num(D[i]), "y": sig(s111[i], 5), "label": f"111D crossed above 2x350D ({D[i].strftime('%d %b %Y')})", "kind": "down"})
add(id="picycle", title="Pi Cycle Top indicator", subtitle="BTC weekly close vs the 111-day SMA and twice the 350-day SMA, log scale",
    x="time", y="log", fmt="usd",
    series=[{"name": "BTC weekly close", "slot": 0, "data": wser(WP, s12, 5)},
            {"name": "111-day SMA", "slot": 1, "data": [[day_num(D[i]), sig(s111[i], 5)] for i in W if D[i] >= s12 and s111[i]]},
            {"name": "2 x 350-day SMA", "slot": 2, "data": [[day_num(D[i]), sig(2 * s350[i], 5)] for i in W if D[i] >= s12 and s350[i]]}],
    marks=pi_marks, markLegend={"down": "Crossing (top signal)"}, source=SRC_CM,
    read="The 111-day SMA crossed above twice the 350-day SMA in April and December 2013, December 2017 and April 2021. It did not cross in 2019 or in the 2024-25 cycle.",
    items=["Pi Cycle Top Indicator"])

# 13. ROI after cycle bottoms
broi = []
for k, row in enumerate(cycle_table[:3]):
    bi = D.index(dt.date.fromisoformat(row["low"]))
    pts = [[j - bi, sig(P[j] / P[bi], 4)] for j in range(bi, min(N, bi + 1100)) if (j - bi) % 4 == 0]
    broi.append({"name": f"From {D[bi].strftime('%b %Y')} low", "slot": k + 1, "data": pts})
add(id="bottomroi", title="ROI after cycle bottoms", subtitle="Multiple of the cycle-low price vs days since the low, log scale",
    x="num", xLabel="days since cycle low", y="log", fmt="mult", series=broi, source=SRC_CM,
    read="Each recovery has produced a smaller multiple over the same number of days.",
    items=["ROI After Cycle Bottom"])

# 14. ETH/BTC
eb = load_cache("binance_ethbtc_1d_v1.json")
eth = []
for row in eb:
    x = dt.datetime.fromtimestamp(row["time"], dt.timezone.utc).date()
    if x.weekday() == 6 or row is eb[-1]:
        eth.append([day_num(x), sig(row["value"], 4)])
add(id="ethbtc", title="ETH/BTC", subtitle="Ether priced in bitcoin, weekly close (Binance)",
    x="time", y="linear", fmt="ratio4", series=[{"name": "ETH/BTC", "slot": 1, "data": eth}],
    source="Binance ETH/BTC daily close, sampled weekly",
    items=["Altcoin/BTC Pairs", "Ethereum Price (ETH/USD)", "Rotate Altcoins into BTC"])


# ------------------------------------------------------------------ Yahoo weekly markets
def yahoo(name):
    r = json.load(open(os.path.join(SRC, "yahoo", f"{name}.json"), encoding="utf-8"))["chart"]["result"][0]
    out = []
    for t_, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]):
        if c:
            out.append((dt.datetime.fromtimestamp(t_, dt.timezone.utc).date(), c))
    return out


def value_near(series, day, maxgap=10):
    best = None
    for x, v in series:
        if x <= day:
            best = (x, v)
        else:
            break
    if best and (day - best[0]).days <= maxgap:
        return best[1]
    return None


gold, silver, dxy, spx, ndx = yahoo("gold"), yahoo("silver"), yahoo("dxy"), yahoo("spx"), yahoo("nasdaq")

# 15. BTC/Gold ratio
bg = []
for i in W:
    if D[i] < dt.date(2017, 1, 1):
        continue
    g = value_near(gold, D[i])
    if g:
        bg.append([day_num(D[i]), sig(P[i] / g, 4)])
add(id="btcgold", title="BTC priced in gold", subtitle="Ounces of gold per bitcoin, weekly, log scale",
    x="time", y="log", fmt="oz", series=[{"name": "BTC / gold", "slot": 1, "data": bg}],
    source="CoinMetrics BTC; Yahoo Finance gold futures (GC=F), weekly", items=["BTC/Gold Ratio"])

# 16. BTC vs gold vs silver vs S&P 500, indexed
base_day = dt.date(2025, 1, 5)


def indexed(series_fn, start=base_day):
    pts, base = [], None
    for i in W:
        if D[i] < start:
            continue
        v = series_fn(D[i], i)
        if v is None:
            continue
        if base is None:
            base = v
        pts.append([day_num(D[i]), rnd(v / base * 100, 1)])
    return pts


add(id="markets", title="BTC vs stocks and metals since January 2025", subtitle="Weekly closes indexed to 100 on 5 Jan 2025",
    x="time", y="linear", fmt="idx",
    series=[{"name": "BTC", "slot": 1, "data": indexed(lambda day, i: P[i])},
            {"name": "S&P 500", "slot": 2, "data": indexed(lambda day, i: value_near(spx, day))},
            {"name": "Nasdaq", "slot": 7, "data": indexed(lambda day, i: value_near(ndx, day))},
            {"name": "Gold", "slot": 3, "data": indexed(lambda day, i: value_near(gold, day))},
            {"name": "Silver", "slot": 4, "data": indexed(lambda day, i: value_near(silver, day))}],
    refs=[{"y": 100, "label": ""}], source="CoinMetrics BTC; Yahoo Finance ^GSPC, ^IXIC, GC=F, SI=F weekly",
    items=["S&P 500", "Nasdaq", "BTC vs S&P 500 / Nasdaq", "Gold", "Silver"])

# 17. DXY
add(id="dxy", title="US Dollar Index (DXY)", subtitle="Weekly close since 2017",
    x="time", y="linear", fmt="num1",
    series=[{"name": "DXY", "slot": 1, "data": [[day_num(x), rnd(v, 2)] for x, v in dxy]}],
    refs=[{"y": 106.5, "label": "106-107: level he flagged"}],
    source="Yahoo Finance DX-Y.NYB weekly", items=["DXY (US Dollar Index)"])


# ------------------------------------------------------------------ FRED macro
def fred(sid):
    out = []
    with open(os.path.join(SRC, "fred", f"fred_{sid}.csv"), encoding="utf-8") as fh:
        rd = csv.reader(fh)
        next(rd)
        for d_, v in rd:
            if v not in ("", "."):
                out.append((dt.date.fromisoformat(d_), float(v)))
    return out


def monthly_avg(series):
    acc = {}
    for x, v in series:
        acc.setdefault((x.year, x.month), []).append(v)
    return [(dt.date(y, m, 1), sum(v) / len(v)) for (y, m), v in sorted(acc.items())]


def yoy(series):
    m = dict(series)
    return [(x, (v / m[dt.date(x.year - 1, x.month, 1)] - 1) * 100) for x, v in series if dt.date(x.year - 1, x.month, 1) in m]


M0 = dt.date(2006, 1, 1)


def fs(series, n=2):
    return [[day_num(x), rnd(v, n)] for x, v in series if x >= M0]


un, cpi, ff = fred("UNRATE"), fred("CPIAUCSL"), fred("FEDFUNDS")
yc, yc3 = monthly_avg(fred("T10Y2Y")), monthly_avg(fred("T10Y3M"))
m2 = fred("M2SL")
add(id="unemployment", title="US unemployment rate", subtitle="Monthly, % of labor force (FRED UNRATE)",
    x="time", y="linear", fmt="pct1", series=[{"name": "Unemployment rate", "slot": 1, "data": fs(un)}],
    source=f"FRED UNRATE to {un[-1][0].isoformat()}",
    items=["Unemployment Rate", "Sahm Rule", "Nonfarm Payrolls / Jobs Report", "JOLTS (Hires, Job Openings, Layoffs & Discharges)", "Recession Risk"])
add(id="inflation", title="Inflation and the Fed funds rate", subtitle="CPI year-over-year % and effective Fed funds rate %, monthly",
    x="time", y="linear", fmt="pct1",
    series=[{"name": "CPI inflation (YoY)", "slot": 1, "data": fs(yoy(cpi))},
            {"name": "Fed funds rate", "slot": 2, "data": fs(ff)}],
    refs=[{"y": 2, "label": "2% inflation target"}], source=f"FRED CPIAUCSL and FEDFUNDS to {ff[-1][0].isoformat()}",
    items=["CPI Inflation", "Fed Funds Rate / FOMC Decisions"])
add(id="yieldcurve", title="Yield curve", subtitle="10-year minus 2-year and 10-year minus 3-month Treasury spreads, monthly average",
    x="time", y="linear", fmt="pp",
    series=[{"name": "10Y - 2Y", "slot": 1, "data": fs(yc)}, {"name": "10Y - 3M", "slot": 2, "data": fs(yc3)}],
    refs=[{"y": 0, "label": "below 0 = inverted"}], source=f"FRED T10Y2Y and T10Y3M to {yc[-1][0].isoformat()}",
    items=["Yield Curve (10Y-2Y / 10Y-3M)", "10-Year Treasury Yield", "2-Year Treasury Yield"])
add(id="m2", title="US M2 money supply growth", subtitle="Year-over-year %, monthly (FRED M2SL)",
    x="time", y="linear", fmt="pct1", series=[{"name": "M2 growth (YoY)", "slot": 1, "data": fs(yoy(m2))}],
    refs=[{"y": 0, "label": ""}], source=f"FRED M2SL to {m2[-1][0].isoformat()}",
    items=["M2 Money Supply / Global Liquidity", "Stablecoin Market Cap"])

# 18. Fear & Greed (365 days)
fg = load_cache("alternative_fng_365.json")
add(id="fng", title="Crypto Fear & Greed Index", subtitle="Daily, last 365 days (0 = extreme fear, 100 = extreme greed)",
    x="time", y="linear", fmt="num0", ymin=0, ymax=100,
    series=[{"name": "Fear & Greed", "slot": 1, "data": [[day_num(dt.date.fromisoformat(h["date"])), h["value"]] for h in fg["history"]]}],
    refs=[{"y": 25, "label": "25: extreme fear"}, {"y": 75, "label": "75: extreme greed"}],
    source="Alternative.me Crypto Fear & Greed Index", items=["Fear & Greed Index"])

meta = {"built": dt.date.today().isoformat(), "btc_last_date": LAST.isoformat(), "btc_last_price": round(P[-1]),
        "latest": {"sma20w": round(w20[-1]), "ema21w": round(w21e[-1]), "sma50w": round(w50[-1]), "sma200w": round(w200[-1]),
                   "sma50d": round(d50[-1]), "sma200d": round(d200[-1]), "realized": round(rprice[-1]), "mvrvz": rnd(z[-1], 2),
                   "puell": rnd(iss[-1] / iss365[-1], 3), "q01": round(10 ** (fits[0.01][0] + fits[0.01][1] * qx[-1])),
                   "q50": round(10 ** (fits[0.5][0] + fits[0.5][1] * qx[-1])), "q99": round(10 ** (fits[0.99][0] + fits[0.99][1] * qx[-1]))},
        "cycles": cycle_table}
with open(os.path.join(HERE, "charts.json"), "w", encoding="utf-8") as fh:
    fh.write("[\n")
    fh.write(json.dumps({"id": "meta", "kind": "meta", **meta}, separators=(",", ":")))
    for c in charts:
        fh.write(",\n" + json.dumps(c, separators=(",", ":"), ensure_ascii=False))
    fh.write("\n]\n")
print("charts:", [c["id"] for c in charts], os.path.getsize(os.path.join(HERE, "charts.json")), "bytes")
print(json.dumps(meta, indent=1))
