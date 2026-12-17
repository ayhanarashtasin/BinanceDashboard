"use client";

import { useState } from "react";
import type { PuellScenarioRow } from "@/lib/types";
import { formatCompactUsd, formatNum, formatSignedPct, formatUsd } from "@/lib/format";

interface PuellMatrixCardProps {
  spotPrice: number;
  livePuell: number | null;
  avg365DailyIssuanceUsd: number | null;
  impliedPriceAtPuell05: number | null;
  priceLadder: PuellScenarioRow[];
  dynamicTargets: PuellScenarioRow[];
}

function zoneTextClass(zone: PuellScenarioRow["zone"]): string {
  switch (zone) {
    case "threshold":
      return "text-[var(--accent)] font-medium";
    case "green":
      return "text-[var(--positive)]";
    case "bottom":
      return "text-[var(--positive)] font-medium";
    case "capitulation":
      return "text-[#38bdf8] font-medium";
    case "near":
      return "text-[var(--text-primary)]";
    default:
      return "text-[var(--text-secondary)]";
  }
}

export default function PuellMatrixCard({
  spotPrice,
  livePuell,
  avg365DailyIssuanceUsd,
  impliedPriceAtPuell05,
  priceLadder,
  dynamicTargets,
}: PuellMatrixCardProps) {
  const [mode, setMode] = useState<"ladder" | "targets">("ladder");
  const rows = mode === "ladder" ? priceLadder : dynamicTargets;

  return (
    <section className="flex min-w-0 flex-col rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="puell-matrix-heading" className="text-[15px] font-medium text-[var(--text-primary)]">
            Puell Multiple price scenarios
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            Live threshold at 0.500:{" "}
            <span className="font-mono-num text-[var(--text-primary)]">
              {formatUsd(impliedPriceAtPuell05, 0)}
            </span>
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Puell scenario table mode"
          className="inline-tablist border-b-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "ladder"}
            onClick={() => setMode("ladder")}
            className="inline-tab px-2.5 py-1 text-[12px]"
          >
            $45k ladder
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "targets"}
            onClick={() => setMode("targets")}
            className="inline-tab px-2.5 py-1 text-[12px]"
          >
            Dynamic targets
          </button>
        </div>
      </div>

      {/* Responsive accessible table wrapper per Modern Web Guidance */}
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="puell-matrix-heading"
        className="table-region mt-4 flex-1 border border-[var(--border-hairline)] bg-[var(--bg-page)]"
      >
        <table className="data-table text-[12px]">
          <caption className="sr-only">
            Estimated Bitcoin Puell Multiple scenarios and capitulation thresholds
          </caption>
          <thead>
            <tr>
              <th scope="col" className="!px-2.5">BTC price</th>
              <th scope="col" className="!px-2 text-right">
                Est. Puell
              </th>
              <th scope="col" className="!px-2">Status</th>
              <th scope="col" className="!px-2.5 text-right">
                vs spot
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const rowBg = row.isThreshold
                ? "bg-[var(--accent-muted)]"
                : row.isCurrentBand
                  ? "bg-[var(--bg-raised)]"
                  : "";
              return (
                <tr key={`${mode}-${row.btcPrice}-${row.estimatedPuell}`} className={rowBg}>
                  <th
                    scope="row"
                    className="!px-2.5 font-mono-num font-normal text-[var(--text-primary)]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {formatUsd(row.btcPrice, 0)}
                      {row.isCurrentBand ? (
                        <span
                          className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--positive)]"
                          title="Nearest level to live spot price"
                          aria-label="Nearest to spot"
                        />
                      ) : null}
                    </span>
                  </th>
                  <td
                    className={`!px-2 font-mono-num text-right ${
                      row.isThreshold
                        ? "font-semibold text-[var(--accent)]"
                        : "text-[var(--text-primary)]"
                    }`}
                  >
                    {formatNum(row.estimatedPuell, 3)}
                  </td>
                  <td className={`!px-2 ${zoneTextClass(row.zone)}`}>{row.status}</td>
                  <td className="!px-2.5 font-mono-num text-right text-[var(--text-muted)]">
                    {formatSignedPct(row.distancePct, 1)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--text-muted)]">
        <span>
          Live spot{" "}
          <span className="font-mono-num text-[var(--text-secondary)]">
            {formatUsd(spotPrice, 0)}
          </span>{" "}
          · Est. Puell{" "}
          <span className="font-mono-num text-[var(--text-primary)]">
            {formatNum(livePuell, 3)}
          </span>
        </span>
        <span>
          365d avg issuance{" "}
          <span className="font-mono-num text-[var(--text-secondary)]">
            {formatCompactUsd(avg365DailyIssuanceUsd)}/d
          </span>
        </span>
      </div>
    </section>
  );
}
