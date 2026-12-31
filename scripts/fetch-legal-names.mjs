// Fetches the legal name of each player in a competition's rosters file from Leaguepedia's Players table, its
// romanised one (spec/12, Header: `Lee Sang-hyeok`), and writes the legal names file. Leaguepedia writes a Korean
// name family name first; a European one it writes given name first, so the LEC has no file yet. Each run writes
// the rosters' players afresh; a player Leaguepedia has no name for is named and left out: his card shows none.
//   node scripts/fetch-legal-names.mjs data/lck/teams.json data/lck/rosters-2027.json data/lck/legal-names.json
import { readFileSync, writeFileSync } from "node:fs";
import { namedPlayer, rosterField } from "./leaguepedia.mjs";

const [teamsPath, rostersPath, outPath] = process.argv.slice(2);
if (!teamsPath || !rostersPath || !outPath) throw new Error("Usage: node scripts/fetch-legal-names.mjs <teams.json> <rosters.json> <legal-names.json>");
const read = (path) => JSON.parse(readFileSync(path, "utf8"));

const found = await rosterField(read(teamsPath).teams, read(rostersPath).players, "Name");
const missing = found.filter(({ value }) => value === undefined).map(({ player }) => namedPlayer(player));
const names = Object.fromEntries(found.flatMap(({ player, value }) => (value === undefined ? [] : [[player.handle, value]])));
const note =
  "Each rostered player's legal name, romanised, family name first, by handle, from Leaguepedia's Players table (https://lol.fandom.com, CC BY-SA 3.0), by scripts/fetch-legal-names.mjs. A player with none here shows none (spec/12, Header).";
console.log(`No name on Leaguepedia: ${missing.join(", ") || "none"}`);
writeFileSync(outPath, `${JSON.stringify({ note, fetched: new Date().toISOString().slice(0, 10), names }, null, 2)}\n`);
