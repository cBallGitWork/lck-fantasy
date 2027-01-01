// Fetches the legal name of each player in a competition's rosters file, and of each team's head coach in the rosters'
// year (teams.json's `coaches`), from Leaguepedia's Players table, its romanised one (spec/12, Header: `Lee
// Sang-hyeok`), and writes the legal names file. Leaguepedia writes a Korean name family name first; a European one it
// writes given name first, so the LEC has no file yet. Each run writes the rosters' players and the coaches afresh;
// anyone Leaguepedia has no name for is named and left out: his card shows none.
//   node scripts/fetch-legal-names.mjs data/lck/teams.json data/lck/rosters-2027.json data/lck/legal-names.json
import { readFileSync, writeFileSync } from "node:fs";
import { namedPlayer, rosterField } from "./leaguepedia.mjs";

const [teamsPath, rostersPath, outPath] = process.argv.slice(2);
if (!teamsPath || !rostersPath || !outPath) throw new Error("Usage: node scripts/fetch-legal-names.mjs <teams.json> <rosters.json> <legal-names.json>");
const year = /rosters-(\d{4})\.json$/.exec(rostersPath)?.[1];
if (year === undefined) throw new Error(`${rostersPath} isn't named rosters-<year>.json, so its coaches' year is unknown.`);
const read = (path) => JSON.parse(readFileSync(path, "utf8"));

const { teams } = read(teamsPath);
const players = read(rostersPath).players;
// Each team's head coach that year, read as rosterField reads a first-team player.
const coaches = teams.flatMap(({ code, coaches: byYear }) => (byYear?.[year] ? [{ team: code, handle: byYear[year] }] : []));
const found = await rosterField(teams, [...players, ...coaches], "Name");
const missing = found.filter(({ value }) => value === undefined).map(({ player }) => namedPlayer(player));
/** The found names of those in `from` to `to`, by handle; anyone with none left out. */
const namesOf = (from, to) => Object.fromEntries(found.slice(from, to).flatMap(({ player, value }) => (value === undefined ? [] : [[player.handle, value]])));
const note = `Each rostered player's legal name (names), and each team's ${year} head coach's (coaches), romanised, family name first, by handle, from Leaguepedia's Players table (https://lol.fandom.com, CC BY-SA 3.0), by scripts/fetch-legal-names.mjs. Anyone with none here shows none (spec/12, Header).`;
console.log(`No name on Leaguepedia: ${missing.join(", ") || "none"}`);
const out = { note, fetched: new Date().toISOString().slice(0, 10), names: namesOf(0, players.length), coaches: namesOf(players.length) };
writeFileSync(outPath, `${JSON.stringify(out, null, 2)}\n`);
