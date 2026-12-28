#!/usr/bin/env node
// Writes the formula's first prices and line for one split into a region's season file (spec/02,
// First prices and Price moves; Craig, 10 Dec 2026): from the split's first gameweek, on
// data/<region>/rosters-<year>.json's players and every team's coach. A season's first split is priced
// on the two seasons before it (last season at 75%, then the one before); a later split on the
// season's split before it, then last season (splitPast in convex/world/rosterPrices.ts). Craig then
// edits any price in the season file and prices each rookie it names, before the split opens. Run
// again, it writes the formula's prices over his edits: set a price that must stand as `won` in the
// rosters file instead.
//   npm run prices:first              (the LCK's first split)
//   npm run prices:first -- lec       (the LEC's first split)
//   npm run prices:first -- lck 2     (the LCK's split 2)
import { readFileSync, writeFileSync } from "node:fs";
import { runnerImport } from "vite";
import { seasonJson } from "./seasonJson.mjs";

const REGION = process.argv[2] ?? "lck";
const SPLIT_ARG = process.argv[3];
const YEAR = 2027;
const SEASON = `data/${REGION}/season-${YEAR}.json`;
const ROSTERS = `data/${REGION}/rosters-${YEAR}.json`;

// Through Vite, as the tests read them: the modules are TypeScript, and the rows a `?raw` import.
const load = async (path) => (await runnerImport(path, { configFile: false, logLevel: "error" })).module;
const { rosterPrices, splitPast, withFirstPrices } = await load("/convex/world/rosterPrices.ts");
const { simIds } = await load("/convex/world/simSeason.ts");
// Each region's seasons of games, by year.
const PAST = {
  lck: async () => ({ 2026: (await load("/tests/support/oe2026.ts")).OE_2026_GAMES, 2025: (await load("/tests/support/oe2025.ts")).OE_2025_GAMES }),
  lec: async () => {
    const { OE_LEC_2026_GAMES, OE_LEC_2025_GAMES } = await load("/tests/support/oeLec.ts");
    return { 2026: OE_LEC_2026_GAMES, 2025: OE_LEC_2025_GAMES };
  },
};
if (PAST[REGION] === undefined) throw new Error(`No region ${REGION}: use one of ${Object.keys(PAST).join(", ")}.`);

const season = JSON.parse(readFileSync(SEASON, "utf8"));
const split = SPLIT_ARG === undefined ? season.splits[0].number : Number(SPLIT_ARG);
if (!Number.isInteger(split)) throw new Error(`"${SPLIT_ARG}" isn't a split: name it by number, such as 2.`);
const past = splitPast(season, split, await PAST[REGION]());

const { players } = JSON.parse(readFileSync(ROSTERS, "utf8"));
const priced = rosterPrices(players, past, simIds(season.competition.name), season.settings);
writeFileSync(SEASON, seasonJson(withFirstPrices(season, priced, split)));
console.log(`${SEASON}: ${priced.picks.length} first prices for split ${split}, on ${past.map((games) => `${games.length} games`).join(" and ")}.`);
console.log(`Price by hand (written at the floor): ${priced.rookies.join(", ") || "nobody"}.`);
