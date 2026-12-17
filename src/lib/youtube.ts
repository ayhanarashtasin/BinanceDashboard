import type { VideoItem } from "./types";

/**
 * Verified YouTube channel IDs (checked against each channel's public RSS feed title):
 * - Gerhard "Bitcoin Strategy" (@bitcoinstrategy, linked from the-bitcoin-strategy.com)
 * - Benjamin Cowen (Into The Cryptoverse)
 */
export const YT_CHANNELS = {
  gerhard: {
    channelId: "UCfQaLLoJYaxg9ZNJVHCR9Lg",
    channelName: "Gerhard · Bitcoin Strategy",
    channelUrl: "https://www.youtube.com/@bitcoinstrategy",
  },
  cowen: {
    channelId: "UCRvqjQPSeaWn-uEx-w0XOIg",
    channelName: "Benjamin Cowen · Into The Cryptoverse",
    channelUrl: "https://www.youtube.com/channel/UCRvqjQPSeaWn-uEx-w0XOIg",
  },
} as const;

export function youtubeFeedUrl(channelId: string): string {
  return `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
}

const BTC_TITLE_RE =
  /\b(bitcoin|bitcoin's|btc|satoshi|sats|halving|saylor|microstrategy|mstr|hash ?rate|miners?)\b/i;

export function isBtcTitle(title: string): boolean {
  return BTC_TITLE_RE.test(title);
}

export function decodeXmlEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (m, hex: string) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    })
    .replace(/&#(\d+);/g, (m, dec: string) => {
      const cp = Number(dec);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    })
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function tag(block: string, name: string): string | null {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? m[1].trim() : null;
}

/**
 * Parses a YouTube channel Atom feed. Links and thumbnails are rebuilt from the
 * validated 11-char videoId only (never taken from feed hrefs).
 */
export function parseYouTubeFeed(xml: string): VideoItem[] {
  const out: VideoItem[] = [];
  const entries = xml.split("<entry>").slice(1);
  for (const raw of entries) {
    const block = raw.split("</entry>")[0];
    const videoId = tag(block, "yt:videoId");
    const title = tag(block, "title");
    const published = tag(block, "published");
    if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId) || !title) continue;
    const publishedMs = published ? Date.parse(published) : NaN;
    const cleanTitle = decodeXmlEntities(title);
    out.push({
      videoId,
      title: cleanTitle,
      published: Number.isFinite(publishedMs) ? new Date(publishedMs).toISOString() : "",
      url: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
      isBtc: isBtcTitle(cleanTitle),
    });
  }
  return out.sort((a, b) => b.published.localeCompare(a.published));
}
