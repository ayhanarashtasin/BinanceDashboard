/** Types for the Cowen Lab workspace: live charts, tables and backtests for every catalog item. */

export type LabGroupId =
  | "cycle"
  | "trend"
  | "valuation"
  | "risk"
  | "relative"
  | "macro"
  | "strategy"
  | "ideas"
  | "tools";

export type LabFormat = "usd" | "pct" | "num" | "ratio" | "ratio4" | "mult" | "btc" | "sci";

/** [unix seconds (time charts) or x value (xy charts), value] */
export type Pt = [number, number];

export interface LabSeries {
  id: string;
  label: string;
  color: string;
  type?: "line" | "area" | "histogram";
  axis?: "left" | "right";
  dashed?: boolean;
  width?: 1 | 2 | 3;
  format?: LabFormat;
  /** histogram only: colour bars green above zero and red below */
  signed?: boolean;
  data: Pt[];
}

export interface LabRef {
  y: number;
  label: string;
  color?: string;
  seriesId?: string;
}

export interface LabMark {
  /** unix seconds; snapped to the first series' nearest bar by the builder */
  time: number;
  label: string;
  kind: "top" | "low" | "event";
}

export interface LabTable {
  columns: Array<{ label: string; align?: "right" }>;
  rows: Array<Array<string | number | null>>;
}

export interface LabHeatRow {
  label: string;
  tag?: string;
  cells: Array<number | null>;
}

export interface LabCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface LabChart {
  id: string;
  group: LabGroupId;
  title: string;
  subtitle?: string;
  kind: "time" | "xy" | "heatmap" | "table" | "candles";
  log?: boolean;
  range?: "1Y" | "3Y" | "5Y" | "All";
  series?: LabSeries[];
  refs?: LabRef[];
  marks?: LabMark[];
  candles?: LabCandle[];
  /** xy charts */
  xLabel?: string;
  xKind?: "days" | "doy";
  yFormat?: LabFormat;
  table?: LabTable;
  heat?: { columns: string[]; rows: LabHeatRow[]; cap: number };
  /** Current reading in one sentence */
  now?: string;
  /** How to read it, or the caveat */
  read?: string;
  source: string;
  /** Catalog keys this chart serves */
  items: string[];
  /** true when this is an open approximation of a proprietary ITC metric */
  approx?: boolean;
}

export interface LabCatalogItem {
  k: string;
  name: string;
  type: "indicator" | "macro" | "strategy" | "framework" | "tool";
  group: LabGroupId;
  what: string;
  how?: string;
  levels?: string[];
  aka?: string[];
  count: number;
  guests: number;
  total: number;
  first: string;
  last: string;
  guest?: string;
  /** chart ids in the lab that cover this item */
  charts: string[];
  /** live reading computed by the dashboard */
  now?: string;
  /** how the dashboard covers it: live chart/table, rule card, or description only */
  coverage: "live" | "rule" | "reference";
}

export interface LabSourceStatus {
  name: string;
  ok: boolean;
  note: string;
}

export interface LabIndexPayload {
  generatedAt: string;
  asOf: string;
  spot: number;
  groups: Array<{ id: LabGroupId; title: string; intro: string; items: number; charts: number }>;
  approach: Array<{ lead: string; text: string }>;
  items: LabCatalogItem[];
  chartIndex: Array<{ id: string; group: LabGroupId; title: string }>;
  sources: LabSourceStatus[];
  totals: { items: number; live: number; rule: number; reference: number; charts: number };
}

export interface LabGroupPayload {
  generatedAt: string;
  group: LabGroupId;
  charts: LabChart[];
}

export interface LabNote {
  id: number;
  date: string;
  title: string;
  url: string;
  speaker: string;
  notes: Array<{ note: string; q: string; ts: string }>;
}
