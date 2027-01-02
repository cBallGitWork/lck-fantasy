// The server's reads as the Series page's shapes (spec/12, Series page): one series of a gameweek with both
// teams' games, and your points from it. Pure, so it is tested without a deployment.
import { seriesAverage, seriesYou } from "../../../convex/gameweeks/seriesLine";
import type { SeriesPlace } from "../../../convex/gameweeks/seriesPage";
import { allPicks, coachKey, pickKey, type Pick, type PlayerRole } from "../../../convex/squads/squad";
import { teamName } from "../../fixtures/competition";
import { bestOfWords, momentIn, score } from "../../parts";
import { RIFT_SLOT_OF, ROLE_KEYS } from "../../rift";
import { clockOf, wordsOf } from "../../server/games";
import type { ShownGame, ShownPick, ShownSeries, ShownWeek, ToCome } from "../../server/liveWeek";
import { scoringLineup, type MyWeek } from "../../server/myPoints";
import { idOfKey, pageId, splitName, type OnSale } from "../../server/week";
import { ownershipIn, wholePct, type WeekFigures } from "../../server/weekFigures";
import type { CoachLine, Game, GameCell, Person, PlayerLine, SeriesView, SeriesWhen, Side, TeamSheet } from "./types";

type End = 0 | 1;
/** What the page is drawn from: the series' place, everyone on sale, and your week, null with no team in it. */
export interface SeriesReads {
  place: SeriesPlace;
  onSale: OnSale;
  mine: MyWeek | null;
  /** The nine you hold now, by `pickKey`: yours in a series to come, whose week has no team fixed yet. */
  held: ReadonlySet<string>;
  week: ShownWeek;
  /** The week's figures, null before its deadline's are in. */
  figures: WeekFigures | null;
  zone: string;
  /** Whether his card finds him: not an unpriced signing until his first series is final (#1280). */
  hasCard: (pick: Pick) => boolean;
}

const roleKey = (role: PlayerRole) => RIFT_SLOT_OF[role];
/** Anyone in the series as the page shows him. */
type PersonOf = (pick: Pick & { name?: string }) => Person;

/** Marks your own, by the team you had that week, or before its deadline the one you hold now; with everyone's effective ownership and, with a team, your stake in him: what he counts for you, 0 when he doesn't. */
function describer({ mine, held: heldNow, week, figures, hasCard }: SeriesReads, coming: boolean): PersonOf {
  const held = mine ? new Set(allPicks(mine.squad).map(pickKey)) : coming ? heldNow : new Set<string>();
  const ownedOf = ownershipIn(figures);
  const scoring = mine && scoringLineup(mine, week);
  const stakes = scoring && new Map(scoring.lineup.map(({ pick }) => [pickKey(pick), scoring.multipliers.get(pickKey(pick)) ?? 1]));
  return (pick) => {
    const key = pickKey(pick);
    return {
      id: pageId(pick),
      name: pick.name ?? pick.id,
      ...(!hasCard(pick) && { noCard: true }),
      ...(held.has(key) && { mine: true }),
      ...(ownedOf && { eoPct: wholePct(ownedOf(key)) }),
      ...(stakes && { stake: stakes.get(key) ?? 0 }),
    };
  };
}

const whenOf = ({ gameweek, split }: SeriesPlace, at: number, format: number | undefined, zone: string): SeriesWhen => {
  return { format: format === undefined ? undefined : bestOfWords(format), competition: splitName(split), week: gameweek, day: momentIn(at, zone, { time: false }), local: momentIn(at, zone, { day: false }) };
};

const sideOf = ({ teams, records }: SeriesPlace, code: string): Side => ({ code, name: teamName(code), record: score(records[teams.indexOf(code) as End]) });

/** The page's view of the series: before it, under way, or over. */
export function viewOf(series: ShownSeries | ToCome, reads: SeriesReads): SeriesView {
  const coming = !("score" in series);
  const personOf = describer(reads, coming);
  if (coming) return { state: "next", series: comingOf(series, reads, personOf) };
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
      home: sheetOf(home, series, numbers, reads, personOf),
      away: sheetOf(away, series, numbers, reads, personOf),
      line: { you: youOf(series, reads), average: averageOf(series, reads) },
    },
  };
}

