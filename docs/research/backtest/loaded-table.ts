// Scoring backtest of the table the game loads (spec/05:21; SC-026): the season file's
// `settings.scoring`, scored with the game's own code on the LCK's 2026 games, solo kills and
// steals joined from Leaguepedia's match data as the loaders join them.
// Run: npx esbuild docs/research/backtest/loaded-table.ts --bundle --platform=node --format=esm \
//        --outfile=<scratch>/loaded-table.mjs && node <scratch>/loaded-table.mjs <season.json> <oe.csv> <leaguepedia.json.gz>
// Prints a Markdown report.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { leaguepediaGameKey, v5Extras } from "../../../convex/feeds/leaguepedia";
import { oeGames, oeSeriesGame, parseOeCsv } from "../../../convex/feeds/oraclesElixir";
import { scoreCoachGame, scorePlayerGame, total, type CoachTable, type PlayerTable } from "../../../convex/scoring/game";
import { coachSeriesPoints, playerSeriesPoints, type SeriesRules } from "../../../convex/scoring/series";
import { playerGameStats, teamGameStats } from "../../../convex/stats/gameStats";
import { groupSeries } from "../../../convex/world/series";

const [seasonFile, oeFile, lpFile] = process.argv.slice(2);
if (!seasonFile || !oeFile || !lpFile) throw new Error("Usage: <season.json> <oe.csv> <leaguepedia.json.gz>");

const scoring = JSON.parse(readFileSync(seasonFile, "utf8")).settings.scoring as { player: PlayerTable; coach: CoachTable; series: SeriesRules };
const pages = JSON.parse(gunzipSync(readFileSync(lpFile)).toString("utf8")) as Record<string, unknown>;
const games = oeGames(parseOeCsv(readFileSync(oeFile, "utf8")), "LCK").map(oeSeriesGame);
const { series, unplaced } = groupSeries(games);

const ROLES = ["top", "jungle", "mid", "bot", "support", "coach"] as const;
type Role = (typeof ROLES)[number];
/** One player's or coach's series: his points, and the length of the series' longest game. */
interface Row {
  id: string;
  name: string;
  team: string;
  role: Role;
  points: number;
  minutes: number;
}
const rows: Row[] = [];
const lineTotals = new Map<string, number>();
let playerGames = 0;

for (const s of series) {
  const minutes = Math.max(...s.games.map((g) => g.lengthSeconds)) / 60;
  const players = new Map<string, { name: string; team: string; role: Role; points: number[] }>();
  const coaches = new Map<string, number[]>();
  for (const game of s.games) {
    const page = pages[leaguepediaGameKey(game.gameId)];
    if (page === undefined) throw new Error(`No Leaguepedia page for ${game.gameId}.`);
    const extras = v5Extras(page);
    for (const p of game.players) {
      const lines = scorePlayerGame(playerGameStats(game, p, extras), scoring.player);
      for (const [line, pts] of Object.entries(lines)) lineTotals.set(line, (lineTotals.get(line) ?? 0) + pts);
      playerGames++;
      const team = game.teams.find((t) => t.teamId === p.teamId)!.teamName;
      const held = players.get(p.playerId) ?? { name: p.playerName, team, role: p.role, points: [] };
      held.points.push(total(lines));
      players.set(p.playerId, held);
    }
    for (const { teamId } of game.teams) coaches.set(teamId, [...(coaches.get(teamId) ?? []), total(scoreCoachGame(teamGameStats(game, teamId), scoring.coach))]);
  }
  for (const [id, p] of players) rows.push({ id, name: p.name, team: p.team, role: p.role, points: playerSeriesPoints(p.points, scoring.series), minutes });
  s.teamIds.forEach((teamId, i) => {
    const won = s.score[i]! > s.score[1 - i]!;
    const team = s.games[0]!.teams.find((t) => t.teamId === teamId)!.teamName;
    rows.push({ id: teamId, name: `${team} (coach)`, team, role: "coach", points: coachSeriesPoints(coaches.get(teamId)!, won, scoring.series), minutes });
  });
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => Math.sqrt(mean(xs.map((x) => (x - mean(xs)) ** 2)));
const pct = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(p * xs.length))]!;
const pearson = (xs: number[], ys: number[]) => {
  const mx = mean(xs);
  const my = mean(ys);
  const num = xs.reduce((a, x, i) => a + (x - mx) * (ys[i]! - my), 0);
  return num / Math.sqrt(xs.reduce((a, x) => a + (x - mx) ** 2, 0) * ys.reduce((a, y) => a + (y - my) ** 2, 0));
};
const f = (x: number) => x.toFixed(2);

