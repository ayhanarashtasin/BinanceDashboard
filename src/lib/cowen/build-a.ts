/** Cowen Lab builders: cycle timing and seasonality, trend and technical analysis. */
import * as M from "./math";
import { COL, HALVINGS, SRC, dateLabel, helpers, num, pct, rnd, usd, type Ctx } from "./context";
import { dayTs, isoDay } from "./sources";
import type { LabHeatRow, LabMark, LabTable, Pt } from "./types";

const PHASES = ["Halving year", "Post-halving year", "Midterm year", "Pre-halving year"];
const phaseOf = (year: number) => PHASES[((year % 4) + 4) % 4];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthYear = (ts: number) =>
  new Date(ts * 1000).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

export function buildCycle(c: Ctx): void {
  const h = helpers(c);
  const { d, t, p, cycles } = c;
  const last = d.length - 1;
  const cur = cycles[cycles.length - 1];
  const curYear = Number(d[last].date.slice(0, 4));
  const daysSinceTop = last - cur.topIdx;
  const ddNow = (c.spot / p[cur.topIdx] - 1) * 100;
  const closeOn = (iso: string): number | null => (dayTs(iso) > t[last] ? null : p[h.idx(iso)]);

  // ── Cycle map ──
  const marks: LabMark[] = [];
  HALVINGS.forEach((iso) => marks.push(h.mark(dayTs(iso), `Halving ${iso.slice(0, 4)}`, "event")));
  cycles.forEach((cy) => {
    marks.push(h.mark(t[cy.topIdx], `Top ${usd(p[cy.topIdx])}`, "top"));
    marks.push(h.mark(t[cy.lowIdx], `${cy.open ? "Low so far" : "Low"} ${usd(p[cy.lowIdx])}`, "low"));
  });
  const priorGaps = cycles.slice(0, -1).map((cy) => cy.lowIdx - cy.topIdx);
  h.add("cycle", "cycle-map", "time", "The four-year cycle: halvings, tops and lows", {
    subtitle: "BTC weekly close, log scale. Tops came in Q4 of post-halving years; lows about a year later, in the midterm year",
    log: true,
    range: "All",
    series: [h.line("price", "BTC weekly close", COL.amber, h.W(p, "2012-01-01", true), { format: "usd" })],
    marks,
    now: `Day ${daysSinceTop} since the ${dateLabel(t[cur.topIdx])} top, ${pct(ddNow)} from it. Earlier lows came ${Math.min(...priorGaps)}-${Math.max(...priorGaps)} days after the top.`,
    read: "Only four cycles exist, so the pattern is a prior for patience and position size, not a timer.",
    source: SRC.cm,
    items: [
      "four-year-cycle",
      "x-cycle-skepticism-small-sample-self-fulfilling-prophecy",
      "x-left-vs-right-translated-cycles",
      "plan-adapt",
    ],
  });
  c.now["four-year-cycle"] = `Day ${daysSinceTop} after the cycle top (earlier lows: day ${priorGaps.join(", ")}).`;
  c.now["time-from-top"] = `${daysSinceTop} days since the ${dateLabel(t[cur.topIdx])} top; the low so far came on day ${cur.lowIdx - cur.topIdx}.`;
  c.now["time-capitulation"] = c.now["time-from-top"];

  // ── Cycle table ──
  const firstPrevLow = (() => {
    let best = h.idx("2011-06-09");
    for (let i = best; i <= h.idx("2012-12-31"); i++) if (p[i] < p[best]) best = i;
    return best;
  })();
  const cycleRows: LabTable["rows"] = cycles.map((cy, k) => {
    const halvingIdx = h.idx(HALVINGS[k]);
    const prevLow = k === 0 ? firstPrevLow : cycles[k - 1].lowIdx;
    return [
      `${cy.label} cycle`,
      HALVINGS[k],
      `${d[cy.topIdx].date} · ${usd(p[cy.topIdx])}`,
      cy.topIdx - halvingIdx,
      `${d[cy.lowIdx].date} · ${usd(p[cy.lowIdx])}${cy.open ? " (so far)" : ""}`,
      cy.lowIdx - cy.topIdx,
      pct((p[cy.lowIdx] / p[cy.topIdx] - 1) * 100),
      `${(p[cy.topIdx] / p[prevLow]).toFixed(1)}×`,
      cy.topIdx - prevLow,
    ];
  });
  h.add("cycle", "cycle-table", "table", "Cycle by cycle: timing, drawdown and diminishing returns", {
    subtitle: "Daily closes. 'Low to top' is the multiple from the previous cycle low to this top",
    table: h.table(
      [
        "Cycle",
        "Halving",
        "Top",
        ["Days halving → top", "right"],
        "Low",
        ["Days top → low", "right"],
        ["Drawdown", "right"],
        ["Low → top", "right"],
        ["Days low → top", "right"],
      ],
      cycleRows
    ),
    read: "Each cycle's multiple is smaller than the last, and each top came about the same number of days after the previous low.",
    source: SRC.cm,
    items: ["four-year-cycle", "lengthening", "time-from-top", "drawdown", "x-left-vs-right-translated-cycles"],
  });
  c.now["lengthening"] = `Low-to-top multiples by cycle: ${cycleRows.map((r) => r[7]).join(", ")}.`;

  // ── Midterm-year YTD ──
  const ytdPath = (year: number): Pt[] => {
    const base = closeOn(`${year - 1}-12-31`);
    const out: Pt[] = [];
    if (base === null) return out;
    const yStart = dayTs(`${year}-01-01`);
    for (let j = h.idx(`${year}-01-01`); j < d.length && Number(d[j].date.slice(0, 4)) === year; j++) {
      const doy = Math.round((t[j] - yStart) / 86400) + 1;
      if (doy % 3 === 1 || j === last) out.push([doy, rnd((p[j] / base - 1) * 100)]);
    }
    return out;
  };
  const midYears = [2014, 2018, 2022, 2026].filter((y) => y <= curYear);
  const midColors = [COL.gray, COL.blue, COL.green, COL.amber];
  const midSeries = midYears.map((y, k) =>
    h.line(`y${y}`, String(y), midColors[k % midColors.length], ytdPath(y), { format: "pct", width: y === curYear ? 3 : 2 })
  );
  const pastMid = midYears.filter((y) => y < curYear);
  if (pastMid.length >= 2) {
    const byDoy = new Map<number, number[]>();
    pastMid.forEach((y) => ytdPath(y).forEach(([x, v]) => byDoy.set(x, [...(byDoy.get(x) ?? []), v])));
    const avg: Pt[] = Array.from(byDoy.entries())
      .filter(([, vals]) => vals.length === pastMid.length)
      .sort((a, b) => a[0] - b[0])
      .map(([x, vals]) => [x, rnd(M.mean(vals))]);
    midSeries.push(h.line("avg", `Average of ${pastMid.join(", ")}`, COL.price, avg, { format: "pct", dashed: true }));
  }
  if (!midYears.includes(curYear)) {
    midSeries.push(h.line(`y${curYear}`, `${curYear} (not a midterm year)`, COL.pink, ytdPath(curYear), { format: "pct", width: 3 }));
  }
  const yearEnd = (y: number) => {
    const a = closeOn(`${y - 1}-12-31`);
    const b = closeOn(`${y}-12-31`) ?? p[last];
    return a ? (b / a - 1) * 100 : null;
  };
  const ytdNow = yearEnd(curYear);
  h.add("cycle", "midterm-ytd", "xy", "Midterm-year returns: year-to-date paths", {
    subtitle: "BTC % change since 1 January in each US midterm year, by day of year",
    xKind: "doy",
    yFormat: "pct",
    series: midSeries,
    refs: [h.ref(0, "")],
    now: `${curYear} is ${pct(ytdNow)} year to date. Earlier midterm years ended ${pastMid.map((y) => `${y}: ${pct(yearEnd(y), 0)}`).join(", ")}.`,
    read: "His template: a February low, a lower high in early March, weakness into June, a summer relief rally, then a final Q4 low.",
    source: SRC.cm,
    items: ["midterm-playbook", "midterm-returns", "ytd-roi", "analog-2018", "analog-2014", "analog-2022"],
  });
  c.now["midterm-playbook"] = `${curYear} (${phaseOf(curYear).toLowerCase()}) is ${pct(ytdNow)} year to date.`;
  c.now["midterm-returns"] = c.now["midterm-playbook"];
  c.now["ytd-roi"] = `BTC is ${pct(ytdNow)} year to date.`;

  // ── Drawdown aligned at the top ──
  const ddColors = [COL.gray, COL.blue, COL.green, COL.amber];
  const ddSeries = cycles.map((cy, k) =>
    h.line(
      `top${cy.label}`,
      `${cy.label} top (${monthYear(t[cy.topIdx])})`,
      ddColors[k],
      h.aligned(cy.topIdx, 900, 3, (j) => (p[j] / p[cy.topIdx] - 1) * 100),
      { format: "pct", width: cy.open ? 3 : 2 }
    )
  );
  ddSeries.push(
    h.line(
      "top2019",
      `2019 local top (${monthYear(t[c.top2019Idx])})`,
      COL.violet,
      h.aligned(c.top2019Idx, 600, 3, (j) => (p[j] / p[c.top2019Idx] - 1) * 100),
      { format: "pct", dashed: true }
    )
  );
  h.add("cycle", "drawdown-aligned", "xy", "Bear markets aligned at the top", {
    subtitle: "Drawdown from each cycle's peak close by days since that peak; 2019 is the apathetic-top analog",
    xKind: "days",
    xLabel: "days since the top",
    yFormat: "pct",
    series: ddSeries,
    now: `This bear market: day ${daysSinceTop}, ${pct(ddNow)}. Lowest close so far ${usd(p[cur.lowIdx])} on ${dateLabel(t[cur.lowIdx])} (${pct((p[cur.lowIdx] / p[cur.topIdx] - 1) * 100)}).`,
    read: `Earlier cycles bottomed at ${cycles
      .slice(0, -1)
      .map((cy) => pct((p[cy.lowIdx] / p[cy.topIdx] - 1) * 100, 0))
      .join(", ")}. Stage one is disbelief after the top, stage two the failed rallies, stage three the final capitulation.`,
    source: SRC.cm,
    items: [
      "drawdown",
      "time-from-top",
      "time-capitulation",
      "price-capitulation",
      "bear-stages",
      "analog-2019",
      "fractals",
      "bear-psychology",
      "cash",
      "x-bear-market-bias-roadmap-drawdown-by-quarter",
    ],
  });
  c.now["drawdown"] = `${pct(ddNow)} from the ${usd(p[cur.topIdx])} top.`;
  c.now["price-capitulation"] = `Lowest close so far ${usd(p[cur.lowIdx])} (${pct((p[cur.lowIdx] / p[cur.topIdx] - 1) * 100)}) on ${dateLabel(t[cur.lowIdx])}.`;
  c.now["analog-2019"] = `2019's decline bottomed ${pct((Math.min(...p.slice(c.top2019Idx, c.top2019Idx + 600)) / p[c.top2019Idx] - 1) * 100, 0)} below its June 2019 top (pandemic crash included).`;

  // ── Monthly heatmap ──
  const heatRows: LabHeatRow[] = [];
  const yearStats: Array<{ year: number; q: Array<number | null>; full: number | null }> = [];
  for (let y = curYear; y >= 2011; y--) {
    const cells: Array<number | null> = [];
    for (let m = 0; m < 12; m++) {
      const startIso = `${y}-${String(m + 1).padStart(2, "0")}-01`;
      if (dayTs(startIso) > t[last]) {
        cells.push(null);
        continue;
      }
      const prev = p[h.idx(isoDay(dayTs(startIso) - 86400))];
      const endTs = Date.UTC(y, m + 1, 1) / 1000 - 86400;
      const end = p[h.idx(isoDay(Math.min(endTs, t[last])))];
      cells.push(rnd((end / prev - 1) * 100));
    }
    const qRet = (q: number): number | null => {
      const startTs = Date.UTC(y, q * 3, 1) / 1000;
      if (startTs > t[last]) return null;
      const prev = p[h.idx(isoDay(startTs - 86400))];
      const end = p[h.idx(isoDay(Math.min(Date.UTC(y, q * 3 + 3, 1) / 1000 - 86400, t[last])))];
      return rnd((end / prev - 1) * 100);
    };
    const qs = [0, 1, 2, 3].map(qRet);
    const full = yearEnd(y);
    cells.push(qs[3], full === null ? null : rnd(full));
    heatRows.push({ label: `${y}${y === curYear ? "*" : ""}`, tag: phaseOf(y), cells });
    yearStats.push({ year: y, q: qs, full });
  }
  h.add("cycle", "monthly-heatmap", "heatmap", "Monthly returns, Q4 and full year", {
    subtitle: `BTC % change per calendar month, close to close. * ${curYear} runs to ${dateLabel(t[last])}`,
    heat: { columns: [...MONTHS, "Q4", "Year"], rows: heatRows, cap: 45 },
    read: "Peer-reviewed tests find no stable month-of-year effect in BTC; the pattern that holds is the four-year phase (see the next table).",
    source: SRC.cm,
    items: ["seasonality", "q4-weakness", "calendar-patterns"],
  });
  const curMonth = heatRows[0].cells[new Date(t[last] * 1000).getUTCMonth()];
  c.now["seasonality"] = `${MONTHS[new Date(t[last] * 1000).getUTCMonth()]} ${curYear} so far: ${pct(curMonth)}.`;
  c.now["q4-weakness"] = yearStats[0].q[3] !== null ? `Q4 ${curYear} so far: ${pct(yearStats[0].q[3])}.` : `Q4 ${curYear} has not started.`;

  // ── Returns by cycle phase ──
  const phaseRows: LabTable["rows"] = [1, 2, 3, 0].map((rem) => {
    const ys = yearStats.filter((s) => ((s.year % 4) + 4) % 4 === rem && s.full !== null).sort((a, b) => a.year - b.year);
    const fulls = ys.map((s) => s.full as number);
    const qAvg = (q: number) => {
      const vals = ys.map((s) => s.q[q]).filter((v): v is number => v !== null);
      return vals.length ? pct(M.mean(vals), 0) : "n/a";
    };
    return [
      PHASES[rem],
      ys.map((s) => `${s.year}${s.year === curYear ? "*" : ""}`).join(", "),
      pct(M.mean(fulls), 0),
      pct(M.median(fulls), 0),
      `${fulls.filter((v) => v < 0).length} of ${fulls.length}`,
      qAvg(0),
      qAvg(1),
      qAvg(2),
      qAvg(3),
    ];
  });
  h.add("cycle", "phase-table", "table", "Returns by year of the four-year cycle", {
    subtitle: `Calendar-year and quarterly returns since 2011, grouped by cycle phase. * ${curYear} is year to date`,
    table: h.table(
      ["Phase", "Years", ["Avg year", "right"], ["Median year", "right"], ["Red years", "right"], ["Avg Q1", "right"], ["Avg Q2", "right"], ["Avg Q3", "right"], ["Avg Q4", "right"]],
      phaseRows
    ),
    read: "Midterm years are the only phase that has been red every time. With three or four samples per phase, the averages are indicative only. For BTC this is the same split as the US presidential cycle.",
    source: SRC.cm,
    items: ["q4-weakness", "midterm-returns", "presidential", "x-pre-halving-year-early-dip-then-rally", "four-year-cycle"],
  });

  // ── ROI after cycle bottoms ──
  const lowColors = [COL.gray, COL.blue, COL.green];
  h.add("cycle", "roi-bottom", "xy", "ROI after cycle bottoms", {
    subtitle: "Multiple of the cycle-low close by days since that low, log scale",
    xKind: "days",
    xLabel: "days since the cycle low",
    yFormat: "mult",
    log: true,
    series: cycles.slice(0, -1).map((cy, k) =>
      h.line(`low${cy.label}`, `From the ${monthYear(t[cy.lowIdx])} low`, lowColors[k], h.aligned(cy.lowIdx, 1500, 7, (j) => p[j] / p[cy.lowIdx]), {
        format: "mult",
        width: k === 2 ? 3 : 2,
      })
    ),
    now: `This cycle topped ${cur.topIdx - cycles[2].lowIdx} days after the ${monthYear(t[cycles[2].lowIdx])} low; today is day ${last - cycles[2].lowIdx}. The two lows before came ${cycles[1].lowIdx - cycles[0].lowIdx} and ${cycles[2].lowIdx - cycles[1].lowIdx} days apart.`,
    read: "Each recovery has produced a smaller multiple over the same number of days.",
    source: SRC.cm,
    items: ["roi-bottom", "lengthening"],
  });
  c.now["roi-bottom"] = `Day ${last - cycles[2].lowIdx} since the ${monthYear(t[cycles[2].lowIdx])} low; earlier lows were ${cycles[1].lowIdx - cycles[0].lowIdx} and ${cycles[2].lowIdx - cycles[1].lowIdx} days apart.`;

  // ── Halving-aligned ROI ──
  const hvColors = [COL.gray, COL.blue, COL.green, COL.amber];
  const lastHalvingIdx = h.idx(HALVINGS[HALVINGS.length - 1]);
  h.add("cycle", "halving-roi", "xy", "ROI since each halving", {
    subtitle: "Multiple of the halving-day close by days since the halving, log scale",
    xKind: "days",
    xLabel: "days since the halving",
    yFormat: "mult",
    log: true,
    series: HALVINGS.map((iso, k) => {
      const hi = h.idx(iso);
      return h.line(`h${k}`, `${iso.slice(0, 4)} halving`, hvColors[k], h.aligned(hi, 1460, 7, (j) => p[j] / p[hi]), {
        format: "mult",
        width: k === HALVINGS.length - 1 ? 3 : 2,
      });
    }),
    now: `Day ${last - lastHalvingIdx} since the April 2024 halving; BTC is ${(c.spot / p[lastHalvingIdx]).toFixed(2)}× its halving-day close. Earlier cycle lows came about 900-925 days after the halving.`,
    source: SRC.cm,
    items: ["halving-roi", "four-year-cycle"],
  });
  c.now["halving-roi"] = `Day ${last - lastHalvingIdx} since the 2024 halving; ${(c.spot / p[lastHalvingIdx]).toFixed(2)}× the halving-day close.`;

  // ── Presidential terms ──
  const terms: Array<[string, string, string]> = [
    ["2013-01-20", "Obama, second term", COL.gray],
    ["2017-01-20", "Trump, first term", COL.blue],
    ["2021-01-20", "Biden", COL.green],
    ["2025-01-20", "Trump, second term", COL.amber],
  ];
  h.add("cycle", "presidential", "xy", "BTC by presidential term", {
    subtitle: "Multiple of the inauguration-day close by days into the term, log scale",
    xKind: "days",
    xLabel: "days since inauguration",
    yFormat: "mult",
    log: true,
    series: terms.map(([iso, label, color], k) => {
      const si = h.idx(iso);
      return h.line(`term${k}`, label, color, h.aligned(si, 1461, 7, (j) => p[j] / p[si]), { format: "mult", width: k === 3 ? 3 : 2 });
    }),
    now: `Day ${last - h.idx("2025-01-20")} of the current term: BTC is ${(c.spot / p[h.idx("2025-01-20")]).toFixed(2)}× its inauguration-day close.`,
    read: "A rebuild of ITC's presidential-returns view. Year two of each term is the midterm year.",
    source: SRC.cm,
    items: ["presidential", "x-itc-presidential-returns-tool"],
  });
  c.now["presidential"] = `Day ${last - h.idx("2025-01-20")} of the term; BTC at ${(c.spot / p[h.idx("2025-01-20")]).toFixed(2)}× its inauguration-day close.`;

  // ── Relief rallies inside bear markets ──
  const rallyRows: LabTable["rows"] = [];
  const rallyCount: string[] = [];
  cycles.forEach((cy) => {
    const a = cy.topIdx;
    const b = cy.open ? last : cy.lowIdx;
    const piv = M.zigzag(p.slice(a, b + 1), 20);
    let n = 0;
    for (let k = 0; k + 1 < piv.length; k++) {
      if (piv[k].type !== "L" || piv[k + 1].type !== "H") continue;
      const lo = piv[k];
      const hi = piv[k + 1];
      const next = piv[k + 2];
      n++;
      rallyRows.push([
        `${cy.label} bear`,
        `${d[a + lo.i].date} · ${usd(lo.price)}`,
        `${d[a + hi.i].date} · ${usd(hi.price)}`,
        pct((hi.price / lo.price - 1) * 100, 0),
        hi.i - lo.i,
        next ? pct((next.price / hi.price - 1) * 100, 0) : "open",
      ]);
    }
    rallyCount.push(`${cy.label}: ${n}`);
  });
  h.add("cycle", "relief-rallies", "table", "Relief rallies inside bear markets", {
    subtitle: "Every rally of 20% or more between a cycle top and its low (daily closes, 20% zigzag)",
    table: h.table(["Bear market", "From", "To", ["Gain", "right"], ["Days", "right"], ["Then fell", "right"]], rallyRows),
    now: `Rallies of 20%+ per bear market: ${rallyCount.join(", ")}.`,
    read: "Every bear market contained several rallies of 20-90% that failed. He calls trading them 'a fool's errand'.",
    source: SRC.cm,
    items: ["relief-rally", "avoid-countertrend", "x-fade-short-term-price-action", "x-breakout-trading-risk"],
  });
  c.now["relief-rally"] = `20%+ rallies per bear market: ${rallyCount.join(", ")}.`;

  // ── Running 1-year ROI ──
  const run1y: Array<number | null> = p.map((v, i) => (i >= 365 ? (v / p[i - 365] - 1) * 100 : null));
  h.add("cycle", "running-roi", "time", "Running 1-year ROI", {
    subtitle: "BTC % change over the previous 365 days, weekly",
    range: "All",
    series: [h.line("roi", "1-year ROI", COL.blue, h.W(run1y, "2012-01-01"), { format: "pct", type: "area" })],
    refs: [h.ref(0, "0%")],
    now: `BTC is ${pct(run1y[last])} against one year ago.`,
    source: SRC.cm,
    items: ["running-roi", "momentum", "x-momentum-investing-don-t-sell-winners-to-buy-losers"],
  });
  c.now["running-roi"] = `${pct(run1y[last])} over the last 365 days.`;
  c.now["momentum"] = c.now["running-roi"];

  // ── Weekday and intra-month patterns ──
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const stat = (fromIso: string, pick: (date: Date) => boolean) => {
    const rets: number[] = [];
    for (let i = Math.max(1, h.idx(fromIso)); i <= last; i++) {
      if (pick(new Date(t[i] * 1000))) rets.push((p[i] / p[i - 1] - 1) * 100);
    }
    return rets.length ? [pct(M.mean(rets), 2), `${Math.round((rets.filter((r) => r > 0).length / rets.length) * 100)}%`] : ["n/a", "n/a"];
  };
  const calRows: LabTable["rows"] = [];
  [1, 2, 3, 4, 5, 6, 0].forEach((wd) => {
    calRows.push([dayNames[wd], ...stat("2015-01-01", (dt) => dt.getUTCDay() === wd), ...stat("2023-01-01", (dt) => dt.getUTCDay() === wd)]);
  });
  (
    [
      ["Days 1-10 of the month", (dt: Date) => dt.getUTCDate() <= 10],
      ["Days 11-20", (dt: Date) => dt.getUTCDate() > 10 && dt.getUTCDate() <= 20],
      ["Days 21 to month end", (dt: Date) => dt.getUTCDate() > 20],
    ] as Array<[string, (dt: Date) => boolean]>
  ).forEach(([label, pick]) => calRows.push([label, ...stat("2015-01-01", pick), ...stat("2023-01-01", pick)]));
  h.add("cycle", "calendar-patterns", "table", "Weekday and intra-month patterns", {
    subtitle: "Average daily close-to-close return and share of up days",
    table: h.table(
      ["Bucket", ["Avg since 2015", "right"], ["Up days", "right"], ["Avg since 2023", "right"], ["Up days", "right"]],
      calRows
    ),
    read: "These effects change from period to period, so they are context, not signals.",
    source: SRC.cm,
    items: ["calendar-patterns"],
  });

  // ── Euphoric vs apathetic tops ──
  const wiki30 = c.wiki ? M.sma(c.wiki.map((x) => x[1]), 30) : null;
  const wikiAt = (ts: number): number | null => {
    if (!c.wiki || !wiki30) return null;
    const k = M.indexAtOrBefore(c.wiki.map((x) => x[0]), ts);
    return k >= 0 ? wiki30[k] : null;
  };
  const fng30 = c.fng ? M.sma(c.fng.map((x) => x[1]), 30) : null;
  const fngAt = (ts: number): number | null => {
    if (!c.fng || !fng30) return null;
    const k = M.indexAtOrBefore(c.fng.map((x) => x[0]), ts);
    return k >= 0 && ts - c.fng[k][0] < 40 * 86400 ? fng30[k] : null;
  };
  const topList: Array<[string, number]> = [
    ...cycles.slice(0, 2).map((cy): [string, number] => [`${cy.label} top`, cy.topIdx]),
    ["2019 local top", c.top2019Idx],
    ...cycles.slice(2).map((cy): [string, number] => [`${cy.label} top`, cy.topIdx]),
  ];
  const topRows: LabTable["rows"] = topList.map(([label, i]) => {
    const term = c.bv ? M.valueAt(c.bv.terminal_price, t[i], 5) : null;
    let piFired = false;
    for (let j = Math.max(0, i - 90); j <= Math.min(last, i + 90); j++) {
      const a = d[j].sma111;
      const b = d[j].sma350x2;
      if (a !== null && b !== null && a > b) piFired = true;
    }
    const wv = wikiAt(t[i]);
    const fg = fngAt(t[i]);
    return [
      label,
      d[i].date,
      usd(p[i]),
      num(d[i].mvrvZScore, 2),
      num(d[i].puell, 2),
      term ? `${Math.round((p[i] / term) * 100)}%` : "n/a",
      piFired ? "Yes" : "No",
      wv !== null ? Math.round(wv).toLocaleString("en-US") : "n/a",
      fg !== null ? Math.round(fg) : "n/a",
    ];
  });
  h.add("cycle", "top-types", "table", "Euphoric tops vs apathetic tops", {
    subtitle: "What the indicators read at each cycle top. Wikipedia views and Fear & Greed are 30-day averages",
    table: h.table(
      ["Top", "Date", ["Price", "right"], ["MVRV Z", "right"], ["Puell", "right"], ["Price ÷ terminal price", "right"], "Pi Cycle fired", ["Wikipedia views/day", "right"], ["Fear & Greed", "right"]],
      topRows
    ),
    read: "Euphoric tops (2013, 2017, early 2021) reached the terminal price, fired the Pi Cycle and drew crowds. The 2019 and 2025 tops did none of these, which is his 'apathetic top' thesis.",
    source: `${SRC.cm}; ${SRC.bv}; Wikimedia; Alternative.me`,
    items: ["apathetic-top", "analog-2019", "terminal-price", "pi-cycle", "x-market-complacency-late-cycle-false-sense-of-security"],
  });
  c.now["apathetic-top"] = `At the ${cur.label} top MVRV Z was ${num(d[cur.topIdx].mvrvZScore, 2)} (2017: ${num(d[cycles[1].topIdx].mvrvZScore, 2)}, 2021: ${num(d[cycles[2].topIdx].mvrvZScore, 2)}).`;
}

