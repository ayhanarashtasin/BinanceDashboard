import { promises as fs } from "node:fs";
import path from "node:path";

interface CacheEnvelope<T> {
  updatedAt: number;
  data: T;
}

const CACHE_DIR = path.join(process.cwd(), ".cache");
const memoryStore = new Map<string, CacheEnvelope<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

function cachePath(key: string): string {
  const safe = key.replace(/[^a-zA-Z0-9._-]/g, "_");
  return path.join(CACHE_DIR, `${safe}.json`);
}

async function readDisk<T>(key: string): Promise<CacheEnvelope<T> | null> {
  try {
    const raw = await fs.readFile(cachePath(key), "utf8");
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (typeof parsed?.updatedAt === "number" && parsed.data !== undefined) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

async function writeDisk<T>(key: string, envelope: CacheEnvelope<T>): Promise<void> {
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    const target = cachePath(key);
    const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(envelope), "utf8");
    await fs.rename(tmp, target);
  } catch {
    // Non-fatal: in-memory cache still holds the payload
  }
}

/**
 * Stale-while-revalidate disk + memory cache with in-flight request deduplication.
 * Prevents rate-limit spikes across multiple team tabs and survives dev/prod restarts.
 */
export async function getOrFetchCached<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
  options?: { forceRefresh?: boolean }
): Promise<{ data: T; fromCache: boolean; updatedAt: number }> {
  const now = Date.now();
  const force = options?.forceRefresh === true;

  let existing = memoryStore.get(key) as CacheEnvelope<T> | undefined;
  if (!existing) {
    const fromDisk = await readDisk<T>(key);
    if (fromDisk) {
      existing = fromDisk;
      memoryStore.set(key, fromDisk);
    }
  }

  if (!force && existing && now - existing.updatedAt < ttlMs) {
    return { data: existing.data, fromCache: true, updatedAt: existing.updatedAt };
  }

  const pending = inflight.get(key) as Promise<T> | undefined;
  if (pending) {
    const data = await pending;
    const latest = memoryStore.get(key) as CacheEnvelope<T> | undefined;
    return { data, fromCache: false, updatedAt: latest?.updatedAt ?? Date.now() };
  }

  const run = (async () => {
    try {
      const fresh = await fetcher();
      const envelope: CacheEnvelope<T> = { updatedAt: Date.now(), data: fresh };
      memoryStore.set(key, envelope);
      await writeDisk(key, envelope);
      return fresh;
    } catch (err) {
      if (existing) {
        return existing.data;
      }
      throw err;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, run);
  const data = await run;
  const latest = memoryStore.get(key) as CacheEnvelope<T> | undefined;
  return { data, fromCache: false, updatedAt: latest?.updatedAt ?? Date.now() };
}
