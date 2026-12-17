"""Build charts.json for the Cowen indicator report.

Open re-implementations computed from public data:
- CoinMetrics Community daily BTC history (dashboard cache .cache/coinmetrics_btc_daily_v1.json)
- Alternative.me Fear & Greed (dashboard cache), Binance ETH/BTC (dashboard cache)
- FRED CSV (UNRATE, CPIAUCSL, FEDFUNDS, T10Y2Y, M2SL) and Yahoo weekly gold (raw/ folder)
"""
import csv, json, math, os, datetime as dt

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "..", "..", ".cache")
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "charts.json")

def load_cache(name):
    with open(os.path.join(CACHE, name), encoding="utf-8") as f:
        d = json.load(f)
    return d.get("data", d) if isinstance(d, dict) else d

def ts(date_str):
    return int(dt.datetime.strptime(date_str[:10], "%Y-%m-%d").replace(tzinfo=dt.timezone.utc).timestamp())

def sig(v, n=4):
    if v is None or not math.isfinite(v):
        return None
    if v == 0:
        return 0
    return float(f"{v:.{n}g}")

def sma(vals, n):
    out, s, q = [], 0.0, []
    for v in vals:
        q.append(v); s += v
        if len(q) > n:
            s -= q.pop(0)
        out.append(s / n if len(q) == n else None)
    return out

def ema(vals, n):
    out, k, e = [], 2 / (n + 1), None
    for i, v in enumerate(vals):
        if i < n - 1:
            out.append(None); continue
        if e is None:
            e = sum(vals[i - n + 1:i + 1]) / n
        else:
            e = v * k + e * (1 - k)
        out.append(e)
    return out

# ---------------- BTC daily ----------------
rows = [r for r in load_cache("coinmetrics_btc_daily_v1.json") if r.get("price")]
for r in rows:
    r["d"] = dt.date.fromisoformat(r["date"])
    r["t"] = ts(r["date"])
LAST = rows[-1]
prices = [r["price"] for r in rows]

# Weekly closes = Sunday rows + latest partial week
weekly = [r for r in rows if r["d"].weekday() == 6]
if weekly[-1] is not LAST:
    weekly.append(LAST)
wprice = [r["price"] for r in weekly]
w20 = sma(wprice, 20); w21e = ema(wprice, 21); w50 = sma(wprice, 50); w200 = sma(wprice, 200)

def wseries(vals, start, n=4):
    return [[r["t"], sig(v, n)] for r, v in zip(weekly, vals) if r["date"] >= start and v is not None]

charts = []
def add(**kw):
    kw.setdefault("refLines", []); kw.setdefault("markers", [])
    charts.append(kw)

SRC_CM = "CoinMetrics Community API, daily BTC data to " + LAST["date"]

add(id="bmsb", title="Bull Market Support Band", subtitle="BTC weekly close vs 20-week SMA and 21-week EMA, log scale",
    yScale="log", yFormat="usd", xType="time", fill=[1, 2],
    series=[{"name": "BTC weekly close", "slot": "ink", "data": wseries(wprice, "2019-01-01")},
            {"name": "20-week SMA", "slot": 1, "data": wseries(w20, "2019-01-01")},
            {"name": "21-week EMA", "slot": 2, "data": wseries(w21e, "2019-01-01")}],
    source=SRC_CM, items=["Bull Market Support Band (20W SMA + 21W EMA)", "Bear Market Resistance Band", "20-Week SMA", "21-Week EMA"])

add(id="ma_long", title="50-week and 200-week moving averages", subtitle="BTC weekly close, log scale, since 2012",
    yScale="log", yFormat="usd", xType="time",
    series=[{"name": "BTC weekly close", "slot": "ink", "data": wseries(wprice, "2012-01-01")},
            {"name": "50-week SMA", "slot": 1, "data": wseries(w50, "2012-01-01")},
            {"name": "200-week SMA", "slot": 2, "data": wseries(w200, "2012-01-01")}],
    source=SRC_CM, items=["50-Week SMA", "200-Week SMA", "100-Week SMA"])

# Daily 50D / 200D + crosses
d50 = sma(prices, 50); d200 = sma(prices, 200)
crosses = []
for i in range(1, len(rows)):
    if None in (d50[i], d200[i], d50[i-1], d200[i-1]):
        continue
    if d50[i-1] <= d200[i-1] and d50[i] > d200[i]:
        crosses.append((rows[i], "Golden cross"))
    elif d50[i-1] >= d200[i-1] and d50[i] < d200[i]:
        crosses.append((rows[i], "Death cross"))
