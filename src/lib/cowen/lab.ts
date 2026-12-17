/** Assembles the Cowen Lab: runs every builder once, caches the result, and joins it to the 213-item catalog. */
import { promises as fs } from "node:fs";
import path from "node:path";
import { buildContext, type Ctx } from "./context";
import { buildCycle, buildTrend } from "./build-a";
import { buildRelative, buildRisk, buildValuation } from "./build-b";
import { buildMacro, buildStrategy } from "./build-c";
import { logSnapshot, sourceHealth } from "./sources";
import type {
  LabCatalogItem,
  LabChart,
  LabGroupId,
  LabGroupPayload,
  LabIndexPayload,
  LabNote,
  LabSourceStatus,
} from "./types";

interface RawCatalogItem {
  k: string;
  name: string;
  type: LabCatalogItem["type"];
  group: LabGroupId;
  what: string;
  how?: string;
  levels?: string[];
  aka?: string[];
  count: number;
  guests?: number;
  total?: number;
  first: string;
  last: string;
  guest?: string;
}
interface RawCatalogMeta {
  kind: "meta";
  groups: Array<{ id: LabGroupId; title: string; intro: string }>;
  approach: Array<{ lead: string; text: string }>;
}
interface RawVideo {
  id: number;
  date: string;
  title: string;
  url: string;
  speaker: string;
  items: Array<{ k: string; note: string; q: string; ts: string }>;
}

interface LabState {
  generatedAt: string;
  charts: LabChart[];
  index: LabIndexPayload;
}

const DATA_DIR = path.join(process.cwd(), "src", "data");
const TTL_MS = 10 * 60_000;
let cached: { at: number; state: LabState } | null = null;
let inflight: Promise<LabState> | null = null;
let catalogCache: { meta: RawCatalogMeta; items: RawCatalogItem[] } | null = null;
let videosCache: RawVideo[] | null = null;

async function loadCatalog() {
  if (!catalogCache) {
    const raw = JSON.parse(await fs.readFile(path.join(DATA_DIR, "cowen-catalog.json"), "utf8")) as Array<RawCatalogMeta | RawCatalogItem>;
    const meta = raw.find((r): r is RawCatalogMeta => (r as RawCatalogMeta).kind === "meta");
    if (!meta) throw new Error("Catalog metadata missing");
    catalogCache = { meta, items: raw.filter((r): r is RawCatalogItem => (r as RawCatalogMeta).kind !== "meta") };
  }
  return catalogCache;
}

async function runBuilders(c: Ctx): Promise<LabSourceStatus[]> {
  const errors: LabSourceStatus[] = [];
  const steps: Array<[string, () => void | Promise<void>]> = [
    // risk first: later builders reuse its open risk series
    ["Risk and sentiment", () => buildRisk(c)],
    ["Cycle timing", () => buildCycle(c)],
    ["Trend", () => buildTrend(c)],
    ["Valuation", () => buildValuation(c)],
    ["Dominance and ratios", () => buildRelative(c)],
    ["Macro", () => buildMacro(c)],
    ["Strategies", () => buildStrategy(c)],
  ];
  for (const [name, run] of steps) {
    try {
      await run();
    } catch (err) {
      errors.push({ name: `Builder: ${name}`, ok: false, note: err instanceof Error ? err.message : "failed" });
    }
  }
  return errors;
}

