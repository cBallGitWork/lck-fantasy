#!/usr/bin/env node
// Writes the formula's first prices and line into the LCK's season file (spec/02, First prices; Craig,
// 10 Dec 2026): for its first split, from its first gameweek, on data/lck/rosters-2027.json's players
// and every team's coach, priced on the two seasons before it (2026 at 75%, then 2025). Craig then edits
// any price in the season file and prices each rookie it names, before the competition opens. Run
// again, it writes the formula's prices over his edits: set a price that must stand as `won` in the
// rosters file instead.
//   npm run prices:first
import { readFileSync, writeFileSync } from "node:fs";
import { runnerImport } from "vite";
import { seasonJson } from "./seasonJson.mjs";

const SEASON = "data/lck/season-2027.json";
const ROSTERS = "data/lck/rosters-2027.json";

// Through Vite, as the tests read them: the modules are TypeScript, and the rows a `?raw` import.
const load = async (path) => (await runnerImport(path, { configFile: false, logLevel: "error" })).module;
const { rosterPrices, withFirstPrices } = await load("/convex/world/rosterPrices.ts");
const { simIds } = await load("/convex/world/simSeason.ts");
const { OE_2026_GAMES } = await load("/tests/support/oe2026.ts");
const { OE_2025_GAMES } = await load("/tests/support/oe2025.ts");

const season = JSON.parse(readFileSync(SEASON, "utf8"));
const past = { 2026: OE_2026_GAMES, 2025: OE_2025_GAMES };
const years = [season.year - 1, season.year - 2];
const missing = years.filter((year) => past[year] === undefined);
if (missing.length > 0) throw new Error(`No games for ${missing.join(" and ")}: add data/lck/${missing[0]}/ and its tests/support file.`);

const { players } = JSON.parse(readFileSync(ROSTERS, "utf8"));
const priced = rosterPrices(players, years.map((year) => past[year]), simIds(season.competition.name), season.settings);
writeFileSync(SEASON, seasonJson(withFirstPrices(season, priced)));
console.log(`${SEASON}: ${priced.picks.length} first prices, on ${years.join(" and ")}.`);
console.log(`Price by hand (written at the floor): ${priced.rookies.join(", ") || "nobody"}.`);
