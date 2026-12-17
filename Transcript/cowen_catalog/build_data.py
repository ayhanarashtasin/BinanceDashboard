"""Merge the 164 per-video extraction files into videos.json and catalog.json for the page.

  python build_data.py            -> writes videos.json, catalog.json
  python build_data.py --unmatched -> also lists raw names that fell back to their own entry
  python build_data.py --digest KEY[,KEY...] -> prints every per-video note for those catalog keys
"""
import collections
import glob
import json
import os
import re
import sys

from canon import CANON, GROUPS

HERE = os.path.dirname(os.path.abspath(__file__))
EXT = "E:/EC/BinanceDashboard/Transcript/extraction"
CURATION = os.path.join(HERE, "curation.json")

compiled = [(key, name, typ, grp, what, [re.compile(p, re.I) for p in pats], aka)
            for key, name, typ, grp, what, pats, aka in CANON]

# Manual overrides for raw names that the patterns route badly, or that need a home: raw name (lower) -> key or (key, name, type, group)
OVERRIDES = {}
if os.path.exists(os.path.join(HERE, "overrides.json")):
    OVERRIDES = {k.lower(): v for k, v in json.load(open(os.path.join(HERE, "overrides.json"), encoding="utf-8")).items()}

SPEC_BY_KEY = {v[0]: {"name": v[1], "type": v[2], "group": v[3]} for v in OVERRIDES.values() if isinstance(v, list)}

KW = [
    ("trend", r"\b(sma|ema|moving average|rsi|macd|candle|support|resistance|trendline|pattern|volume|breakout|range|wick|structure|channel|wedge|bollinger|stochastic|gap)\b"),
    ("valuation", r"(realized|mvrv|on-chain|whale|holder|address|supply|hash|miner|coin days|regression|quantile|power law|fair value|holdings|nupl|sopr)"),
    ("risk", r"\b(risk|social|sentiment|fear|greed|search|interest|google|youtube|apathy|euphoria)\b"),
    ("relative", r"(dominance|/btc|btc/|ratio|total\d?|\bvs\b|etf|flows|alt|ipo)"),
    ("cycle", r"\b(roi|return|returns|drawdown|cycle|days|weeks|month|monthly|year|season|halving|bottom|top|low|lows|capitulation|rally|bear|bull)\b"),
]


def slugify(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60]


def route(raw_name, raw_type):
    low = raw_name.strip().lower()
    if low in OVERRIDES:
        ov = OVERRIDES[low]
        if isinstance(ov, str):
            if any(ov == c[0] for c in compiled):
                return ov, None
            return ov, SPEC_BY_KEY.get(ov)
        return ov[0], {"name": ov[1], "type": ov[2], "group": ov[3]}
    for key, name, typ, grp, what, pats, aka in compiled:
        if any(p.search(raw_name) for p in pats):
            return key, None
    # fallback: own entry
    if raw_type == "macro":
        grp = "macro"
    elif raw_type == "strategy":
        grp = "strategy"
    elif raw_type == "tool":
        grp = "tools"
    else:
        grp = None
        for g, rx in KW:
            if re.search(rx, raw_name, re.I):
                grp = g
                break
        if raw_type == "framework" and grp not in ("cycle",):
            grp = "ideas"
        grp = grp or "ideas"
    return "x-" + slugify(raw_name), {"name": raw_name.strip(), "type": raw_type, "group": grp}


def load_videos():
    vids = []
    for p in sorted(glob.glob(f"{EXT}/*.json")):
        v = json.load(open(p, encoding="utf-8"))
        vids.append(v)
    ids = sorted(int(v["id"]) for v in vids)
    missing = [i for i in range(1, 165) if i not in ids]
    if missing:
        print("WARNING missing ids:", missing)
    return vids


