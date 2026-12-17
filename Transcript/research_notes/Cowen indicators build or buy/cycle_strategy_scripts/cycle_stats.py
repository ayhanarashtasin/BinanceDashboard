"""Quick descriptive + permutation checks of Cowen cycle/seasonality claims on cached CoinMetrics BTC daily data.
Pure Python (no numpy/scipy available). Usage: python cycle_stats.py <path to coinmetrics_btc_daily_v1.json>
"""
import json, math, random, sys, datetime as dt
from collections import defaultdict

random.seed(42)
raw = json.load(open(sys.argv[1], encoding="utf-8"))
rows = raw if isinstance(raw, list) else (raw.get("rows") or raw.get("data"))
P = {r["date"]: r["price"] for r in rows if r.get("price")}
dates = sorted(P)
D = [dt.date.fromisoformat(d) for d in dates]
prices = [P[d] for d in dates]
idx = {d: i for i, d in enumerate(D)}
LAST = D[-1]
print("data", D[0], "->", LAST, "n=", len(D), "last price", round(prices[-1], 2))

def px(day):
    """price on day, or the closest earlier available day"""
    while day not in idx:
        day -= dt.timedelta(days=1)
    return prices[idx[day]]

def fstat(groups):
    allv = [v for g in groups for v in g]
    m = sum(allv) / len(allv)
    ssb = sum(len(g) * (sum(g) / len(g) - m) ** 2 for g in groups if g)
    ssw = sum(sum((v - sum(g) / len(g)) ** 2 for v in g) for g in groups if g)
    k, n = len([g for g in groups if g]), len(allv)
    return (ssb / (k - 1)) / (ssw / (n - k)) if ssw > 0 else float("inf")

def perm_test(values, labels, nperm, stat="F"):
    keys = sorted(set(labels))
    def groups_of(lab):
        g = defaultdict(list)
        for v, l in zip(values, lab):
            g[l].append(v)
        return [g[k] for k in keys]
    obs = fstat(groups_of(labels))
    lab = list(labels)
    cnt = 0
    for _ in range(nperm):
        random.shuffle(lab)
        if fstat(groups_of(lab)) >= obs:
            cnt += 1
    return obs, (cnt + 1) / (nperm + 1)

def extreme_mean_perm(values, labels, nperm, which="min"):
    """Data-snooping-aware: P(min (or max) group mean under shuffles <= observed min)."""
    keys = sorted(set(labels))
    def ext(lab):
        g = defaultdict(list)
        for v, l in zip(values, lab):
            g[l].append(v)
        ms = [sum(g[k]) / len(g[k]) for k in keys]
        return min(ms) if which == "min" else max(ms)
    obs = ext(labels)
    lab = list(labels)
    cnt = 0
    for _ in range(nperm):
        random.shuffle(lab)
        e = ext(lab)
        if (which == "min" and e <= obs) or (which == "max" and e >= obs):
            cnt += 1
    return obs, (cnt + 1) / (nperm + 1)

# ---------- 1. Monthly seasonality (month-end to month-end, 2011-01 .. 2026-11) ----------
def month_end(y, m):
    nxt = dt.date(y + (m == 12), m % 12 + 1, 1)
    return nxt - dt.timedelta(days=1)

mrets, mlabels, myears = [], [], []
for y in range(2011, 2027):
    for m in range(1, 13):
        end = month_end(y, m)
        if end > LAST:
            continue
        prev_end = dt.date(y, m, 1) - dt.timedelta(days=1)
        r = px(end) / px(prev_end) - 1
        mrets.append(r); mlabels.append(m); myears.append(y)
