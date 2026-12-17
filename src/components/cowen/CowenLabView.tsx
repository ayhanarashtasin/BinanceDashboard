"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import LabChartCard from "./LabChartCard";
import type {
  LabCatalogItem,
  LabGroupId,
  LabGroupPayload,
  LabIndexPayload,
  LabNote,
} from "@/lib/cowen/types";

const TYPE_LABEL: Record<LabCatalogItem["type"], string> = {
  indicator: "Indicator",
  macro: "Macro",
  strategy: "Strategy",
  framework: "Framework",
  tool: "Tool",
};
const TYPE_DOT: Record<LabCatalogItem["type"], string> = {
  indicator: "#38bdf8",
  macro: "#4cc38a",
  strategy: "#f59e0b",
  framework: "#a78bfa",
  tool: "#85858b",
};
const COVERAGE_LABEL: Record<LabCatalogItem["coverage"], string> = {
  live: "Live on this dashboard",
  rule: "Rule or thesis (nothing to compute)",
  reference: "Reference only",
};
const GROUP_TAB: Record<LabGroupId, string> = {
  cycle: "Cycle timing",
  trend: "Trend",
  valuation: "Valuation & on-chain",
  risk: "Risk & sentiment",
  relative: "Dominance & ratios",
  macro: "Macro & markets",
  strategy: "Strategies",
  ideas: "Other ideas",
  tools: "Tools",
};
const TYPE_FILTERS: Array<["all" | LabCatalogItem["type"], string]> = [
  ["all", "All"],
  ["indicator", "Indicators"],
  ["macro", "Macro"],
  ["strategy", "Strategies"],
  ["framework", "Frameworks"],
  ["tool", "Tools"],
];

