// The server's reads as the Series page's shapes (spec/12, Series page): one series of a gameweek with both
// teams' games, and your points from it. Pure, so it is tested without a deployment.
import { seriesYou } from "../../../convex/gameweeks/seriesLine";
import type { SeriesPlace } from "../../../convex/gameweeks/seriesPage";
import { allPicks, coachKey, pickKey, type Pick, type PlayerRole } from "../../../convex/squads/squad";
import { teamName } from "../../fixtures/competition";
import { bestOf, momentIn, score } from "../../parts";
import { RIFT_SLOT_OF, ROLE_KEYS } from "../../rift";
import { clockOf, wordsOf } from "../../server/games";
import type { ShownGame, ShownPick, ShownSeries, ShownWeek, ToCome } from "../../server/liveWeek";
import type { MyWeek } from "../../server/myPoints";
import { pageId, splitName, type OnSale } from "../../server/week";
import type { CoachLine, Game, GameCell, Person, PlayerLine, SeriesView, SeriesWhen, Side, TeamSheet } from "./types";

type End = 0 | 1;
/** What the page is drawn from: the series' place, everyone on sale, and your week, null with no team in it. */
export interface SeriesReads {
  place: SeriesPlace;
  onSale: OnSale;
  mine: MyWeek | null;
  week: ShownWeek;
  zone: string;
}

/** A key's own id, as a squad's picks and a series' both name him: `Faker` of `player:Faker`. */
const idOf = (key: string) => key.slice(key.indexOf(":") + 1);
const roleKey = (role: PlayerRole) => RIFT_SLOT_OF[role];
const personOf = (pick: Pick & { name?: string }, held: ReadonlySet<string>): Person => ({ id: pageId(pick), name: pick.name ?? pick.id, ...(held.has(pickKey(pick)) && { mine: true }) });

const whenOf = ({ gameweek, split }: SeriesPlace, at: number, format: number | undefined, zone: string): SeriesWhen => {
  const [day, ...date] = momentIn(at, zone, { date: true, time: false }).split(" ");
  return { format: format === undefined ? undefined : bestOf(format), competition: splitName(split), week: gameweek, day: day!, date: date.join(" "), local: momentIn(at, zone, { day: false }) };
};

const sideOf = ({ teams, records }: SeriesPlace, code: string): Side => ({ code, name: teamName(code), record: score(records[teams.indexOf(code) as End]) });

/** The page's view of the series: before it, under way, or over. */
export function viewOf(series: ShownSeries | ToCome, reads: SeriesReads): SeriesView {
  const held = new Set(reads.mine ? allPicks(reads.mine.squad).map(pickKey) : []);
  if (!("score" in series)) return { state: "next", series: comingOf(series, reads, held) };
  const [home, away] = series.teams;
  const games = gamesOf(series);
  const numbers = games.map(({ number }) => number);
  return {
    state: series.state,
    series: {
      id: series.id,
      when: whenOf(reads.place, series.startedAt, series.bestOf, reads.zone),
      score: series.score,
      games: games.map(({ game }) => game),
      home: sheetOf(home, series, numbers, reads, held),
      away: sheetOf(away, series, numbers, reads, held),
      line: { you: youOf(series, reads), average: null },
    },
  };
}

/** Your points from the series, by the Series line's own rule. */
function youOf({ picks }: ShownSeries, { mine, week }: SeriesReads): number | null {
  if (mine === null) return null;
  const played = new Set(week.series.flatMap((one) => one.picks.map(({ key }) => key)));
  return seriesYou({ squad: mine.squad, benchBoost: mine.buff?.effect === "benchBoost", played }, new Map(picks.map(({ key, points }) => [key, points])), week.final);
}

/** The series' games by number, each once: its two sides say who won it. */
function gamesOf({ picks, teams }: ShownSeries): { number: number; game: Game }[] {
  const seen = new Map<number, { game: ShownGame; team: string }>();
  for (const { games, team } of picks) for (const game of games) seen.set(game.game, { game, team });
  return [...seen].sort(([a], [b]) => a - b).map(([number, { game, team }]) => {
    const length = clockOf(game.lengthSeconds);
    if (game.live) return { number, game: { clock: length } };
    return { number, game: { winner: typeof game.won === "boolean" ? (game.won ? team : teams.find((one) => one !== team)!) : null, length } };
  });
}

/** A team's five and any sub in role order, each game in its column, then its coach. */
function sheetOf(code: string, { picks }: ShownSeries, numbers: readonly number[], reads: SeriesReads, held: ReadonlySet<string>): TeamSheet {
  const listed = new Map(reads.onSale.map((pick) => [pickKey(pick), pick]));
  const ours = picks.filter(({ team }) => team === code);
  const lines = ours.flatMap((pick) => {
    const first = pick.games[0]?.player;
    if (first === undefined) return [];
    const on = listed.get(pick.key);
    const role = on !== undefined && on.role !== "coach" ? on.role : first.role;
    return [{ started: pick.games[0]!.game, line: playerLine(on ?? { id: idOf(pick.key), teamId: code, role }, role, pick, numbers, held) }];
  });
  // Whoever played the role's first game started; anyone after him in it came on for him.
  const players = ROLE_KEYS.flatMap((role) =>
    lines.filter(({ line }) => line.role === role).sort((a, b) => a.started - b.started).map(({ line }, i) => (i === 0 ? line : { ...line, sub: true })),
  );
  return { ...sideOf(reads.place, code), players, coach: coachLine(code, ours.find(({ key }) => key === coachKey(code)), listed, numbers, held) };
}

const cellOf = (game: ShownGame) => ({ lines: wordsOf(game), points: game.points, counts: game.counted });

function playerLine(pick: Pick & { name?: string }, role: PlayerRole, { games, points }: ShownPick, numbers: readonly number[], held: ReadonlySet<string>): PlayerLine {
  const cell = (game: ShownGame | undefined): GameCell | null => {
    if (!game?.player) return null;
    const { champion, kda, role: inGame } = game.player;
    return { ...cellOf(game), champion, kda, ...(inGame !== role && { played: roleKey(inGame) }) };
  };
  return { ...personOf(pick, held), role: roleKey(role), games: numbers.map((number) => cell(games.find(({ game }) => game === number))), total: points };
}

function coachLine(code: string, played: ShownPick | undefined, listed: ReadonlyMap<string, OnSale[number]>, numbers: readonly number[], held: ReadonlySet<string>): CoachLine {
  const games = numbers.map((number) => played?.games.find(({ game }) => game === number));
  return {
    ...personOf(listed.get(coachKey(code)) ?? { id: code, teamId: code, role: "coach" }, held),
    games: games.map((game) => (game ? cellOf(game) : { lines: [], points: 0, counts: false })),
    total: played?.points ?? 0,
    result: played?.coachResult,
  };
}

/** Before it starts: both rosters as they are on sale. */
function comingOf({ id, startsAt, teams, bestOf: format }: ToCome, reads: SeriesReads, held: ReadonlySet<string>) {
  const roster = (code: string) => {
    const ours = reads.onSale.filter(({ teamId }) => teamId === code);
    const players = ROLE_KEYS.flatMap((role) => ours.filter((pick) => pick.role !== "coach" && roleKey(pick.role) === role).map((pick) => ({ ...personOf(pick, held), role })));
    return { ...sideOf(reads.place, code), players, coach: personOf(ours.find(({ role }) => role === "coach") ?? { id: code, teamId: code, role: "coach" }, held) };
  };
  return { id, when: whenOf(reads.place, startsAt, format, reads.zone), home: roster(teams[0]), away: roster(teams[1]) };
}
