"""Independent coverage checks of the per-video extractions against the raw transcripts.

1. Time coverage: the latest cited timestamp vs the video length (did the reader reach the end?).
2. Keyword recall: if a transcript mentions an indicator family >= MIN_HITS times, the video's items
   must contain one of the matching catalog keys. Prints every miss with a context snippet.
Run after build_data.py (uses videos.json for the canonical keys).
"""
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TRS = "E:/EC/BinanceDashboard/Transcript/transcripts_164"
MIN_HITS = int(os.environ.get("MIN_HITS", "3"))

FAMILIES = {
    # name: (regex on lower-case transcript body, accepted catalog keys)
    "bull/bear band": (r"bull market support band|bear market resistance band|bare market resistance band", {"bmsb"}),
    "50-week MA": (r"50[- ]?we+k|50 week|fifty week", {"sma50w", "bmsb", "sma100w"}),
    "200-week MA": (r"200[- ]?we+k|200 week", {"sma200w", "sma100w"}),
    "200-day MA": (r"200[- ]?day", {"sma200d", "cross"}),
    "50-day MA": (r"50[- ]?day", {"sma50d", "cross", "sma200d"}),
    "realized price": (r"reali[sz]ed price", {"realized-price", "x-active-investor-cost-basis-retire-the-realized-price"}),
    "balanced price": (r"balanced price", {"balanced-price"}),
    "terminal price": (r"terminal price", {"terminal-price"}),
    "MVRV": (r"mvrv|mvr v|m v r v|z[- ]score", {"mvrv-z", "mvrv"}),
    "Puell": (r"puell|pool multiple|pule multiple", {"puell"}),
    "supply in profit": (r"supply in (profit|loss)", {"supply-profit"}),
    "social risk": (r"social risk", {"social-risk", "social-interest"}),
    "on-chain risk": (r"on[- ]?chain risk", {"onchain-risk", "itc-risk"}),
    "social interest": (r"social interest|youtube views", {"social-interest", "social-risk"}),
    "dominance": (r"dominance", {"btc-dominance", "btc-dominance-xs", "usdt-dominance", "btc-usdt-dom", "rotate-btc", "alt-season"}),
    "RSI": (r"\brsi\b", {"rsi", "x-technicals-vs-macro-divergence"}),
    "MACD": (r"\bmacd\b", {"macd", "x-technicals-vs-macro-divergence"}),
    "Heikin-Ashi": (r"heiken|heikin|hyena ?shi|hikenashi|hanashi", {"heikin-ashi", "confirmed-low"}),
    "Fibonacci": (r"fibonacci|fib retracement|0\.382|point 382", {"fibonacci"}),
    "golden/death cross": (r"golden cross|death cross", {"cross"}),
    "Pi Cycle": (r"pi cycle", {"pi-cycle"}),
    "Fear & Greed": (r"fear and greed|fear & greed|fear greed", {"fear-greed", "crowd-sentiment"}),
    "unemployment": (r"unemployment", {"unemployment", "recession-risk", "payrolls", "jolts", "jobless-claims", "business-cycle"}),
    "CPI/inflation print": (r"\bcpi\b", {"cpi", "pce", "fed-funds"}),
    "PCE": (r"\bpce\b", {"pce", "cpi"}),
    "DXY": (r"\bdxy\b|dollar index", {"dxy", "macro-chain"}),
    "Fed policy": (r"rate hike|rate cut|fomc|fed funds|powell", {"fed-funds", "rate-hike-analog", "fed-balance",
                    "x-neutral-rate-framework-fed-funds-vs-2-year-yield", "macro-chain", "boj"}),
    "yield curve": (r"yield curve|uninvert|un-invert", {"yield-curve", "recession-risk"}),
    "10-year yield": (r"10[- ]year|ten[- ]year", {"ten-year", "yield-curve", "macro-chain", "x-30-year-treasury-yield"}),
    "ISM": (r"\bism\b|\bpmi\b", {"ism", "business-cycle", "itc-business-cycle"}),
    "gold": (r"\bgold\b", {"gold", "btc-gold", "follow-bull", "diversify", "risk-curve", "silver"}),
    "silver": (r"\bsilver\b", {"silver", "btc-silver", "gold", "diversify", "follow-bull"}),
    "oil/energy": (r"\boil\b|crude|brent|\bwti\b", {"oil", "energy", "macro-chain"}),
    "DCA": (r"dollar[- ]cost|\bdca\b", {"dca", "dynamic-dca", "bear-accumulation", "lump-sum"}),
    "TOTAL2/3": (r"total ?2\b|total ?3\b|total two|total three", {"total-caps", "alt-btc"}),
    "whale": (r"whale", {"whale-score", "itc-whale", "exchange-flows", "address-balance"}),
    "ETF flows": (r"etf (flows|inflows|outflows|holdings)", {"etf-flows", "ipo-analog"}),
    "volume": (r"\bvolume\b", {"volume"}),
}


def secs(ts):
    s = 0
    for p in ts.split(":"):
        s = s * 60 + int(p)
    return s


videos = {v["id"]: v for v in json.load(open(os.path.join(HERE, "videos.json"), encoding="utf-8"))}
bodies = {}
for p in glob.glob(f"{TRS}/*.txt"):
    n = int(os.path.basename(p)[:3])
    txt = open(p, encoding="utf-8").read()
    bodies[n] = txt.split("--- TRANSCRIPT ---", 1)[1]

# 1. time coverage
low_cov = []
for vid, v in sorted(videos.items()):
    dur = secs(v["dur"]) if v["dur"] else 0
    tss = [secs(it["ts"]) for it in v["items"] if it.get("ts")]
    if not tss or dur < 120:
        continue
    ratio = max(tss) / dur
    if ratio < 0.75:
        low_cov.append((vid, round(ratio, 2), v["dur"], len(v["items"])))
print(f"TIME COVERAGE: {len(videos)} videos; latest cited moment below 75% of the video in {len(low_cov)}:")
for row in low_cov:
    print("  ", row)

# 2. keyword recall
misses = []
checked = 0
for vid, body in sorted(bodies.items()):
    low = re.sub(r"\s+", " ", body.lower())
    keys = {it["k"] for it in videos[vid]["items"]}
    for fam, (rx, accept) in FAMILIES.items():
        hits = re.findall(rx, low)
        if len(hits) >= MIN_HITS:
            checked += 1
            if not (keys & accept):
                m = re.search(rx, low)
                start = max(0, m.start() - 160)
                misses.append((vid, fam, len(hits), low[start:m.end() + 200]))
print(f"\nKEYWORD RECALL: {checked} (video, indicator) pairs with >= {MIN_HITS} mentions checked; {len(misses)} not covered by an item")
for vid, fam, n, ctx in misses:
    print(f"\n-- #{vid:03d} {fam} ({n} mentions): ...{ctx}...")