print("\n== 1. Calendar-month returns 2011-01..%s (n=%d months)" % (month_end(myears[-1], mlabels[-1]), len(mrets)))
for m in range(1, 13):
    rs = sorted(r for r, l in zip(mrets, mlabels) if l == m)
    n = len(rs)
    med = rs[n // 2] if n % 2 else (rs[n // 2 - 1] + rs[n // 2]) / 2
    print("  month %2d n=%2d mean %+7.1f%% median %+6.1f%% up %3.0f%%" % (m, n, 100 * sum(rs) / n, 100 * med, 100 * sum(r > 0 for r in rs) / n))
logm = [math.log1p(r) for r in mrets]
F, p = perm_test(logm, mlabels, 10000)
print("  ANOVA-F on log monthly returns by calendar month: F=%.2f, permutation p=%.3f (10k shuffles)" % (F, p))
mn, pmin = extreme_mean_perm(logm, mlabels, 10000, "min")
mx, pmax = extreme_mean_perm(logm, mlabels, 10000, "max")
print("  worst-month mean log ret %.3f, snooping-aware p=%.3f; best-month %.3f, p=%.3f" % (mn, pmin, mx, pmax))

# ---------- 2. Quarter returns; Q4 by cycle phase ----------
def phase(y):
    return {0: "halving", 1: "post-halving", 2: "midterm", 3: "pre-halving"}[y % 4]
print("\n== 2. Q4 return by year (Sep 30 -> Dec 31)")
q4 = {}
for y in range(2011, 2026):
    q4[y] = px(dt.date(y, 12, 31)) / px(dt.date(y, 9, 30)) - 1
print("  " + ", ".join("%d(%s) %+.0f%%" % (y, phase(y)[:4], 100 * r) for y, r in q4.items()))
q4_2026 = px(LAST) / px(dt.date(2026, 9, 30)) - 1
print("  2026 (midterm) Q4-to-date (to %s): %+.1f%%" % (LAST, 100 * q4_2026))
for ph in ["halving", "post-halving", "midterm", "pre-halving"]:
    v = [r for y, r in q4.items() if phase(y) == ph]
    print("  Q4 mean %-12s n=%d %+.0f%% (values %s)" % (ph, len(v), 100 * sum(v) / len(v), ", ".join("%+.0f" % (100 * x) for x in v)))

# ---------- 3. Calendar-year returns by 4-year phase ----------
print("\n== 3. Calendar-year returns by 4-year phase")
yr = {y: px(dt.date(y, 12, 31)) / px(dt.date(y - 1, 12, 31)) - 1 for y in range(2011, 2026)}
for ph in ["halving", "post-halving", "midterm", "pre-halving"]:
    v = [(y, r) for y, r in yr.items() if phase(y) == ph]
    print("  %-12s %s | mean %+.0f%%" % (ph, ", ".join("%d %+.0f%%" % (y, 100 * r) for y, r in v), 100 * sum(r for _, r in v) / len(v)))
ytd26 = px(LAST) / px(dt.date(2025, 12, 31)) - 1
print("  2026 (midterm, out-of-sample) YTD to %s: %+.1f%%" % (LAST, 100 * ytd26))
ly = [math.log1p(r) for r in yr.values()]
F, p = perm_test(ly, [phase(y) for y in yr], 10000)
print("  ANOVA-F on log annual returns by phase (2011-2025, n=15): F=%.2f, permutation p=%.4f" % (F, p))
ly2 = ly + [math.log1p(ytd26)]
F2, p2 = perm_test(ly2, [phase(y) for y in yr] + ["midterm"], 10000)
print("  same incl. 2026 YTD as midterm (n=16): F=%.2f, permutation p=%.4f" % (F2, p2))
# midterm-year halves
for y in (2014, 2018, 2022, 2026):
    h1 = px(dt.date(y, 6, 30)) / px(dt.date(y - 1, 12, 31)) - 1
    end = min(dt.date(y, 12, 31), LAST)
    h2 = px(end) / px(dt.date(y, 6, 30)) - 1
    print("  midterm %d: H1 %+.0f%%, H2 %+.0f%% (to %s)" % (y, 100 * h1, 100 * h2, end))

# ---------- 4. Weekday and intra-month effects (daily log returns) ----------
print("\n== 4. Weekday / intra-month (daily log returns, CoinMetrics daily reference price)")
dr, wd, dom, dyear = [], [], [], []
for i in range(1, len(D)):
    if D[i] < dt.date(2011, 1, 1):
        continue
    dr.append(math.log(prices[i] / prices[i - 1])); wd.append(D[i].weekday()); dom.append(D[i].day); dyear.append(D[i].year)
names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
for half, lo, hi in (("2011-2018", 2011, 2018), ("2019-2026", 2019, 2026)):
    g = defaultdict(list)
    for r, w, y in zip(dr, wd, dyear):
        if lo <= y <= hi:
            g[w].append(r)
    print("  %s mean daily log ret (bp): %s" % (half, " ".join("%s %+.0f" % (names[w], 1e4 * sum(g[w]) / len(g[w])) for w in range(7))))
F, p = perm_test(dr, wd, 1000)
print("  weekday ANOVA-F full sample: F=%.2f, permutation p=%.3f (1k shuffles)" % (F, p))
sub = [(r, w) for r, w, y in zip(dr, wd, dyear) if y >= 2019]
F, p = perm_test([r for r, _ in sub], [w for _, w in sub], 1000)
print("  weekday ANOVA-F 2019+: F=%.2f, permutation p=%.3f" % (F, p))
bucket = [0 if d <= 7 else 1 if d <= 14 else 2 if d <= 21 else 3 for d in dom]
F, p = perm_test(dr, bucket, 1000)
g = defaultdict(list)
for r, b in zip(dr, bucket):
    g[b].append(r)
print("  day-of-month buckets (1-7, 8-14, 15-21, 22-end) mean bp: %s ; F=%.2f p=%.3f" % (" ".join("%+.0f" % (1e4 * sum(g[b]) / len(g[b])) for b in range(4)), F, p))

# ---------- 5. Cycle timing ----------
print("\n== 5. Cycle tops / lows (CoinMetrics daily close)")
def argext(a, b, f):
    a, b = dt.date.fromisoformat(a), min(dt.date.fromisoformat(b), LAST)
    best = None
    for i in range(idx[a], idx[b] + 1):
        if best is None or f(prices[i], prices[best]):
            best = i
    return D[best], prices[best]
pts = [("low", argext("2011-06-01", "2012-06-30", lambda x, y: x < y)),
       ("top", argext("2013-06-01", "2014-06-30", lambda x, y: x > y)),
       ("low", argext("2014-06-01", "2015-12-31", lambda x, y: x < y)),
       ("top", argext("2017-01-01", "2018-06-30", lambda x, y: x > y)),
       ("low", argext("2018-06-01", "2019-06-30", lambda x, y: x < y)),
       ("top", argext("2021-01-01", "2022-06-30", lambda x, y: x > y)),
       ("low", argext("2022-06-01", "2023-06-30", lambda x, y: x < y)),
       ("top", argext("2024-06-01", "2026-12-31", lambda x, y: x > y))]
top25 = pts[-1][1][0]
pts.append(("low-so-far", argext(top25.isoformat(), LAST.isoformat(), lambda x, y: x < y)))
halv = [dt.date(2012, 11, 28), dt.date(2016, 7, 9), dt.date(2020, 5, 11), dt.date(2024, 4, 20)]
for k in range(len(pts)):
    kind, (d, p_) = pts[k]
    extra = ""
    if k > 0:
        pd_, pp = pts[k - 1][1]
        extra = " | %d days after previous %s, change %+.0f%%" % ((d - pd_).days, pts[k - 1][0], 100 * (p_ / pp - 1))
    hv = [h for h in halv if h <= d]
    hs = " | day %d after halving %s" % ((d - hv[-1]).days, hv[-1]) if hv else ""
    print("  %-10s %s $%.2f%s%s" % (kind, d, p_, extra, hs))
print("  days since 2025 top on %s: %d; drawdown now %+.1f%%" % (LAST, (LAST - top25).days, 100 * (prices[-1] / pts[-2][1][1] - 1)))

# ---------- 6. First Fed hikes event study ----------
print("\n== 6. BTC after first Fed hikes (close on decision day = base)")
for label, d0 in (("Dec 2015 first hike", dt.date(2015, 12, 16)), ("Mar 2022 first hike", dt.date(2022, 3, 16)), ("Sep 2026 hike (date assumed 16 Sep)", dt.date(2026, 9, 16))):
    b = px(d0)
    out = []
    for h in (30, 90, 180, 365):
        t = d0 + dt.timedelta(days=h)
        if t <= LAST:
            out.append("+%dd %+.0f%%" % (h, 100 * (px(t) / b - 1)))
    lo_i = min(range(idx[d0], min(idx[d0] + 365, len(D) - 1) + 1), key=lambda i: prices[i])
    print("  %-36s base $%.0f; %s; min within 365d %+.0f%% on %s" % (label, b, ", ".join(out), 100 * (prices[lo_i] / b - 1), D[lo_i]))

# ---------- 7. DCA fairness demo (price-risk port of computeCausalPriceRisk) ----------
print("\n== 7. Fixed vs dynamic DCA: dashboard metric vs equal-budget terminal wealth (price-risk only, no fees, cash earns 0%)")
MA, EXP = 374, 0.395
risk = [None] * len(prices)
s = 0.0
lo, hi = float("inf"), float("-inf")
for i, p_ in enumerate(prices):
    s += p_
    if i >= MA:
        s -= prices[i - MA]
    if i >= MA - 1:
        ma = s / MA
        rawv = math.log(p_ / ma) * (i + 1) ** EXP
        lo, hi = min(lo, rawv), max(hi, rawv)
        risk[i] = (rawv - lo) / (hi - lo) if hi > lo else None

def dash_mult(r, cutoff=0.6):
    if r < 0.2: return 2.0
    if r < 0.35: return 1.5
    if r < 0.5: return 1.0
    if r <= cutoff: return 0.5
    return 0.0
def cowen26(r):
    if r < 0.1: return 3.0
    if r < 0.2: return 2.0
    if r < 0.3: return 1.0
    return 0.0

for start in ("2014-01-06", "2018-01-01", "2020-01-06", "2022-01-03"):
    d0 = dt.date.fromisoformat(start)
    mondays = []
    d = d0
    while d <= LAST:
        mondays.append(d); d += dt.timedelta(days=7)
    pend = prices[-1]
    # A fixed
    btcA = sum(100 / px(d) for d in mondays); invA = 100 * len(mondays)
    res = {"fixed": (invA, btcA * pend, invA)}
    for name, fn in (("dash-rule", dash_mult), ("cowen-2026", cowen26)):
        # unconstrained (dashboard style)
        inv = btc = 0.0
        for d in mondays:
            r = risk[idx[d]]; r = 0.5 if r is None else r
            amt = 100 * fn(r); inv += amt; btc += amt / px(d)
        # equal budget: $100/week deposits into cash, spend target capped by cash
        cash = btcE = 0.0
        for d in mondays:
            cash += 100
            r = risk[idx[d]]; r = 0.5 if r is None else r
            amt = min(100 * fn(r), cash); cash -= amt; btcE += amt / px(d)
        res[name] = (inv, btc * pend, invA, btcE * pend + cash, cash)
    fA = res["fixed"][1]
    line = "  start %s (%d buys, $%d deposited): fixed ROI %+.0f%% wealth $%.0f" % (start, len(mondays), invA, 100 * (fA / invA - 1), fA)
    for name in ("dash-rule", "cowen-2026"):
        inv, val, _, wE, cashE = res[name]
        roi = 100 * (val / inv - 1) if inv else float("nan")
        line += " || %s: dashboard-style ROI %+.0f%% on $%.0f invested; equal-budget wealth $%.0f (%.2fx fixed, $%.0f still in cash)" % (name, roi, inv, wE, wE / fA, cashE)
    print(line)
print("  price-risk on %s = %.3f" % (LAST, risk[-1]))
