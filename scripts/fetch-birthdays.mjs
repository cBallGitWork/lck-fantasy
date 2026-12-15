// Fetches each rostered player's and coach's birthday from Leaguepedia's Players table (spec/13,
// Birthday week: birthdays come with the player data) and prints the competition's birthdays file.
// Matched on the hangul name, then the handle, as one hangul name can belong to two people.
// Politely: one request for every roster, a generic User-Agent; a refusal (rate limit) is waited out
// a minute at a time, and any other error stops it. A player Leaguepedia has no birthday for is left
// out: he just gets no cake.
//   node scripts/fetch-birthdays.mjs src/fixtures/rosters.ts > data/lck/birthdays.json
import { readFileSync } from "node:fs";
import { cargoQuery, handleOf, quote } from "./leaguepedia.mjs";

const [rosterFile] = process.argv.slice(2);
if (!rosterFile) throw new Error("Usage: node scripts/fetch-birthdays.mjs <rosters.ts>");
// Each `["Faker", "이상혁"]` pair in the roster file, by team line.
const teams = readFileSync(rosterFile, "utf8")
  .split("\n")
  .filter((line) => /^\s+[A-Z0-9]+: \[\[/.test(line))
  .map((line) => [...line.matchAll(/\["([^"]+)", "([^"]+)"\]/g)].map(([, handle, hangul]) => ({ handle, hangul })));

const everyone = teams.flat();
const rows = await cargoQuery({
  tables: "Players",
  fields: "Players.ID=id,Players.NativeName=hangul,Players.Birthdate=birthdate",
  where: `Players.NativeName IN (${everyone.map((p) => quote(p.hangul)).join(",")})`,
  limit: "500",
});
const birthdays = {};
const missing = [];
for (const { handle, hangul } of everyone) {
  const match = rows.find((r) => r.hangul === hangul && handleOf(r.id).toLowerCase() === handle.toLowerCase());
  if (match?.birthdate) birthdays[handle] = match.birthdate;
  else missing.push(handle);
}
console.error(`No birthday on Leaguepedia: ${missing.join(", ") || "none"}`);
console.log(
  JSON.stringify(
    {
      note: "Each rostered player's and coach's birthday, by handle, from Leaguepedia's Players table (https://lol.fandom.com, CC BY-SA 3.0), by scripts/fetch-birthdays.mjs. A player with none here gets no cake (spec/13, Birthday week).",
      birthdays,
    },
    null,
    2,
  ),
);
