// Fetches each rostered player's and coach's birthday from Leaguepedia's Players table (spec/13,
// Birthday week: birthdays come with the player data) and prints the competition's birthdays file.
// Matched on the hangul name, then the handle, as one hangul name can belong to two people.
// Politely: one request for every roster, a generic User-Agent; a refusal (rate limit) is waited out
// a minute at a time, and any other error stops it. A player Leaguepedia has no birthday for is left
// out: he just gets no cake.
//   node scripts/fetch-birthdays.mjs src/fixtures/rosters.ts > data/lck/birthdays.json
import { readFileSync } from "node:fs";

const API = "https://lol.fandom.com/api.php";
const RETRY_MS = 60_000;
const TRIES = 5;
const HEADERS = { "User-Agent": "flol-data-snapshot/1.0 (one-off snapshot)" };

const [rosterFile] = process.argv.slice(2);
if (!rosterFile) throw new Error("Usage: node scripts/fetch-birthdays.mjs <rosters.ts>");
// Each `["Faker", "이상혁"]` pair in the roster file, by team line.
const teams = readFileSync(rosterFile, "utf8")
  .split("\n")
  .filter((line) => /^\s+[A-Z0-9]+: \[\[/.test(line))
  .map((line) => [...line.matchAll(/\["([^"]+)", "([^"]+)"\]/g)].map(([, handle, hangul]) => ({ handle, hangul })));

const quote = (s) => `"${s.replaceAll('"', '\\"')}"`;
const everyone = teams.flat();
const params = new URLSearchParams({
  action: "cargoquery",
  format: "json",
  tables: "Players",
  fields: "Players.ID=id,Players.NativeName=hangul,Players.Birthdate=birthdate",
  where: `Players.NativeName IN (${everyone.map((p) => quote(p.hangul)).join(",")})`,
  limit: "500",
});
const rows = await query(params);
const birthdays = {};
const missing = [];
for (const { handle, hangul } of everyone) {
  // A disambiguated page is `Peter (Jeong Yun-su)`: the handle before the bracket.
  const match = rows.find((r) => r.hangul === hangul && r.id.replace(/ \(.*\)$/, "").toLowerCase() === handle.toLowerCase());
  if (match?.birthdate) birthdays[handle] = match.birthdate;
  else missing.push(handle);
}

async function query(params) {
  for (let i = 0; i < TRIES; i++) {
    const response = await fetch(`${API}?${params}`, { headers: HEADERS });
    if (!response.ok) throw new Error(`Leaguepedia: ${response.status}`);
    const json = await response.json();
    if (json.error?.code === "ratelimited") {
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
      continue;
    }
    if (json.error) throw new Error(`Leaguepedia: ${json.error.code}: ${json.error.info}`);
    return json.cargoquery.map((r) => r.title);
  }
  throw new Error(`Leaguepedia: still rate limited after ${TRIES} tries.`);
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
