/** Cowen Lab builders: macro and traditional markets, strategies. */
import * as M from "./math";
import * as S from "./strategies";
import { COL, SRC, dateLabel, helpers, num, pct, rnd, usd, type Ctx } from "./context";
import { dayTs, isoDay } from "./sources";
import type { LabSeries, LabTable, Pt } from "./types";

const lastOf = (s: Pt[] | null | undefined): number | null => (s && s.length ? s[s.length - 1][1] : null);
const lastPt = (s: Pt[] | null | undefined): Pt | null => (s && s.length ? s[s.length - 1] : null);
const monthLabel = (ts: number) =>
  new Date(ts * 1000).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

export function buildMacro(c: Ctx): void {
  const h = helpers(c);
  const { fred: F, yh, d, t, p, cycles } = c;
  const last = d.length - 1;
  const cur = cycles[cycles.length - 1];
  const at = (s: Pt[] | null | undefined, time: number, gap = 10) => (s ? M.valueAt(s, time, gap) : null);
  const yEnd = dayTs(`${Number(d[last].date.slice(0, 4)) - 1}-12-31`);
  const ytd = (s: Pt[] | undefined) => {
    const a = at(s, yEnd, 10);
    const b = lastOf(s);
    return a && b ? (b / a - 1) * 100 : null;
  };

  // ── Fed policy and inflation ──
  const cpi = F.CPIAUCSL ? M.yoyMonthly(F.CPIAUCSL) : [];
  const core = F.CPILFESL ? M.yoyMonthly(F.CPILFESL) : [];
  const pce = F.PCEPI ? M.yoyMonthly(F.PCEPI) : [];
  const ppi = F.PPIFIS ? M.yoyMonthly(F.PPIFIS) : [];
  h.add("macro", "policy-inflation", "time", "Fed funds rate and inflation", {
    subtitle: "Effective Fed funds rate with CPI, core CPI, PCE and PPI inflation (year over year), monthly",
    range: "All",
    series: [
      h.line("ff", "Fed funds rate", COL.price, h.from(F.FEDFUNDS, "2006-01-01"), { format: "num", width: 3 }),
      h.line("cpi", "CPI inflation", COL.amber, h.from(cpi, "2006-01-01"), { format: "num" }),
      h.line("core", "Core CPI", COL.orange, h.from(core, "2006-01-01"), { format: "num", width: 1 }),
      h.line("pce", "PCE inflation", COL.blue, h.from(pce, "2006-01-01"), { format: "num", width: 1 }),
      h.line("ppi", "PPI (final demand)", COL.gray, h.from(ppi, "2010-01-01"), { format: "num", width: 1 }),
    ],
    refs: [h.ref(2, "2% target", COL.green)],
    now: `Fed funds ${num(lastOf(F.FEDFUNDS), 2)}% · CPI ${num(lastOf(cpi), 1)}% · core CPI ${num(lastOf(core), 1)}% · PCE ${num(lastOf(pce), 1)}% (latest month: ${lastPt(cpi) ? monthLabel(lastPt(cpi)![0]) : "n/a"}).`,
    read: "He says crypto needs loose monetary policy. Inflation returning in 2026 is why the Fed hiked instead of cutting as in 2019.",
    source: `${SRC.fred}: FEDFUNDS, CPIAUCSL, CPILFESL, PCEPI, PPIFIS`,
    items: ["fed-funds", "cpi", "pce", "x-ppi-producer-price-index", "x-monetary-policy-and-valuation-cycles", "x-peak-dovishness-top-peak-hawkishness-bottom"],
  });
  c.now["cpi"] = `CPI inflation ${num(lastOf(cpi), 1)}% year over year (core ${num(lastOf(core), 1)}%).`;
  c.now["pce"] = `PCE inflation ${num(lastOf(pce), 1)}% year over year.`;
  c.now["x-ppi-producer-price-index"] = `PPI (final demand) ${num(lastOf(ppi), 1)}% year over year.`;

  // ── FOMC moves ──
  const moves: Array<{ time: number; from: number; to: number }> = [];
  const tgt = F.DFEDTARU ?? [];
  for (let i = 1; i < tgt.length; i++) {
    if (tgt[i][1] !== tgt[i - 1][1]) moves.push({ time: tgt[i][0], from: tgt[i - 1][1], to: tgt[i][1] });
  }
  if (moves.length > 0) {
    const lm = moves[moves.length - 1];
    h.add("macro", "fomc-moves", "table", "Fed target-rate changes", {
      subtitle: "Every change in the upper bound of the Fed funds target range, newest first",
      table: h.table(
        ["Effective date", ["From", "right"], ["To", "right"], ["Change", "right"], ["BTC that day", "right"], ["BTC 90 days later", "right"]],
        moves
          .slice(-18)
          .reverse()
          .map((m) => {
            const i = M.indexAtOrBefore(t, m.time);
            const later = i >= 0 && i + 90 <= last ? pct((p[i + 90] / p[i] - 1) * 100, 0) : "n/a";
            return [isoDay(m.time), `${m.from.toFixed(2)}%`, `${m.to.toFixed(2)}%`, `${m.to > m.from ? "+" : ""}${Math.round((m.to - m.from) * 100)} bp`, i >= 0 ? usd(p[i]) : "n/a", later];
          })
      ),
      now: `Target upper bound ${num(lastOf(tgt), 2)}%. Last move: ${lm.to > lm.from ? "+" : ""}${Math.round((lm.to - lm.from) * 100)} bp on ${dateLabel(lm.time)}.`,
      source: `${SRC.fred}: DFEDTARU`,
      items: ["fed-funds", "rate-hike-analog"],
    });
    c.now["fed-funds"] = `Fed funds target (upper) ${num(lastOf(tgt), 2)}%; last move ${lm.to > lm.from ? "+" : ""}${Math.round((lm.to - lm.from) * 100)} bp on ${dateLabel(lm.time)}.`;

    // ── BTC after the first hike of a hiking cycle ──
    const firstHikes = moves.filter((m, k) => {
      if (m.to <= m.from) return false;
      const prev = moves[k - 1];
      return !prev || prev.to < prev.from || m.time - prev.time > 365 * 86400;
    });
    const hikeColors = [COL.gray, COL.blue, COL.amber, COL.green];
    const hikeSeries: LabSeries[] = [];
    firstHikes.slice(-4).forEach((m, k, arr) => {
      const i0 = M.indexAtOrBefore(t, m.time);
      if (i0 < 0) return;
      hikeSeries.push(
        h.line(`hike${k}`, `First hike ${dateLabel(m.time)}`, hikeColors[k % hikeColors.length], h.aligned(i0, 365, 2, (j) => (p[j] / p[i0]) * 100), {
          format: "num",
          width: k === arr.length - 1 ? 3 : 2,
        })
      );
    });
    const lh = firstHikes[firstHikes.length - 1];
    const lhIdx = lh ? M.indexAtOrBefore(t, lh.time) : -1;
    h.add("macro", "rate-hike-analog", "xy", "BTC after the first hike of a hiking cycle", {
      subtitle: "BTC indexed to 100 on the day the Fed first raised rates, for the following year",
      xKind: "days",
      xLabel: "days since the first hike",
      yFormat: "num",
      series: hikeSeries,
      refs: [h.ref(100, "hike day = 100")],
      now: lh && lhIdx >= 0 ? `Day ${last - lhIdx} since the ${dateLabel(lh.time)} hike: BTC is ${pct((c.spot / p[lhIdx] - 1) * 100)} from that day's close.` : undefined,
      read: "His analog: after a first hike BTC pops, drops, bounces, then drops to a low. With two or three earlier cases, it is an illustration, not a statistic.",
      source: `${SRC.cm}; ${SRC.fred}: DFEDTARU`,
      items: ["rate-hike-analog", "fed-funds", "macro-chain"],
    });
    if (lh && lhIdx >= 0) c.now["rate-hike-analog"] = `Day ${last - lhIdx} since the ${dateLabel(lh.time)} first hike; BTC ${pct((c.spot / p[lhIdx] - 1) * 100)} since.`;
  }

  // ── Fed balance sheet and net liquidity ──
  if (F.WALCL) {
    const scale = (v: number) => (v > 5000 ? v / 1e6 : v / 1e3);
    const net: Pt[] = F.WALCL.map((x): Pt => {
      const tga = at(F.WTREGEN, x[0], 14) ?? 0;
      const rrp = at(F.RRPONTSYD, x[0], 14) ?? 0;
      return [x[0], x[1] / 1e6 - scale(tga) - rrp / 1e3];
    });
    const hiBs = F.WALCL.reduce((m, x) => (x[1] > m[1] ? x : m), F.WALCL[0]);
    h.add("macro", "balance-sheet", "time", "Fed balance sheet and net liquidity", {
      subtitle: "Fed total assets and net liquidity (assets − Treasury General Account − reverse repo), $ trillions, weekly",
      range: "All",
      series: [
        h.line("walcl", "Fed total assets ($T)", COL.blue, h.from(F.WALCL.map((x): Pt => [x[0], x[1] / 1e6]), "2008-01-01"), { format: "ratio" }),
        h.line("net", "Net liquidity ($T)", COL.amber, h.from(net, "2008-01-01"), { format: "ratio" }),
      ],
      now: `Fed assets $${((lastOf(F.WALCL) ?? 0) / 1e6).toFixed(2)}T (${pct(((lastOf(F.WALCL) ?? 0) / hiBs[1] - 1) * 100, 0)} from the ${monthLabel(hiBs[0])} peak); net liquidity $${num(lastOf(net), 2)}T.`,
      read: "In 2019 and 2025 BTC topped about two months before the Fed ended quantitative tightening. He says the end of QT alone does not start a bull market.",
      source: `${SRC.fred}: WALCL, WTREGEN, RRPONTSYD`,
      items: ["fed-balance", "liquidity", "itc-liquidity", "x-crisis-driven-money-printing-thesis", "x-manufactured-sell-offs-for-looser-policy"],
    });
    c.now["fed-balance"] = `Fed balance sheet $${((lastOf(F.WALCL) ?? 0) / 1e6).toFixed(2)}T; net liquidity $${num(lastOf(net), 2)}T.`;
  }

  // ── Yields, curve, neutral-rate gap ──
  h.add("macro", "yields", "time", "Treasury yields: 2-year, 10-year and 30-year", {
    subtitle: "Constant-maturity yields, %, weekly samples",
    range: "5Y",
    series: [
      h.line("y2", "2-year", COL.blue, h.from(F.DGS2, "2006-01-01", 5), { format: "num" }),
      h.line("y10", "10-year", COL.amber, h.from(F.DGS10, "2006-01-01", 5), { format: "num" }),
      h.line("y30", "30-year", COL.violet, h.from(F.DGS30, "2006-01-01", 5), { format: "num", width: 1 }),
    ],
    now: `2Y ${num(lastOf(F.DGS2), 2)}% · 10Y ${num(lastOf(F.DGS10), 2)}% · 30Y ${num(lastOf(F.DGS30), 2)}%.`,
    read: "Rising long-term yields were part of his Q4 2026 bear checklist. The 10-year has tended to peak in October-November of midterm years.",
    source: `${SRC.fred}: DGS2, DGS10, DGS30`,
    items: ["ten-year", "two-year", "x-30-year-treasury-yield", "macro-chain", "x-treasury-bond-buybacks-long-end-yield-control", "x-fiscal-dominance-debt-interest-deficits"],
  });
  c.now["ten-year"] = `10-year Treasury yield ${num(lastOf(F.DGS10), 2)}%.`;
  c.now["two-year"] = `2-year Treasury yield ${num(lastOf(F.DGS2), 2)}%.`;
  c.now["x-30-year-treasury-yield"] = `30-year Treasury yield ${num(lastOf(F.DGS30), 2)}%.`;

  h.add("macro", "curve", "time", "Yield curve: 10Y−2Y and 10Y−3M", {
    subtitle: "Treasury spreads in percentage points, weekly samples",
    range: "All",
    series: [
      h.line("s2", "10Y − 2Y", COL.blue, h.from(F.T10Y2Y, "1990-01-01", 5), { format: "num" }),
      h.line("s3m", "10Y − 3M", COL.amber, h.from(F.T10Y3M, "1990-01-01", 5), { format: "num" }),
    ],
    refs: [h.ref(0, "0: inverted below", COL.red)],
    now: `10Y−2Y ${num(lastOf(F.T10Y2Y), 2)} pp · 10Y−3M ${num(lastOf(F.T10Y3M), 2)} pp.`,
    read: "An inverted curve that un-inverts has almost always been followed by a recession within a year or two.",
    source: `${SRC.fred}: T10Y2Y, T10Y3M`,
    items: ["yield-curve", "recession-risk", "itc-recession"],
  });
  c.now["yield-curve"] = `10Y−2Y ${num(lastOf(F.T10Y2Y), 2)} pp; 10Y−3M ${num(lastOf(F.T10Y3M), 2)} pp.`;

  if (F.FEDFUNDS && F.DGS2) {
    const gap: Pt[] = [];
    for (const [time, ff] of F.FEDFUNDS) {
      const y2 = at(F.DGS2, time + 20 * 86400, 30);
      if (y2 !== null && time >= dayTs("2000-01-01")) gap.push([time, rnd(ff - y2)]);
    }
    h.add("macro", "neutral-gap", "time", "Policy gauge: Fed funds rate minus the 2-year yield", {
      subtitle: "Percentage points, monthly. Above zero, the market expects cuts; below zero, it expects hikes",
      range: "All",
      series: [h.line("gap", "Fed funds − 2-year yield", COL.teal, gap, { format: "num", type: "area" })],
      refs: [h.ref(0, "0")],
      now: `Gap ${num(lastOf(gap), 2)} pp.`,
      source: `${SRC.fred}: FEDFUNDS, DGS2`,
      items: ["x-neutral-rate-framework-fed-funds-vs-2-year-yield", "two-year", "fed-funds"],
    });
  }

  // ── BTC divided by the policy rate ──
  if (F.FEDFUNDS) {
    const br: Array<number | null> = d.map((x) => {
      const ff = at(F.FEDFUNDS, x.time, 45);
      return ff && ff > 0 && x.time >= dayTs("2015-01-01") ? x.price / ff : null;
    });
    h.add("macro", "btc-rates", "time", "BTC divided by the Fed funds rate", {
      subtitle: "BTC price ÷ effective Fed funds rate (%), weekly, log scale",
      log: true,
      range: "All",
      series: [h.line("br", "BTC ÷ Fed funds rate", COL.teal, h.W(br, "2015-01-01", true), { format: "num" })],
      read: "He noted that in 2019 this ratio moved in a channel until rates fell to the floor, then broke out. In 2026 the Fed is raising rates instead.",
      source: `${SRC.cm}; ${SRC.fred}: FEDFUNDS`,
      items: ["x-bitcoin-divided-by-interest-rates", "fed-funds"],
    });
  }

  // ── Labour market ──
  h.add("macro", "labor", "time", "Unemployment rate and the Sahm rule", {
    subtitle: "US unemployment rate (%) and the real-time Sahm rule indicator (pp), monthly",
    range: "All",
    series: [
      h.line("un", "Unemployment rate (%)", COL.blue, h.from(F.UNRATE, "1990-01-01"), { format: "num" }),
      h.line("sahm", "Sahm rule (pp)", COL.amber, h.from(F.SAHMREALTIME, "1990-01-01"), { format: "num", axis: "left" }),
    ],
    refs: [h.ref(0.5, "Sahm 0.5: recession signal", COL.red, "sahm")],
    now: `Unemployment ${num(lastOf(F.UNRATE), 1)}% (${lastPt(F.UNRATE) ? monthLabel(lastPt(F.UNRATE)![0]) : "n/a"}); Sahm rule ${num(lastOf(F.SAHMREALTIME), 2)}.`,
    read: "He notes BTC stalled whenever unemployment was rising (2023, 2024, 2025-26) and broke out when it moved sideways.",
    source: `${SRC.fred}: UNRATE, SAHMREALTIME`,
    items: ["unemployment", "recession-risk", "itc-recession"],
  });
  c.now["unemployment"] = `US unemployment ${num(lastOf(F.UNRATE), 1)}%; Sahm rule ${num(lastOf(F.SAHMREALTIME), 2)}.`;

  if (F.PAYEMS) {
    const chg: Pt[] = [];
    for (let i = 1; i < F.PAYEMS.length; i++) {
      if (F.PAYEMS[i][0] >= dayTs("2010-01-01")) chg.push([F.PAYEMS[i][0], Math.max(-1500, Math.min(1500, Math.round(F.PAYEMS[i][1] - F.PAYEMS[i - 1][1])))]);
    }
    h.add("macro", "payrolls", "time", "Nonfarm payrolls: monthly change", {
      subtitle: "Jobs added per month, thousands (2020's swings are clipped at ±1,500 to keep the scale readable)",
      range: "5Y",
      series: [h.line("pay", "Payroll change (thousands)", COL.gray, chg, { type: "histogram", signed: true, format: "num" })],
      now: `Latest month: ${lastOf(chg)! > 0 ? "+" : ""}${lastOf(chg)}k jobs (${lastPt(chg) ? monthLabel(lastPt(chg)![0]) : "n/a"}).`,
      source: `${SRC.fred}: PAYEMS`,
      items: ["payrolls", "unemployment"],
    });
    c.now["payrolls"] = `Latest payrolls change: ${lastOf(chg)! > 0 ? "+" : ""}${lastOf(chg)}k (${lastPt(chg) ? monthLabel(lastPt(chg)![0]) : "n/a"}).`;
  }
  h.add("macro", "jolts", "time", "JOLTS: job openings and hires", {
    subtitle: "Millions, monthly",
    range: "All",
    series: [
      h.line("open", "Job openings (M)", COL.blue, h.from(F.JTSJOL?.map((x): Pt => [x[0], x[1] / 1000]), "2001-01-01"), { format: "num" }),
      h.line("hire", "Hires (M)", COL.amber, h.from(F.JTSHIL?.map((x): Pt => [x[0], x[1] / 1000]), "2001-01-01"), { format: "num" }),
    ],
    now: `Openings ${num((lastOf(F.JTSJOL) ?? 0) / 1000, 2)}M · hires ${num((lastOf(F.JTSHIL) ?? 0) / 1000, 2)}M.`,
    source: `${SRC.fred}: JTSJOL, JTSHIL`,
    items: ["jolts"],
  });
  c.now["jolts"] = `Job openings ${num((lastOf(F.JTSJOL) ?? 0) / 1000, 2)}M; hires ${num((lastOf(F.JTSHIL) ?? 0) / 1000, 2)}M.`;
  if (F.ICSA) {
    const avg4 = M.sma(F.ICSA.map((x) => x[1]), 4);
    const claims: Pt[] = [];
    F.ICSA.forEach((x, i) => {
      if (avg4[i] !== null && x[0] >= dayTs("2006-01-01")) claims.push([x[0], Math.round((avg4[i] as number) / 1000)]);
    });
    h.add("macro", "claims", "time", "Initial jobless claims", {
      subtitle: "Four-week average, thousands, log scale",
      log: true,
      range: "5Y",
      series: [h.line("claims", "Initial claims, 4-week avg (thousands)", COL.orange, claims, { format: "num" })],
      now: `${lastOf(claims)}k a week (4-week average).`,
      source: `${SRC.fred}: ICSA`,
      items: ["jobless-claims", "jolts", "recession-risk"],
    });
    c.now["jobless-claims"] = `Initial claims ${lastOf(claims)}k a week (4-week average).`;
  }

  // ── Money supply ──
  const m2 = F.M2SL ? M.yoyMonthly(F.M2SL) : [];
  h.add("macro", "m2", "time", "US M2 money supply growth", {
    subtitle: "Year-over-year %, monthly",
    range: "All",
    series: [h.line("m2", "M2 growth (YoY %)", COL.green, h.from(m2, "2000-01-01"), { format: "num", type: "area" })],
    refs: [h.ref(0, "0%")],
    now: `M2 is $${(((lastOf(F.M2SL) ?? 0) as number) / 1000).toFixed(2)}T, ${pct(lastOf(m2))} year over year.`,
    read: "He rejects the simple M2 argument: M2 was at all-time highs in 2014, 2018, 2022 and 2026 while BTC fell.",
    source: `${SRC.fred}: M2SL`,
    items: ["liquidity"],
  });
  c.now["liquidity"] = `US M2 ${pct(lastOf(m2))} year over year.`;

  // ── Dollar ──
  h.add("macro", "dxy", "time", "US Dollar Index (DXY)", {
    subtitle: "Weekly samples since 2012",
    range: "5Y",
    series: [h.line("dxy", "DXY", COL.green, h.from(yh.dxy, "2012-01-01", 5), { format: "num" })],
    refs: [h.ref(106.5, "106-107: his 2026 target")],
    now: `DXY ${num(lastOf(yh.dxy), 1)} (${pct(ytd(yh.dxy))} this year).`,
    read: "He called a rising dollar for 2026 from its path in Trump's first term: down in year one, up in the midterm year.",
    source: `${SRC.yahoo}: DX-Y.NYB (ICE index; view-only data)`,
    items: ["dxy", "macro-chain", "presidential"],
  });
  c.now["dxy"] = `DXY ${num(lastOf(yh.dxy), 1)} (${pct(ytd(yh.dxy))} this year).`;

  // ── Equity indexes ──
  const base = dayTs("2025-01-02");
  const idxSeries = (s: Pt[] | undefined): Pt[] => {
    const b = at(s, base, 7);
    if (!s || !b) return [];
    return h.WS(s.map((x): Pt => [x[0], (x[1] / b) * 100]), "2025-01-01", true);
  };
  const eq: Array<[keyof typeof yh, string, string, string]> = [
    ["spx", "S&P 500", COL.blue, "spx"],
    ["ndx", "Nasdaq Composite", COL.violet, "nasdaq"],
    ["dow", "Dow Jones", COL.gray, "dow"],
    ["rut", "Russell 2000", COL.orange, "russell"],
    ["hsi", "Hang Seng", COL.red, "hang-seng"],
    ["kospi", "KOSPI", COL.teal, "x-south-korea-stock-market"],
  ];
  h.add("macro", "equities", "time", "Stock indexes since January 2025", {
    subtitle: "Weekly closes indexed to 100 on 2 Jan 2025, with BTC for comparison",
    range: "All",
    series: [
      h.line("btc", "BTC", COL.amber, h.W(p.map((v) => (v / p[h.idx("2025-01-02")]) * 100), "2025-01-01", true), { format: "num", width: 3 }),
      ...eq.map(([key, label, color]) => h.line(key, label, color, idxSeries(yh[key]), { format: "num", width: 1 })),
    ],
    refs: [h.ref(100, "")],
    now: eq.map(([key, label]) => `${label} ${pct(ytd(yh[key]), 0)}`).join(" · ") + " year to date.",
    read: "In 2014, 2018 and 2022 a stock correction late in the midterm year took BTC to its cycle low.",
    source: `${SRC.yahoo}; ${SRC.cm}`,
    items: ["spx", "nasdaq", "dow", "russell", "hang-seng", "x-south-korea-stock-market", "x-dow-theory-sell-signal", "x-1990s-dot-com-fractal-s-p-500", "lost-decade"],
  });
  eq.forEach(([key, label, , item]) => {
    const v = lastOf(yh[key]);
    if (v) c.now[item] = `${label} ${Math.round(v).toLocaleString("en-US")} (${pct(ytd(yh[key]))} this year).`;
  });

  // ── Market breadth ──
  if (yh.rsp && yh.spy) {
    const br: Pt[] = [];
    for (const [time, v] of yh.rsp) {
      const s = at(yh.spy, time, 5);
      if (s && time >= dayTs("2012-01-01")) br.push([time, v / s]);
    }
    h.add("macro", "breadth", "time", "Market breadth: equal-weight vs cap-weight S&P 500", {
      subtitle: "RSP ÷ SPY, weekly samples. A falling line means a few large stocks are carrying the index",
      range: "All",
      series: [h.line("br", "RSP ÷ SPY", COL.teal, h.from(br, "2012-01-01", 5), { format: "ratio4" })],
      source: `${SRC.yahoo}: RSP, SPY`,
      items: ["x-market-breadth-s-p-equal-weight-s-p-500", "risk-curve"],
    });
  }

  // ── Metals ──
  const mBase = dayTs("2025-01-02");
  const mIdx = (s: Pt[] | undefined): Pt[] => {
    const b = at(s, mBase, 7);
    if (!s || !b) return [];
    return h.WS(s.map((x): Pt => [x[0], (x[1] / b) * 100]), "2025-01-01", true);
  };
  h.add("macro", "metals", "time", "Gold, silver and palladium since January 2025", {
    subtitle: "Weekly closes indexed to 100 on 2 Jan 2025, with BTC for comparison",
    range: "All",
    series: [
      h.line("btc", "BTC", COL.amber, h.W(p.map((v) => (v / p[h.idx("2025-01-02")]) * 100), "2025-01-01", true), { format: "num", width: 1 }),
      h.line("gold", "Gold", COL.lime, mIdx(yh.gold), { format: "num" }),
      h.line("silver", "Silver", COL.gray, mIdx(yh.silver), { format: "num" }),
      h.line("pall", "Palladium", COL.pink, mIdx(yh.palladium), { format: "num", width: 1 }),
    ],
    refs: [h.ref(100, "")],
    now: `Gold ${usd(lastOf(yh.gold))} (${pct(ytd(yh.gold), 0)} this year) · silver ${usd(lastOf(yh.silver))} (${pct(ytd(yh.silver), 0)}) · palladium ${usd(lastOf(yh.palladium))} (${pct(ytd(yh.palladium), 0)}).`,
    read: "He believes metals lead BTC's turns: gold bottomed in August 2018 and September 2022, a few months before BTC.",
    source: `${SRC.yahoo}: GC=F, SI=F, PA=F`,
    items: ["gold", "silver", "x-palladium", "diversify", "debasement"],
  });
  c.now["gold"] = `Gold ${usd(lastOf(yh.gold))} (${pct(ytd(yh.gold))} this year).`;
  c.now["silver"] = `Silver ${usd(lastOf(yh.silver))} (${pct(ytd(yh.silver))} this year).`;
  c.now["x-palladium"] = `Palladium ${usd(lastOf(yh.palladium))} (${pct(ytd(yh.palladium))} this year).`;
  if (yh.gold && yh.silver) {
    const gs: Pt[] = [];
    for (const [time, v] of yh.gold) {
      const s = at(yh.silver, time, 5);
      if (s && time >= dayTs("2012-01-01")) gs.push([time, v / s]);
    }
    h.add("macro", "gold-silver", "time", "Gold/silver ratio", {
      subtitle: "Ounces of silver per ounce of gold, weekly samples",
      range: "All",
      series: [h.line("gs", "Gold ÷ silver", COL.lime, h.from(gs, "2012-01-01", 5), { format: "num" })],
      now: `Ratio ${num(lastOf(gs), 1)}.`,
      source: `${SRC.yahoo}: GC=F, SI=F`,
      items: ["x-gold-silver-ratio", "silver"],
    });
    c.now["x-gold-silver-ratio"] = `Gold/silver ratio ${num(lastOf(gs), 1)}.`;
  }

  // ── Oil and energy ──
  h.add("macro", "oil", "time", "Crude oil: WTI and Brent", {
    subtitle: "Front-month futures, USD per barrel, weekly samples",
    range: "5Y",
    series: [
      h.line("wti", "WTI", COL.orange, h.from(yh.wti, "2012-01-01", 5), { format: "usd" }),
      h.line("brent", "Brent", COL.blue, h.from(yh.brent, "2012-01-01", 5), { format: "usd", width: 1 }),
    ],
    now: `WTI ${usd(lastOf(yh.wti))} · Brent ${usd(lastOf(yh.brent))} (${pct(ytd(yh.wti), 0)} this year).`,
    read: "He reads an oil spike late in the business cycle as bearish: nearly every cycle since the 1960s ended with one.",
    source: `${SRC.yahoo}: CL=F, BZ=F`,
    items: ["oil", "macro-chain"],
  });
  c.now["oil"] = `WTI ${usd(lastOf(yh.wti))}; Brent ${usd(lastOf(yh.brent))}.`;
  if (yh.xle) {
    const bx: Array<number | null> = d.map((x) => {
      const v = at(yh.xle, x.time, 7);
      return v && x.time >= dayTs("2015-01-01") ? x.price / v : null;
    });
    const yIdx = h.idx(isoDay(yEnd));
    h.add("macro", "energy", "time", "BTC against energy stocks", {
      subtitle: "BTC ÷ XLE (energy sector ETF), weekly, log scale",
      log: true,
      range: "5Y",
      series: [h.line("bx", "BTC ÷ XLE", COL.orange, h.W(bx, "2015-01-01", true), { format: "num" })],
      now: `XLE ${usd(lastOf(yh.xle))} (${pct(ytd(yh.xle), 0)} this year). BTC is ${bx[last] && bx[yIdx] ? pct(((bx[last] as number) / (bx[yIdx] as number) - 1) * 100, 0) : "n/a"} against energy stocks this year.`,
      read: "Energy was one of the sectors he favoured for 2026, and the first link in his chain: energy up, long yields up, Fed forced to hike, dollar up, BTC down.",
      source: `${SRC.yahoo}: XLE; ${SRC.cm}`,
      items: ["energy", "follow-bull", "macro-chain"],
    });
    c.now["energy"] = `XLE ${usd(lastOf(yh.xle))} (${pct(ytd(yh.xle), 0)} this year).`;
  }

  // ── Business cycle (his stated formula) ──
  if (c.spxMonthly && F.UNRATE && F.FEDFUNDS && F.M2SL && cpi.length) {
    const cpiMap = new Map(cpi.map((x) => [x[0], x[1]]));
    const bc: Pt[] = [];
    for (const [time, un] of F.UNRATE) {
      const spx = at(c.spxMonthly, time + 15 * 86400, 45);
      const ff = at(F.FEDFUNDS, time, 40);
      const m2v = at(F.M2SL, time, 70);
      const infl = cpiMap.get(time);
      if (spx && ff !== null && m2v && infl !== undefined && un > 0) bc.push([time, rnd(((spx / (un * un)) * infl * ff) / m2v) * 100]);
    }
    h.add("macro", "business-cycle", "time", "Business-cycle chart (rebuilt from his stated formula)", {
      subtitle: "S&P 500 ÷ unemployment² × CPI inflation × Fed funds rate ÷ M2, monthly since 1990 (×100)",
      range: "All",
      approx: true,
      series: [h.line("bc", "Business-cycle composite", COL.teal, bc.filter((x) => x[0] >= dayTs("1990-01-01")), { format: "num", type: "area" })],
      now: `Latest reading ${num(lastOf(bc), 1)}.`,
      read: "He stated the formula on video and said it can be recreated; how the terms group is ambiguous, so the level will differ from ITC's chart. High readings mark a late cycle; the way back down has been a contraction.",
      source: `${SRC.yahoo} (S&P 500 monthly); ${SRC.fred}: UNRATE, CPIAUCSL, FEDFUNDS, M2SL`,
      items: ["business-cycle", "itc-business-cycle", "x-macro-bubble-composite-s-p-unemployment-2-x-inflation-x-rate", "risk-curve"],
    });
    c.now["business-cycle"] = `Rebuilt business-cycle composite ${num(lastOf(bc), 1)}.`;
  }

  // ── Recession, credit, activity, uncertainty ──
  h.add("macro", "recession", "time", "Recession probability", {
    subtitle: "Smoothed US recession probabilities (Chauvet-Piger), %, monthly",
    range: "All",
    series: [h.line("rec", "Recession probability (%)", COL.red, h.from(F.RECPROUSM156N, "1990-01-01"), { format: "num", type: "area" })],
    now: `${num(lastOf(F.RECPROUSM156N), 1)}% (${lastPt(F.RECPROUSM156N) ? monthLabel(lastPt(F.RECPROUSM156N)![0]) : "n/a"}).`,
    read: "A stand-in for ITC's recession dashboard, alongside the yield curve and the Sahm rule above. He warns that waiting for a confirmed recession is too late: markets bottom first.",
    source: `${SRC.fred}: RECPROUSM156N`,
    items: ["recession-risk", "itc-recession"],
  });
  c.now["recession-risk"] = `Model recession probability ${num(lastOf(F.RECPROUSM156N), 1)}%; 10Y−3M ${num(lastOf(F.T10Y3M), 2)} pp.`;
  h.add("macro", "credit", "time", "Credit spreads and financial conditions", {
    subtitle: "Moody's Baa yield minus the 10-year Treasury (pp, right axis) and the Chicago Fed financial conditions index (left axis)",
    range: "All",
    series: [
      h.line("baa", "Baa − 10Y spread (pp)", COL.amber, h.from(F.BAA10Y, "2000-01-01", 5), { format: "num" }),
      h.line("nfci", "NFCI (above 0 = tight)", COL.blue, h.from(F.NFCI, "2000-01-01"), { format: "num", axis: "left", width: 1 }),
    ],
    now: `Baa spread ${num(lastOf(F.BAA10Y), 2)} pp · NFCI ${num(lastOf(F.NFCI), 2)}.`,
    read: "His liquidity-risk dashboard rests on the dollar, global net liquidity and credit spreads; these are the free equivalents.",
    source: `${SRC.fred}: BAA10Y, NFCI`,
    items: ["credit-spreads", "itc-liquidity", "liquidity"],
  });
  c.now["credit-spreads"] = `Baa − 10Y spread ${num(lastOf(F.BAA10Y), 2)} pp.`;
  h.add("macro", "cfnai", "time", "Economic activity: Chicago Fed National Activity Index", {
    subtitle: "Three-month average. A free stand-in for the ISM manufacturing PMI, whose values are licensed",
    range: "All",
    series: [h.line("cfnai", "CFNAI, 3-month average", COL.teal, h.from(F.CFNAIMA3, "2000-01-01").map((x): Pt => [x[0], Math.max(-3, x[1])]), { format: "num", type: "area" })],
    refs: [h.ref(0, "0: trend growth"), h.ref(-0.7, "-0.7: recession signal", COL.red)],
    now: `CFNAI 3-month average ${num(lastOf(F.CFNAIMA3), 2)}.`,
    read: "He rejects using the ISM to call an alt season: in 2014 and 2026 it rose while BTC fell. View the ISM itself on TradingView (ECONOMICS:USBCOI). 2020's trough is clipped at -3.",
    source: `${SRC.fred}: CFNAIMA3`,
    items: ["ism", "business-cycle"],
  });
  c.now["ism"] = `ISM values are licensed; the free stand-in (CFNAI 3-month average) reads ${num(lastOf(F.CFNAIMA3), 2)}.`;
  h.add("macro", "epu", "time", "Economic policy uncertainty", {
    subtitle: "US news-based policy uncertainty index, monthly",
    range: "All",
    series: [h.line("epu", "Policy uncertainty index", COL.violet, h.from(F.USEPUINDXM, "2000-01-01"), { format: "num" })],
    now: `Index ${num(lastOf(F.USEPUINDXM), 0)}.`,
    source: `${SRC.fred}: USEPUINDXM (Baker, Bloom and Davis)`,
    items: ["uncertainty", "x-election-uncertainty-brazil-example", "x-supreme-court-tariff-ruling"],
  });
  c.now["uncertainty"] = `US policy uncertainty index ${num(lastOf(F.USEPUINDXM), 0)}.`;

  // ── Growth, purchasing power, Japan ──
  if (F.GDPC1) {
    const g: Pt[] = [];
    for (let i = 4; i < F.GDPC1.length; i++) g.push([F.GDPC1[i][0], rnd((F.GDPC1[i][1] / F.GDPC1[i - 4][1] - 1) * 100)]);
    h.add("macro", "gdp", "time", "Real GDP growth", {
      subtitle: "US real GDP, % change from a year earlier, quarterly",
      range: "All",
      series: [h.line("gdp", "Real GDP (YoY %)", COL.green, g, { type: "histogram", signed: true, format: "num" })],
      now: `${pct(lastOf(g))} year over year.`,
      source: `${SRC.fred}: GDPC1`,
      items: ["x-real-gdp-growth", "business-cycle"],
    });
  }
  h.add("macro", "purchasing-power", "time", "Purchasing power of the US dollar", {
    subtitle: "Index of what one consumer dollar buys (1982-84 = 100), monthly",
    range: "All",
    series: [h.line("pp", "Purchasing power index", COL.gray, h.from(F.CUUR0000SA0R, "1990-01-01"), { format: "num", type: "area" })],
    source: `${SRC.fred}: CUUR0000SA0R`,
    items: ["x-us-dollar-purchasing-power", "debasement"],
  });
  h.add("macro", "boj", "time", "Japan short-term interest rate", {
    subtitle: "Call money / interbank rate, %, monthly",
    range: "All",
    series: [h.line("boj", "Japan call rate (%)", COL.red, h.from(F.IRSTCI01JPM156N, "2000-01-01"), { format: "num" })],
    now: `${num(lastOf(F.IRSTCI01JPM156N), 2)}%.`,
    read: "Bank of Japan hikes matter through the yen carry trade.",
    source: `${SRC.fred}: IRSTCI01JPM156N (OECD)`,
    items: ["boj"],
  });
  c.now["boj"] = `Japan call rate ${num(lastOf(F.IRSTCI01JPM156N), 2)}%.`;

  // ── Government shutdowns ──
  const shutdowns: Array<[string, string]> = [
    ["2013-10-01", "Oct 2013"],
    ["2018-01-20", "Jan 2018"],
    ["2018-12-22", "Dec 2018"],
    ["2025-10-01", "Oct 2025"],
    ["2026-02-14", "Feb 2026 (DHS only)"],
  ];
  const sdColors = [COL.gray, COL.blue, COL.green, COL.amber, COL.violet];
  const sdSeries: LabSeries[] = [];
  const byDay = new Map<number, number[]>();
  shutdowns.forEach(([iso, label], k) => {
    if (dayTs(iso) > t[last]) return;
    const i0 = h.idx(iso);
    const path = h.aligned(i0, 60, 1, (j) => (p[j] / p[i0]) * 100, 30);
    path.forEach(([x, v]) => byDay.set(x, [...(byDay.get(x) ?? []), v]));
    sdSeries.push(h.line(`sd${k}`, label, sdColors[k % sdColors.length], path, { format: "num", width: 1 }));
  });
  const sdAvg: Pt[] = Array.from(byDay.entries())
    .filter(([, v]) => v.length >= sdSeries.length - 1)
    .sort((a, b) => a[0] - b[0])
    .map(([x, v]) => [x, rnd(M.mean(v))]);
  sdSeries.push(h.line("avg", "Average", COL.price, sdAvg, { format: "num", width: 3 }));
  h.add("macro", "shutdowns", "xy", "BTC around US government shutdowns", {
    subtitle: "BTC indexed to 100 on the first day of each funding lapse, from 30 days before to 60 days after",
    xKind: "days",
    xLabel: "days from the start of the shutdown",
    yFormat: "num",
    series: sdSeries,
    refs: [h.ref(100, "start = 100")],
    read: "He averaged seven events; public records support these five, so the average here differs from his. A December 2026 shutdown was averted by a stopgap.",
    source: `${SRC.cm}; Congressional Research Service funding-gap dates`,
    items: ["gov-shutdown"],
  });
  void cur;
}

