// Fetches Leaguepedia's "V5 data:" page for every game in an Oracle's Elixir file and saves them,
// gzipped, by page key (the game id with a space for each `_`), as data/lck/2026 holds them (#577).
// Politely: 20 pages a request, 3 seconds apart, a generic User-Agent. Throws on a missing page.
//   node scripts/fetch-leaguepedia.mjs data/lck/2026/oe-2026-lck.csv data/lck/2026/leaguepedia-2026-lck.json.gz
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const API = "https://lol.fandom.com/api.php";
const PER_REQUEST = 20;
const PAUSE_MS = 3000;

const [csvPath, outPath] = process.argv.slice(2);
if (!csvPath || !outPath) throw new Error("Usage: node scripts/fetch-leaguepedia.mjs <oe.csv> <out.json.gz>");

// The game id is the CSV's first column, and holds no comma.
const lines = readFileSync(csvPath, "utf8").split("\n").filter(Boolean);
const keys = [...new Set(lines.slice(1).map((line) => line.split(",", 1)[0]))].map((id) => id.replaceAll("_", " "));

const pages = {};
for (let i = 0; i < keys.length; i += PER_REQUEST) {
  const batch = keys.slice(i, i + PER_REQUEST);
  const query = new URLSearchParams({
    action: "query",
    prop: "revisions",
    titles: batch.map((key) => `V5 data:${key}`).join("|"),
    rvprop: "content",
    rvslots: "main",
    format: "json",
    formatversion: "2",
  });
  const response = await fetch(`${API}?${query}`, { headers: { "User-Agent": "flol-data-snapshot/1.0 (one-off snapshot)" } });
  if (!response.ok) throw new Error(`Leaguepedia answered ${response.status}.`);
  for (const page of (await response.json()).query.pages) {
    const key = page.title.split(":", 2)[1];
    if (page.missing) throw new Error(`No Leaguepedia page for ${key}.`);
    pages[key] = JSON.parse(page.revisions[0].slots.main.content);
  }
  console.log(`${Object.keys(pages).length} of ${keys.length}`);
  await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
}
const ordered = Object.fromEntries(keys.map((key) => [key, pages[key]]));
writeFileSync(outPath, gzipSync(JSON.stringify(ordered), { level: 9 }));
