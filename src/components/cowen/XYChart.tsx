"use client";

import { useMemo, useState } from "react";
import type { LabFormat, LabRef, LabSeries } from "@/lib/cowen/types";

interface XYChartProps {
  series: LabSeries[];
  refs?: LabRef[];
  log?: boolean;
  xKind?: "days" | "doy";
  xLabel?: string;
  yFormat?: LabFormat;
  ariaLabel: string;
}

const W = 760;
const H = 400;
const PAD = { l: 66, r: 16, t: 12, b: 40 };
const MONTH_STARTS: Array<[number, string]> = [
  [1, "Jan"], [32, "Feb"], [60, "Mar"], [91, "Apr"], [121, "May"], [152, "Jun"],
  [182, "Jul"], [213, "Aug"], [244, "Sep"], [274, "Oct"], [305, "Nov"], [335, "Dec"],
];

function fmtValue(v: number, f?: LabFormat): string {
  const abs = Math.abs(v);
  switch (f) {
    case "pct":
      return `${v > 0 ? "+" : ""}${v.toFixed(abs < 10 ? 1 : 0)}%`;
    case "mult":
      return `${abs >= 100 ? v.toFixed(0) : abs >= 10 ? v.toFixed(1) : v.toFixed(2)}×`;
    case "usd":
      return abs >= 1000 ? `$${Math.round(v).toLocaleString("en-US")}` : `$${v.toFixed(2)}`;
    default:
      return abs >= 1000 ? Math.round(v).toLocaleString("en-US") : abs >= 100 ? v.toFixed(0) : v.toFixed(1);
  }
}

function niceTicks(min: number, max: number, count: number): number[] {
  const span = max - min || 1;
  const raw = span / Math.max(1, count);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const err = raw / mag;
  const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-6; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

function logTicks(min: number, max: number): number[] {
  const out: number[] = [];
  for (let k = Math.floor(Math.log10(min)); k <= Math.ceil(Math.log10(max)); k++) {
    for (const m of [1, 2, 5]) {
      const v = m * Math.pow(10, k);
      if (v >= min && v <= max) out.push(v);
    }
  }
  return out.length > 9 ? out.filter((v) => Math.abs(Math.log10(v) % 1) < 1e-9 || Math.abs((Math.log10(v / 5) % 1)) < 1e-9).slice(0, 12) : out;
}

function nearest(data: LabSeries["data"], x: number): [number, number] | null {
  if (data.length === 0) return null;
  let lo = 0;
  let hi = data.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (data[mid][0] <= x) lo = mid;
    else hi = mid;
  }
  const pick = Math.abs(data[lo][0] - x) <= Math.abs(data[hi][0] - x) ? data[lo] : data[hi];
  return Math.abs(pick[0] - x) <= 6 ? pick : null;
}