START_D = "2024-01-01"
def dseries(vals, start, step=2, n=4):
    out = []
    idx = [i for i, r in enumerate(rows) if r["date"] >= start]
    for j, i in enumerate(idx):
        if (j % step == 0 or i == len(rows) - 1) and vals[i] is not None:
            out.append([rows[i]["t"], sig(vals[i], n)])
    return out
add(id="ma_daily", title="50-day vs 200-day SMA (golden / death cross)", subtitle="BTC daily close since Jan 2024, log scale; dots mark crosses",
    yScale="log", yFormat="usd", xType="time",
    series=[{"name": "BTC daily close", "slot": "ink", "data": dseries(prices, START_D)},
            {"name": "50-day SMA", "slot": 1, "data": dseries(d50, START_D)},
            {"name": "200-day SMA", "slot": 2, "data": dseries(d200, START_D)}],
    markers=[{"x": r["t"], "y": sig(d50[rows.index(r)]), "label": f"{lab} {r['date']}"} for r, lab in crosses if r["date"] >= START_D],
    source=SRC_CM, items=["Golden Cross / Death Cross (50D vs 200D)", "200-Day SMA", "50-Day SMA", "100-Day SMA"])

# Realized price, MVRV-Z
rp, z = [], []
cnt = mean = m2 = 0.0
for r in rows:
    mc, mv, sup = r.get("marketCap"), r.get("mvrv"), r.get("supplyCur")
    rc = mc / mv if (mc and mv) else None
    r["rp"] = rc / sup if (rc and sup) else None
    if mc:
        cnt += 1; dlt = mc - mean; mean += dlt / cnt; m2 += dlt * (mc - mean)
        r["z"] = (mc - rc) / math.sqrt(m2 / cnt) if (rc and cnt >= 30 and m2 > 0) else None
    else:
        r["z"] = None
wrp = [r["rp"] for r in weekly]; wz = [r["z"] for r in weekly]
add(id="realized", title="Realized price", subtitle="BTC weekly close vs the network's average cost basis, log scale",
    yScale="log", yFormat="usd", xType="time",
    series=[{"name": "BTC weekly close", "slot": "ink", "data": wseries(wprice, "2012-01-01")},
            {"name": "Realized price", "slot": 1, "data": wseries(wrp, "2012-01-01")}],
    source=SRC_CM + " (realized cap = market cap / MVRV)", items=["Realized Price", "MVRV Ratio", "Short-Term Holder Realized Price"])
add(id="mvrvz", title="MVRV Z-Score", subtitle="(Market cap - realized cap) / standard deviation of market cap, weekly",
    yScale="linear", yFormat="num", xType="time",
    series=[{"name": "MVRV Z-Score", "slot": 1, "data": wseries(wz, "2012-01-01", 3)}],
    refLines=[{"y": 7, "label": "7 = historic top zone"}, {"y": 0.1, "label": "0.1 = historic bottom zone"}],
    source=SRC_CM, items=["MVRV Z-Score", "MVRV Ratio"])

# Puell
iss = [r.get("issTotUsd") or 0 for r in rows]
iss365 = sma(iss, 365)
for r, a in zip(rows, iss365):
    r["puell"] = (r.get("issTotUsd") / a) if (a and r.get("issTotUsd")) else None
add(id="puell", title="Puell Multiple", subtitle="Daily miner issuance in USD / its 365-day average, weekly, log scale",
    yScale="log", yFormat="num", xType="time",
    series=[{"name": "Puell Multiple", "slot": 1, "data": wseries([r["puell"] for r in weekly], "2012-01-01", 3)}],
    refLines=[{"y": 4, "label": "4 = historic top zone"}, {"y": 0.5, "label": "0.5 = historic bottom zone"}],
    source=SRC_CM, items=["Puell Multiple", "Thermocap Multiple"])

# Log regression (power-law fit, full history, display only)
G = dt.date(2009, 1, 3)
xs = [math.log10((r["d"] - G).days) for r in rows]; ys = [math.log10(r["price"]) for r in rows]
n = len(xs); mx = sum(xs) / n; my = sum(ys) / n
b = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs); a = my - b * mx
res = [y - (a + b * x) for x, y in zip(xs, ys)]; s = math.sqrt(sum(e * e for e in res) / n)
def fair(r, k=0.0):
    return 10 ** (a + b * math.log10((r["d"] - G).days) + k * s)
