// Fetches every series' scheduled start of a league's season from Leaguepedia's MatchSchedule table,
// for the sim's deadlines: 15 minutes before each week's first scheduled series (spec/15, The clock;
// Craig, 27 Dec 2026, #698). A season's pages are its stages (`LCK/2026 Season/Rounds 1-2`); a page
// under a stage (a showmatch) is left out, as no game of it is scored.
//   node scripts/fetch-schedule.mjs "LCK/2026 Season" data/lck/2026/schedule-2026.json
import { writeFileSync } from "node:fs";
import { cargoQuery, quote } from "./leaguepedia.mjs";

/** More than a season holds: a full page is refused, so no series is lost to the limit. */
const LIMIT = 1000;

const [season, outPath] = process.argv.slice(2);
if (!season || !outPath) throw new Error('Usage: node scripts/fetch-schedule.mjs "<Leaguepedia season page>" <schedule.json>');

const rows = await cargoQuery({
  tables: "MatchSchedule",
  fields: "MatchSchedule.MatchId=id,MatchSchedule.DateTime_UTC=start,MatchSchedule.Team1=team1,MatchSchedule.Team2=team2",
  where: `MatchSchedule.OverviewPage LIKE ${quote(`${season}/%`)} AND MatchSchedule.OverviewPage NOT LIKE ${quote(`${season}/%/%`)}`,
  order_by: "MatchSchedule.DateTime_UTC,MatchSchedule.MatchId",
  limit: String(LIMIT),
});
if (rows.length === LIMIT) throw new Error(`Leaguepedia gave ${LIMIT} series, the limit: raise it.`);
const series = rows.map((r) => {
  if (!r.start) throw new Error(`${r.id} has no scheduled start.`);
  return { id: r.id, start: `${r.start.replace(" ", "T")}Z`, teams: [r.team1, r.team2] };
});

const note = `Every series of ${season} with its scheduled start (UTC), from Leaguepedia's MatchSchedule table (https://lol.fandom.com, CC BY-SA 3.0) by scripts/fetch-schedule.mjs. convex/world/simSeason.ts sets each sim week's deadline from its first scheduled series.`;
const lines = series.map((s) => `    ${JSON.stringify(s).replaceAll('":', '": ').replaceAll(',"', ', "')}`);
const fetched = new Date().toISOString().slice(0, 10);
writeFileSync(outPath, `{\n  "note": ${JSON.stringify(note)},\n  "fetched": "${fetched}",\n  "series": [\n${lines.join(",\n")}\n  ]\n}\n`);
console.log(`${series.length} series.`);
