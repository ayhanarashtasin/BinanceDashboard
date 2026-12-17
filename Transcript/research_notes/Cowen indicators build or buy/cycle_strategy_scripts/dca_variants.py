"""Equal-budget DCA variants on cached CoinMetrics BTC daily data (pure Python).
Every arm receives the same $100 deposit each Monday into a cash account (0% yield, no fees) and spends per its rule;
wealth = BTC * price + cash at the end date. Risk = port of the dashboard's computeCausalPriceRisk (SMA374, ^0.395,
expanding min/max). Usage: python dca_variants.py <path to coinmetrics_btc_daily_v1.json>
"""
import json, math, sys, datetime as dt

raw = json.load(open(sys.argv[1], encoding="utf-8"))
rows = raw if isinstance(raw, list) else (raw.get("rows") or raw.get("data"))
P = {dt.date.fromisoformat(r["date"]): r["price"] for r in rows if r.get("price")}
D = sorted(P); prices = [P[d] for d in D]; idx = {d: i for i, d in enumerate(D)}; LAST = D[-1]

MA, EXP = 374, 0.395
risk = [None] * len(prices); s = 0.0; lo, hi = float("inf"), float("-inf")
for i, p in enumerate(prices):
    s += p
    if i >= MA: s -= prices[i - MA]
    if i >= MA - 1:
        r = math.log(p / (s / MA)) * (i + 1) ** EXP
        lo, hi = min(lo, r), max(hi, r)
        risk[i] = (r - lo) / (hi - lo) if hi > lo else None

def target(rule, r, cash):
    """dollars to spend this week (before the cash cap)"""
    if rule == "fixed":
        return 100.0
    if rule == "dash-rule":  # dashboard multipliers, cutoff 0.6
        m = 2.0 if r < 0.2 else 1.5 if r < 0.35 else 1.0 if r < 0.5 else 0.5 if r <= 0.6 else 0.0
        return 100.0 * m
    if rule == "cowen-$ladder":  # $300/$200/$100 below 0.1/0.2/0.3
        return 300.0 if r < 0.1 else 200.0 if r < 0.2 else 100.0 if r < 0.3 else 0.0
    if rule == "cowen-%ladder":  # spend 30%/20%/10% of available cash below 0.1/0.2/0.3
        f = 0.30 if r < 0.1 else 0.20 if r < 0.2 else 0.10 if r < 0.3 else 0.0
        return f * cash
    if rule == "all-in<0.3":  # deploy all accumulated cash whenever risk < 0.3
        return cash if r < 0.3 else 0.0
    raise ValueError(rule)

RULES = ["fixed", "dash-rule", "cowen-$ladder", "cowen-%ladder", "all-in<0.3"]
print("data", D[0], "->", LAST)
for end in (dt.date(2025, 10, 6), LAST):  # cycle top vs latest (near the 2026 low)
    print("\n== end date %s (price $%.0f, price-risk %.3f)" % (end, P[end], risk[idx[end]]))
    for start in ("2014-01-06", "2018-01-01", "2020-01-06", "2022-01-03"):
        d0 = dt.date.fromisoformat(start)
        mondays = []
        d = d0
        while d <= end:
            mondays.append(d); d += dt.timedelta(days=7)
        out = {}
        for rule in RULES:
            cash = btc = 0.0
            for d in mondays:
                cash += 100.0
                r = risk[idx[d]]
                r = 0.5 if r is None else r
                amt = min(target(rule, r, cash), cash)
                cash -= amt; btc += amt / P[d]
            out[rule] = (btc * P[end] + cash, cash)
        base = out["fixed"][0]
        dep = 100 * len(mondays)
        print("  start %s ($%d deposited): " % (start, dep) + " | ".join(
            "%s %.2fx (cash %d%%)" % (k, v[0] / base, round(100 * v[1] / dep)) for k, v in out.items()))

print("\n== share of days with price-risk < 0.3 (and < 0.2) by calendar year")
by = {}
for i, d in enumerate(D):
    if risk[i] is None or d.year < 2012:
        continue
    b = by.setdefault(d.year, [0, 0, 0])
    b[0] += 1; b[1] += risk[i] < 0.3; b[2] += risk[i] < 0.2
print("  " + " ".join("%d:%d%%/%d%%" % (y, round(100 * v[1] / v[0]), round(100 * v[2] / v[0])) for y, v in sorted(by.items())))