add(id="logreg", title="Logarithmic regression / power-law fair value", subtitle=f"log10(price) fitted on log10(days since genesis): slope {b:.2f}, residual sd {s:.2f} (fit on 2010–2026 data)",
    yScale="log", yFormat="usd", xType="time", fill=[2, 3],
    series=[{"name": "BTC weekly close", "slot": "ink", "data": wseries(wprice, "2012-01-01")},
            {"name": "Fair value (regression)", "slot": 1, "data": [[r["t"], sig(fair(r))] for r in weekly if r["date"] >= "2012-01-01"]},
            {"name": "+2 sd band", "slot": 2, "data": [[r["t"], sig(fair(r, 2))] for r in weekly if r["date"] >= "2012-01-01"]},
            {"name": "-1 sd band", "slot": 3, "data": [[r["t"], sig(fair(r, -1))] for r in weekly if r["date"] >= "2012-01-01"]}],
    source=SRC_CM + "; open re-implementation, bands refit as data arrives", items=["Logarithmic Regression Bands", "Fair Value Log Regression", "Power Law", "Price Quantiles / Quantile Regression", "Bitcoin Rainbow Chart", "Asymmetric Tail Curvature"])

# Cycle tops -> drawdown aligned by days since top
def max_in(a_, b_):
    sub = [r for r in rows if a_ <= r["date"] <= b_]
    return max(sub, key=lambda r: r["price"])
def min_in(a_, b_):
    sub = [r for r in rows if a_ <= r["date"] <= b_]
    return min(sub, key=lambda r: r["price"])
cycles = [("2013 top", max_in("2013-06-01", "2014-06-30")), ("2017 top", max_in("2017-06-01", "2018-06-30")),
          ("2021 top", max_in("2021-06-01", "2022-06-30")), ("2025 top", max_in("2025-01-01", "2026-06-30"))]
dd_series, cycle_table = [], []
for k, (lab, top) in enumerate(cycles):
    i0 = rows.index(top); pts = []; low = top; low_day = 0
    for r in rows[i0:]:
        day = (r["d"] - top["d"]).days
        if day > 1100: break
        ddv = (r["price"] / top["price"] - 1) * 100
        if r["price"] < low["price"]: low = r; low_day = day
        if day % 3 == 0 or r is LAST:
            pts.append([day, round(ddv, 1)])
    dd_series.append({"name": f"{lab} ({top['date'][:7]})", "slot": k + 1, "data": pts})
    cycle_table.append({"cycle": lab, "top_date": top["date"], "top_price": round(top["price"]), "low_date": low["date"],
                        "low_price": round(low["price"]), "days_top_to_low": low_day, "drawdown_pct": round((low["price"] / top["price"] - 1) * 100, 1),
                        "ongoing": lab == "2025 top"})
add(id="drawdown", title="Bear markets compared: drawdown from the cycle top", subtitle="% below each cycle's peak daily close, aligned by days since the top",
    yScale="linear", yFormat="pct", xType="days", series=dd_series, source=SRC_CM,
    items=["Drawdown from All-Time High", "Time from Cycle Top / Bottom", "4-Year Cycle", "Bear Market Stages", "Time-Based Capitulation", "Lengthening Cycles / Diminishing Returns"],
    table=cycle_table)

# Halving-aligned ROI
halvings = [("2012 halving", "2012-11-28"), ("2016 halving", "2016-07-09"), ("2020 halving", "2020-05-11"), ("2024 halving", "2024-04-20")]
hv = []
for k, (lab, hd) in enumerate(halvings):
    i0 = next(i for i, r in enumerate(rows) if r["date"] >= hd); base = rows[i0]["price"]; pts = []
    for r in rows[i0:]:
        day = (r["d"] - rows[i0]["d"]).days
        if day > 1460: break
        if day % 4 == 0 or r is LAST:
            pts.append([day, sig(r["price"] / base, 3)])
    hv.append({"name": lab, "slot": k + 1, "data": pts})
add(id="halving", title="Halving cycles compared: return since each halving", subtitle="Price multiple of the halving-day close, log scale (1 = halving price)",
    yScale="log", yFormat="x", xType="days", series=hv, refLines=[{"y": 1, "label": "Halving-day price"}], source=SRC_CM,
    items=["Halving Cycle ROI", "ROI After Cycle Bottom", "4-Year Cycle", "Lengthening Cycles / Diminishing Returns"])

