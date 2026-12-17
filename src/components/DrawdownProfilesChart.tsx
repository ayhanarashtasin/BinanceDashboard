"use client";

import type { DrawdownProfile } from "@/lib/types";
import { formatSignedPct, formatUsd } from "@/lib/format";

interface DrawdownProfilesChartProps {
  profiles: DrawdownProfile[];
  maxDays?: number;
}

const COLORS: Record<string, string> = {
  "2013": "#85858b",
  "2017": "#38bdf8",
  "2021": "#4cc38a",
  "2025": "#f59e0b",
};

const W = 760;
const H = 300;
const PAD = { l: 44, r: 12, t: 12, b: 28 };

export default function DrawdownProfilesChart({ profiles, maxDays = 1100 }: DrawdownProfilesChartProps) {
  const x = (day: number) => PAD.l + (day / maxDays) * (W - PAD.l - PAD.r);
  const y = (dd: number) => PAD.t + (-dd / 100) * (H - PAD.t - PAD.b);
  const current = profiles.find((p) => p.isCurrent);

  return (
    <section className="min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
      <h2 className="text-[15px] font-medium text-[var(--text-primary)]">
        Cycle drawdown profiles · aligned at each all-time high
      </h2>
      <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
        Cycle-by-cycle bear market comparison: % below the cycle peak, by days since that peak
        {current
          ? ` · Current cycle: day ${current.latestDay}, ${formatSignedPct(current.latestDrawdownPct, 1)} from ${formatUsd(current.peakPrice, 0)}`
          : ""}
      </p>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-4 h-auto w-full"
        role="img"
        aria-label="Bitcoin drawdown from all-time high by days since peak, per cycle"
      >
        {[0, -20, -40, -60, -80, -100].map((g) => (
          <g key={g}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(g)} y2={y(g)} stroke="rgba(237,237,237,0.06)" />
            <text x={PAD.l - 6} y={y(g) + 3} textAnchor="end" fontSize="10" fill="#85858b">
              {g}%
            </text>
          </g>
        ))}
        {[0, 200, 400, 600, 800, 1000].map((d) => (
          <text key={d} x={x(d)} y={H - 8} textAnchor="middle" fontSize="10" fill="#85858b">
            {d}d
          </text>
        ))}
        {profiles.map((p) => {
          const pts = p.points
            .map((pt) => `${x(pt.day).toFixed(1)},${y(Math.min(0, pt.drawdownPct)).toFixed(1)}`)
            .join(" ");
          return (
            <polyline
              key={p.id}
              points={pts}
              fill="none"
              stroke={COLORS[p.id] ?? "#ededed"}
              strokeWidth={p.isCurrent ? 2.5 : 1.5}
              strokeOpacity={p.isCurrent ? 1 : 0.8}
            />
          );
        })}
        {current && current.points.length > 0 ? (
          <circle
            cx={x(Math.min(maxDays, Math.max(0, current.latestDay)))}
            cy={y(Math.max(-100, Math.min(0, current.latestDrawdownPct)))}
            r={4}
            fill={COLORS[current.id]}
          />
        ) : null}
      </svg>

      <div
        tabIndex={0}
        role="region"
        aria-label="Cycle drawdown comparison"
        className="table-region mt-3 border border-[var(--border-hairline)] bg-[var(--bg-page)]"
      >
        <table className="data-table text-[12px]">
          <thead>
            <tr>
              <th scope="col">Cycle</th>
              <th scope="col">Peak date</th>
              <th scope="col" className="text-right">Peak price</th>
              <th scope="col" className="text-right">Max drawdown</th>
              <th scope="col" className="text-right">Days peak → bottom</th>
              <th scope="col" className="text-right">Days to reclaim peak</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p) => (
              <tr key={p.id}>
                <th scope="row" className="font-medium text-[var(--text-primary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: COLORS[p.id] ?? "#ededed" }}
                      aria-hidden="true"
                    />
                    {p.label}
                  </span>
                </th>
                <td className="font-mono-num text-[var(--text-secondary)]">{p.peakDate}</td>
                <td className="font-mono-num text-right text-[var(--text-primary)]">{formatUsd(p.peakPrice, 0)}</td>
                <td className="font-mono-num text-right text-[var(--negative)]">
                  {formatSignedPct(p.maxDrawdownPct, 1)}
                  {p.isCurrent ? " (so far)" : ""}
                </td>
                <td className="font-mono-num text-right text-[var(--text-secondary)]">
                  {p.daysPeakToBottom}
                  {p.isCurrent ? " (so far)" : ""}
                </td>
                <td className="font-mono-num text-right text-[var(--text-secondary)]">
                  {p.daysToRecover !== null ? p.daysToRecover : p.isCurrent ? "—" : `> ${maxDays}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
