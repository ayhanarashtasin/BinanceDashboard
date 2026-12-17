/** Cowen Lab builders: risk and sentiment, valuation and on-chain, dominance, ratios and flows. */
import * as M from "./math";
import { COL, SRC, dateLabel, helpers, num, pct, rnd, usd, type Ctx } from "./context";
import { dayTs, isoDay, readSnapshots } from "./sources";
import type { LabTable, Pt } from "./types";

const lastOf = (s: Pt[] | null | undefined): number | null => (s && s.length ? s[s.length - 1][1] : null);

/** Daily series → rolling mean → [time, value]. */
function rolling(series: Pt[], n: number): Pt[] {
  const m = M.sma(series.map((x) => x[1]), n);
  const out: Pt[] = [];
  series.forEach((x, i) => {
    if (m[i] !== null) out.push([x[0], m[i] as number]);
  });
  return out;
}

export function buildRisk(c: Ctx): void {
  const h = helpers(c);
  const { d, t, p, wi, wt, cycles, bv } = c;
  const last = d.length - 1;

  // ── On-chain risk: the inputs Cowen names, each ranked against its own history to date ──
  const feeShare: Pt[] = [];
  if (bv) {
    const issByDay = new Map<number, number>();
    d.forEach((x) => {
      if (x.issTotNtv !== null && x.issTotNtv > 0) issByDay.set(x.time, x.issTotNtv);
    });
    const raw: Pt[] = [];
    for (const [time, fee] of bv.fees_sum_24h) {
      const iss = issByDay.get(time);
      if (iss) raw.push([time, (fee / (fee + iss)) * 100]);
    }
    feeShare.push(...rolling(raw, 30));
  }
  const inputs: Array<{ label: string; vals: Array<number | null>; fmt: (v: number) => string }> = [
    { label: "Puell Multiple", vals: wi.map((i) => d[i].puell), fmt: (v) => v.toFixed(2) },
    { label: "MVRV ratio", vals: wi.map((i) => d[i].mvrv), fmt: (v) => v.toFixed(2) },
    { label: "MVRV Z-Score", vals: wi.map((i) => d[i].mvrvZScore), fmt: (v) => v.toFixed(2) },
  ];
  if (bv) {
    inputs.push(
      {
        label: "Price ÷ terminal price",
        vals: wi.map((i) => {
          const term = M.valueAt(bv.terminal_price, t[i], 5);
          return term ? p[i] / term : null;
        }),
        fmt: (v) => `${Math.round(v * 100)}%`,
      },
      {
        label: "Market cap ÷ thermocap",
        vals: wi.map((i) => {
          const th = M.valueAt(bv.thermo_cap, t[i], 5);
          const mc = d[i].marketCap;
          return th && mc ? mc / th : null;
        }),
        fmt: (v) => `${v.toFixed(1)}×`,
      },
      {
        label: "Fee share of miner revenue (30-day)",
        vals: wi.map((i) => M.valueAt(feeShare, t[i], 5)),
        fmt: (v) => `${v.toFixed(1)}%`,
      }
    );
  }
  const ranks = inputs.map((inp) => M.expandingPercentile(inp.vals, 104));
  const onchain: Array<number | null> = wi.map((_, k) => {
    const vals = ranks.map((r) => r[k]).filter((v): v is number => v !== null);
    return vals.length >= 3 ? M.mean(vals) : null;
  });
  const priceRisk = wi.map((i) => d[i].priceRisk);
  const wiki30 = c.wiki ? rolling(c.wiki, 30) : [];
  const socialRank = M.expandingPercentile(
    wi.map((i) => M.valueAt(wiki30, t[i], 10)),
    104
  );
  const summary: Array<number | null> = wi.map((_, k) => {
    const parts = [priceRisk[k], onchain[k], socialRank[k]].filter((v): v is number => v !== null);
    return priceRisk[k] !== null && onchain[k] !== null ? M.mean(parts) : null;
  });
  const toPts = (arr: Array<number | null>, fromIso = "2013-01-01"): Pt[] => {
    const out: Pt[] = [];
    arr.forEach((v, k) => {
      if (v !== null && wt[k] >= dayTs(fromIso)) out.push([wt[k], Number(v.toFixed(3))]);
    });
    return out;
  };
  c.risk = { price: toPts(priceRisk), onchain: toPts(onchain), social: toPts(socialRank), summary: toPts(summary) };
  const lw = wi.length - 1;
  h.add("risk", "open-risk", "time", "Open risk scores (0-1): price, on-chain, social and summary", {
    subtitle: "Open approximations of ITC's risk metrics, built from the inputs Cowen names. Every score uses only data available on that date",
    range: "All",
    approx: true,
    series: [
      h.line("summary", "Open summary risk", COL.price, c.risk.summary, { format: "ratio", width: 3 }),
      h.line("price", "Price risk", COL.blue, c.risk.price, { format: "ratio", width: 1 }),
      h.line("onchain", "On-chain risk", COL.amber, c.risk.onchain, { format: "ratio", width: 1 }),
      h.line("social", "Social risk (Wikipedia proxy)", COL.violet, c.risk.social, { format: "ratio", width: 1 }),
    ],
    refs: [h.ref(0.3, "0.3: he buys below this on ITC's scale", COL.green), h.ref(0.6, "0.6: he scales out above", COL.red)],
    now: `Summary ${num(summary[lw], 2)} · price ${num(priceRisk[lw], 2)} · on-chain ${num(onchain[lw], 2)} · social ${num(socialRank[lw], 2)}.`,
    read: "ITC publishes the inputs but not the weights, and sells no data feed, so these will not match its readings. Use the levels at past tops and bottoms (table below) rather than his fixed thresholds.",
    source: `${SRC.cm}; ${SRC.bv}; Wikimedia pageviews`,
    items: ["itc-risk", "onchain-risk", "social-risk", "itc-platform", "x-model-skepticism-all-models-are-wrong"],
  });
  c.now["itc-risk"] = `Open summary risk ${num(summary[lw], 2)} (price ${num(priceRisk[lw], 2)}); an approximation, not ITC's reading.`;
  c.now["onchain-risk"] = `Open on-chain risk ${num(onchain[lw], 2)} from ${inputs.length} inputs; an approximation.`;
  c.now["social-risk"] = `Open social risk ${num(socialRank[lw], 2)} (Wikipedia views ranked against their own history).`;

  h.add("risk", "onchain-risk-parts", "table", "On-chain risk: the inputs", {
    subtitle: "Each input's latest value and where it ranks against all of its history up to today (0 = lowest ever, 1 = highest ever)",
    approx: true,
    table: h.table(
      ["Input", ["Now", "right"], ["Rank vs history to date", "right"]],
      inputs.map((inp, k) => {
        const v = inp.vals[lw];
        return [inp.label, v === null ? "n/a" : inp.fmt(v), num(ranks[k][lw], 2)];
      })
    ),
    read: "Cowen lists seven inputs. 'Miner cap to thermocap' has no public definition, so it is left out; fees enter as their share of miner revenue.",
    source: `${SRC.cm}; ${SRC.bv}`,
    items: ["onchain-risk", "fee-risk", "thermocap"],
  });

  // ── Risk at past tops and bottoms ──
  const weekOf = (i: number) => {
    const k = wt.findIndex((w) => w >= t[i]);
    return k < 0 ? wt.length - 1 : k;
  };
  const cp: LabTable["rows"] = [];
  cycles.forEach((cy) => {
    const a = weekOf(cy.topIdx);
    const b = weekOf(cy.lowIdx);
    cp.push([`${cy.label} top`, d[cy.topIdx].date, usd(p[cy.topIdx]), num(d[cy.topIdx].priceRisk, 2), num(onchain[a], 2), num(summary[a], 2)]);
    cp.push([`${cy.open ? "Low so far" : "Low"} after ${cy.label}`, d[cy.lowIdx].date, usd(p[cy.lowIdx]), num(d[cy.lowIdx].priceRisk, 2), num(onchain[b], 2), num(summary[b], 2)]);
  });
  h.add("risk", "risk-checkpoints", "table", "What the open risk scores read at past tops and bottoms", {
    subtitle: "Price risk on the day; on-chain and summary risk at that week's close. Use these readings, not fixed thresholds, to judge today's score",
    approx: true,
    table: h.table(["Event", "Date", ["Price", "right"], ["Price risk", "right"], ["On-chain risk", "right"], ["Summary", "right"]], cp),
    read: "Peak readings fall each cycle, so a rule such as 'sell above 0.6' can stop firing. That is a property of any normalised score with diminishing returns.",
    source: `${SRC.cm}; ${SRC.bv}`,
    items: ["itc-risk", "onchain-risk", "profit-taking", "dynamic-dca"],
  });

  // ── Social interest ──
  if (c.wiki) {
    const peak = wiki30.reduce((m, x) => (x[1] > m[1] ? x : m), wiki30[0]);
    const nowViews = lastOf(wiki30);
    h.add("risk", "wiki", "time", "Social interest: Wikipedia views of the Bitcoin article", {
      subtitle: "Daily pageviews, 30-day average. The one free attention series with a long history (since July 2015)",
      log: true,
      range: "All",
      series: [h.line("wiki", "Views per day (30-day avg)", COL.violet, h.WS(wiki30, "2015-08-01", true), { format: "num", type: "area" })],
      now: `${Math.round(nowViews ?? 0).toLocaleString("en-US")} views a day, ${pct(((nowViews ?? 0) / peak[1] - 1) * 100, 0)} from the ${dateLabel(peak[0])} peak.`,
      read: "His social risk also uses Google Trends, the Coinbase app rank, YouTube and X followers. Those have no free history, so they are logged daily from now on.",
      source: "Wikimedia REST API (pageviews, user traffic)",
      items: ["social-interest", "social-risk", "x-adoption-vs-price-divergence"],
    });
    c.now["social-interest"] = `Wikipedia: ${Math.round(nowViews ?? 0).toLocaleString("en-US")} views a day (30-day avg), ${pct(((nowViews ?? 0) / peak[1] - 1) * 100, 0)} from the ${new Date(peak[0] * 1000).getUTCFullYear()} peak.`;
  }

  // ── Fear & Greed ──
  if (c.fng) {
    const f30 = rolling(c.fng, 30);
    const cur = lastOf(c.fng);
    h.add("risk", "fng", "time", "Crypto Fear & Greed Index", {
      subtitle: "Daily index since February 2018 with its 30-day average (0 = extreme fear, 100 = extreme greed)",
      range: "3Y",
      series: [
        h.line("fng", "Fear & Greed", COL.gray, h.from(c.fng, "2018-02-01", 2), { format: "num", width: 1 }),
        h.line("fng30", "30-day average", COL.amber, h.from(f30, "2018-02-01", 2), { format: "num" }),
      ],
      refs: [h.ref(25, "25: extreme fear", COL.green), h.ref(75, "75: extreme greed", COL.red)],
      now: `Today ${cur} · 30-day average ${num(lastOf(f30), 0)}.`,
      read: "In February 2018 the index hit 8, and that stayed the lowest reading of the whole bear market even though price fell another 50%.",
      source: "Alternative.me Crypto Fear & Greed Index",
      items: ["fear-greed", "crowd-sentiment", "contrarian", "x-crypto-asset-weighted-sentiment"],
    });
    c.now["fear-greed"] = `Fear & Greed is ${cur} (30-day average ${num(lastOf(f30), 0)}).`;
  }

  // ── Crowd positioning ──
  if (c.longShort && c.longShort.length > 1) {
    const ls = c.longShort;
    const cur = ls[ls.length - 1].longPct;
    h.add("risk", "long-short", "time", "Crowd positioning: accounts long BTC on Binance futures", {
      subtitle: "Share of accounts net long BTCUSDT, daily. Binance serves about 30 days, so longer history builds up in the local log",
      range: "All",
      series: [h.line("long", "Accounts long (%)", COL.blue, ls.map((r): Pt => [r.time, rnd(r.longPct)]), { format: "num", type: "area" })],
      refs: [h.ref(75, "75%: lopsided", COL.red)],
      now: `${num(cur, 1)}% of accounts are long.`,
      read: "He reads a 60-70% majority as often right, and 75-80% as the point where the trend usually turns.",
      source: "Binance futures public data",
      items: ["crowd-sentiment", "contrarian"],
    });
    c.now["crowd-sentiment"] = `${num(cur, 1)}% of Binance futures accounts are long BTC.`;
  }

  // ── Attention snapshot ──
  const snapRows: LabTable["rows"] = [];
  (c.apps ?? []).forEach((a) => snapRows.push([`${a.app} app`, `#${a.rank}`, "US App Store, Finance, top free"]));
  if (c.apps && !c.apps.some((a) => a.app === "Coinbase")) snapRows.push(["Coinbase app", "Outside the top 200", "US App Store, Finance, top free"]);
  if (c.dash.videos.cowen) snapRows.push(["Cowen's latest video", c.dash.videos.cowen.videos[0]?.title ?? "n/a", "YouTube channel feed"]);
  h.add("risk", "social-snapshot", "table", "Attention snapshot: app-store ranks", {
    subtitle: "Today's readings of the social inputs that have no free history",
    table: h.table(["Input", "Now", "Source"], snapRows),
    read: "The Coinbase app rank is one of the inputs he names for social risk. A row is logged each day the dashboard runs.",
    source: "Apple iTunes RSS; YouTube RSS",
    items: ["social-interest", "social-risk"],
  });
}

