// Leaguepedia's 2026 LCK pages as data/lck/2026 holds them, by page key, for the sim's tests and
// scripts/load-sim.mjs. Kept out of convex/: the file is 4 MB gzipped, 62 MB as JSON, so it is read on first use only.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const FILE = new URL("../../data/lck/2026/leaguepedia-2026-lck.json.gz", import.meta.url);

let pages: ReadonlyMap<string, unknown> | undefined;

export function leaguepedia2026Pages(): ReadonlyMap<string, unknown> {
  pages ??= new Map(Object.entries(JSON.parse(gunzipSync(readFileSync(FILE)).toString("utf8")) as Record<string, unknown>));
  return pages;
}