async function build(): Promise<LabState> {
  const [c, catalog] = await Promise.all([buildContext(), loadCatalog()]);

  // Save today's readings that no free API will give back later
  const stable = /^(usd|dai|fdusd|tusd|pyusd|usde|usds|rlusd|gho|eur|bfusd|susd|frax|lusd)/i;
  const top100 = (c.gecko ?? []).filter((g) => !stable.test(g.symbol) && !/wrapped|staked|bridged/i.test(g.name)).slice(0, 100);
  await logSnapshot({
    date: new Date().toISOString().slice(0, 10),
    cgBtcDom: c.dash.macro.btcDominancePct,
    cgEthDom: c.dash.macro.ethDominancePct,
    cgTotalCapUsd: c.dash.macro.totalMarketCapUsd,
    top100Adv: top100.length ? top100.filter((g) => (g.ch24 ?? 0) > 0).length : null,
    top100Dec: top100.length ? top100.filter((g) => (g.ch24 ?? 0) < 0).length : null,
    coinbaseRank: c.apps?.find((a) => a.app === "Coinbase")?.rank ?? null,
    longPct: c.longShort?.rows.length ? c.longShort.rows[c.longShort.rows.length - 1].longPct : null,
    fng: c.fng?.length ? c.fng[c.fng.length - 1][1] : null,
  });

  const builderErrors = await runBuilders(c);

  const chartsByItem = new Map<string, string[]>();
  for (const ch of c.charts) {
    for (const k of ch.items) chartsByItem.set(k, [...(chartsByItem.get(k) ?? []), ch.id]);
  }
  const groupOf = new Map(c.charts.map((ch) => [ch.id, ch.group]));
  const items: LabCatalogItem[] = catalog.items.map((it) => {
    const ids = (chartsByItem.get(it.k) ?? []).sort((a, b) => Number(groupOf.get(b) === it.group) - Number(groupOf.get(a) === it.group));
    const coverage: LabCatalogItem["coverage"] =
      ids.length > 0 ? "live" : it.type === "strategy" || it.type === "framework" ? "rule" : "reference";
    return {
      k: it.k,
      name: it.name,
      type: it.type,
      group: it.group,
      what: it.what,
      how: it.how,
      levels: it.levels,
      aka: it.aka,
      count: it.count,
      guests: it.guests ?? 0,
      total: it.total ?? it.count,
      first: it.first,
      last: it.last,
      guest: it.guest,
      charts: ids,
      now: c.now[it.k] || undefined,
      coverage,
    };
  });

  // Items that share another item's live reading
  const share: Record<string, string> = {
    "bear-stages": "time-from-top",
    "analog-2018": "midterm-playbook",
    "analog-2014": "midterm-playbook",
    "analog-2022": "midterm-playbook",
    fractals: "drawdown",
    "bear-psychology": "drawdown",
    "avoid-countertrend": "relief-rally",
    cash: "drawdown",
    "plan-adapt": "four-year-cycle",
    "alt-season": "alt-btc",
    "risk-curve": "btc-spx",
    "itc-whale": "whale-score",
    "itc-business-cycle": "business-cycle",
    "itc-liquidity": "fed-balance",
    "itc-recession": "recession-risk",
    "itc-platform": "itc-risk",
    "itc-dca-sim": "dca",
    "x-itc-presidential-returns-tool": "presidential",
    "chart-patterns": "structure",
    "calendar-patterns": "seasonality",
    "x-technicals-vs-macro-divergence": "rsi",
    "macro-chain": "ten-year",
    "etf-flows": "ipo-analog",
    debasement: "btc-gold",
    contrarian: "crowd-sentiment",
  };
  for (const it of items) {
    if (!it.now && share[it.k] && c.now[share[it.k]]) it.now = c.now[share[it.k]];
  }

  const generatedAt = new Date().toISOString();
  const index: LabIndexPayload = {
    generatedAt,
    asOf: c.asOf,
    spot: c.spot,
    groups: catalog.meta.groups.map((g) => ({
      id: g.id,
      title: g.title,
      intro: g.intro,
      items: items.filter((i) => i.group === g.id).length,
      charts: c.charts.filter((ch) => ch.group === g.id).length,
    })),
    approach: catalog.meta.approach ?? [],
    items,
    chartIndex: c.charts.map((ch) => ({ id: ch.id, group: ch.group, title: ch.title })),
    sources: [...sourceHealth(), ...builderErrors],
    totals: {
      items: items.length,
      live: items.filter((i) => i.coverage === "live").length,
      rule: items.filter((i) => i.coverage === "rule").length,
      reference: items.filter((i) => i.coverage === "reference").length,
      charts: c.charts.length,
    },
  };
  return { generatedAt, charts: c.charts, index };
}

async function getLab(force = false): Promise<LabState> {
  if (!force && cached && Date.now() - cached.at < TTL_MS) return cached.state;
  if (!inflight) {
    inflight = build()
      .then((state) => {
        cached = { at: Date.now(), state };
        return state;
      })
      .finally(() => {
        inflight = null;
      });
  }
  try {
    return await inflight;
  } catch (err) {
    if (cached) return cached.state;
    throw err;
  }
}

export async function getLabIndex(force = false): Promise<LabIndexPayload> {
  return (await getLab(force)).index;
}

export async function getLabGroup(group: LabGroupId, force = false): Promise<LabGroupPayload> {
  const state = await getLab(force);
  return { generatedAt: state.generatedAt, group, charts: state.charts.filter((ch) => ch.group === group) };
}

export async function getLabChart(id: string): Promise<LabChart | null> {
  const state = await getLab(false);
  return state.charts.find((ch) => ch.id === id) ?? null;
}

/** What he said about one catalog item in each video, newest first. */
export async function getLabNotes(key: string): Promise<LabNote[]> {
  if (!videosCache) {
    videosCache = JSON.parse(await fs.readFile(path.join(DATA_DIR, "cowen-videos.json"), "utf8")) as RawVideo[];
  }
  const out: LabNote[] = [];
  for (const v of videosCache) {
    const notes = v.items.filter((it) => it.k === key).map((it) => ({ note: it.note, q: it.q, ts: it.ts }));
    if (notes.length) out.push({ id: v.id, date: v.date, title: v.title, url: v.url, speaker: v.speaker, notes });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

export const LAB_GROUPS: LabGroupId[] = ["cycle", "trend", "valuation", "risk", "relative", "macro", "strategy", "ideas", "tools"];