def main():
    vids = load_videos()
    canon = {key: {"k": key, "name": name, "type": typ, "group": grp, "what": what, "aka": aka}
             for key, name, typ, grp, what, pats, aka in compiled}
    entries = {}
    first_what = {}
    unmatched = collections.Counter()
    out_videos = []
    for v in vids:
        items = []
        for it in v.get("items", []):
            key, extra = route(it["name"], it.get("type", "indicator"))
            if key in canon:
                entries.setdefault(key, dict(canon[key]))
            else:
                if key not in entries:
                    e = {"k": key, "aka": []}
                    e.update(extra or {})
                    e["what"] = it.get("what_it_is", "")
                    entries[key] = e
                if extra and key.startswith("x-"):
                    unmatched[(it["name"], key, extra["group"], it.get("type"))] += 1
            m = re.match(r"\s*\[(\d+(?::\d+)+)\]\s*(.*)", it.get("evidence", ""))
            ts, quote = (m.group(1), m.group(2).strip().strip('"')) if m else ("", it.get("evidence", ""))
            items.append({"k": key, "t": it.get("type"), "note": it.get("how_used_here", "").strip(),
                          "q": quote, "ts": ts})
        out_videos.append({"id": int(v["id"]), "date": v["date"], "title": v["title"], "url": v["url"], "dur": v.get("duration", ""),
                           "speaker": v.get("speaker", "Benjamin Cowen"), "summary": v.get("summary", "").strip(),
                           "takeaways": v.get("key_takeaways", []) or [], "items": items})

    # counts and date ranges
    vids_by_key = collections.defaultdict(set)
    dates_by_key = collections.defaultdict(list)
    for v in out_videos:
        for it in v["items"]:
            vids_by_key[it["k"]].add(v["id"])
            dates_by_key[it["k"]].append(v["date"])
    import curation
    speaker_by_id = {v["id"]: v.get("speaker", "Benjamin Cowen") for v in out_videos}
    cur = {"items": curation.ITEMS, "approach": curation.APPROACH, "footer": curation.FOOTER}
    catalog = []
    for key, e in entries.items():
        e = dict(e)
        ids = vids_by_key[key]
        cowen_ids = {i for i in ids if "benjamin cowen" in speaker_by_id[i].lower()}
        e["count"] = len(cowen_ids)
        e["guests"] = len(ids) - len(cowen_ids)
        e["total"] = len(ids)
        if not cowen_ids:
            e["guest"] = "; ".join(sorted({speaker_by_id[i] for i in ids}))
        e["first"] = min(dates_by_key[key])
        e["last"] = max(dates_by_key[key])
        c = cur.get("items", {}).get(key, {})
        for f in ("name", "what", "how", "levels", "chart", "chartref", "aka", "group", "type"):
            if c.get(f):
                e[f] = c[f]
        catalog.append(e)
    catalog.sort(key=lambda e: (-e["count"], -e["total"], e["name"]))
    known = {e["k"] for e in catalog}
    stale = [k for k in cur.get("items", {}) if k not in known]
    if stale:
        print("WARNING curation keys with no catalog entry:", stale)
    charted = [e["chart"] for e in catalog if e.get("chart")]
    dup = {c for c in charted if charted.count(c) > 1}
    if dup:
        print("WARNING charts used by more than one entry:", dup)
    for e in catalog:
        if e.get("chartref") and not any(x["k"] == e["chartref"] and x.get("chart") for x in catalog):
            print("WARNING chartref without chart:", e["k"], "->", e["chartref"])

    meta = {"kind": "meta", "groups": GROUPS, "approach": cur.get("approach", []), "footer": cur.get("footer", "")}
    with open(os.path.join(HERE, "videos.json"), "w", encoding="utf-8") as fh:
        fh.write("[\n" + ",\n".join(json.dumps(v, ensure_ascii=False, separators=(",", ":")) for v in
                                     sorted(out_videos, key=lambda v: v["id"])) + "\n]\n")
    with open(os.path.join(HERE, "catalog.json"), "w", encoding="utf-8") as fh:
        fh.write("[\n" + json.dumps(meta, ensure_ascii=False, separators=(",", ":")) + ",\n" +
                 ",\n".join(json.dumps(e, ensure_ascii=False, separators=(",", ":")) for e in catalog) + "\n]\n")

    by_type = collections.Counter(e["type"] for e in catalog)
    by_group = collections.Counter(e["group"] for e in catalog)
    print(f"videos {len(out_videos)}, items {sum(len(v['items']) for v in out_videos)}, catalog entries {len(catalog)}")
    print("by type:", dict(by_type))
    print("by group:", dict(by_group))
    print("entries with >=3 videos:", sum(1 for e in catalog if e["count"] >= 3))
    if "--top" in sys.argv:
        for e in catalog[:80]:
            print(f"{e['count']:4d}  {e['k']:<28} {e['type']:<9} {e['group']:<9} {e['name']}")
    if "--unmatched" in sys.argv:
        print("\nUNMATCHED raw names (own entries):")
        for (raw, key, grp, typ), n in sorted(unmatched.items(), key=lambda kv: (kv[0][2], -kv[1], kv[0][0])):
            print(f"  {n:3d}  [{grp:<9}] ({typ}) {raw}")
    if "--digest" in sys.argv:
        keys = sys.argv[sys.argv.index("--digest") + 1].split(",")
        width = int(os.environ.get("DIGEST_WIDTH", "230"))
        for key in keys:
            e = next((x for x in catalog if x["k"] == key), None)
            if not e:
                print("no such key", key)
                continue
            print(f"\n##### {key} | {e['name']} | {e['count']} videos | {e['first']} .. {e['last']}")
            rows = [(v, it) for v in sorted(out_videos, key=lambda v: v["date"]) for it in v["items"] if it["k"] == key]
            cap = int(os.environ.get("DIGEST_MAX", "999"))
            if len(rows) > cap:
                step = len(rows) / cap
                rows = [rows[int(i * step)] for i in range(cap)]
            for v, it in rows:
                print(f"- {v['date'][2:]} #{v['id']}: {it['note'][:width]}")


if __name__ == "__main__":
    main()