export default function XYChart({ series, refs, log = false, xKind = "days", xLabel, yFormat, ariaLabel }: XYChartProps) {
  const [hoverX, setHoverX] = useState<number | null>(null);

  const geo = useMemo(() => {
    let xmin = Infinity;
    let xmax = -Infinity;
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const s of series) {
      for (const [x, y] of s.data) {
        if (log && y <= 0) continue;
        if (x < xmin) xmin = x;
        if (x > xmax) xmax = x;
        if (y < ymin) ymin = y;
        if (y > ymax) ymax = y;
      }
    }
    for (const r of refs ?? []) {
      if (log && r.y <= 0) continue;
      ymin = Math.min(ymin, r.y);
      ymax = Math.max(ymax, r.y);
    }
    if (!Number.isFinite(xmin)) return null;
    if (xKind === "doy") {
      xmin = 1;
      xmax = 366;
    }
    const tf = (v: number) => (log ? Math.log10(v) : v);
    let t0 = tf(ymin);
    let t1 = tf(ymax);
    const pad = (t1 - t0) * 0.06 || 1;
    t0 -= pad;
    t1 += pad;
    const x = (v: number) => PAD.l + ((v - xmin) / (xmax - xmin || 1)) * (W - PAD.l - PAD.r);
    const y = (v: number) => PAD.t + (1 - (tf(v) - t0) / (t1 - t0)) * (H - PAD.t - PAD.b);
    const yTicks = log ? logTicks(Math.pow(10, t0), Math.pow(10, t1)) : niceTicks(t0, t1, 6);
    const xTicks: Array<[number, string]> =
      xKind === "doy" ? MONTH_STARTS : niceTicks(xmin, xmax, 8).map((v): [number, string] => [v, String(v)]);
    return { xmin, xmax, x, y, yTicks, xTicks };
  }, [series, refs, log, xKind]);

  if (!geo) return null;

  const onMove = (ev: React.PointerEvent<SVGSVGElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    const sx = ((ev.clientX - rect.left) / rect.width) * W;
    if (sx < PAD.l || sx > W - PAD.r) {
      setHoverX(null);
      return;
    }
    setHoverX(geo.xmin + ((sx - PAD.l) / (W - PAD.l - PAD.r)) * (geo.xmax - geo.xmin));
  };

  const legend = series.map((s) => {
    const pt = hoverX !== null ? nearest(s.data, hoverX) : (s.data[s.data.length - 1] ?? null);
    return { s, pt };
  });
  const hoverLabel =
    hoverX === null
      ? null
      : xKind === "doy"
        ? new Date(Date.UTC(2021, 0, Math.round(hoverX))).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
        : `Day ${Math.round(hoverX)}`;

  return (
    <div>
      <div className="mt-3 flex min-h-[22px] flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
        {hoverLabel ? <span className="font-mono-num text-[var(--text-muted)]">{hoverLabel}</span> : null}
        {legend.map(({ s, pt }) => (
          <span key={s.id} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} aria-hidden="true" />
            <span className="text-[var(--text-secondary)]">{s.label}</span>
            <span className="font-mono-num text-[var(--text-primary)]">{pt ? fmtValue(pt[1], s.format ?? yFormat) : "—"}</span>
          </span>
        ))}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-2 h-auto w-full touch-pan-y"
        role="img"
        aria-label={ariaLabel}
        onPointerMove={onMove}
        onPointerLeave={() => setHoverX(null)}
      >
        {geo.yTicks.map((v) => {
          const yy = geo.y(v);
          if (yy < PAD.t - 1 || yy > H - PAD.b + 1) return null;
          return (
            <g key={`y${v}`}>
              <line x1={PAD.l} x2={W - PAD.r} y1={yy} y2={yy} stroke="rgba(237,237,237,0.06)" />
              <text x={PAD.l - 8} y={yy + 4.5} textAnchor="end" fontSize="13" fill="#85858b">
                {fmtValue(v, yFormat)}
              </text>
            </g>
          );
        })}
        {geo.xTicks.map(([v, label]) => {
          const xx = geo.x(v);
          if (xx < PAD.l - 1 || xx > W - PAD.r + 1) return null;
          return (
            <text key={`x${v}`} x={xx} y={H - PAD.b + 18} textAnchor="middle" fontSize="13" fill="#85858b">
              {label}
            </text>
          );
        })}
        {xLabel ? (
          <text x={W - PAD.r} y={H - 4} textAnchor="end" fontSize="13" fill="#85858b">
            {xLabel}
          </text>
        ) : null}
        {xKind === "days" && geo.xmin < 0 ? (
          <line x1={geo.x(0)} x2={geo.x(0)} y1={PAD.t} y2={H - PAD.b} stroke="rgba(237,237,237,0.18)" strokeDasharray="3 4" />
        ) : null}
        {(refs ?? []).map((r) => {
          if (log && r.y <= 0) return null;
          const yy = geo.y(r.y);
          return (
            <g key={`r${r.y}`}>
              <line x1={PAD.l} x2={W - PAD.r} y1={yy} y2={yy} stroke={r.color ?? "#85858b"} strokeOpacity="0.55" strokeDasharray="4 4" />
              {r.label ? (
                <text x={PAD.l + 6} y={yy - 5} fontSize="13" fill="#85858b">
                  {r.label}
                </text>
              ) : null}
            </g>
          );
        })}
        {series.map((s) => {
          let path = "";
          let pen = false;
          for (const [x, y] of s.data) {
            if (log && y <= 0) {
              pen = false;
              continue;
            }
            path += `${pen ? "L" : "M"}${geo.x(x).toFixed(1)},${geo.y(y).toFixed(1)}`;
            pen = true;
          }
          return (
            <path
              key={s.id}
              d={path}
              fill="none"
              stroke={s.color}
              strokeWidth={s.width ?? 2}
              strokeDasharray={s.dashed ? "6 5" : undefined}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          );
        })}
        {hoverX !== null ? (
          <>
            <line x1={geo.x(hoverX)} x2={geo.x(hoverX)} y1={PAD.t} y2={H - PAD.b} stroke="rgba(237,237,237,0.25)" />
            {legend.map(({ s, pt }) =>
              pt && (!log || pt[1] > 0) ? (
                <circle key={s.id} cx={geo.x(pt[0])} cy={geo.y(pt[1])} r={4} fill={s.color} stroke="#19191b" strokeWidth={2} />
              ) : null
            )}
          </>
        ) : null}
      </svg>
    </div>
  );
}