export function buildTrend(c: Ctx): void {
  const h = helpers(c);
  const { d, t, p, wt, wp, cycles } = c;
  const last = d.length - 1;
  const lw = wp.length - 1;
  const cur = cycles[cycles.length - 1];
  const WP = (arr: Array<number | null>, fromIso: string): Pt[] => {
    const f = dayTs(fromIso);
    const out: Pt[] = [];
    arr.forEach((v, i) => {
      if (v !== null && Number.isFinite(v) && wt[i] >= f) out.push([wt[i], rnd(v)]);
    });
    return out;
  };
  const vs = (level: number | null) => (level ? pct((c.spot / level - 1) * 100) : "n/a");

  // ── Bull Market Support Band ──
  const s20 = M.sma(wp, 20);
  const e21 = M.ema(wp, 21);
  const bandLo = Math.min(s20[lw] ?? Infinity, e21[lw] ?? Infinity);
  const bandHi = Math.max(s20[lw] ?? 0, e21[lw] ?? 0);
  const bandState =
    c.spot > bandHi
      ? `${((c.spot / bandHi - 1) * 100).toFixed(1)}% above the band, so it is acting as support`
      : c.spot < bandLo
        ? `${Math.abs((c.spot / bandLo - 1) * 100).toFixed(1)}% below the band, so it is acting as resistance`
        : "inside the band";
  h.add("trend", "bmsb", "time", "Bull Market Support Band / Bear Market Resistance Band", {
    subtitle: "BTC weekly close with the 20-week SMA and 21-week EMA, log scale",
    log: true,
    range: "5Y",
    series: [
      h.line("price", "BTC weekly close", COL.price, WP(wp, "2016-01-01"), { format: "usd", width: 1 }),
      h.line("sma20w", "20-week SMA", COL.blue, WP(s20, "2016-01-01"), { format: "usd" }),
      h.line("ema21w", "21-week EMA", COL.amber, WP(e21, "2016-01-01"), { format: "usd" }),
    ],
    now: `BTC ${usd(c.spot)} is ${bandState}. Band: ${usd(bandLo)} to ${usd(bandHi)}.`,
    read: "In bull markets the band is support. In midterm years rallies stall there until price reclaims it and holds a retest.",
    source: SRC.cm,
    items: ["bmsb"],
  });
  c.now["bmsb"] = `Band ${usd(bandLo)}-${usd(bandHi)}; BTC is ${bandState}.`;

  // ── Weekly moving averages ──
  const s50 = M.sma(wp, 50);
  const s100 = M.sma(wp, 100);
  const s200 = M.sma(wp, 200);
  const s300 = M.sma(wp, 300);
  h.add("trend", "weekly-mas", "time", "50-, 100-, 200- and 300-week moving averages", {
    subtitle: "BTC weekly close, log scale. After losing the 50-week, BTC has gone to the 100-week and then the 200-week each cycle",
    log: true,
    range: "All",
    series: [
      h.line("price", "BTC weekly close", COL.price, WP(wp, "2013-01-01"), { format: "usd", width: 1 }),
      h.line("s50", "50-week SMA", COL.blue, WP(s50, "2013-01-01"), { format: "usd" }),
      h.line("s100", "100-week SMA", COL.green, WP(s100, "2013-01-01"), { format: "usd" }),
      h.line("s200", "200-week SMA", COL.amber, WP(s200, "2013-01-01"), { format: "usd" }),
      h.line("s300", "300-week SMA", COL.violet, WP(s300, "2013-01-01"), { format: "usd" }),
    ],
    now: `50W ${usd(s50[lw])} (${vs(s50[lw])}), 100W ${usd(s100[lw])} (${vs(s100[lw])}), 200W ${usd(s200[lw])} (${vs(s200[lw])}), 300W ${usd(s300[lw])} (${vs(s300[lw])}).`,
    read: "The 50-week SMA is his line between bull and bear markets; the 200-week SMA is where bear markets have ended.",
    source: SRC.cm,
    items: ["sma50w", "sma100w", "sma200w", "sma300w"],
  });
  c.now["sma50w"] = `50-week SMA ${usd(s50[lw])}; BTC is ${vs(s50[lw])} from it.`;
  c.now["sma100w"] = `100-week SMA ${usd(s100[lw])}; BTC is ${vs(s100[lw])} from it.`;
  c.now["sma200w"] = `200-week SMA ${usd(s200[lw])}; BTC is ${vs(s200[lw])} from it.`;
  c.now["sma300w"] = `300-week SMA ${usd(s300[lw])}; BTC is ${vs(s300[lw])} from it.`;

  // ── Daily moving averages and crosses ──
  const d50 = M.sma(p, 50);
  const d100 = M.sma(p, 100);
  const d200 = M.sma(p, 200);
  const a0 = Math.max(0, last - 1500);
  const daily = (arr: Array<number | null>): Pt[] => {
    const out: Pt[] = [];
    for (let i = a0; i <= last; i++) if (arr[i] !== null) out.push([t[i], rnd(arr[i] as number)]);
    return out;
  };
  const crosses: Array<{ i: number; golden: boolean }> = [];
  for (let i = 1; i <= last; i++) {
    const pa = d50[i - 1];
    const pb = d200[i - 1];
    const ca = d50[i];
    const cb = d200[i];
    if (pa === null || pb === null || ca === null || cb === null) continue;
    if (pa <= pb && ca > cb) crosses.push({ i, golden: true });
    else if (pa >= pb && ca < cb) crosses.push({ i, golden: false });
  }
  const lastCross = crosses[crosses.length - 1];
  h.add("trend", "daily-mas", "time", "50-, 100- and 200-day moving averages", {
    subtitle: "BTC daily close, log scale. Markers show golden and death crosses of the 50-day and 200-day",
    log: true,
    range: "3Y",
    series: [
      h.line("price", "BTC daily close", COL.price, daily(p), { format: "usd", width: 1 }),
      h.line("d50", "50-day SMA", COL.blue, daily(d50), { format: "usd" }),
      h.line("d100", "100-day SMA", COL.green, daily(d100), { format: "usd" }),
      h.line("d200", "200-day SMA", COL.amber, daily(d200), { format: "usd" }),
    ],
    marks: crosses.filter((x) => x.i >= a0).map((x) => h.mark(t[x.i], x.golden ? "Golden cross" : "Death cross", x.golden ? "low" : "top", false)),
    now: `50D ${usd(d50[last])} (${vs(d50[last])}), 200D ${usd(d200[last])} (${vs(d200[last])}). Last cross: ${lastCross ? `${lastCross.golden ? "golden" : "death"} cross on ${dateLabel(t[lastCross.i])}` : "none"}.`,
    read: "Bear-market rallies have tended to top out at the 200-day SMA.",
    source: SRC.cm,
    items: ["sma200d", "sma50d", "sma100d", "cross"],
  });
  c.now["sma200d"] = `200-day SMA ${usd(d200[last])}; BTC is ${vs(d200[last])} from it.`;
  c.now["sma50d"] = `50-day SMA ${usd(d50[last])}; BTC is ${vs(d50[last])} from it.`;
  c.now["sma100d"] = `100-day SMA ${usd(d100[last])}; BTC is ${vs(d100[last])} from it.`;
  if (lastCross) c.now["cross"] = `Last cross: ${lastCross.golden ? "golden" : "death"} cross on ${dateLabel(t[lastCross.i])} at ${usd(p[lastCross.i])}.`;
  const fwd = (i: number, n: number) => (i + n <= last ? pct((p[i + n] / p[i] - 1) * 100, 0) : "n/a");
  h.add("trend", "cross-table", "table", "Golden and death crosses since 2012", {
    subtitle: "What BTC did after each 50-day / 200-day cross",
    table: h.table(
      ["Date", "Cross", ["Price", "right"], ["Worst close within 30 days", "right"], ["After 30 days", "right"], ["After 90 days", "right"], ["After 180 days", "right"]],
      crosses
        .filter((x) => t[x.i] >= dayTs("2012-01-01"))
        .reverse()
        .map((x) => {
          let worst = 0;
          for (let j = x.i; j <= Math.min(last, x.i + 30); j++) worst = Math.min(worst, (p[j] / p[x.i] - 1) * 100);
          return [d[x.i].date, x.golden ? "Golden" : "Death", usd(p[x.i]), pct(worst, 0), fwd(x.i, 30), fwd(x.i, 90), fwd(x.i, 180)];
        })
    ),
    read: "He notes that golden crosses usually bring an initial dump from the local high before any rally.",
    source: SRC.cm,
    items: ["cross"],
  });

  // ── RSI ──
  const wRsi = M.rsi(wp, 14);
  const mi = M.monthlyIndices(t);
  const mRsi = M.rsi(mi.map((i) => p[i]), 14);
  const mRsiPts: Pt[] = [];
  mi.forEach((i, k) => {
    if (mRsi[k] !== null && t[i] >= dayTs("2012-01-01")) mRsiPts.push([t[i], rnd(mRsi[k] as number)]);
  });
  h.add("trend", "rsi", "time", "RSI: weekly and monthly", {
    subtitle: "14-period Wilder RSI of BTC weekly and month-end closes",
    range: "All",
    series: [
      h.line("wrsi", "Weekly RSI", COL.blue, WP(wRsi, "2012-01-01"), { format: "num" }),
      h.line("mrsi", "Monthly RSI", COL.amber, mRsiPts, { format: "num" }),
    ],
    refs: [h.ref(30, "30 oversold"), h.ref(70, "70 overbought")],
    now: `Weekly RSI ${num(wRsi[lw], 1)}, monthly RSI ${num(mRsi[mRsi.length - 1], 1)}.`,
    read: "A weekly RSI below 30 has marked the bottom area in every cycle. He warns against calling a bottom on RSI or MACD divergence alone.",
    source: SRC.cm,
    items: ["rsi", "x-technicals-vs-macro-divergence"],
  });
  c.now["rsi"] = `Weekly RSI ${num(wRsi[lw], 1)}; monthly RSI ${num(mRsi[mRsi.length - 1], 1)}.`;

  // ── MACD ──
  const mc = M.macd(wp);
  h.add("trend", "macd", "time", "Weekly MACD", {
    subtitle: "12/26/9 MACD of BTC weekly closes",
    range: "5Y",
    series: [
      h.line("hist", "Histogram", COL.gray, WP(mc.hist, "2016-01-01"), { type: "histogram", signed: true, format: "num" }),
      h.line("macd", "MACD", COL.blue, WP(mc.line, "2016-01-01"), { format: "num" }),
      h.line("signal", "Signal", COL.amber, WP(mc.signal, "2016-01-01"), { format: "num" }),
    ],
    now: `MACD ${Math.round(mc.line[lw] ?? 0).toLocaleString("en-US")}, signal ${Math.round(mc.signal[lw] ?? 0).toLocaleString("en-US")}: ${(mc.hist[lw] ?? 0) >= 0 ? "above" : "below"} the signal line.`,
    source: SRC.cm,
    items: ["macd", "x-technicals-vs-macro-divergence"],
  });
  c.now["macd"] = `Weekly MACD is ${(mc.hist[lw] ?? 0) >= 0 ? "above" : "below"} its signal line.`;

  // ── Volume and capitulation ──
  if (c.bitstamp) {
    const wb = M.weeklyBars(c.bitstamp).filter((b) => b.time >= dayTs("2012-06-01"));
    const vols = wb.map((b) => b.volume);
    const v20 = M.sma(vols, 20);
    const wkEnd = (b: { time: number }) => b.time + 6 * 86400;
    const complete = wb.length - (wkEnd(wb[wb.length - 1]) > t[last] ? 2 : 1);
    const ratio = (k: number) => (v20[k - 1] ? vols[k] / (v20[k - 1] as number) : null);
    const spikes = wb
      .map((b, k) => ({ b, k, r: k > 20 ? ratio(k) : null }))
      .filter((x) => x.r !== null && x.b.time >= dayTs("2014-01-01"))
      .sort((a, b2) => (b2.r as number) - (a.r as number))
      .slice(0, 12)
      .sort((a, b2) => b2.b.time - a.b.time);
    h.add("trend", "volume", "time", "Weekly volume and capitulation spikes", {
      subtitle: "BTC traded per week on Bitstamp (one exchange since 2011, so spikes compare on a consistent base) with its 20-week average",
      range: "5Y",
      series: [
        h.line("vol", "Weekly volume (BTC)", COL.blue, wb.map((b): Pt => [wkEnd(b), rnd(b.volume)]), { type: "histogram", format: "btc" }),
        h.line("v20", "20-week average", COL.amber, wb.map((b, k): Pt => [wkEnd(b), rnd(v20[k] ?? 0)]).filter((x) => x[1] > 0), { format: "btc" }),
      ],
      now: `Last full week: ${Math.round(vols[complete]).toLocaleString("en-US")} BTC, ${num(ratio(complete), 1)}× the prior 20-week average.`,
      read: "Every bear market ended on a volume spike, but the final low came one to a few weeks after the spike.",
      source: SRC.bitstamp,
      items: ["volume", "price-capitulation", "buy-capitulation"],
    });
    c.now["volume"] = `Last full week's volume was ${num(ratio(complete), 1)}× its 20-week average (Bitstamp).`;
    h.add("trend", "volume-spikes", "table", "Largest weekly volume spikes since 2014", {
      subtitle: "Weeks ranked by volume relative to the prior 20-week average (Bitstamp)",
      table: h.table(
        ["Week ending", ["Volume (BTC)", "right"], ["× 20-week avg", "right"], ["Close", "right"], ["Week change", "right"]],
        spikes.map((x) => [
          isoDay(wkEnd(x.b)),
          Math.round(x.b.volume).toLocaleString("en-US"),
          `${(x.r as number).toFixed(1)}×`,
          usd(x.b.close),
          pct((x.b.close / x.b.open - 1) * 100, 0),
        ])
      ),
      source: SRC.bitstamp,
      items: ["volume", "price-capitulation"],
    });

    // ── Heikin-Ashi monthly ──
    const ha = M.heikinAshi(M.monthlyBars(c.bitstamp.filter((b) => b.time >= dayTs("2014-01-01"))));
    const lastHa = ha[ha.length - 1];
    let streak = 0;
    const green = (b: { open: number; close: number }) => b.close >= b.open;
    for (let k = ha.length - 1; k >= 0 && green(ha[k]) === green(lastHa); k--) streak++;
    h.add("trend", "heikin-ashi", "candles", "Monthly Heikin-Ashi candles", {
      subtitle: "Smoothed monthly candles (Bitstamp). They stayed red through the 2018 and 2022 bear markets and hid the counter-trend rallies",
      log: true,
      range: "All",
      candles: ha.map((b) => ({ ...b, open: rnd(b.open), high: rnd(b.high), low: rnd(b.low), close: rnd(b.close), volume: Math.round(b.volume) })),
      now: `The current monthly candle is ${green(lastHa) ? "green" : "red"}: ${streak} ${green(lastHa) ? "green" : "red"} month${streak === 1 ? "" : "s"} in a row.`,
      source: SRC.bitstamp,
      items: ["heikin-ashi", "confirmed-low"],
    });
    c.now["heikin-ashi"] = `Monthly Heikin-Ashi: ${streak} ${green(lastHa) ? "green" : "red"} candle${streak === 1 ? "" : "s"} in a row.`;
  }

  // ── Volatility ──
  const rv30 = M.realizedVol(p, 30);
  const rv60 = M.realizedVol(p, 60);
  const rv180 = M.realizedVol(p, 180);
  h.add("trend", "volatility", "time", "Realised volatility", {
    subtitle: "Annualised volatility of daily log returns over 30, 60 and 180 days, weekly samples",
    range: "5Y",
    series: [
      h.line("rv30", "30-day", COL.blue, h.W(rv30, "2012-01-01"), { format: "pct", width: 1 }),
      h.line("rv60", "60-day", COL.amber, h.W(rv60, "2012-01-01"), { format: "pct" }),
      h.line("rv180", "180-day", COL.green, h.W(rv180, "2012-01-01"), { format: "pct" }),
    ],
    now: `30-day ${num(rv30[last], 0)}%, 60-day ${num(rv60[last], 0)}%, 180-day ${num(rv180[last], 0)}%.`,
    read: "He expects volatility to dry up over the summer of a midterm year and return in Q4.",
    source: SRC.cm,
    items: ["volatility"],
  });
  c.now["volatility"] = `Realised volatility: 30-day ${num(rv30[last], 0)}%, 180-day ${num(rv180[last], 0)}%.`;

  // ── Pi Cycle ──
  const piMarks: LabMark[] = [];
  for (let i = 1; i <= last; i++) {
    const a1 = d[i - 1].sma111;
    const b1 = d[i - 1].sma350x2;
    const a2 = d[i].sma111;
    const b2 = d[i].sma350x2;
    if (a1 !== null && b1 !== null && a2 !== null && b2 !== null && a1 <= b1 && a2 > b2 && t[i] >= dayTs("2012-01-01")) {
      piMarks.push(h.mark(t[i], `Top signal ${d[i].date}`, "top"));
    }
  }
  const piGap = d[last].sma111 && d[last].sma350x2 ? ((d[last].sma111 as number) / (d[last].sma350x2 as number) - 1) * 100 : null;
  h.add("trend", "pi-cycle", "time", "Pi Cycle Top indicator", {
    subtitle: "111-day SMA against twice the 350-day SMA, log scale. Markers show the crossings",
    log: true,
    range: "All",
    series: [
      h.line("price", "BTC weekly close", COL.price, h.W(p, "2012-01-01", true), { format: "usd", width: 1 }),
      h.line("s111", "111-day SMA", COL.blue, h.W(d.map((x) => x.sma111), "2012-01-01", true), { format: "usd" }),
      h.line("s350", "2 × 350-day SMA", COL.amber, h.W(d.map((x) => x.sma350x2), "2012-01-01", true), { format: "usd" }),
    ],
    marks: piMarks,
    now: `The 111-day SMA is ${pct(piGap)} from the 2 × 350-day line. It last crossed in April 2021 and did not cross in 2019 or 2024-25.`,
    source: SRC.cm,
    items: ["pi-cycle"],
  });
  c.now["pi-cycle"] = `111-day SMA is ${pct(piGap)} from the trigger line; no signal this cycle.`;

  // ── Market structure (zigzag) ──
  const sa = Math.max(0, last - 900);
  const piv = M.zigzag(p.slice(sa), 15);
  const structRows: LabTable["rows"] = [];
  const labels: string[] = [];
  piv.forEach((pv, k) => {
    const prevSame = [...piv.slice(0, k)].reverse().find((x) => x.type === pv.type);
    const lab = !prevSame
      ? pv.type === "H" ? "High" : "Low"
      : pv.type === "H"
        ? pv.price > prevSame.price ? "Higher high" : "Lower high"
        : pv.price > prevSame.price ? "Higher low" : "Lower low";
    labels.push(lab);
    const prev = piv[k - 1];
    structRows.push([
      d[sa + pv.i].date,
      pv.type === "H" ? "Swing high" : "Swing low",
      usd(pv.price),
      prev ? pct((pv.price / prev.price - 1) * 100, 0) : "",
      k === piv.length - 1 ? `${lab} (unconfirmed)` : lab,
    ]);
  });
  const lastHigh = [...labels].reverse().find((l) => l.includes("high")) ?? "n/a";
  const lastLow = [...labels].reverse().find((l) => l.includes("low")) ?? "n/a";
  h.add("trend", "structure", "table", "Market structure: swing highs and lows", {
    subtitle: "15% zigzag on daily closes over the last 900 days, newest first",
    table: h.table(["Date", "Swing", ["Price", "right"], ["Move", "right"], "Structure"], structRows.reverse().slice(0, 16)),
    now: `Latest swings: ${lastHigh.toLowerCase()} and ${lastLow.toLowerCase()}.`,
    read: "A bear market is a series of lower highs and lower lows. He wants a confirmed higher low before calling a counter-trend rally. Trendlines and chart patterns stay a manual read.",
    source: SRC.cm,
    items: ["structure", "chart-patterns", "sr-levels"],
  });
  c.now["structure"] = `Latest swings: ${lastHigh.toLowerCase()}, ${lastLow.toLowerCase()} (15% zigzag).`;

  // ── Key levels ──
  const bvLast = (key: "sth_realized_price" | "true_market_mean" | "balanced_price" | "cvdd" | "terminal_price") => {
    const s = c.bv?.[key];
    return s && s.length ? s[s.length - 1][1] : null;
  };
  const yr = d[last].date.slice(0, 4);
  const yStart = h.idx(`${yr}-01-01`);
  const yrHigh = Math.max(...p.slice(yStart));
  const top = p[cur.topIdx];
  const low = p[cur.lowIdx];
  const levels: Array<[string, number | null]> = [
    [`Cycle top (${d[cur.topIdx].date})`, top],
    [`2021 cycle top`, p[cycles[2].topIdx]],
    [`${yr} yearly open`, p[Math.max(0, yStart - 1)]],
    [`${yr} high`, yrHigh],
    ["20-week SMA", s20[lw]],
    ["21-week EMA", e21[lw]],
    ["50-week SMA", s50[lw]],
    ["100-week SMA", s100[lw]],
    ["200-week SMA", s200[lw]],
    ["300-week SMA", s300[lw]],
    ["50-day SMA", d50[last]],
    ["200-day SMA", d200[last]],
    ["Realized price", d[last].realizedPrice],
    ["Short-term holder realized price", bvLast("sth_realized_price")],
    ["True market mean", bvLast("true_market_mean")],
    ["Balanced price", bvLast("balanced_price")],
    ["CVDD", bvLast("cvdd")],
    ["Fib 0.236 of the decline", low + (top - low) * 0.236],
    ["Fib 0.382 of the decline", low + (top - low) * 0.382],
    ["Fib 0.5 of the decline", low + (top - low) * 0.5],
    ["Fib 0.618 of the decline", low + (top - low) * 0.618],
    [`Cycle low so far (${d[cur.lowIdx].date})`, low],
  ];
  piv
    .slice(-7, -1)
    .forEach((pv) => levels.push([`Swing ${pv.type === "H" ? "high" : "low"} ${d[sa + pv.i].date}`, pv.price]));
  const levelRows: LabTable["rows"] = levels
    .filter((l): l is [string, number] => l[1] !== null && Number.isFinite(l[1]) && l[1] > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([label, v]) => [label, usd(v), pct((v / c.spot - 1) * 100), v > c.spot ? "Resistance above" : "Support below"]);
  const spotRow = levelRows.findIndex((r) => r[3] === "Support below");
  levelRows.splice(spotRow < 0 ? levelRows.length : spotRow, 0, ["BTC now", usd(c.spot), "0.0%", "Spot"]);
  const nearestAbove = levels
    .filter((l): l is [string, number] => l[1] !== null && l[1] > c.spot)
    .sort((a, b) => a[1] - b[1])[0];
  const nearestBelow = levels
    .filter((l): l is [string, number] => l[1] !== null && l[1] > 0 && l[1] < c.spot)
    .sort((a, b) => b[1] - a[1])[0];
  h.add("trend", "levels", "table", "Key levels: moving averages, on-chain floors, swings and Fibonacci", {
    subtitle: "Every level he tracks, sorted by price, with the distance from spot",
    table: h.table(["Level", ["Price", "right"], ["From spot", "right"], "Role"], levelRows),
    now: `Nearest above: ${nearestAbove ? `${nearestAbove[0]} at ${usd(nearestAbove[1])}` : "none"}. Nearest below: ${nearestBelow ? `${nearestBelow[0]} at ${usd(nearestBelow[1])}` : "none"}.`,
    read: "Fibonacci levels retrace the decline from the cycle top to the lowest close so far; bear-market rallies have often stalled at the 0.382 level.",
    source: `${SRC.cm}; ${SRC.bv}`,
    items: ["sr-levels", "fibonacci", "x-cme-futures-gaps"],
  });
  c.now["sr-levels"] = `Nearest resistance ${nearestAbove ? `${usd(nearestAbove[1])} (${nearestAbove[0]})` : "n/a"}; nearest support ${nearestBelow ? `${usd(nearestBelow[1])} (${nearestBelow[0]})` : "n/a"}.`;
  c.now["fibonacci"] = `0.382 retracement of the decline: ${usd(low + (top - low) * 0.382)}; 0.618: ${usd(low + (top - low) * 0.618)}.`;

  // ── Weekly and monthly closes ──
  const side = (price: number, level: number | null) => (level === null ? "n/a" : price > level ? "Above" : "Below");
  const wkRows: LabTable["rows"] = [];
  for (let k = lw; k >= Math.max(1, lw - 11); k--) {
    const isOpen = k === lw && new Date(wt[k] * 1000).getUTCDay() !== 0;
    wkRows.push([
      `${isoDay(wt[k])}${isOpen ? " (open)" : ""}`,
      usd(wp[k]),
      pct((wp[k] / wp[k - 1] - 1) * 100),
      side(wp[k], Math.max(s20[k] ?? 0, e21[k] ?? 0) || null),
      side(wp[k], s50[k]),
      side(wp[k], s200[k]),
    ]);
  }
  h.add("trend", "weekly-closes", "table", "Weekly closes against the key lines", {
    subtitle: "Last 12 weekly closes (weeks end Sunday, UTC)",
    table: h.table(["Week ending", ["Close", "right"], ["Change", "right"], "vs band", "vs 50W SMA", "vs 200W SMA"], wkRows),
    read: "He trusts breaks only on weekly closes: one close through a level is not enough, two usually confirm.",
    source: SRC.cm,
    items: ["candle-close"],
  });
  const mp = mi.map((i) => p[i]);
  const moRows: LabTable["rows"] = [];
  for (let k = mp.length - 1; k >= Math.max(1, mp.length - 14); k--) {
    const ch = (mp[k] / mp[k - 1] - 1) * 100;
    moRows.push([
      `${monthYear(t[mi[k]])}${k === mp.length - 1 ? " (open)" : ""}`,
      usd(mp[k]),
      pct(ch),
      ch >= 0 ? "Green" : "Red",
    ]);
  }
  let redRun = 0;
  for (let k = mp.length - 1; k >= 1 && mp[k] < mp[k - 1]; k--) redRun++;
  h.add("trend", "monthly-closes", "table", "Monthly closes", {
    subtitle: "Last 14 monthly closes",
    table: h.table(["Month", ["Close", "right"], ["Change", "right"], "Candle"], moRows),
    now: redRun > 0 ? `${redRun} red monthly close${redRun === 1 ? "" : "s"} in a row.` : "The current month is green so far.",
    source: SRC.cm,
    items: ["candle-close"],
  });
  c.now["candle-close"] = `Last weekly close ${usd(wp[lw])} (${side(wp[lw], s50[lw]).toLowerCase()} the 50W SMA); ${redRun} red month${redRun === 1 ? "" : "s"} in a row.`;
}