const pointsIn = ({ picks }: ShownSeries) => new Map(picks.map(({ key, points }) => [key, points]));

/** The average manager's points from the series, moving with each reading as yours do; null before the week's figures are in. */
const averageOf = (series: ShownSeries, { figures }: SeriesReads) => figures && seriesAverage(pointsIn(series), figures);

/** Your points from the series, by the Series line's own rule. */
function youOf(series: ShownSeries, { mine, week }: SeriesReads): number | null {
  if (mine === null) return null;
  const played = new Set(week.series.flatMap((one) => one.picks.map(({ key }) => key)));
  return seriesYou({ squad: mine.squad, benchBoost: mine.buff?.effect === "benchBoost", played }, pointsIn(series), week.final);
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
function sheetOf(code: string, { picks }: ShownSeries, numbers: readonly number[], reads: SeriesReads, personOf: PersonOf): TeamSheet {
  const listed = new Map(reads.onSale.map((pick) => [pickKey(pick), pick]));
  const ours = picks.filter(({ team }) => team === code);
  const lines = ours.flatMap((pick) => {
    const first = pick.games[0]?.player;
    if (first === undefined) return [];
    const on = listed.get(pick.key);
    const role = on !== undefined && on.role !== "coach" ? on.role : first.role;
    return [{ started: pick.games[0]!.game, line: playerLine(on ?? { id: idOfKey(pick.key), teamId: code, role }, role, pick, numbers, personOf) }];
  });
  // Whoever played the role's first game started; anyone after him in it came on for him.
  const players = ROLE_KEYS.flatMap((role) =>
    lines.filter(({ line }) => line.role === role).sort((a, b) => a.started - b.started).map(({ line }, i) => (i === 0 ? line : { ...line, sub: true })),
  );
  return { ...sideOf(reads.place, code), players, coach: coachLine(code, ours.find(({ key }) => key === coachKey(code)), listed, numbers, personOf) };
}

const cellOf = (game: ShownGame) => ({ lines: wordsOf(game), points: game.points, counts: game.counted });

function playerLine(pick: Pick & { name?: string }, role: PlayerRole, { games, points }: ShownPick, numbers: readonly number[], personOf: PersonOf): PlayerLine {
  const cell = (game: ShownGame | undefined): GameCell | null => {
    if (!game?.player) return null;
    const { champion, kda, role: inGame } = game.player;
    return { ...cellOf(game), champion, kda, ...(inGame !== role && { played: roleKey(inGame) }) };
  };
  return { ...personOf(pick), role: roleKey(role), games: numbers.map((number) => cell(games.find(({ game }) => game === number))), total: points };
}

function coachLine(code: string, played: ShownPick | undefined, listed: ReadonlyMap<string, OnSale[number]>, numbers: readonly number[], personOf: PersonOf): CoachLine {
  const games = numbers.map((number) => played?.games.find(({ game }) => game === number));
  return {
    ...personOf(listed.get(coachKey(code)) ?? { id: code, teamId: code, role: "coach" }),
    games: games.map((game) => (game ? cellOf(game) : { lines: [], points: 0, counts: false })),
    total: played?.points ?? 0,
    result: played?.coachResult,
  };
}

/** Before it starts: both rosters as they are on sale. */
function comingOf({ id, startsAt, teams, bestOf: format }: ToCome, reads: SeriesReads, personOf: PersonOf) {
  const roster = (code: string) => {
    const ours = reads.onSale.filter(({ teamId }) => teamId === code);
    const players = ROLE_KEYS.flatMap((role) => ours.filter((pick) => pick.role !== "coach" && roleKey(pick.role) === role).map((pick) => ({ ...personOf(pick), role })));
    return { ...sideOf(reads.place, code), players, coach: personOf(ours.find(({ role }) => role === "coach") ?? { id: code, teamId: code, role: "coach" }) };
  };
  return { id, when: whenOf(reads.place, startsAt, format, reads.zone), home: roster(teams[0]), away: roster(teams[1]) };
}