export function buildStrategy(c: Ctx): void {
  const h = helpers(c);
  const { d, t, p, cycles, wt, wp } = c;
  const last = d.length - 1;
  const days: S.Day[] = d.map((x) => ({ time: x.time, price: x.price }));
  const risk = d.map((x) => x.priceRisk);
  const riskNow = risk[last];
  const curYear = Number(d[last].date.slice(0, 4));

  // ── Equal-budget DCA comparison ──
  const starts = ["2014-01-01", "2016-01-01", "2018-01-01", "2020-01-01", "2022-01-01", "2024-01-01"];
  const comps = starts.map((s) => S.compareDca(days, risk, s)).filter((x): x is S.DcaComparison => x !== null);
  const dcaRows: LabTable["rows"] = [];
  let ladderTrails = 0;
  comps.forEach((cmp) => {
    const ladder = cmp.arms.find((a) => a.id === "ladder");
    if (ladder && ladder.vsPlain < 1) ladderTrails++;
    cmp.arms.forEach((a) => {
      dcaRows.push([
        cmp.startIso.slice(0, 4),
        a.label,
        usd(a.deposits),
        usd(a.finalWealth),
        `${a.vsPlain.toFixed(2)}×`,
        a.btc.toFixed(3),
        a.avgCost ? usd(a.avgCost) : "n/a",
        a.id === "lump" ? "1" : `${a.weeksBought} of ${a.weeks}`,
      ]);
    });
  });
  h.add("strategy", "dca-fair", "table", "DCA vs dynamic DCA: equal-budget backtest", {
    subtitle: "Every arm receives $100 each Monday from the start year to today; money not spent waits as cash. Results are final wealth (BTC + cash), 0.1% fee per purchase",
    table: h.table(
      ["Start", "Strategy", ["Deposited", "right"], ["Final wealth", "right"], ["vs plain DCA", "right"], ["BTC held", "right"], ["Avg cost", "right"], ["Weeks bought", "right"]],
      dcaRows
    ),
    now: `The buy-only-below-0.3 ladder trailed plain DCA from ${ladderTrails} of ${comps.length} start years.`,
    read: "This scores every strategy on the same deposits, which the older simulator in Strategy Tools does not. The risk score is our open price-risk proxy, not ITC's metric, and cash earns nothing. Readings below 0.3 cluster in bear years, so the ladder skips cheap early-bull buying.",
    source: SRC.cm,
    items: ["dca", "dynamic-dca", "lump-sum", "itc-dca-sim", "x-ride-the-bulk-of-the-trend-don-t-time-extremes"],
  });
  const c2018 = comps.find((x) => x.startIso.startsWith("2018"));
  if (c2018) {
    const pts = (fn: (r: S.DcaComparison["curve"][number]) => number): Pt[] => c2018.curve.map((r): Pt => [r.time, Math.round(fn(r))]);
    h.add("strategy", "dca-curve", "time", "DCA wealth curves since 2018", {
      subtitle: "$100 a week from January 2018: value of BTC plus idle cash for each strategy",
      range: "All",
      series: [
        h.line("plain", "Plain weekly DCA", COL.amber, pts((r) => r.plain), { format: "usd" }),
        h.line("ladder", "Risk ladder (buy only below 0.3)", COL.blue, pts((r) => r.ladder), { format: "usd" }),
        h.line("tilt", "Risk-tilted DCA", COL.green, pts((r) => r.tilt), { format: "usd", width: 1 }),
        h.line("dep", "Total deposited", COL.gray, pts((r) => r.deposits), { format: "usd", dashed: true, width: 1 }),
      ],
      source: SRC.cm,
      items: ["dca", "dynamic-dca", "itc-dca-sim"],
    });
  }
  const plain2022 = comps.find((x) => x.startIso.startsWith("2022"))?.arms[0];
  c.now["dca"] = plain2022 ? `$100 a week since 2022 is worth ${usd(plain2022.finalWealth)} on ${usd(plain2022.deposits)} deposited (average cost ${usd(plain2022.avgCost)}).` : "";
  c.now["dynamic-dca"] = `Open price risk ${num(riskNow, 2)}: the ladder buys ${riskNow === null || riskNow >= 0.3 ? "nothing" : riskNow < 0.1 ? "3×" : riskNow < 0.2 ? "2×" : "1×"} this week. It trailed plain DCA from ${ladderTrails} of ${comps.length} start years.`;

  // ── This week's plan ──
  const isMidtermH2 = curYear % 4 === 2 && t[last] >= dayTs(`${curYear}-07-01`);
  const nextPostHalving = curYear + ((((1 - curYear) % 4) + 4) % 4 || 4) - (curYear % 4 === 1 ? 4 : 0);
  const inQ4Post = curYear % 4 === 1 && t[last] >= dayTs(`${curYear}-10-01`);
  const s50 = M.sma(wp, 50);
  const planRows: LabTable["rows"] = [
    ["Plain DCA", "Every week, regardless of price", "Buy 1 unit"],
    [
      "Risk ladder (his 2026 scheme)",
      `Open price risk ${num(riskNow, 2)}`,
      riskNow === null || riskNow >= 0.3 ? "No buy (risk at or above 0.3)" : riskNow < 0.1 ? "Buy 3 units" : riskNow < 0.2 ? "Buy 2 units" : "Buy 1 unit",
    ],
    ["Risk-tilted DCA", `Open price risk ${num(riskNow, 2)}`, riskNow === null ? "n/a" : `Buy ${(Math.max(0, 1 - riskNow) * 2).toFixed(2)} units`],
    [
      "Midterm-year accumulation",
      "Buy through the second half of the midterm year",
      isMidtermH2 ? `Window open until 31 Dec ${curYear}` : `Next window: 1 Jul - 31 Dec ${curYear + ((((2 - curYear) % 4) + 4) % 4 || 4)}`,
    ],
    [
      "Cycle-timed selling",
      "Sell through Q4 of the post-halving year",
      inQ4Post ? `Window open until 31 Dec ${curYear}` : `Next window: Q4 ${curYear % 4 === 1 ? curYear : nextPostHalving}`,
    ],
    ["Risk-based profit taking", `Open price risk ${num(riskNow, 2)}`, riskNow !== null && riskNow >= 0.6 ? "Scale out" : "Hold (risk below 0.6)"],
    [
      "50-week trend filter",
      `Weekly close ${usd(wp[wp.length - 1])} vs 50W SMA ${usd(s50[wp.length - 1])}`,
      s50[wp.length - 1] !== null && wp[wp.length - 1] > (s50[wp.length - 1] as number) ? "In the market" : "In cash",
    ],
  ];
  h.add("strategy", "plan-now", "table", "What each rule says this week", {
    subtitle: "The rules he describes, applied to today's readings",
    table: h.table(["Rule", "Input", "Action"], planRows),
    read: "A mechanical read-out of rules described in the videos, on open approximations of his risk score. It is not advice.",
    source: SRC.cm,
    items: ["dynamic-dca", "dca", "bear-accumulation", "cycle-sell", "profit-taking", "plan-adapt", "x-ignore-narratives-headlines", "narrative-price", "random-walk"],
  });

  // ── Second half of the midterm year ──
  const mid = S.midtermSecondHalf(days, [2014, 2018, 2022, 2026].filter((y) => y <= curYear));
  h.add("strategy", "midterm-h2", "table", "Bear-market accumulation: buying the second half of midterm years", {
    subtitle: "Equal weekly buys from 1 July to 31 December of each midterm year",
    table: h.table(
      ["Year", ["Buys", "right"], ["Average cost", "right"], ["Lowest close after", "right"], ["Worst vs cost", "right"], ["12 months later", "right"], ["24 months later", "right"], ["Today", "right"]],
      mid.map((r) => [
        `${r.year}${r.partial ? " (open)" : ""}`,
        r.buys,
        usd(r.avgCost),
        usd(r.windowLow),
        pct(r.worstVsCostPct, 0),
        pct(r.after12mPct, 0),
        pct(r.after24mPct, 0),
        pct(r.nowPct, 0),
      ])
    ),
    now: mid.length ? `${mid[mid.length - 1].year} buyers average ${usd(mid[mid.length - 1].avgCost)} and are ${pct(mid[mid.length - 1].nowPct, 0)} today.` : undefined,
    read: "Positive after 12 and 24 months in all three past cycles, but buyers sat deep under water at the final low first. The window was chosen with hindsight from those same cycles.",
    source: SRC.cm,
    items: ["bear-accumulation", "dca", "midterm-playbook", "cash"],
  });
  if (mid.length) c.now["bear-accumulation"] = `${mid[mid.length - 1].year} second-half buyers: average cost ${usd(mid[mid.length - 1].avgCost)}, ${pct(mid[mid.length - 1].nowPct, 0)} today.`;

  // ── Cycle-timed selling ──
  const cs = S.cycleTimedSell(days, [2013, 2017, 2021, 2025].filter((y) => y < curYear || (y === curYear && t[last] >= dayTs(`${y}-10-01`))));
  h.add("strategy", "cycle-sell", "table", "Cycle-timed selling: Q4 of the post-halving year", {
    subtitle: "Sell in equal weekly parts through October-December of the post-halving year, rebuy through July-December of the midterm year",
    table: h.table(
      ["Sell window", ["Average sale", "right"], ["Sale vs cycle top", "right"], "Rebuy window", ["Average rebuy", "right"], ["BTC multiple", "right"]],
      cs.map((r) => [
        `Q4 ${r.sellYear}`,
        usd(r.avgSell),
        pct(r.sellVsTopPct, 0),
        `H2 ${r.rebuyYear}${r.partial ? " (open)" : ""}`,
        r.avgRebuy ? usd(r.avgRebuy) : "n/a",
        r.btcMultiple ? `${r.btcMultiple.toFixed(2)}×` : "n/a",
      ])
    ),
    now: cs.length && cs[cs.length - 1].btcMultiple ? `Q4 ${cs[cs.length - 1].sellYear} sellers who rebought in H2 ${cs[cs.length - 1].rebuyYear} hold ${cs[cs.length - 1].btcMultiple!.toFixed(2)}× the BTC so far.` : undefined,
    read: "More BTC in every cycle, and 2025 was called in advance. It still rests on four cycles, and the windows were inferred from the first three.",
    source: SRC.cm,
    items: ["cycle-sell", "cash", "profit-taking", "four-year-cycle"],
  });
  if (cs.length && cs[cs.length - 1].btcMultiple) c.now["cycle-sell"] = `Selling Q4 ${cs[cs.length - 1].sellYear} and rebuying H2 ${cs[cs.length - 1].rebuyYear}: ${cs[cs.length - 1].btcMultiple!.toFixed(2)}× the BTC so far.`;

  // ── Profit ladder ──
  const lowDate = (k: number) => d[cycles[k].lowIdx].date;
  const pl = S.profitLadder(days, risk, [
    { label: "2011 low → 2015 low", from: "2011-11-18", to: lowDate(0) },
    { label: "2015 low → 2018 low", from: lowDate(0), to: lowDate(1) },
    { label: "2018 low → 2022 low", from: lowDate(1), to: lowDate(2) },
    { label: "2022 low → today", from: lowDate(2), to: d[last].date },
  ]);
  h.add("strategy", "profit-ladder", "table", "Risk-based profit taking: the scale-out ladder", {
    subtitle: "Sell 1/15 of the stack the first time risk enters 0.5-0.6, then 2/15, 3/15, 4/15 and 5/15 at each higher band (his older scheme), using the open price-risk score",
    table: h.table(
      ["Cycle", ["Highest risk", "right"], ["Stack sold", "right"], "First sale", ["Average sale", "right"], ["Cycle top", "right"], ["Sale vs top", "right"]],
      pl.map((r) => [r.cycle, num(r.maxRisk, 2), `${r.soldPct.toFixed(0)}%`, r.firstSale ?? "none", r.avgSell ? usd(r.avgSell) : "n/a", usd(r.topPrice), pct(r.avgSellVsTopPct, 0)])
    ),
    now: `Open price risk now ${num(riskNow, 2)}; this cycle's high was ${num(pl[pl.length - 1].maxRisk, 2)}, so the ladder sold ${pl[pl.length - 1].soldPct.toFixed(0)}% of the stack.`,
    read: "Peak risk readings fall each cycle, so fixed bands sell less and less. Calibrate bands to each cycle's range, or pair them with a time rule such as Q4 of the post-halving year.",
    source: SRC.cm,
    items: ["profit-taking", "dynamic-dca", "x-hedging-partial-position"],
  });
  c.now["profit-taking"] = `Open price risk ${num(riskNow, 2)} (he scales out above 0.6 on ITC's scale).`;

  // ── Buying after a confirmed low ──
  const cl = S.confirmedLow(days, cycles.slice(0, -1).map((cy) => d[cy.lowIdx].date));
  h.add("strategy", "confirmed-low", "table", "Buying after a confirmed low", {
    subtitle: "For each past cycle low: the first close 30% above it, and what the next 12 months returned from there and from the low itself",
    table: h.table(
      ["Cycle low", ["Low", "right"], "First close 30% higher", ["Price then", "right"], ["Days waited", "right"], ["Next 12 months from there", "right"], ["Next 12 months from the low", "right"]],
      cl.map((r) => [r.lowDate, usd(r.lowPrice), r.confirmDate ?? "n/a", r.confirmPrice ? usd(r.confirmPrice) : "n/a", r.daysToConfirm ?? "n/a", pct(r.ret12mFromConfirmPct, 0), pct(r.ret12mFromLowPct, 0)])
    ),
    read: "Missing the exact low cost little at true cycle lows. The catch is false signals: every bear market also had several 20%+ rallies that failed (see Relief rallies under Cycle timing).",
    source: SRC.cm,
    items: ["confirmed-low", "avoid-countertrend"],
  });
  c.now["confirmed-low"] = `BTC is ${pct((c.spot / p[cycles[cycles.length - 1].lowIdx] - 1) * 100)} above this cycle's lowest close so far.`;

  // ── Lump sum vs DCA ──
  const lv = S.lumpVsDca(days);
  h.add("strategy", "lump-vs-dca", "table", "Lump sum vs 12-month DCA", {
    subtitle: "For every month start since 2012: $12,000 at once vs $1,000 a month for a year, compared on BTC accumulated",
    table: h.table(
      ["Start months", ["Count", "right"], ["Lump sum won", "right"], ["Median lump-sum edge", "right"]],
      [
        ["All months since 2012", lv.starts, `${lv.lumpWinsPct.toFixed(0)}%`, pct(lv.medianLumpEdgePct, 0)],
        ["Months inside midterm years", lv.bearStarts, `${lv.bearLumpWinsPct.toFixed(0)}%`, ""],
      ]
    ),
    read: "In a rising asset, a lump sum usually wins; DCA wins when the start falls inside a bear-market year.",
    source: SRC.cm,
    items: ["lump-sum", "dca"],
  });
  c.now["lump-sum"] = `Lump sum beat 12-month DCA from ${lv.lumpWinsPct.toFixed(0)}% of start months since 2012, but only ${lv.bearLumpWinsPct.toFixed(0)}% of those in midterm years.`;

  // ── Trend-regime rules ──
  const weekly: S.Day[] = wt.map((time, k) => ({ time, price: wp[k] }));
  if (weekly.length > 260) {
    const rr = S.regimeRules(weekly);
    h.add("strategy", "regime-rules", "table", "Risk management: trend-filter rules against buy and hold", {
      subtitle: `Hold BTC while the weekly close is above the line, cash otherwise. Signals act the following week; 0.1% fee per switch; from ${isoDay(wt[200])}`,
      table: h.table(
        ["Rule", ["CAGR", "right"], ["Max drawdown", "right"], ["Time in market", "right"], ["Switches", "right"], ["Final multiple", "right"], "Today"],
        rr.map((r) => [r.label, pct(r.cagrPct, 0), pct(r.maxDrawdownPct, 0), `${r.timeInMarketPct.toFixed(0)}%`, r.switches, `${r.finalMultiple.toFixed(0)}×`, r.id === "hodl" ? "Holding" : r.inMarketNow ? "In the market" : `In cash (line at ${usd(r.level)})`])
      ),
      read: "Trend filters cut the drawdown at the price of some return. He does not use leverage: the sharpest rallies come in bear markets and liquidate late traders.",
      source: SRC.cm,
      items: ["risk-mgmt", "hodl", "sma50w", "bmsb", "avoid-countertrend", "cash"],
    });
    const f = rr.find((r) => r.id === "sma50w");
    if (f) c.now["risk-mgmt"] = `50-week trend filter: ${f.inMarketNow ? "in the market" : "in cash"}; its max drawdown was ${pct(f.maxDrawdownPct, 0)} vs ${pct(rr[0].maxDrawdownPct, 0)} for buy and hold.`;
    c.now["hodl"] = `Buy and hold since ${isoDay(wt[200]).slice(0, 4)}: ${pct(rr[0].cagrPct, 0)} a year with a ${pct(rr[0].maxDrawdownPct, 0)} worst drawdown.`;
  }

  // ── Diversification ──
  const yRet = (s: Pt[] | undefined, year: number): number | null => {
    if (!s) return null;
    const a = M.valueAt(s, dayTs(`${year - 1}-12-31`), 10);
    const b = M.valueAt(s, Math.min(dayTs(`${year}-12-31`), t[last]), 10);
    return a && b ? (b / a - 1) * 100 : null;
  };
  const btcS: Pt[] = d.map((x): Pt => [x.time, x.price]);
  const divRows: LabTable["rows"] = [];
  const blendRets: number[] = [];
  const btcRets: number[] = [];
  for (let y = 2015; y <= curYear; y++) {
    const b = yRet(btcS, y);
    const g = yRet(c.yh.gold, y);
    const s = yRet(c.yh.spx, y);
    if (b === null || g === null || s === null) continue;
    const blend = 0.5 * b + 0.25 * g + 0.25 * s;
    blendRets.push(blend);
    btcRets.push(b);
    divRows.push([`${y}${y === curYear ? " (to date)" : ""}`, pct(b, 0), pct(g, 0), pct(s, 0), pct(blend, 0)]);
  }
  if (divRows.length) {
    const cagr = (rets: number[]) => (Math.pow(rets.reduce((a, r) => a * (1 + r / 100), 1), 1 / rets.length) - 1) * 100;
    divRows.push(["Compound annual return", pct(cagr(btcRets), 0), "", "", pct(cagr(blendRets), 0)]);
    divRows.push(["Worst year", pct(Math.min(...btcRets), 0), "", "", pct(Math.min(...blendRets), 0)]);
    h.add("strategy", "diversify", "table", "Diversifying beyond crypto", {
      subtitle: "Calendar-year returns of BTC, gold and the S&P 500, and a blend of 50% BTC, 25% gold and 25% stocks rebalanced each January",
      table: h.table(["Year", ["BTC", "right"], ["Gold", "right"], ["S&P 500", "right"], ["50/25/25 blend", "right"]], divRows),
      read: "He holds metals, stocks and index funds alongside crypto so BTC's drawdowns hurt less.",
      source: `${SRC.cm}; ${SRC.yahoo}`,
      items: ["diversify", "follow-bull", "x-momentum-investing-don-t-sell-winners-to-buy-losers"],
    });
    c.now["diversify"] = `${curYear} to date: BTC ${divRows[divRows.length - 3][1]}, gold ${divRows[divRows.length - 3][2]}, S&P 500 ${divRows[divRows.length - 3][3]}.`;
  }
}