export async function buildValuation(c: Ctx): Promise<void> {
  const h = helpers(c);
  const { d, t, p, wi, wt, wp, cycles, bv } = c;
  const last = d.length - 1;
  const L = d[last];
  const cur = cycles[cycles.length - 1];
  const vs = (level: number | null | undefined) => (level ? pct((c.spot / level - 1) * 100) : "n/a");

  // ── Realized price and cost-basis lines ──
  h.add("valuation", "realized", "time", "Realized price and holder cost bases", {
    subtitle: "BTC weekly close against the network's average cost basis, the short- and long-term holder cost bases and the true market mean, log scale",
    log: true,
    range: "All",
    series: [
      h.line("price", "BTC weekly close", COL.price, h.W(p, "2012-01-01", true), { format: "usd", width: 1 }),
      h.line("rp", "Realized price", COL.amber, h.W(d.map((x) => x.realizedPrice), "2012-01-01", true), { format: "usd", width: 3 }),
      h.line("sth", "Short-term holder realized price", COL.blue, h.WS(bv?.sth_realized_price, "2012-01-01", true), { format: "usd", width: 1 }),
      h.line("lth", "Long-term holder realized price", COL.green, h.WS(bv?.lth_realized_price, "2012-01-01", true), { format: "usd", width: 1 }),
      h.line("tmm", "True market mean", COL.violet, h.WS(bv?.true_market_mean, "2012-01-01", true), { format: "usd", width: 1 }),
    ],
    now: `Realized price ${usd(L.realizedPrice)}; BTC is ${vs(L.realizedPrice)} from it. Short-term holders' cost basis ${usd(lastOf(bv?.sth_realized_price))}.`,
    read: "BTC went below the realized price in every bear market (2011, 2014-15, 2018, 2020, 2022). He treats a dip below it as the start of the accumulation zone.",
    source: `${SRC.cm} (realized cap = market cap ÷ MVRV); ${SRC.bv}`,
    items: ["realized-price", "sth-realized", "x-active-investor-cost-basis-retire-the-realized-price", "mvrv"],
  });
  c.now["realized-price"] = `Realized price ${usd(L.realizedPrice)}; BTC is ${vs(L.realizedPrice)} from it.`;
  c.now["sth-realized"] = `Short-term holder realized price ${usd(lastOf(bv?.sth_realized_price))}.`;

  // ── On-chain floors and ceiling ──
  if (bv) {
    const bal = lastOf(bv.balanced_price);
    const term = lastOf(bv.terminal_price);
    h.add("valuation", "floors", "time", "Balanced price, CVDD and terminal price", {
      subtitle: "On-chain floor and ceiling models built from coin days destroyed, log scale",
      log: true,
      range: "All",
      series: [
        h.line("price", "BTC weekly close", COL.price, h.W(p, "2012-01-01", true), { format: "usd", width: 1 }),
        h.line("term", "Terminal price", COL.red, h.WS(bv.terminal_price, "2012-01-01", true), { format: "usd" }),
        h.line("rp", "Realized price", COL.amber, h.W(d.map((x) => x.realizedPrice), "2012-01-01", true), { format: "usd", width: 1 }),
        h.line("bal", "Balanced price", COL.green, h.WS(bv.balanced_price, "2012-01-01", true), { format: "usd" }),
        h.line("cvdd", "CVDD", COL.blue, h.WS(bv.cvdd, "2012-01-01", true), { format: "usd", width: 1 }),
      ],
      now: `Balanced price ${usd(bal)} (BTC ${vs(bal)}), CVDD ${usd(lastOf(bv.cvdd))}, terminal price ${usd(term)} (BTC at ${term ? Math.round((c.spot / term) * 100) : "n/a"}% of it).`,
      read: "Past bear markets bottomed at or just below the balanced price and stayed there only briefly. Euphoric tops reached the terminal price; 2019 and 2025 did not.",
      source: SRC.bv,
      items: ["balanced-price", "terminal-price", "cdd"],
    });
    c.now["balanced-price"] = `Balanced price ${usd(bal)}; BTC is ${vs(bal)} from it.`;
    c.now["terminal-price"] = `Terminal price ${usd(term)}; BTC is at ${term ? Math.round((c.spot / term) * 100) : "n/a"}% of it.`;
  }

  // ── MVRV Z and MVRV ──
  h.add("valuation", "mvrv-z", "time", "MVRV Z-Score", {
    subtitle: "(Market cap − realized cap) ÷ standard deviation of market cap up to that date, weekly",
    range: "All",
    series: [h.line("z", "MVRV Z-Score", COL.blue, h.W(d.map((x) => x.mvrvZScore), "2011-01-01"), { format: "num", type: "area" })],
    refs: [h.ref(0, "0: bottoms come below", COL.green), h.ref(7, "7: past top zone", COL.red)],
    now: `MVRV Z-Score ${num(L.mvrvZScore, 2)}.`,
    read: "Cycle lows came after the score fell below zero (2011, 2015, 2018-19, 2020, 2022). Peaks have fallen each cycle.",
    source: SRC.cm,
    items: ["mvrv-z"],
  });
  c.now["mvrv-z"] = `MVRV Z-Score ${num(L.mvrvZScore, 2)} (bottoms came below 0).`;
  h.add("valuation", "mvrv", "time", "MVRV ratio", {
    subtitle: "Market value ÷ realized value, weekly, log scale",
    log: true,
    range: "All",
    series: [h.line("mvrv", "MVRV", COL.amber, h.W(d.map((x) => x.mvrv), "2011-01-01", true), { format: "ratio" })],
    refs: [h.ref(1, "1.0: average holder at break-even")],
    now: `MVRV ${num(L.mvrv, 2)}: the average coin is ${L.mvrv !== null && L.mvrv < 1 ? "at a loss" : "in profit"}.`,
    source: SRC.cm,
    items: ["mvrv"],
  });
  c.now["mvrv"] = `MVRV ${num(L.mvrv, 2)}.`;

  // ── Supply in profit / loss ──
  if (bv) {
    const inProfit = lastOf(bv.supply_in_profit_share);
    h.add("valuation", "supply-profit", "time", "Supply in profit and in loss", {
      subtitle: "Share of circulating supply last moved below (profit) or above (loss) today's price",
      range: "All",
      series: [
        h.line("profit", "Supply in profit (%)", COL.green, h.WS(bv.supply_in_profit_share, "2012-01-01"), { format: "num" }),
        h.line("loss", "Supply in loss (%)", COL.red, h.WS(bv.supply_in_loss_share, "2012-01-01"), { format: "num" }),
      ],
      refs: [h.ref(50, "50%: the lines cross")],
      now: `${num(inProfit, 1)}% of supply is in profit, ${num(lastOf(bv.supply_in_loss_share), 1)}% in loss.`,
      read: "The two lines cross in every bear market, and cycle lows have followed the cross by one to four months.",
      source: SRC.bv,
      items: ["supply-profit"],
    });
    c.now["supply-profit"] = `${num(inProfit, 1)}% of supply is in profit (the lines cross at 50%).`;
  }

  // ── Puell ──
  h.add("valuation", "puell", "time", "Puell Multiple", {
    subtitle: "Daily miner issuance in USD ÷ its 365-day average, weekly, log scale",
    log: true,
    range: "All",
    series: [h.line("puell", "Puell Multiple", COL.amber, h.W(d.map((x) => x.puell), "2011-07-01", true), { format: "ratio" })],
    refs: [h.ref(0.5, "0.5: miner stress", COL.green), h.ref(4, "4: overheated", COL.red)],
    now: `Puell Multiple ${num(L.puell, 2)}.`,
    read: "About every four years it has bottomed below 0.4 (2011, 2014-15, 2018, 2022).",
    source: SRC.cm,
    items: ["puell"],
  });
  c.now["puell"] = `Puell Multiple ${num(L.puell, 2)} (past lows came below 0.4-0.5).`;

  // ── Power-law quantiles ──
  const genesis = dayTs("2009-01-03");
  const qi = wt.map((x, k) => ({ x: Math.log10((x - genesis) / 86400), y: Math.log10(wp[k]), time: x }));
  const taus: Array<[number, string, string]> = [
    [0.01, "1st percentile line", COL.green],
    [0.5, "Median line", COL.amber],
    [0.99, "99th percentile line", COL.red],
  ];
  const fits = taus.map(([tau]) => M.quantileFit(qi.map((q) => q.x), qi.map((q) => q.y), tau));
  const lineAt = (k: number, x: number) => Math.pow(10, fits[k].a + fits[k].b * x);
  const xNow = qi[qi.length - 1].x;
  const relNow = Math.log10(c.spot) - (fits[1].a + fits[1].b * xNow);
  const below = qi.filter((q) => q.y - (fits[1].a + fits[1].b * q.x) < relNow).length / qi.length;
  h.add("valuation", "quantiles", "time", "Power-law price quantiles and fair value", {
    subtitle: "Quantile regression of log price on log days since the genesis block, weekly closes, log scale",
    log: true,
    range: "All",
    series: [
      h.line("price", "BTC weekly close", COL.price, h.W(p, "2011-01-01", true), { format: "usd", width: 1 }),
      ...taus.map(([, label, color], k) =>
        h.line(`q${k}`, label, color, qi.filter((q) => q.time >= dayTs("2011-01-01")).map((q): Pt => [q.time, rnd(lineAt(k, q.x))]), { format: "usd" })
      ),
    ],
    now: `Lines today: 1st percentile ${usd(lineAt(0, xNow))}, median ${usd(lineAt(1, xNow))}, 99th ${usd(lineAt(2, xNow))}. ${below < 0.005 ? "Relative to the median line, this is the lowest BTC has been on record." : `Relative to the median line, BTC is lower than in ${Math.round((1 - below) * 100)}% of all weeks.`}`,
    read: `Slopes: ${fits.map((f, k) => `${taus[k][1].split(" ")[0]} ${f.b.toFixed(2)}`).join(", ")}. The top line rises more slowly than the bottom one, so the range narrows over time. The lines are fitted on all history and shift a little as data arrives.`,
    source: SRC.cm,
    items: ["quantiles", "power-law", "log-regression", "x-cowen-corridor", "x-cycles-not-lines-extrapolation-bias"],
  });
  c.now["quantiles"] = `1st-percentile line ${usd(lineAt(0, xNow))}; BTC is ${vs(lineAt(0, xNow))} from it.`;
  c.now["log-regression"] = `Median power-law line ${usd(lineAt(1, xNow))}; BTC is ${vs(lineAt(1, xNow))} from it.`;
  c.now["power-law"] = c.now["log-regression"];

  if (bv) {
    // ── Thermocap multiple ──
    const thermo: Array<number | null> = d.map((x) => {
      const th = M.valueAt(bv.thermo_cap, x.time, 5);
      return th && x.marketCap ? x.marketCap / th : null;
    });
    h.add("valuation", "thermocap", "time", "Thermocap multiple", {
      subtitle: "Market cap ÷ cumulative miner revenue (thermocap), weekly, log scale",
      log: true,
      range: "All",
      series: [h.line("thermo", "Market cap ÷ thermocap", COL.teal, h.W(thermo, "2012-01-01", true), { format: "ratio" })],
      now: `Market cap is ${num(thermo[last], 1)}× thermocap.`,
      source: `${SRC.cm}; ${SRC.bv}`,
      items: ["thermocap"],
    });
    c.now["thermocap"] = `Market cap is ${num(thermo[last], 1)}× thermocap.`;

    // ── RHODL ──
    h.add("valuation", "rhodl", "time", "RHODL ratio", {
      subtitle: "Realized value of 1-week-old coins ÷ 1-2-year-old coins, weekly, log scale",
      log: true,
      range: "All",
      series: [h.line("rhodl", "RHODL ratio", COL.pink, h.WS(bv.rhodl_ratio, "2012-01-01", true), { format: "num" })],
      now: `RHODL ratio ${Math.round(lastOf(bv.rhodl_ratio) ?? 0).toLocaleString("en-US")}.`,
      source: SRC.bv,
      items: ["rhodl"],
    });
    c.now["rhodl"] = `RHODL ratio ${Math.round(lastOf(bv.rhodl_ratio) ?? 0).toLocaleString("en-US")}.`;

    // ── Coin days destroyed ──
    const cdd90 = rolling(bv.coindays_destroyed_sum_24h, 90);
    h.add("valuation", "cdd", "time", "Coin days destroyed", {
      subtitle: "Coins moved × days they had sat unmoved, 90-day average, log scale",
      log: true,
      range: "All",
      series: [h.line("cdd", "Coin days destroyed (90-day avg)", COL.orange, h.WS(cdd90, "2012-01-01", true), { format: "num" })],
      now: `90-day average: ${(lastOf(cdd90)! / 1e6).toFixed(1)} million coin days a day.`,
      read: "Spikes show long-held coins being spent.",
      source: SRC.bv,
      items: ["cdd"],
    });
    c.now["cdd"] = `Coin days destroyed, 90-day average: ${(lastOf(cdd90)! / 1e6).toFixed(1)}M a day.`;

    // ── Whale proxy: supply by balance ──
    const big: Pt[] = bv.balance_1k_to_10k_btc_supply.map((x, k): Pt => [
      x[0],
      x[1] + (bv.balance_10k_to_100k_btc_supply[k]?.[1] ?? 0) + (bv.balance_over_100k_btc_supply[k]?.[1] ?? 0),
    ]);
    const bigNow = lastOf(big) ?? 0;
    const big30 = M.valueAt(big, t[last] - 30 * 86400, 5);
    h.add("valuation", "whales", "time", "Whale proxy: supply held by large addresses", {
      subtitle: "BTC held in addresses with 1,000+ BTC, and the 1k-10k band on its own",
      range: "5Y",
      approx: true,
      series: [
        h.line("big", "Addresses with 1,000+ BTC", COL.blue, h.WS(big, "2012-01-01", true), { format: "btc" }),
        h.line("mid", "Addresses with 1k-10k BTC", COL.amber, h.WS(bv.balance_1k_to_10k_btc_supply, "2012-01-01", true), { format: "btc", width: 1 }),
      ],
      now: `${Math.round(bigNow).toLocaleString("en-US")} BTC sit in 1,000+ BTC addresses, ${big30 ? `${bigNow >= big30 ? "+" : ""}${Math.round(bigNow - big30).toLocaleString("en-US")} BTC over 30 days` : ""}.`,
      read: "A proxy, not ITC's Whale Activity Score: that score uses about 20 inputs, including exchange wallet labels that no free source has. Addresses are not people; exchanges and ETFs hold many of these coins.",
      source: SRC.bv,
      items: ["whale-score", "itc-whale", "address-balance", "x-bitinfocharts-rich-list-wallet-tracker"],
    });
    c.now["whale-score"] = `Whale proxy: ${Math.round(bigNow).toLocaleString("en-US")} BTC in 1,000+ BTC addresses.`;

    // ── Fees ──
    const fee30 = rolling(bv.fees_sum_24h, 30);
    h.add("valuation", "fees", "time", "Transaction fees", {
      subtitle: "Total fees paid per day in BTC, 30-day average, log scale",
      log: true,
      range: "All",
      series: [h.line("fees", "Fees per day (BTC, 30-day avg)", COL.lime, h.WS(fee30, "2012-01-01", true), { format: "ratio" })],
      now: `Fees average ${num(lastOf(fee30), 1)} BTC a day.`,
      read: "ITC's fee risk is a proprietary score built on this input.",
      source: SRC.bv,
      items: ["fee-risk"],
    });
    c.now["fee-risk"] = `Fees average ${num(lastOf(fee30), 1)} BTC a day (30-day).`;
  }

  // ── Exchange flows ──
  h.add("valuation", "exchange-flows", "time", "Exchange balances and 30-day net flow", {
    subtitle: "BTC held on tracked exchanges (right axis) and the 30-day net flow (left axis)",
    range: "5Y",
    series: [
      h.line("flow", "30-day net flow (BTC)", COL.gray, h.W(d.map((x) => x.netflow30dNtv), "2012-01-01"), { type: "histogram", signed: true, axis: "left", format: "btc" }),
      h.line("supply", "Exchange balance (BTC)", COL.blue, h.W(d.map((x) => x.supplyExNtv), "2012-01-01", true), { format: "btc" }),
    ],
    now: `Exchanges hold ${Math.round(L.supplyExNtv ?? 0).toLocaleString("en-US")} BTC; 30-day net flow ${Math.round(L.netflow30dNtv ?? 0).toLocaleString("en-US")} BTC.`,
    read: "Positive net flow means coins moving onto exchanges. ITC's inflow-composition tables need wallet labels that are not free.",
    source: SRC.cm,
    items: ["exchange-flows", "whale-score"],
  });
  c.now["exchange-flows"] = `Exchange balance ${Math.round(L.supplyExNtv ?? 0).toLocaleString("en-US")} BTC; 30-day net flow ${Math.round(L.netflow30dNtv ?? 0).toLocaleString("en-US")} BTC.`;

  // ── Stablecoin supply ratio ──
  if (c.stables) {
    const ssr: Array<number | null> = d.map((x) => {
      const st = M.valueAt(c.stables!.total, x.time, 5);
      return st && x.marketCap ? x.marketCap / st : null;
    });
    h.add("valuation", "ssr", "time", "Stablecoin supply ratio (SSR)", {
      subtitle: "BTC market cap ÷ total stablecoin supply, weekly, log scale",
      log: true,
      range: "All",
      series: [h.line("ssr", "SSR", COL.teal, h.W(ssr, "2018-06-01", true), { format: "ratio" })],
      now: `SSR ${num(ssr[last], 2)}: stablecoins equal ${num(100 / (ssr[last] ?? 1), 0)}% of BTC's market cap.`,
      read: "A low ratio means a lot of stablecoin buying power relative to BTC's size.",
      source: `${SRC.cm}; ${SRC.llama}`,
      items: ["x-stablecoin-supply-ratio-ssr-oscillator"],
    });
  }

  // ── Stock-to-flow ──
  const flow365 = M.sma(d.map((x) => x.issTotNtv), 365);
  const s2f: Array<number | null> = d.map((x, i) => {
    const supply = x.marketCap && x.price ? x.marketCap / x.price : null;
    const f = flow365[i];
    return supply && f ? Math.exp(-1.84) * Math.pow(supply / (f * 365), 3.36) : null;
  });
  h.add("valuation", "s2f", "time", "Stock-to-flow model", {
    subtitle: "PlanB's 2019 formula, price = e^-1.84 × (stock ÷ flow)^3.36, with flow as the last 365 days of issuance; log scale",
    log: true,
    range: "All",
    series: [
      h.line("price", "BTC weekly close", COL.price, h.W(p, "2012-01-01", true), { format: "usd", width: 1 }),
      h.line("s2f", "Stock-to-flow model price", COL.pink, h.W(s2f, "2012-01-01", true), { format: "usd" }),
    ],
    now: `The model says ${usd(s2f[last])}; BTC trades at ${s2f[last] ? Math.round((c.spot / (s2f[last] as number)) * 100) : "n/a"}% of that.`,
    read: "Shown as a reference model. Price has run far below it since 2022.",
    source: SRC.cm,
    items: ["x-stock-to-flow-model", "x-model-skepticism-all-models-are-wrong"],
  });

  // ── Bottom checklist ──
  const wRsi = M.rsi(wp, 14);
  const weekOf = (i: number) => {
    const k = wt.findIndex((w) => w >= t[i]);
    return k < 0 ? wt.length - 1 : k;
  };
  const sma200w = M.sma(wp, 200);
  let volRatio: ((time: number, weeks: number) => number | null) | null = null;
  if (c.bitstamp) {
    const wb = M.weeklyBars(c.bitstamp);
    const vols = wb.map((b) => b.volume);
    const v20 = M.sma(vols, 20);
    const times = wb.map((b) => b.time);
    volRatio = (time, weeks) => {
      const k = M.indexAtOrBefore(times, time);
      if (k < 21) return null;
      let best: number | null = null;
      for (let j = Math.max(21, k - weeks); j <= Math.min(wb.length - 1, k + (weeks > 6 ? 0 : weeks)); j++) {
        const r = v20[j - 1] ? vols[j] / (v20[j - 1] as number) : null;
        if (r !== null && (best === null || r > best)) best = r;
      }
      return best;
    };
  }
  const riskAt = (time: number) => {
    if (!c.risk) return null;
    const hit = c.risk.onchain.find((x) => x[0] >= time);
    return hit ? hit[1] : (c.risk.onchain[c.risk.onchain.length - 1]?.[1] ?? null);
  };
  const closed = cycles.slice(0, -1);
  const pastRisk = closed.map((cy) => riskAt(t[cy.lowIdx])).filter((v): v is number => v !== null);
  const riskBar = pastRisk.length ? Math.max(...pastRisk) : 0.1;
  type Check = { label: string; rule: string; now: number | null; at: (i: number, topIdx: number) => number | null; met: (v: number) => boolean; fmt: (v: number) => string };
  const checks: Check[] = [
    { label: "Price ÷ realized price", rule: "below 1.00", now: L.realizedPrice ? c.spot / L.realizedPrice : null, at: (i) => (d[i].realizedPrice ? p[i] / (d[i].realizedPrice as number) : null), met: (v) => v < 1, fmt: (v) => v.toFixed(2) },
    { label: "Price ÷ balanced price", rule: "1.10 or less", now: bv && lastOf(bv.balanced_price) ? c.spot / (lastOf(bv.balanced_price) as number) : null, at: (i) => { const b = bv ? M.valueAt(bv.balanced_price, t[i], 5) : null; return b ? p[i] / b : null; }, met: (v) => v <= 1.1, fmt: (v) => v.toFixed(2) },
    { label: "MVRV Z-Score", rule: "below 0", now: L.mvrvZScore, at: (i) => d[i].mvrvZScore, met: (v) => v < 0, fmt: (v) => v.toFixed(2) },
    { label: "Puell Multiple", rule: "below 0.50", now: L.puell, at: (i) => d[i].puell, met: (v) => v < 0.5, fmt: (v) => v.toFixed(2) },
    { label: "Supply in profit", rule: "below 50%", now: bv ? lastOf(bv.supply_in_profit_share) : null, at: (i) => (bv ? M.valueAt(bv.supply_in_profit_share, t[i], 5) : null), met: (v) => v < 50, fmt: (v) => `${v.toFixed(0)}%` },
    { label: "Price ÷ 200-week SMA", rule: "below 1.00", now: sma200w[wp.length - 1] ? c.spot / (sma200w[wp.length - 1] as number) : null, at: (i) => { const s = sma200w[weekOf(i)]; return s ? p[i] / s : null; }, met: (v) => v < 1, fmt: (v) => v.toFixed(2) },
    { label: "Weekly RSI", rule: "below 30", now: wRsi[wp.length - 1], at: (i) => wRsi[weekOf(i)], met: (v) => v < 30, fmt: (v) => v.toFixed(0) },
    { label: "Drawdown from the top", rule: "-75% or worse", now: (c.spot / p[cur.topIdx] - 1) * 100, at: (i, topIdx) => (p[i] / p[topIdx] - 1) * 100, met: (v) => v <= -75, fmt: (v) => `${v.toFixed(0)}%` },
    { label: "Days since the top", rule: "360 or more", now: last - cur.topIdx, at: (i, topIdx) => i - topIdx, met: (v) => v >= 360, fmt: (v) => String(Math.round(v)) },
    { label: "Volume spike (best week ÷ prior 20-week avg, last 8 weeks)", rule: "2.0× or more", now: volRatio ? volRatio(t[last], 8) : null, at: (i) => (volRatio ? volRatio(t[i] + 14 * 86400, 5) : null), met: (v) => v >= 2, fmt: (v) => `${v.toFixed(1)}×` },
    { label: "Open on-chain risk", rule: `${riskBar.toFixed(2)} or less (its range at past lows)`, now: riskAt(t[last]), at: (i) => riskAt(t[i]), met: (v) => v <= riskBar, fmt: (v) => v.toFixed(2) },
  ];
  const live = checks.filter((k) => k.now !== null && Number.isFinite(k.now));
  const metCount = live.filter((k) => k.met(k.now as number)).length;
  h.add("valuation", "bottom-checklist", "table", "Bottom checklist: has the market reset?", {
    subtitle: "The conditions he wants before calling a cycle low, with today's reading and what each read at the last three lows",
    table: h.table(
      ["Condition", "Bottom reading", ["Now", "right"], "Met", ...closed.map((cy): [string, "right"] => [`${d[cy.lowIdx].date.slice(0, 7)} low`, "right"])],
      live.map((k) => [
        k.label,
        k.rule,
        k.fmt(k.now as number),
        k.met(k.now as number) ? "Yes" : "No",
        ...closed.map((cy) => {
          const v = k.at(cy.lowIdx, cy.topIdx);
          return v === null || !Number.isFinite(v) ? "n/a" : k.fmt(v);
        }),
      ])
    ),
    now: `${metCount} of ${live.length} bottom conditions are met.`,
    read: "A checklist, not a signal: three past lows is a small sample. The on-chain risk row is an open approximation judged against its own readings at past lows, because ITC's 0.1 threshold applies to ITC's scale only.",
    source: `${SRC.cm}; ${SRC.bv}; ${SRC.bitstamp}`,
    items: ["x-on-chain-reset-thesis", "realized-price", "balanced-price", "mvrv-z", "supply-profit", "puell", "buy-capitulation", "x-bull-vs-bear-indicator-tally", "time-capitulation", "price-capitulation"],
  });
  c.now["x-on-chain-reset-thesis"] = `${metCount} of ${live.length} bottom conditions are met.`;
  c.now["buy-capitulation"] = c.now["x-on-chain-reset-thesis"];

  // ── Corporate treasuries ──
  if (c.treasuries) {
    h.add("valuation", "treasuries", "table", "Bitcoin held by public companies", {
      subtitle: `Largest listed holders; all tracked companies together hold ${Math.round(c.treasuries.totalBtc).toLocaleString("en-US")} BTC`,
      table: h.table(
        ["Company", "Ticker", "Country", ["BTC held", "right"], ["Value", "right"], ["% of supply", "right"]],
        c.treasuries.rows.map((r) => [r.name, r.symbol, r.country, Math.round(r.btc).toLocaleString("en-US"), `$${(r.usd / 1e9).toFixed(1)}B`, `${r.pctSupply.toFixed(2)}%`])
      ),
      read: "Government and ETF holdings need other sources; this free list covers listed companies only.",
      source: "CoinGecko public treasury API",
      items: ["x-bitcoin-holdings-by-governments-companies-etfs", "mstr"],
    });
  }
}

