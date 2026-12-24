#!/usr/bin/env node
// Writes the formula's first prices and line into a region's season file (spec/02, First prices; Craig,
// 10 Dec 2026): for its first split, from its first gameweek, on data/<region>/rosters-<year>.json's
// players and every team's coach, priced on the two seasons before it (last season at 75%, then the one
// before). Craig then edits any price in the season file and prices each rookie it names, before the
// competition opens. Run again, it writes the formula's prices over his edits: set a price that must
// stand as `won` in the rosters file instead.
//   npm run prices:first            (the LCK)
//   npm run prices:first -- lec     (the LEC)
import { readFileSync, writeFileSync } from "node:fs";
import { runnerImport } from "vite";
import { seasonJson } from "./seasonJson.mjs";

const REGION = process.argv[2] ?? "lck";
const YEAR = 2027;
const SEASON = `data/${REGION}/season-${YEAR}.json`;
const ROSTERS = `data/${REGION}/rosters-${YEAR}.json`;

// Through Vite, as the tests read them: the modules are TypeScript, and the rows a `?raw` import.
const load = async (path) => (await runnerImport(path, { configFile: false, logLevel: "error" })).module;
const { rosterPrices, withFirstPrices } = await load("/convex/world/rosterPrices.ts");
const { simIds } = await load("/convex/world/simSeason.ts");
// Each region's past seasons, by year.
const PAST = {
  lck: async () => ({ 2026: (await load("/tests/support/oe2026.ts")).OE_2026_GAMES, 2025: (await load("/tests/support/oe2025.ts")).OE_2025_GAMES }),
  lec: async () => {
    const { OE_LEC_2026_GAMES, OE_LEC_2025_GAMES } = await load("/tests/support/oeLec.ts");
    return { 2026: OE_LEC_2026_GAMES, 2025: OE_LEC_2025_GAMES };
  },
};
if (PAST[REGION] === undefined) throw new Error(`No region ${REGION}: use one of ${Object.keys(PAST).join(", ")}.`);

const season = JSON.parse(readFileSync(SEASON, "utf8"));
const past = await PAST[REGION]();
const years = [season.year - 1, season.year - 2];
const missing = years.filter((year) => past[year] === undefined);
if (missing.length > 0) throw new Error(`No games for ${missing.join(" and ")}: add data/${REGION}/${missing[0]}/ and its tests/support file.`);

const { players } = JSON.parse(readFileSync(ROSTERS, "utf8"));
const priced = rosterPrices(players, years.map((year) => past[year]), simIds(season.competition.name), season.settings);
writeFileSync(SEASON, seasonJson(withFirstPrices(season, priced)));
console.log(`${SEASON}: ${priced.picks.length} first prices, on ${years.join(" and ")}.`);
console.log(`Price by hand (written at the floor): ${priced.rookies.join(", ") || "nobody"}.`);
