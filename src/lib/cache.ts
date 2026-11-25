import "server-only";
import { unstable_cache } from "next/cache";
import { connectDB, isDbConfigured } from "./db";

/** Thrown inside a cached function to return a fallback WITHOUT caching it. */
class Fallback<T> extends Error {
  constructor(public value: T) {
    super("fallback");
  }
}

/** Serialize lean Mongo docs into plain JSON-safe objects for Server→Client props. */
export const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/**
 * Run a DB read inside a cached function. If the DB is not configured or the query
 * fails, the fallback is returned to the page but never stored in the data cache,
 * so a transient outage can't pin empty results for the cache lifetime.
 */
export async function dbRead<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  if (!isDbConfigured()) throw new Fallback(fallback);
  try {
    await connectDB();
    return plain(await fn());
  } catch (e) {
    console.error("[data]", (e as Error).message);
    throw new Fallback(fallback);
  }
}

/** Tagged data cache (persists across deployments) that only caches successful reads. */
export function cachedQuery<A extends unknown[], T>(fn: (...args: A) => Promise<T>, keyParts: string[], opts: { tags: string[]; revalidate?: number }) {
  const c = unstable_cache(fn, keyParts, opts);
  return async (...args: A): Promise<T> => {
    try {
      return await c(...args);
    } catch (e) {
      if (e instanceof Fallback) return e.value as T;
      throw e;
    }
  };
}
