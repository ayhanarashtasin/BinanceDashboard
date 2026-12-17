"""Quick event-window checks of Cowen's tradable timing rules on cached CoinMetrics BTC daily data (pure Python).
Usage: python strategy_checks.py <path to coinmetrics_btc_daily_v1.json>
"""
import json, math, sys, datetime as dt

raw = json.load(open(sys.argv[1], encoding="utf-8"))
rows = raw if isinstance(raw, list) else (raw.get("rows") or raw.get("data"))
P = {dt.date.fromisoformat(r["date"]): r["price"] for r in rows if r.get("price")}
D = sorted(P); prices = [P[d] for d in D]; idx = {d: i for i, d in enumerate(D)}; LAST = D[-1]

def px(day):
    while day not in idx:
        day -= dt.timedelta(days=1)
    return P[day]

# causal price risk (port of computeCausalPriceRisk: SMA374, exponent 0.395, expanding min/max)
MA, EXP = 374, 0.395
risk = [None] * len(prices); s = 0.0; lo, hi = float("inf"), float("-inf")
for i, p in enumerate(prices):
    s += p
    if i >= MA: s -= prices[i - MA]
    if i >= MA - 1:
        r = math.log(p / (s / MA)) * (i + 1) ** EXP
        lo, hi = min(lo, r), max(hi, r)
        risk[i] = (r - lo) / (hi - lo) if hi > lo else None
print("== A. Causal price-risk (open approximation) at cycle extremes")
for lab, d in (("top 2013-12-04", "2013-12-04"), ("low 2015-01-14", "2015-01-14"), ("top 2017-12-16", "2017-12-16"),
               ("low 2018-12-15", "2018-12-15"), ("top 2021-11-08", "2021-11-08"), ("low 2022-11-09", "2022-11-09"),
               ("top 2025-10-06", "2025-10-06"), ("low-so-far 2026-12-05", "2026-12-05"), ("latest", LAST.isoformat())):
    i = idx[dt.date.fromisoformat(d)]
    print("  %-22s price-risk %.3f" % (lab, risk[i]))
mx = {}
for y0, y1 in ((2013, 2014), (2017, 2018), (2021, 2022), (2024, 2026)):
    sub = [(risk[i], D[i]) for i in range(len(D)) if risk[i] is not None and y0 <= D[i].year <= y1]
    m = max(sub)
    mx[y0] = m
    print("  max price-risk %d-%d: %.3f on %s" % (y0, y1, m[0], m[1]))

def weekly(d0, d1):
    out, d = [], d0
    while d <= min(d1, LAST):
        out.append(d); d += dt.timedelta(days=7)
    return out

def dca_cost(d0, d1):
    ws = weekly(d0, d1)
    btc = sum(1.0 / px(d) for d in ws)
    return len(ws) / btc  # average cost per BTC for equal $ buys

print("\n== B. Weekly DCA over each half-year: average cost vs price 12 and 24 months after the window ends")
phase = {0: "halving", 1: "post-halving", 2: "midterm", 3: "pre-halving"}
res = {}
for y in range(2012, 2027):
    for half, (a, b) in (("H1", (dt.date(y, 1, 1), dt.date(y, 6, 30))), ("H2", (dt.date(y, 7, 1), dt.date(y, 12, 31)))):
        if a > LAST: continue
        c = dca_cost(a, b)
        e12, e24 = b + dt.timedelta(days=365), b + dt.timedelta(days=730)
        r12 = px(e12) / c - 1 if e12 <= LAST else None
        r24 = px(e24) / c - 1 if e24 <= LAST else None
        res[(y, half)] = (c, r12, r24)
for ph in ("midterm", "pre-halving", "halving", "post-halving"):
    for half in ("H1", "H2"):
        items = [(y, res[(y, half)]) for y in range(2012, 2027) if phase[y % 4] == ph and (y, half) in res]
        txt = "; ".join("%d avg $%.0f -> +12m %s, +24m %s" % (y, c, "n/a" if r12 is None else "%+.0f%%" % (100 * r12), "n/a" if r24 is None else "%+.0f%%" % (100 * r24)) for y, (c, r12, r24) in items)
        print("  %-12s %s: %s" % (ph, half, txt))

print("\n== C. Cycle-timed exit: sell all BTC on 1 Oct of post-halving year, rebuy with weekly DCA Jul-Dec of midterm year")
for y in (2013, 2017, 2021, 2025):
    sell = px(dt.date(y, 10, 1))
    rebuy = dca_cost(dt.date(y + 1, 7, 1), dt.date(y + 1, 12, 31))
    sell_spread = sum(px(d) for d in weekly(dt.date(y, 10, 1), dt.date(y, 12, 31))) / len(weekly(dt.date(y, 10, 1), dt.date(y, 12, 31)))
    partial = "(rebuy window incomplete, to %s)" % LAST if dt.date(y + 1, 12, 31) > LAST else ""
    print("  %d: sell 1 Oct $%.0f -> rebuy avg $%.0f => BTC x%.2f ; selling weekly over Q4 avg $%.0f => BTC x%.2f %s" % (
        y, sell, rebuy, sell / rebuy, sell_spread, sell_spread / rebuy, partial))

print("\n== D. 'Buy after confirmed low': first close >= 1.25x the running minimum since the cycle top")
for top in ("2013-12-04", "2017-12-16", "2021-11-08", "2025-10-06"):
    t = idx[dt.date.fromisoformat(top)]
    runmin, signals = float("inf"), []
    armed = True
    for i in range(t, len(D)):
        if prices[i] < runmin:
            runmin = prices[i]; minday = D[i]; armed = True
        if armed and prices[i] >= 1.25 * runmin:
            later_low = min(prices[i:min(i + 730, len(D))])
            signals.append((D[i], prices[i], minday, runmin, later_low))
            armed = False  # re-arm only after a new lower low
        if D[i] > dt.date.fromisoformat(top) + dt.timedelta(days=760):
            break
    for d, p, md, m, ll in signals:
        tag = "FALSE (lower low later: $%.0f, %+.0f%% below signal)" % (ll, 100 * (ll / p - 1)) if ll < m * 0.999 else "held (no lower low within 2y)"
        print("  top %s: signal %s at $%.0f (+25%% off $%.0f low of %s) -> %s" % (top, d, p, m, md, tag))
