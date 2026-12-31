// Fetches each team's head coach from Leaguepedia and writes him into its competition's teams.json as
// `coaches[<year>]`, the name and face of the team's coach pick (spec/01). Leaguepedia's RosterChanges
// table marks a head coach (its Players table calls every coach Coach): he is the one whose last Head
// Coach change at the team is a join and whom its team page still lists. A team with none, or more than
// one, is named and left as it was, and so is every other year's name. Each coach's legal name is printed.
//   node scripts/fetch-coaches.mjs data/lck/teams.json 2027
//   node scripts/fetch-coaches.mjs data/lec/teams.json 2027
import { readFileSync, writeFileSync } from "node:fs";
import { cargoQuery, handleOf, quote } from "./leaguepedia.mjs";

const HEAD_COACH = "Head Coach";

const [teamsPath, year] = process.argv.slice(2);
if (!teamsPath || !/^\d{4}$/.test(year ?? "")) throw new Error("Usage: node scripts/fetch-coaches.mjs <teams.json> <year>");

const text = readFileSync(teamsPath, "utf8");
const { teams } = JSON.parse(text);

/** A team's current head coach on Leaguepedia, with his legal name; null where it isn't one clear man. */
async function headCoachOf(team) {
  const changes = await cargoQuery({
    tables: "RosterChanges",
    fields: "RosterChanges.Player=player,RosterChanges.Direction=direction,RosterChanges.Date_Sort=date",
    where: `RosterChanges.Team = ${quote(team)} AND RosterChanges.Roles HOLDS ${quote(HEAD_COACH)}`,
    order_by: "RosterChanges.Date_Sort",
    limit: "500",
  });
  // Each man's last date as head coach, and whether he joined on it (a re-signing is a leave and a join on one day).
  const last = new Map();
  for (const { player, direction, date } of changes) {
    const was = last.get(player);
    const joined = direction === "Join" || (was?.date === date && was.joined);
    last.set(player, { date, joined });
  }
  const joined = [...last].filter(([, { joined }]) => joined).map(([player]) => player);
  if (joined.length === 0) return null;
  const listed = await cargoQuery({
    tables: "Players",
    fields: "Players.ID=id,Players.Name=legalName",
    where: `Players.Team = ${quote(team)} AND Players.OverviewPage IN (${joined.map(quote).join(",")})`,
    limit: "50",
  });
  return listed.length === 1 ? { handle: handleOf(listed[0].id), legalName: listed[0].legalName.replaceAll("&nbsp;", " ") } : null;
}

/** A team's line as teams.json writes it: one object, `"key": value`, spaced. */
const line = (value) =>
  Array.isArray(value)
    ? `[${value.map(line).join(", ")}]`
    : value !== null && typeof value === "object"
      ? `{ ${Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${line(v)}`).join(", ")} }`
      : JSON.stringify(value);

/** The team with `name` as its coach in `year`, its coaches just after its Leaguepedia team as the LCK's are. */
function withCoach(team, name) {
  const coaches = { ...team.coaches, [year]: name };
  if (team.coaches) return { ...team, coaches };
  return Object.fromEntries(Object.entries(team).flatMap((entry) => (entry[0] === "leaguepedia" ? [entry, ["coaches", coaches]] : [entry])));
}

const notAsWritten = teams.filter((team) => !text.includes(line(team))).map((team) => team.code);
if (notAsWritten.length > 0) throw new Error(`${teamsPath}'s lines for ${notAsWritten.join(", ")} aren't as this script writes them.`);

let out = text;
const unclear = [];
for (const team of teams) {
  const coach = await headCoachOf(team.leaguepedia.team);
  if (coach === null) {
    unclear.push(team.code);
    continue;
  }
  out = out.replace(line(team), line(withCoach(team, coach.handle)));
  console.log(`${team.code}: ${coach.handle} (${coach.legalName}), https://lol.fandom.com/wiki/${encodeURIComponent(team.leaguepedia.team.replaceAll(" ", "_"))}`);
}
writeFileSync(teamsPath, out);
if (unclear.length > 0) console.error(`No one clear head coach on Leaguepedia, so left as they were: ${unclear.join(", ")}.`);