export async function buildRelative(c: Ctx): Promise<void> {
  const h = helpers(c);
  const { d, t, p, wi, cycles, yh } = c;
  const last = d.length - 1;
  const cur = cycles[cycles.length - 1];
  const at = (s: Pt[] | null | undefined, time: number, gap = 10) => (s ? M.valueAt(s, time, gap) : null);

  // ── Tracked market caps: dominance and TOTAL ──
  if (c.caps && c.caps.length > 30 && c.stables) {
    const capTimes = c.caps.map((x) => x.time);
    const rows: Array<{ time: number; btc: number; eth: number; alts: number; st: number; usdt: number; usdc: number }> = [];
    for (const i of wi) {
      const k = M.indexAtOrBefore(capTimes, t[i]);
      if (k < 0 || t[i] - capTimes[k] > 3 * 86400) continue;
      const st = at(c.stables.total, t[i], 5);
      if (!st) continue;
      rows.push({ time: t[i], btc: c.caps[k].btc, eth: c.caps[k].eth, alts: c.caps[k].alts, st, usdt: at(c.stables.usdt, t[i], 5) ?? 0, usdc: at(c.stables.usdc, t[i], 5) ?? 0 });
    }
    const total = (r: (typeof rows)[number]) => r.btc + r.eth + r.alts + r.st;
    const R = rows[rows.length - 1];
    const dom = (R.btc / total(R)) * 100;
    const domXs = (R.btc / (R.btc + R.eth + R.alts)) * 100;
    const cg = c.dash.macro.btcDominancePct;
    const pts = (fn: (r: (typeof rows)[number]) => number): Pt[] => rows.map((r): Pt => [r.time, rnd(fn(r))]);
    const srcCaps = `${SRC.cm} estimated market caps for BTC and ~165 tracked coins; ${SRC.llama}`;
    h.add("relative", "dominance", "time", "Bitcoin dominance, with and without stablecoins", {
      subtitle: "BTC's share of tracked crypto market cap since mid-2019, weekly",
      range: "All",
      series: [
        h.line("dom", "BTC dominance", COL.amber, pts((r) => (r.btc / total(r)) * 100), { format: "num" }),
        h.line("domxs", "BTC dominance excluding stablecoins", COL.blue, pts((r) => (r.btc / (r.btc + r.eth + r.alts)) * 100), { format: "num" }),
      ],
      now: `Dominance ${num(dom, 1)}%; excluding stablecoins ${num(domXs, 1)}%. CoinGecko's all-coin figure today is ${num(cg, 1)}%.`,
      read: "Built from about 165 tracked coins rather than every listed token, so readings run a little higher than all-coin trackers in alt-heavy periods. Providers differ: Cowen quotes about 61% and 68% from his own data.",
      source: srcCaps,
      items: ["btc-dominance", "btc-dominance-xs", "alt-season", "rotate-btc", "tradingview"],
    });
    c.now["btc-dominance"] = `BTC dominance ${num(dom, 1)}% of tracked market cap (CoinGecko all-coin: ${num(cg, 1)}%).`;
    c.now["btc-dominance-xs"] = `BTC dominance excluding stablecoins ${num(domXs, 1)}%.`;

    h.add("relative", "stable-dominance", "time", "Stablecoin dominance", {
      subtitle: "Stablecoins' share of tracked crypto market cap, weekly",
      range: "All",
      series: [
        h.line("all", "All stablecoins", COL.green, pts((r) => (r.st / total(r)) * 100), { format: "num" }),
        h.line("usdt", "USDT", COL.teal, pts((r) => (r.usdt / total(r)) * 100), { format: "num", width: 1 }),
        h.line("both", "USDT + USDC", COL.blue, pts((r) => ((r.usdt + r.usdc) / total(r)) * 100), { format: "num", width: 1 }),
      ],
      now: `Stablecoins are ${num((R.st / total(R)) * 100, 1)}% of the market; USDT + USDC ${num(((R.usdt + R.usdc) / total(R)) * 100, 1)}%.`,
      read: "Rising stablecoin dominance means money moving to the sidelines.",
      source: srcCaps,
      items: ["usdt-dominance"],
    });
    c.now["usdt-dominance"] = `USDT + USDC dominance ${num(((R.usdt + R.usdc) / total(R)) * 100, 1)}%; all stablecoins ${num((R.st / total(R)) * 100, 1)}%.`;

    h.add("relative", "totals", "time", "TOTAL, TOTAL2 and TOTAL3 market caps", {
      subtitle: "Tracked crypto market cap: everything, excluding BTC, and excluding BTC and ETH; log scale",
      log: true,
      range: "All",
      series: [
        h.line("total", "TOTAL", COL.price, pts(total), { format: "usd" }),
        h.line("total2", "TOTAL2 (excluding BTC)", COL.blue, pts((r) => total(r) - r.btc), { format: "usd" }),
        h.line("total3", "TOTAL3 (excluding BTC and ETH)", COL.violet, pts((r) => total(r) - r.btc - r.eth), { format: "usd" }),
      ],
      now: `TOTAL $${(total(R) / 1e12).toFixed(2)}T · TOTAL2 $${((total(R) - R.btc) / 1e12).toFixed(2)}T · TOTAL3 $${((total(R) - R.btc - R.eth) / 1e9).toFixed(0)}B.`,
      read: "These follow TradingView's definitions but sum our tracked coins, so levels differ slightly. TOTAL2 and TOTAL3 here include stablecoins, as TradingView's do.",
      source: srcCaps,
      items: ["total-caps"],
    });
    c.now["total-caps"] = `TOTAL $${(total(R) / 1e12).toFixed(2)}T; TOTAL3 $${((total(R) - R.btc - R.eth) / 1e9).toFixed(0)}B (tracked coins).`;

    h.add("relative", "btc-usdt-dom", "time", "BTC price ÷ USDT dominance", {
      subtitle: "BTC in USD divided by USDT's share of the market (in %), weekly, log scale",
      log: true,
      range: "All",
      series: [h.line("ratio", "BTC ÷ USDT dominance", COL.orange, rows.filter((r) => r.usdt > 0).map((r): Pt => [r.time, rnd(p[M.indexAtOrBefore(t, r.time)] / ((r.usdt / total(r)) * 100))]), { format: "num" })],
      source: srcCaps,
      items: ["btc-usdt-dom"],
    });

    // ── Advance-decline line ──
    let cum = 0;
    const adl: Pt[] = c.caps.map((x): Pt => {
      cum += x.adv - x.dec;
      return [x.time, cum];
    });
    const stableIds = /^(usd|dai|fdusd|tusd|pyusd|usde|usds|rlusd|gho|eur|bfusd|susd|usual|frax|lusd)/i;
    const top100 = (c.gecko ?? []).filter((g) => !stableIds.test(g.symbol) && !/wrapped|staked|bridged/i.test(g.name)).slice(0, 100);
    const adv = top100.filter((g) => (g.ch24 ?? 0) > 0).length;
    const dec = top100.filter((g) => (g.ch24 ?? 0) < 0).length;
    const up30 = top100.filter((g) => (g.ch30d ?? 0) > 0).length;
    h.add("relative", "ad-line", "time", "Crypto advance-decline line", {
      subtitle: "Running total of tracked coins that rose minus those that fell each day, since mid-2019",
      range: "All",
      series: [h.line("adl", "Advance-decline line", COL.teal, h.WS(adl, "2019-07-01"), { format: "num", type: "area" })],
      now: top100.length ? `Top 100 today: ${adv} up, ${dec} down over 24 hours; ${up30} of ${top100.length} are up over 30 days.` : undefined,
      read: "A falling line means most coins keep losing ground even when BTC holds up. It uses the tracked coin list, which leans toward today's survivors.",
      source: `${SRC.cm}; CoinGecko top-coins snapshot`,
      items: ["ad-index", "alt-season"],
    });
    if (top100.length) c.now["ad-index"] = `Top 100 over 24 hours: ${adv} up, ${dec} down; ${up30} up over 30 days.`;
  }

  // ── Stablecoin market cap ──
  if (c.stables) {
    const st = c.stables;
    const tot = lastOf(st.total) ?? 0;
    const hi = st.total.reduce((m, x) => (x[1] > m[1] ? x : m), st.total[0]);
    h.add("relative", "stablecap", "time", "Stablecoin market cap", {
      subtitle: "Total stablecoin supply in USD, with USDT and USDC, weekly",
      range: "5Y",
      series: [
        h.line("total", "All stablecoins", COL.green, h.WS(st.total, "2018-01-01", true), { format: "usd", type: "area" }),
        h.line("usdt", "USDT", COL.teal, h.WS(st.usdt, "2018-01-01", true), { format: "usd", width: 1 }),
        h.line("usdc", "USDC", COL.blue, h.WS(st.usdc, "2018-01-01", true), { format: "usd", width: 1 }),
      ],
      now: `$${(tot / 1e9).toFixed(1)}B in stablecoins, ${pct((tot / hi[1] - 1) * 100)} from the ${dateLabel(hi[0])} high of $${(hi[1] / 1e9).toFixed(1)}B.`,
      read: "He read the November 2026 break below about $305B as liquidity leaving crypto.",
      source: SRC.llama,
      items: ["stablecoin-cap", "liquidity"],
    });
    c.now["stablecoin-cap"] = `Stablecoin supply $${(tot / 1e9).toFixed(1)}B (${pct((tot / hi[1] - 1) * 100)} from its high).`;
  }

  // ── ETH/BTC and the alt basket ──
  const ethBtc: Pt[] = c.dash.ethBtc.map((x): Pt => [x.time, x.value]);
  if (ethBtc.length > 10) {
    const e = lastOf(ethBtc) ?? 0;
    h.add("relative", "ethbtc", "time", "ETH/BTC", {
      subtitle: "Ether priced in bitcoin, weekly (Binance)",
      range: "All",
      series: [h.line("ethbtc", "ETH/BTC", COL.violet, h.WS(ethBtc, "2017-08-01", true), { format: "ratio4" })],
      now: `ETH/BTC ${e.toFixed(4)}.`,
      source: "Binance spot ETH/BTC",
      items: ["alt-btc", "eth-price", "x-ethereum-going-home-roadmap", "x-tesla-analog-for-ethereum"],
    });
  }
  const pairs: Array<[keyof typeof c.bw, string, string]> = [
    ["SOLBTC", "SOL", COL.violet],
    ["XRPBTC", "XRP", COL.blue],
    ["ADABTC", "ADA", COL.teal],
    ["LINKBTC", "LINK", COL.green],
    ["LTCBTC", "LTC", COL.gray],
    ["BNBBTC", "BNB", COL.amber],
    ["DOGEBTC", "DOGE", COL.orange],
    ["AVAXBTC", "AVAX", COL.red],
  ];
  const baseTs = dayTs("2021-01-03");
  const basket = pairs
    .map(([key, label, color]) => {
      const s = c.bw[key];
      const base = at(s, baseTs, 14);
      if (!s || !base) return null;
      return h.line(key, `${label}/BTC`, color, s.filter((x) => x[0] >= baseTs).map((x): Pt => [x[0], rnd((x[1] / base) * 100)]), { format: "num", width: 1 });
    })
    .filter((s): s is NonNullable<typeof s> => s !== null);
  const altRows: LabTable["rows"] = [];
  let altsDown = 0;
  pairs.forEach(([key, label]) => {
    const s = c.bw[key];
    const nowV = lastOf(s);
    if (!s || !nowV) return;
    const chg = (time: number) => {
      const b = at(s, time, 14);
      return b ? (nowV / b - 1) * 100 : null;
    };
    const y1 = chg(t[last] - 365 * 86400);
    if (y1 !== null && y1 < 0) altsDown++;
    altRows.push([`${label}/BTC`, pct(chg(t[last] - 90 * 86400), 0), pct(y1, 0), pct(chg(t[cur.topIdx]), 0), pct(chg(baseTs), 0)]);
  });
  const ethNow = lastOf(ethBtc);
  if (ethNow) {
    const chg = (time: number) => {
      const b = at(ethBtc, time, 14);
      return b ? (ethNow / b - 1) * 100 : null;
    };
    const y1 = chg(t[last] - 365 * 86400);
    if (y1 !== null && y1 < 0) altsDown++;
    altRows.unshift(["ETH/BTC", pct(chg(t[last] - 90 * 86400), 0), pct(y1, 0), pct(chg(t[cur.topIdx]), 0), pct(chg(baseTs), 0)]);
  }
  h.add("relative", "alt-basket", "time", "Altcoin/BTC pairs since January 2021", {
    subtitle: "Eight large altcoins priced in BTC, indexed to 100 on 3 Jan 2021, weekly, log scale",
    log: true,
    range: "All",
    series: basket,
    now: `${altsDown} of ${altRows.length} pairs are down against BTC over the last year.`,
    read: "He expects most altcoins to keep bleeding against BTC and does not trust calls for an imminent alt season.",
    source: "Binance spot weekly closes",
    items: ["alt-btc", "rotate-btc", "alt-season"],
  });
  h.add("relative", "alts-vs-btc", "table", "Altcoins against BTC: scorecard", {
    subtitle: "Change in each pair priced in BTC",
    table: h.table(["Pair", ["90 days", "right"], ["1 year", "right"], ["Since BTC's top", "right"], ["Since Jan 2021", "right"]], altRows),
    source: "Binance spot weekly closes",
    items: ["rotate-btc", "alt-btc", "alt-season", "x-initial-capitalization-phase-range-oscillator"],
  });
  c.now["alt-btc"] = `${altsDown} of ${altRows.length} large alt/BTC pairs are down over the last year.`;
  c.now["rotate-btc"] = c.now["alt-btc"];

  // ── ETH in USD ──
  if (c.bw.ETHUSDT) {
    h.add("relative", "eth", "time", "Ethereum (ETH/USD)", {
      subtitle: "Weekly close, log scale (Binance)",
      log: true,
      range: "All",
      series: [h.line("eth", "ETH/USD", COL.violet, c.bw.ETHUSDT.map((x): Pt => [x[0], rnd(x[1])]), { format: "usd" })],
      now: `ETH ${usd(lastOf(c.bw.ETHUSDT))}.`,
      source: "Binance spot ETH/USDT",
      items: ["eth-price"],
    });
    c.now["eth-price"] = `ETH ${usd(lastOf(c.bw.ETHUSDT))}.`;
  }

  // ── BTC against gold, silver and stocks ──
  const ratio = (s: Pt[] | undefined, fromIso: string): Array<number | null> =>
    d.map((x) => {
      if (!s || x.time < dayTs(fromIso)) return null;
      const v = M.valueAt(s, x.time, 7);
      return v ? x.price / v : null;
    });
  const chgSince = (arr: Array<number | null>, fromIdx: number) => {
    const a = arr[fromIdx];
    const b = arr[last];
    return a && b ? (b / a - 1) * 100 : null;
  };
  const yStart = h.idx(`${Number(d[last].date.slice(0, 4)) - 1}-12-31`);
  if (yh.gold) {
    const bg = ratio(yh.gold, "2012-01-01");
    const bs = ratio(yh.silver, "2012-01-01");
    const hiIdx = bg.reduce((m: number, v, i) => (v !== null && v > (bg[m] ?? 0) ? i : m), 0);
    h.add("relative", "btc-gold", "time", "BTC priced in gold and silver", {
      subtitle: "Ounces of gold (and silver) per bitcoin, weekly, log scale",
      log: true,
      range: "All",
      series: [
        h.line("gold", "BTC ÷ gold (oz)", COL.amber, h.W(bg, "2012-01-01", true), { format: "ratio" }),
        h.line("silver", "BTC ÷ silver (oz)", COL.gray, h.W(bs, "2012-01-01", true), { format: "num", axis: "left" }),
      ],
      now: `One BTC buys ${num(bg[last], 1)} oz of gold: ${pct(chgSince(bg, yStart))} this year and ${pct(chgSince(bg, hiIdx))} from the ${d[hiIdx].date} high.`,
      read: "Priced in gold, BTC topped in December 2024, almost a year before its dollar top.",
      source: `${SRC.cm}; ${SRC.yahoo} (GC=F, SI=F)`,
      items: ["btc-gold", "btc-silver", "debasement"],
    });
    c.now["btc-gold"] = `1 BTC = ${num(bg[last], 1)} oz of gold (${pct(chgSince(bg, yStart))} this year).`;
    c.now["btc-silver"] = `1 BTC = ${Math.round(bs[last] ?? 0).toLocaleString("en-US")} oz of silver (${pct(chgSince(bs, yStart))} this year).`;
  }
  if (yh.spx) {
    const bsx = ratio(yh.spx, "2012-01-01");
    const bnx = ratio(yh.ndx, "2012-01-01");
    h.add("relative", "btc-stocks", "time", "BTC against the S&P 500 and Nasdaq", {
      subtitle: "BTC ÷ index level, weekly, log scale",
      log: true,
      range: "All",
      series: [
        h.line("spx", "BTC ÷ S&P 500", COL.blue, h.W(bsx, "2012-01-01", true), { format: "ratio" }),
        h.line("ndx", "BTC ÷ Nasdaq Composite", COL.violet, h.W(bnx, "2012-01-01", true), { format: "ratio" }),
      ],
      now: `BTC ÷ S&P 500 is ${num(bsx[last], 2)}: ${pct(chgSince(bsx, yStart))} this year, ${pct(chgSince(bsx, cur.topIdx))} since BTC's top.`,
      read: "He tracks this ratio's own 20-week SMA and 21-week EMA: in midterm years it has often been rejected there.",
      source: `${SRC.cm}; ${SRC.yahoo}`,
      items: ["btc-spx", "risk-curve"],
    });
    c.now["btc-spx"] = `BTC ÷ S&P 500: ${pct(chgSince(bsx, yStart))} this year.`;
  }

  // ── Risk curve: who is losing to whom ──
  const idxSeries = (vals: Array<number | null>): Pt[] => {
    const b = vals[h.idx("2021-01-03")];
    if (!b) return [];
    return h.W(vals.map((v) => (v === null ? null : (v / b) * 100)), "2021-01-03", true);
  };
  const ethBtcDaily: Array<number | null> = d.map((x) => at(ethBtc, x.time, 7));
  const spxGold: Array<number | null> = d.map((x) => {
    const s = at(yh.spx, x.time, 7);
    const g = at(yh.gold, x.time, 7);
    return s && g ? s / g : null;
  });
  h.add("relative", "risk-curve", "time", "Risk curve: altcoins → BTC → stocks → gold", {
    subtitle: "ETH/BTC, BTC ÷ S&P 500 and S&P 500 ÷ gold, each indexed to 100 on 3 Jan 2021, log scale",
    log: true,
    range: "All",
    series: [
      h.line("ethbtc", "ETH ÷ BTC", COL.violet, idxSeries(ethBtcDaily), { format: "num" }),
      h.line("btcspx", "BTC ÷ S&P 500", COL.amber, idxSeries(ratio(yh.spx, "2020-12-01")), { format: "num" }),
      h.line("spxgold", "S&P 500 ÷ gold", COL.blue, idxSeries(spxGold), { format: "num" }),
    ],
    read: "His late-cycle reading: risk rolls down the curve. Altcoins bleed to BTC, BTC to stocks, stocks to gold. A falling line means the riskier asset is losing.",
    source: `Binance; ${SRC.cm}; ${SRC.yahoo}`,
    items: ["risk-curve", "alt-season", "follow-bull", "x-macro-tide-framework-four-forces"],
  });

  // ── Crypto stocks ──
  if (yh.mstr) {
    const b0 = dayTs("2021-04-14");
    const ix = (s: Pt[] | undefined): Pt[] => {
      const base = at(s, b0, 7);
      if (!s || !base) return [];
      return h.WS(s.map((x): Pt => [x[0], (x[1] / base) * 100]), "2021-04-14", true);
    };
    const btcBase = p[h.idx("2021-04-14")];
    h.add("relative", "crypto-stocks", "time", "MicroStrategy and Coinbase against BTC", {
      subtitle: "Indexed to 100 on 14 Apr 2021 (Coinbase's listing day), weekly, log scale",
      log: true,
      range: "All",
      series: [
        h.line("btc", "BTC", COL.amber, h.W(p.map((v) => (v / btcBase) * 100), "2021-04-14", true), { format: "num" }),
        h.line("mstr", "MicroStrategy (MSTR)", COL.blue, ix(yh.mstr), { format: "num" }),
        h.line("coin", "Coinbase (COIN)", COL.violet, ix(yh.coin), { format: "num" }),
      ],
      now: `MSTR ${usd(lastOf(yh.mstr))}, COIN ${usd(lastOf(yh.coin))}.`,
      read: "He treats crypto stocks and treasury companies as leveraged BTC proxies that also bleed to BTC in bear markets.",
      source: `${SRC.yahoo}; ${SRC.cm}`,
      items: ["mstr"],
    });
    c.now["mstr"] = `MSTR ${usd(lastOf(yh.mstr))}; COIN ${usd(lastOf(yh.coin))}.`;
  }

  // ── IPO windows ──
  const ipos: Array<[string, string, string]> = [
    ["2026-06-12", "SpaceX IPO (12 Jun 2026)", COL.blue],
    ["2026-11-19", "Anthropic IPO (19 Nov 2026)", COL.amber],
  ];
  const ipoSeries = ipos
    .filter(([iso]) => dayTs(iso) <= t[last])
    .map(([iso, label, color], k) => {
      const i0 = h.idx(iso);
      return h.line(`ipo${k}`, label, color, h.aligned(i0, 60, 1, (j) => (p[j] / p[i0]) * 100, 60), { format: "num" });
    });
  h.add("relative", "ipo-windows", "xy", "BTC around major IPOs", {
    subtitle: "BTC indexed to 100 on the first trading day, from 60 days before to 60 days after",
    xKind: "days",
    xLabel: "days from the IPO",
    yFormat: "num",
    series: ipoSeries,
    refs: [h.ref(100, "IPO day = 100")],
    read: "His analog: holders raise cash ahead of a giant listing, so BTC bleeds for about 30 days before it. Two events is not a sample. The Anthropic date comes from secondary sources.",
    source: `${SRC.cm}; IPO dates from the Nasdaq IPO calendar`,
    items: ["ipo-analog", "etf-flows", "x-ai-capex-technology-productivity-wave"],
  });
  const lastIpo = ipos.filter(([iso]) => dayTs(iso) <= t[last]).pop();
  if (lastIpo) {
    const i0 = h.idx(lastIpo[0]);
    c.now["ipo-analog"] = `BTC is ${pct((c.spot / p[i0] - 1) * 100)} since the ${lastIpo[1].replace(/ \(.*/, "")} day (${dateLabel(t[i0])}).`;
  }

  // ── Relative strength table ──
  const usdSeries: Array<[string, Pt[] | undefined]> = [
    ["Bitcoin", d.map((x): Pt => [x.time, x.price])],
    ["Ethereum", c.bw.ETHUSDT],
    ["S&P 500", yh.spx],
    ["Nasdaq Composite", yh.ndx],
    ["Dow Jones", yh.dow],
    ["Russell 2000", yh.rut],
    ["Hang Seng", yh.hsi],
    ["KOSPI", yh.kospi],
    ["Gold", yh.gold],
    ["Silver", yh.silver],
    ["Palladium", yh.palladium],
    ["WTI crude oil", yh.wti],
    ["Energy stocks (XLE)", yh.xle],
    ["US Dollar Index", yh.dxy],
    ["MicroStrategy", yh.mstr],
  ];
  const yEnd = dayTs(`${Number(d[last].date.slice(0, 4)) - 1}-12-31`);
  const rs = usdSeries
    .map(([label, s]) => {
      const nowV = lastOf(s);
      if (!s || !nowV) return null;
      const chg = (time: number) => {
        const b = at(s, time, 10);
        return b ? (nowV / b - 1) * 100 : null;
      };
      return { label, d30: chg(t[last] - 30 * 86400), ytd: chg(yEnd), y1: chg(t[last] - 365 * 86400), top: chg(t[cur.topIdx]) };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .sort((a, b) => (b.ytd ?? -999) - (a.ytd ?? -999));
  h.add("relative", "rel-strength", "table", "Where is the bull market? Relative strength", {
    subtitle: "Returns in USD, ranked by year to date",
    table: h.table(
      ["Asset", ["30 days", "right"], ["Year to date", "right"], ["1 year", "right"], ["Since BTC's top", "right"]],
      rs.map((r) => [r.label, pct(r.d30), pct(r.ytd), pct(r.y1), pct(r.top)])
    ),
    now: rs.length ? `Year-to-date leader: ${rs[0].label} (${pct(rs[0].ytd)}). BTC ranks ${rs.findIndex((r) => r.label === "Bitcoin") + 1} of ${rs.length}.` : undefined,
    read: "'There's always a bull market somewhere.' In 2026 he favoured energy, manufacturing, international stocks and metals over BTC early in the midterm year.",
    source: `${SRC.cm}; Binance; ${SRC.yahoo}`,
    items: ["follow-bull", "diversify", "risk-curve", "x-intermarket-confirmation-btc-eth-s-p-dow"],
  });
  if (rs.length) c.now["follow-bull"] = `Year-to-date leader: ${rs[0].label} (${pct(rs[0].ytd)}); BTC ranks ${rs.findIndex((r) => r.label === "Bitcoin") + 1} of ${rs.length}.`;

  // ── Snapshot log status ──
  const snaps = await readSnapshots();
  if (snaps.length > 0) {
    h.add("relative", "snapshot-log", "table", "Daily snapshot log", {
      subtitle: "Readings that cannot be backfilled for free are saved once a day in data/lab-snapshots.json",
      table: h.table(
        ["Date", ["CoinGecko BTC dominance", "right"], ["Total market cap", "right"], ["Top 100 up / down", "right"], ["Coinbase app rank", "right"], ["Accounts long", "right"], ["Fear & Greed", "right"]],
        snaps
          .slice(-10)
          .reverse()
          .map((s) => [
            s.date,
            s.cgBtcDom != null ? `${s.cgBtcDom.toFixed(1)}%` : "n/a",
            s.cgTotalCapUsd != null ? `$${(s.cgTotalCapUsd / 1e12).toFixed(2)}T` : "n/a",
            s.top100Adv != null ? `${s.top100Adv} / ${s.top100Dec}` : "n/a",
            s.coinbaseRank != null ? `#${s.coinbaseRank}` : "n/a",
            s.longPct != null ? `${s.longPct.toFixed(1)}%` : "n/a",
            s.fng != null ? String(s.fng) : "n/a",
          ])
      ),
      read: `${snaps.length} day${snaps.length === 1 ? "" : "s"} logged. A row is written each day the dashboard is opened, so keep it running to build history.`,
      source: "CoinGecko; Apple iTunes RSS; Binance; Alternative.me",
      items: ["btc-dominance", "ad-index", "social-interest", "crowd-sentiment"],
    });
  }
  void isoDay;
}
