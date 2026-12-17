"""Validate and summarise the per-video extraction files.

Checks: all 164 ids present, JSON shape, evidence timestamp inside the video, evidence quote found in the transcript.
Prints the distinct item names (raw) with counts so an alias map can be built.
"""
import collections
import glob
import json
import os
import re
import sys

BASE = "E:/EC/BinanceDashboard/Transcript"
EXT = f"{BASE}/extraction"
TRS = f"{BASE}/transcripts_164"


def secs(ts):
    parts = [int(p) for p in ts.split(":")]
    s = 0
    for p in parts:
        s = s * 60 + p
    return s


def norm(s):
    s = s.lower()
    s = re.sub(r"\[[0-9:]+\]", " ", s)
    s = re.sub(r"[^a-z0-9$%.]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


transcripts = {}
for p in glob.glob(f"{TRS}/*.txt"):
    n = int(os.path.basename(p)[:3])
    txt = open(p, encoding="utf-8").read()
    body = txt.split("--- TRANSCRIPT ---", 1)[1] if "--- TRANSCRIPT ---" in txt else txt
    transcripts[n] = (os.path.basename(p), norm(body), txt)

videos = {}
problems = []
for p in sorted(glob.glob(f"{EXT}/*.json")):
    try:
        v = json.load(open(p, encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        problems.append(f"{os.path.basename(p)}: JSON error {e}")
        continue
    videos[int(v["id"])] = v

missing = [i for i in range(1, 165) if i not in videos]
print(f"videos present: {len(videos)} / 164; missing: {missing}")

bad_ts, bad_quote, total_items = [], [], 0
type_count = collections.Counter()
for vid, v in sorted(videos.items()):
    fname, body, raw = transcripts[vid]
    if v.get("file") and v["file"] != fname:
        problems.append(f"{vid}: file mismatch {v.get('file')} vs {fname}")
    dur = secs(v.get("duration", "0:00")) if v.get("duration") else None
    for it in v.get("items", []):
        total_items += 1
        type_count[it.get("type")] += 1
        ev = it.get("evidence", "")
        m = re.match(r"\s*\[(\d+(?::\d+)+)\]\s*(.*)", ev)
        if not m:
            bad_ts.append((vid, it["name"], ev[:60]))
            continue
        t = secs(m.group(1))
        if dur is not None and t > dur + 5:
            bad_ts.append((vid, it["name"], f"t={m.group(1)} > dur {v.get('duration')}"))
        q = norm(m.group(2))
        # allow the quote to be split by caption line breaks: test the longest 4-word windows
        words = q.split()
        ok = q in body
        if not ok and len(words) >= 4:
            hits = sum(1 for k in range(len(words) - 3) if " ".join(words[k:k + 4]) in body)
            ok = hits >= max(1, (len(words) - 3) // 2)
        if not ok:
            bad_quote.append((vid, it["name"], ev[:90]))

print(f"items: {total_items}; by type: {dict(type_count)}")
print(f"bad timestamps: {len(bad_ts)}")
for x in bad_ts[:30]:
    print("  TS", x)
print(f"quotes not found: {len(bad_quote)}")
for x in bad_quote[:40]:
    print("  Q", x)
print("problems:", problems)

if "--names" in sys.argv:
    names = collections.Counter()
    ntype = collections.defaultdict(collections.Counter)
    for v in videos.values():
        for it in v.get("items", []):
            names[it["name"]] += 1
            ntype[it["name"]][it.get("type")] += 1
    print(f"\n{len(names)} distinct raw names")
    for name, c in sorted(names.items(), key=lambda kv: (-kv[1], kv[0])):
        print(f"{c:4d}  {name}  {dict(ntype[name])}")