# Midterm-year YTD
mid = []
for k, yr in enumerate([2014, 2018, 2022, 2026]):
    prev = [r for r in rows if r["date"] < f"{yr}-01-01"][-1]["price"]; pts = []
    for r in rows:
        if r["d"].year == yr:
            doy = r["d"].timetuple().tm_yday
            if doy % 2 == 0 or r is LAST or r["d"] == dt.date(yr, 12, 31):
                pts.append([doy, round((r["price"] / prev - 1) * 100, 1)])
    mid.append({"name": str(yr), "slot": k + 1, "data": pts})
add(id="midterm", title="Midterm-year returns", subtitle="BTC year-to-date return in each US midterm-election year, by day of year",
    yScale="linear", yFormat="pct", xType="doy", series=mid, refLines=[{"y": 0, "label": ""}], source=SRC_CM,
    items=["Midterm-Year Returns", "Midterm-Year Bear Market Playbook", "Presidential-Cycle Returns", "Year-to-Date ROI", "Monthly / Quarterly Seasonality"])

# Q4 returns by year
q4 = []
for yr in range(2011, 2027):
    try:
        start = [r for r in rows if r["date"] <= f"{yr}-09-30"][-1]["price"]
        endr = [r for r in rows if r["date"] <= f"{yr}-12-31"][-1]
    except IndexError:
        continue
    q4.append({"label": str(yr) + (" (to " + endr["date"][5:] + ")" if endr is LAST else ""), "value": round((endr["price"] / start - 1) * 100, 1),
               "midterm": yr % 4 == 2})
charts.append({"id": "q4", "kind": "bar", "title": "Q4 return by year", "subtitle": "BTC change from 30 Sep to 31 Dec; midterm years marked",
               "yFormat": "pct", "bars": q4, "source": SRC_CM, "items": ["Q4 Seasonal Weakness", "Monthly / Quarterly Seasonality"], "refLines": [], "markers": []})

# ETH/BTC
eb = load_cache("binance_ethbtc_1d_v1.json")
ebw = [p for p in eb if dt.datetime.fromtimestamp(p["time"], dt.timezone.utc).weekday() == 6]
add(id="ethbtc", title="ETH/BTC", subtitle="Weekly close since 2017 (Binance)", yScale="linear", yFormat="num4", xType="time",
    series=[{"name": "ETH/BTC", "slot": 1, "data": [[p["time"], sig(p["value"], 4)] for p in ebw]}],
    source="Binance ETH/BTC daily closes", items=["ETH/BTC", "Altcoin/BTC Pairs", "Rotate Altcoins into BTC", "Bitcoin Dominance"])

# Fear & greed
fg = load_cache("alternative_fng_365.json")
fgh = fg["history"] if isinstance(fg, dict) else fg
add(id="fng", title="Crypto Fear & Greed Index", subtitle="Daily, last 365 days (0 = extreme fear, 100 = extreme greed)", yScale="linear", yFormat="num", xType="time",
    series=[{"name": "Fear & Greed", "slot": 1, "data": [[p["time"], p["value"]] for p in fgh]}],
    refLines=[{"y": 75, "label": "75 extreme greed"}, {"y": 25, "label": "25 extreme fear"}], yMin=0, yMax=100,
    source="Alternative.me Fear & Greed Index", items=["Fear & Greed Index", "Social Risk", "Social Interest (YouTube Views / Google Trends / App Rank)"])

# ---------------- Macro (FRED) ----------------
def fred(sid):
    with open(os.path.join(RAW, f"{sid}.csv"), encoding="utf-8") as f:
        rd = csv.reader(f); next(rd)
        return [(d, float(v)) for d, v in rd if v not in (".", "")]
un = fred("UNRATE"); cpi = fred("CPIAUCSL"); ff = fred("FEDFUNDS"); yc = fred("T10Y2Y"); m2 = fred("M2SL")
def yoy(series):
    return [(series[i][0], (series[i][1] / series[i - 12][1] - 1) * 100) for i in range(12, len(series))]
SINCE = "2015-01-01"
def fs(series, n=3, step=1):
    return [[ts(d), sig(v, n)] for i, (d, v) in enumerate(series) if d >= SINCE and i % step == 0]
add(id="unrate", title="US unemployment rate", subtitle="Monthly, % (FRED UNRATE)", yScale="linear", yFormat="pct1", xType="time",
    series=[{"name": "Unemployment rate", "slot": 1, "data": fs(un)}], source="FRED UNRATE to " + un[-1][0], items=["Unemployment Rate", "Sahm Rule", "Nonfarm Payrolls / Jobs Report", "Recession Risk", "Business Cycle Framework"])