function tsSeconds(ts: string): number {
  return ts.split(":").map(Number).reduce((a, b) => a * 60 + b, 0);
}
function fmtDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function ItemNotes({ item }: { item: LabCatalogItem }) {
  const [notes, setNotes] = useState<LabNote[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requested = useRef(false);

  const load = useCallback(async () => {
    if (requested.current) return;
    requested.current = true;
    try {
      const res = await fetch(`/api/cowen/notes?k=${encodeURIComponent(item.k)}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setNotes((await res.json()) as LabNote[]);
    } catch (err) {
      requested.current = false;
      setError(err instanceof Error ? err.message : "Could not load the notes");
    }
  }, [item.k]);

  return (
    <details
      className="group"
      onToggle={(ev) => {
        if ((ev.currentTarget as HTMLDetailsElement).open) void load();
      }}
    >
      <summary className="cursor-pointer text-[13px] text-[var(--accent)] marker:text-[var(--text-muted)]">
        What he said in {item.total} video{item.total === 1 ? "" : "s"}
      </summary>
      {error ? <p className="mt-2 text-[13px] text-[var(--negative)]">Could not load the notes ({error}). Close and reopen to retry.</p> : null}
      {!notes && !error ? <p className="mt-2 text-[13px] text-[var(--text-muted)]">Loading notes…</p> : null}
      {notes ? (
        <ol className="mt-2 space-y-2.5">
          {notes.map((n) => (
            <li key={n.id} className="border-t border-[var(--border-hairline)] pt-2.5 text-[13px] leading-[19px]">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-mono-num text-[12px] text-[var(--text-muted)]">{fmtDate(n.date)}</span>
                <a href={n.url} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--text-primary)] underline-offset-2 hover:underline">
                  {n.title}
                </a>
                {n.speaker !== "Benjamin Cowen" ? <span className="text-[12px] text-[var(--accent)]">Speaker: {n.speaker}</span> : null}
              </div>
              {n.notes.map((x, i) => (
                <div key={i} className="mt-1">
                  <p className="text-[var(--text-secondary)]">{x.note}</p>
                  {x.q ? (
                    <p className="font-mono-num mt-0.5 text-[12px] text-[var(--text-muted)]">
                      <a
                        href={`${n.url}${n.url.includes("?") ? "&" : "?"}t=${tsSeconds(x.ts)}s`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--accent)] underline-offset-2 hover:underline"
                      >
                        [{x.ts}]
                      </a>{" "}
                      “{x.q}”
                    </p>
                  ) : null}
                </div>
              ))}
            </li>
          ))}
        </ol>
      ) : null}
    </details>
  );
}

function ItemCard({
  item,
  chartTitles,
  onOpenChart,
}: {
  item: LabCatalogItem;
  chartTitles: Map<string, string>;
  onOpenChart: (id: string) => void;
}) {
  const videos =
    item.count > 0
      ? `${item.count} video${item.count === 1 ? "" : "s"}${item.guests ? ` (+${item.guests} guest)` : ""}`
      : `${item.guests} guest video${item.guests === 1 ? "" : "s"}`;
  return (
    <article id={`item-${item.k}`} className="min-w-0 scroll-mt-24 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="mr-auto text-[15px] font-medium text-[var(--text-primary)]">{item.name}</h3>
        <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: TYPE_DOT[item.type] }} aria-hidden="true" />
          {TYPE_LABEL[item.type]}
        </span>
        <span className="font-mono-num text-[12px] text-[var(--text-muted)]">{videos}</span>
      </div>
      {item.guest ? <p className="mt-1 text-[12px] text-[var(--accent)]">Raised by a guest speaker ({item.guest}), not by Cowen.</p> : null}
      {item.now ? (
        <p className="mt-2 rounded-lg bg-[var(--bg-raised)] px-3 py-2 text-[13px] leading-[19px] text-[var(--text-primary)]">
          <span className="text-[var(--text-muted)]">Now · </span>
          {item.now}
        </p>
      ) : null}
      <p className="mt-2 text-[13px] leading-[19px] text-[var(--text-secondary)]">
        <span className="font-medium text-[var(--text-primary)]">What it is. </span>
        {item.what}
      </p>
      {item.how ? (
        <p className="mt-1.5 text-[13px] leading-[19px] text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-primary)]">How he uses it. </span>
          {item.how}
        </p>
      ) : null}
      {item.levels && item.levels.length > 0 ? (
        <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[13px] leading-[19px] text-[var(--text-secondary)]">
          {item.levels.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : null}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {item.charts.length > 0 ? (
          item.charts.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onOpenChart(id)}
              className="rounded-md border border-[var(--border-strong)] px-2 py-0.5 text-[12px] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {chartTitles.get(id) ?? id}
            </button>
          ))
        ) : (
          <span className="text-[12px] text-[var(--text-muted)]">{COVERAGE_LABEL[item.coverage]}</span>
        )}
      </div>
      <div className="mt-2.5">
        <ItemNotes item={item} />
      </div>
    </article>
  );
}

export default function CowenLabView() {
  const [index, setIndex] = useState<LabIndexPayload | null>(null);
  const [indexError, setIndexError] = useState<string | null>(null);
  const [group, setGroup] = useState<LabGroupId>("cycle");
  const [groupData, setGroupData] = useState<Partial<Record<LabGroupId, LabGroupPayload>>>({});
  const [groupError, setGroupError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | LabCatalogItem["type"]>("all");
  const [refreshing, setRefreshing] = useState(false);
  const pendingScroll = useRef<string | null>(null);
  const requestedGroups = useRef(new Set<LabGroupId>());

  const loadIndex = useCallback(async (force: boolean) => {
    try {
      setIndexError(null);
      const res = await fetch(`/api/cowen?group=index${force ? "&refresh=1" : ""}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? `HTTP ${res.status}`);
      setIndex(json as LabIndexPayload);
    } catch (err) {
      setIndexError(err instanceof Error ? err.message : "Could not load the catalog");
    }
  }, []);

  const loadGroup = useCallback(async (g: LabGroupId) => {
    if (requestedGroups.current.has(g)) return;
    requestedGroups.current.add(g);
    try {
      setGroupError(null);
      const res = await fetch(`/api/cowen?group=${g}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? `HTTP ${res.status}`);
      setGroupData((prev) => ({ ...prev, [g]: json as LabGroupPayload }));
    } catch (err) {
      requestedGroups.current.delete(g);
      setGroupError(err instanceof Error ? err.message : "Could not load this section");
    }
  }, []);

  useEffect(() => {
    void loadIndex(false);
  }, [loadIndex]);

  useEffect(() => {
    if (index) void loadGroup(group);
  }, [index, group, loadGroup]);

  // Scroll to a chart or entry once its section has rendered
  useEffect(() => {
    const id = pendingScroll.current;
    if (!id) return;
    const el = document.getElementById(id);
    if (el) {
      pendingScroll.current = null;
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  const chartTitles = useMemo(() => new Map((index?.chartIndex ?? []).map((ch) => [ch.id, ch.title])), [index]);
  const chartGroups = useMemo(() => new Map((index?.chartIndex ?? []).map((ch) => [ch.id, ch.group])), [index]);
  const itemNames = useMemo(() => new Map((index?.items ?? []).map((it) => [it.k, it.name])), [index]);
  const itemGroups = useMemo(() => new Map((index?.items ?? []).map((it) => [it.k, it.group])), [index]);

  const openChart = useCallback(
    (id: string) => {
      const g = chartGroups.get(id);
      if (!g) return;
      pendingScroll.current = `lab-${id}`;
      setQuery("");
      setGroup(g);
    },
    [chartGroups]
  );
  const openItem = useCallback(
    (key: string) => {
      const g = itemGroups.get(key);
      if (!g) return;
      pendingScroll.current = `item-${key}`;
      setQuery("");
      setTypeFilter("all");
      setGroup(g);
    },
    [itemGroups]
  );

  const refresh = async () => {
    setRefreshing(true);
    requestedGroups.current = new Set();
    setGroupData({});
    await loadIndex(true);
    setRefreshing(false);
  };

  const q = query.trim().toLowerCase();
  const searching = q.length >= 2;
  const visibleItems = useMemo(() => {
    if (!index) return [];
    return index.items
      .filter((it) => (searching ? true : it.group === group))
      .filter((it) => typeFilter === "all" || it.type === typeFilter)
      .filter((it) =>
        searching
          ? [it.name, it.what, it.how ?? "", (it.aka ?? []).join(" "), (it.levels ?? []).join(" ")].join(" ").toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => b.count - a.count || b.total - a.total || a.name.localeCompare(b.name));
  }, [index, group, typeFilter, searching, q]);

  if (indexError) {
    return (
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6">
        <h2 className="text-[15px] font-medium text-[var(--text-primary)]">The Cowen catalog could not be loaded</h2>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">{indexError}</p>
        <button
          type="button"
          onClick={() => void loadIndex(false)}
          className="mt-3 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-medium text-[#141415]"
        >
          Try again
        </button>
      </section>
    );
  }

  if (!index) {
    return (
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6">
        <h2 className="text-[15px] font-medium text-[var(--text-primary)]">Building the Cowen catalog…</h2>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          213 indicators, strategies and tools are being computed from free data. The first load after a restart can take up to a
          minute while histories download; later loads read from the local cache.
        </p>
      </section>
    );
  }

  const activeGroup = index.groups.find((g) => g.id === group) ?? index.groups[0];
  const data = groupData[group];
  const failedSources = index.sources.filter((s) => !s.ok);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[18px] font-medium text-[var(--text-primary)]">Cowen · Full catalog</h2>
            <p className="mt-1 max-w-[78ch] text-[13px] leading-[19px] text-[var(--text-secondary)]">
              Every indicator, strategy, framework and tool Benjamin Cowen used in 164 videos (Dec 2025 to Dec 2026), rebuilt from free
              public data. {index.totals.live} of {index.totals.items} items have a live chart, table or backtest here; the other{" "}
              {index.totals.rule + index.totals.reference} are rules, theses or references with nothing to compute. Data to{" "}
              {fmtDate(index.asOf)}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-[13px] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-raised)] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} strokeWidth={1.5} />
            {refreshing ? "Rebuilding…" : "Rebuild"}
          </button>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
          {[
            [String(index.totals.items), "catalog items"],
            [String(index.totals.live), "live on this dashboard"],
            [String(index.totals.charts), "charts, tables and backtests"],
            [`$${Math.round(index.spot).toLocaleString("en-US")}`, "BTC spot"],
          ].map(([value, label]) => (
            <div key={label}>
              <dt className="text-[12px] text-[var(--text-muted)]">{label}</dt>
              <dd className="font-mono-num text-[20px] font-medium text-[var(--text-primary)]">{value}</dd>
            </div>
          ))}
        </dl>
        {index.approach.length > 0 ? (
          <details className="mt-4">
            <summary className="cursor-pointer text-[13px] text-[var(--accent)]">His approach in brief</summary>
            <ul className="mt-2 max-w-[90ch] list-disc space-y-1.5 pl-5 text-[13px] leading-[19px] text-[var(--text-secondary)]">
              {index.approach.map((a) => (
                <li key={a.lead}>
                  <span className="font-medium text-[var(--text-primary)]">{a.lead} </span>
                  {a.text}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        <details className="mt-2">
          <summary className="cursor-pointer text-[13px] text-[var(--accent)]">
            Data sources ({index.sources.length - failedSources.length} of {index.sources.length} loaded)
          </summary>
          <ul className="mt-2 space-y-1 text-[12px] leading-[18px]">
            {index.sources.map((s) => (
              <li key={s.name} className="flex flex-wrap gap-x-2">
                <span className={s.ok ? "text-[var(--positive)]" : "text-[var(--negative)]"}>{s.ok ? "Loaded" : "Failed"}</span>
                <span className="text-[var(--text-primary)]">{s.name}</span>
                <span className="text-[var(--text-muted)]">{s.note}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 max-w-[90ch] text-[12px] leading-[18px] text-[var(--text-muted)]">
            ITC&apos;s own risk scores are proprietary and have no data feed, so anything marked &quot;Open approximation&quot; is rebuilt from the
            inputs Cowen names and will not match his readings. CoinMetrics Community data is licensed for non-commercial use and Yahoo
            Finance for personal use; check both before sharing this dashboard commercially.
          </p>
        </details>
      </section>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-[240px] flex-1">
          <span className="sr-only">Search the catalog</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" strokeWidth={1.5} />
          <input
            id="cowen-lab-search"
            type="search"
            value={query}
            onChange={(ev) => setQuery(ev.target.value)}
            placeholder="Search all 213 items, e.g. realized price, DCA, dominance"
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] py-2 pl-9 pr-3 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          />
        </label>
        <div className="flex flex-wrap items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] p-0.5">
          {TYPE_FILTERS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTypeFilter(id)}
              aria-pressed={typeFilter === id}
              className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                typeFilter === id ? "bg-[var(--bg-raised)] text-[var(--text-primary)]" : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {!searching ? (
        <>
          <div role="tablist" aria-label="Catalog sections" className="inline-tablist flex-wrap">
            {index.groups.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                id={`lab-tab-${g.id}`}
                aria-selected={group === g.id}
                aria-controls="lab-panel"
                onClick={() => setGroup(g.id)}
                className="inline-tab"
              >
                {GROUP_TAB[g.id] ?? g.title}
                <span className="font-mono-num ml-1.5 text-[11px] text-[var(--text-muted)]">{g.items}</span>
              </button>
            ))}
          </div>

          <div id="lab-panel" role="tabpanel" aria-labelledby={`lab-tab-${group}`} className="space-y-6">
            <p className="max-w-[90ch] text-[13px] leading-[19px] text-[var(--text-secondary)]">
              {activeGroup.intro}
              {activeGroup.charts === 0
                ? " These items are ideas or references; where one has a live chart, its button opens that chart in another section."
                : ""}
            </p>

            {groupError ? (
              <p className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4 text-[13px] text-[var(--negative)]">
                This section could not be loaded ({groupError}).{" "}
                <button type="button" className="underline" onClick={() => void loadGroup(group)}>
                  Try again
                </button>
              </p>
            ) : null}
            {!data && !groupError && activeGroup.charts > 0 ? (
              <p className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4 text-[13px] text-[var(--text-muted)]">
                Loading {activeGroup.charts} charts and tables…
              </p>
            ) : null}
            {data && data.charts.length > 0 ? (
              <div className="grid grid-flow-row-dense gap-6 xl:grid-cols-2">
                {data.charts.map((ch) => (
                  <LabChartCard key={ch.id} chart={ch} itemNames={itemNames} onOpenItem={openItem} />
                ))}
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      {/* Catalog entries */}
      <section aria-labelledby="lab-entries-heading" className="space-y-3">
        <h2 id="lab-entries-heading" className="text-[15px] font-medium text-[var(--text-primary)]">
          {searching ? `Search results · ${visibleItems.length} of ${index.totals.items} items` : `Catalog entries · ${activeGroup.title} · ${visibleItems.length}`}
        </h2>
        {visibleItems.length === 0 ? (
          <p className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4 text-[13px] text-[var(--text-muted)]">
            No items match. Try a shorter search or choose All.
          </p>
        ) : (
          <div className="grid items-start gap-4 xl:grid-cols-2">
            {visibleItems.map((it) => (
              <ItemCard key={it.k} item={it} chartTitles={chartTitles} onOpenChart={openChart} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
