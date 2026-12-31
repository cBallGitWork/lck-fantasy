// Fetches the birthday of each player in a competition's rosters file from Leaguepedia's Players table
// (spec/13, Birthday week: birthdays come with the player data) and writes the birthdays file.
// Matched on the team and the handle, capitals aside, as two people can share a handle. The file keeps
// anyone it already holds, such as a coach: the rosters file has players alone. A player Leaguepedia has
// no birthday for is named and left out: he just gets no cake.
//   node scripts/fetch-birthdays.mjs data/lck/teams.json data/lck/rosters-2027.json data/lck/birthdays.json
import { readFileSync, writeFileSync } from "node:fs";
import { namedPlayer, rosterField } from "./leaguepedia.mjs";

const [teamsPath, rostersPath, outPath] = process.argv.slice(2);
if (!teamsPath || !rostersPath || !outPath) throw new Error("Usage: node scripts/fetch-birthdays.mjs <teams.json> <rosters.json> <birthdays.json>");
const read = (path) => JSON.parse(readFileSync(path, "utf8"));

const file = read(outPath);
const birthdays = new Map(Object.entries(file.birthdays));
const missing = [];
for (const { player, value } of await rosterField(read(teamsPath).teams, read(rostersPath).players, "Birthdate")) {
  const held = [...birthdays.keys()].find((handle) => handle.toLowerCase() === player.handle.toLowerCase());
  const birthdate = value || birthdays.get(held);
  if (!birthdate) {
    missing.push(namedPlayer(player));
    continue;
  }
  // The rosters file's spelling is the one the pages ask by.
  if (held !== undefined && held !== player.handle) birthdays.delete(held);
  birthdays.set(player.handle, birthdate);
}
console.log(`No birthday on Leaguepedia: ${missing.join(", ") || "none"}`);
writeFileSync(outPath, `${JSON.stringify({ ...file, birthdays: Object.fromEntries(birthdays) }, null, 2)}\n`);