const out: string[] = [];
out.push(`LCK 2026 (Cup and Rounds 1-4): ${games.length} games, ${series.length} series, ${unplaced.length} game(s) unplaced; ${playerGames} player-games; every game joined to its Leaguepedia page.`, "");
out.push("## Points per series, by role: mean (sd) [90th pct]", "", "| role | series | mean (sd) [p90] |", "|---|---|---|");
const byRole = new Map<Role, number[]>(ROLES.map((r) => [r, rows.filter((x) => x.role === r).map((x) => x.points)]));
for (const role of ROLES) {
  const xs = byRole.get(role)!;
  out.push(`| ${role} | ${xs.length} | ${f(mean(xs))} (${f(sd(xs))}) [${pct(xs, 0.9)}] |`);
}
const playerMeans = ROLES.filter((r) => r !== "coach").map((r) => mean(byRole.get(r)!));
out.push("", `Role gap (highest player role over lowest, less 1): ${((Math.max(...playerMeans) / Math.min(...playerMeans) - 1) * 100).toFixed(0)}%. Coach against the lowest player role: ${f(mean(byRole.get("coach")!))} v ${f(Math.min(...playerMeans))}.`, "");

out.push("## Each line's share of player points (all games)", "", "| line | points | per game |", "|---|---|---|");
for (const [line, pts] of [...lineTotals].sort((a, b) => b[1] - a[1])) out.push(`| ${line} | ${pts} | ${f(pts / playerGames)} |`);

const players = rows.filter((r) => r.role !== "coach");
out.push("", "## Game length", "", `Pearson r, a player's series points against the series' longest game in minutes: ${f(pearson(players.map((r) => r.points), players.map((r) => r.minutes)))}.`, "");

const season = new Map<string, { name: string; team: string; role: Role; pts: number; n: number }>();
for (const r of players) {
  const s = season.get(r.id) ?? { name: r.name, team: r.team, role: r.role, pts: 0, n: 0 };
  s.pts += r.points;
  s.n++;
  season.set(r.id, s);
}
const ranked = [...season.values()].filter((s) => s.n >= 10).sort((a, b) => b.pts / b.n - a.pts / a.n);
out.push("## Top 20 by points per series (10 series or more)", "", "| # | player | team | role | series | per series |", "|---|---|---|---|---|---|");
ranked.slice(0, 20).forEach((s, i) => out.push(`| ${i + 1} | ${s.name} | ${s.team} | ${s.role} | ${s.n} | ${f(s.pts / s.n)} |`));
const teamsTop10 = new Map<string, number>();
for (const s of ranked.slice(0, 10)) teamsTop10.set(s.team, (teamsTop10.get(s.team) ?? 0) + 1);
const rolesTop20 = new Map<Role, number>();
for (const s of ranked.slice(0, 20)) rolesTop20.set(s.role, (rolesTop20.get(s.role) ?? 0) + 1);
out.push("", `Most from one team in the top 10: ${Math.max(...teamsTop10.values())} (${[...teamsTop10].sort((a, b) => b[1] - a[1])[0]![0]}). Roles in the top 20: ${[...rolesTop20].map(([r, n]) => `${r} ${n}`).join(", ")}.`);

console.log(out.join("\n"));