add(id="cpi", title="US CPI inflation", subtitle="Year-over-year %, monthly (FRED CPIAUCSL)", yScale="linear", yFormat="pct1", xType="time",
    series=[{"name": "CPI YoY", "slot": 1, "data": fs(yoy(cpi))}], refLines=[{"y": 2, "label": "2% Fed target"}], source="FRED CPIAUCSL to " + cpi[-1][0], items=["CPI Inflation", "PCE Inflation"])
add(id="fedfunds", title="Fed funds rate", subtitle="Effective rate, monthly % (FRED FEDFUNDS)", yScale="linear", yFormat="pct1", xType="time",
    series=[{"name": "Fed funds", "slot": 1, "data": fs(ff)}], source="FRED FEDFUNDS to " + ff[-1][0], items=["Fed Funds Rate / FOMC Decisions", "Fed Balance Sheet / QT / QE"])
add(id="yieldcurve", title="Yield curve: 10-year minus 2-year", subtitle="Percentage points, daily sampled weekly (FRED T10Y2Y)", yScale="linear", yFormat="pp", xType="time",
    series=[{"name": "10Y - 2Y", "slot": 1, "data": fs(yc, 3, 5)}], refLines=[{"y": 0, "label": "0 = inverted below"}], source="FRED T10Y2Y to " + yc[-1][0], items=["Yield Curve (10Y-2Y / 10Y-3M)", "10-Year Treasury Yield", "Recession Risk"])
add(id="m2", title="US M2 money supply growth", subtitle="Year-over-year %, monthly (FRED M2SL)", yScale="linear", yFormat="pct1", xType="time",
    series=[{"name": "M2 YoY", "slot": 1, "data": fs(yoy(m2))}], refLines=[{"y": 0, "label": ""}], source="FRED M2SL to " + m2[-1][0], items=["M2 Money Supply / Global Liquidity", "Stablecoin Market Cap"])

# BTC / Gold
gj = json.load(open(os.path.join(RAW, "gold_weekly.json"), encoding="utf-8"))["chart"]["result"][0]
gold = {}
for t_, c in zip(gj["timestamp"], gj["indicators"]["quote"][0]["close"]):
    if c:
        gold[dt.datetime.fromtimestamp(t_, dt.timezone.utc).date()] = c
gd = sorted(gold)
def gold_on(d):
    lo, hi = 0, len(gd) - 1
    if d < gd[0]: return None
    while lo < hi:
        mid_ = (lo + hi + 1) // 2
        if gd[mid_] <= d: lo = mid_
        else: hi = mid_ - 1
    return gold[gd[lo]] if (d - gd[lo]).days <= 10 else None
bg = []
for r in weekly:
    if r["date"] >= "2013-01-01":
        g = gold_on(r["d"])
        if g: bg.append([r["t"], sig(r["price"] / g, 3)])
add(id="btcgold", title="BTC priced in gold", subtitle="Ounces of gold per bitcoin, weekly, log scale", yScale="log", yFormat="oz", xType="time",
    series=[{"name": "BTC / Gold", "slot": 1, "data": bg}], source="CoinMetrics BTC; Yahoo Finance COMEX gold futures (GC=F) weekly", items=["BTC/Gold Ratio", "Gold"])

meta = {"generated": dt.date.today().isoformat(), "btc_last_date": LAST["date"], "btc_last_price": round(LAST["price"]),
        "last": {"bmsb_20w": round(w20[-1]), "bmsb_21w": round(w21e[-1]), "sma50w": round(w50[-1]), "sma200w": round(w200[-1]),
                 "sma200d": round(d200[-1]), "sma50d": round(d50[-1]), "realized": round(LAST["rp"]), "mvrvz": round(LAST["z"], 2),
                 "puell": round(LAST["puell"], 3), "fair": round(fair(LAST))},
        "crosses_recent": [{"date": r["date"], "type": lab} for r, lab in crosses if r["date"] >= "2022-01-01"],
        "cycles": cycle_table, "logreg": {"slope": round(b, 3), "intercept": round(a, 3), "sd": round(s, 3)}}
with open(OUT, "w", encoding="utf-8") as f:
    json.dump({"meta": meta, "charts": charts}, f, ensure_ascii=False, separators=(",", ":"))
print(json.dumps(meta, indent=1))
print("charts", len(charts), "bytes", os.path.getsize(OUT))
