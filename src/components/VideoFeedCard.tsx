"use client";

import { useMemo, useState } from "react";
import type { VideoFeed } from "@/lib/types";

interface VideoFeedCardProps {
  title: string;
  subtitle: string;
  feed: VideoFeed | null;
  defaultBtcOnly?: boolean;
  maxItems?: number;
}

function relativeAge(iso: string): string {
  const ms = Date.now() - Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const h = Math.floor(ms / 3_600_000);
  if (h < 1) return "just now";
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function VideoFeedCard({
  title,
  subtitle,
  feed,
  defaultBtcOnly = true,
  maxItems = 6,
}: VideoFeedCardProps) {
  const [btcOnly, setBtcOnly] = useState(defaultBtcOnly);
  const all = useMemo(() => feed?.videos ?? [], [feed]);
  const btcCount = useMemo(() => all.filter((v) => v.isBtc).length, [all]);
  const shown = (btcOnly ? all.filter((v) => v.isBtc) : all).slice(0, maxItems);

  return (
    <section className="min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[15px] font-medium text-[var(--text-primary)]">{title}</h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-0.5">
            <button
              type="button"
              onClick={() => setBtcOnly(true)}
              aria-pressed={btcOnly}
              className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                btcOnly
                  ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              BTC only ({btcCount})
            </button>
            <button
              type="button"
              onClick={() => setBtcOnly(false)}
              aria-pressed={!btcOnly}
              className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                !btcOnly
                  ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              All ({all.length})
            </button>
          </div>
          {feed ? (
            <a
              href={feed.channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Channel ↗
            </a>
          ) : null}
        </div>
      </div>

      {!feed ? (
        <p className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4 text-[13px] text-[var(--text-muted)]">
          Video feed temporarily unavailable — it will retry on the next sync.
        </p>
      ) : shown.length === 0 ? (
        <p className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4 text-[13px] text-[var(--text-muted)]">
          No Bitcoin-specific uploads among the latest {all.length} videos. Switch to “All” to see every upload.
        </p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((v) => (
            <li key={v.videoId}>
              <a
                href={v.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-2.5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-raised)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={v.thumbnail}
                  alt=""
                  loading="lazy"
                  width={120}
                  height={68}
                  className="h-[68px] w-[120px] shrink-0 rounded-md object-cover"
                />
                <div className="min-w-0">
                  <div className="line-clamp-3 text-[13px] leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                    {v.title}
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--text-muted)]" suppressHydrationWarning>
                    {relativeAge(v.published)}
                  </div>
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
