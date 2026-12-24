// Fetches each team's roster from Leaguepedia's Players table, the current team its team page shows,
// and writes the competition's rosters file for first prices (spec/02, First prices; Craig, 10 Dec
// 2026): each team's first team and, where teams.json names one, its academy (the LCK's LCK CL team,
// priced at the academy price), with each player's nationality (spec/16, Flags). Craig checks the
// file before `npm run prices:first`. A rerun keeps each price set by hand (`won`) for a player still rostered.
//   node scripts/fetch-rosters.mjs data/lck/teams.json data/lck/rosters-2027.json
//   node scripts/fetch-rosters.mjs data/lec/teams.json data/lec/rosters-2027.json
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { cargoQuery, handleOf, quote } from "./leaguepedia.mjs";

/** Leaguepedia's lane roles, as a pick names them; any other role (coach, streamer) is no player pick. */
const ROLES = { Top: "top", Jungle: "jungle", Mid: "mid", Bot: "bot", Support: "support" };

/** Leaguepedia's country names that aren't Flol's: a flag's file is found by the country's name (data/flags/). */
const COUNTRY = { Turkey: "Türkiye", "Czech Republic": "Czechia" };

const [teamsPath, outPath] = process.argv.slice(2);
if (!teamsPath || !outPath) throw new Error("Usage: node scripts/fetch-rosters.mjs <teams.json> <rosters.json>");

const teams = JSON.parse(readFileSync(teamsPath, "utf8")).teams;
const kept = existsSync(outPath) ? JSON.parse(readFileSync(outPath, "utf8")).players : [];
const byHand = new Map(kept.flatMap((p) => (p.won === undefined ? [] : [[p.handle.toLowerCase(), p.won]])));

const sides = teams.flatMap(({ code, leaguepedia }) => [
  { code, name: leaguepedia.team, academy: false },
  ...(leaguepedia.academy ? [{ code, name: leaguepedia.academy, academy: true }] : []),
]);
const rows = await cargoQuery({
  tables: "Players",
  fields: "Players.ID=id,Players.Team=team,Players.Role=role,Players.NationalityPrimary=nationality",
  where: `Players.Team IN (${sides.map((s) => quote(s.name)).join(",")}) AND Players.Role IN (${Object.keys(ROLES).map(quote).join(",")})`,
  limit: "500",
});

const roleOrder = Object.values(ROLES);
const players = sides.flatMap(({ code, name, academy }) =>
  rows
    .filter((r) => r.team === name)
    .map((r) => {
      const handle = handleOf(r.id);
      const won = byHand.get(handle.toLowerCase());
      const nationality = COUNTRY[r.nationality] ?? (r.nationality || undefined);
      return { team: code, role: ROLES[r.role], handle, ...(nationality ? { nationality } : {}), ...(academy ? { academy } : {}), ...(won === undefined ? {} : { won }) };
    })
    .sort((a, b) => roleOrder.indexOf(a.role) - roleOrder.indexOf(b.role) || a.handle.localeCompare(b.handle)),
);
for (const { code } of teams) {
  const lanes = new Set(players.filter((p) => p.team === code && !p.academy).map((p) => p.role));
  const short = roleOrder.filter((role) => !lanes.has(role));
  if (short.length > 0) console.error(`${code} has no first-team ${short.join(", ")} on Leaguepedia: add him by hand.`);
}

const note =
  "Each team's 2027 roster, from Leaguepedia's Players table (https://lol.fandom.com, CC BY-SA 3.0) by scripts/fetch-rosters.mjs: its first team, then its academy where teams.json names one (academy: true, priced at the academy price), each with his nationality. Craig checks it, then `npm run prices:first` writes the formula's first prices into the season file. won is a price Craig sets by hand: it stands, and a rerun keeps it.";
// One player a line, so Craig reads and edits it as a list.
const lines = players.map((p) => `    ${JSON.stringify(p).replaceAll('":', '": ').replaceAll(',"', ', "')}`);
const fetched = new Date().toISOString().slice(0, 10);
writeFileSync(outPath, `{\n  "note": ${JSON.stringify(note)},\n  "fetched": "${fetched}",\n  "players": [\n${lines.join(",\n")}\n  ]\n}\n`);
console.log(`${players.length} players, ${players.filter((p) => p.academy).length} of them academy.`);
