// The server's reads as Schedule's shapes (spec/12, LCK hub): the season's stages, their weeks, and the standings
// worked from the results. Pure, so it is tested without a deployment.
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import type { ScheduleSeries, ScheduleStage, SeasonSchedule } from "../../../convex/gameweeks/seasonSchedule";
import { pickKey } from "../../../convex/squads/squad";
import { REGION, REGION_SEASON, STAGE_ROUNDS, type StageRounds } from "../../../shared/region";
import { recordOf } from "../../../shared/record";
import { pageScore } from "../../../shared/sameSeries";
import { academyOf } from "../../fixtures/competition";
import type { Doubt, HomeIdleData } from "../home/types";
import { momentIn, weekOfSeason } from "../../parts";
import { PERSON_ROLES, RIFT_SLOT_OF } from "../../rift";
import { isSame, lengthOf } from "../../server/liveWeek";
import { pageId, splitName } from "../../server/week";
import type { HubRounds, HubSeries, HubStage, HubWeek, LckHubData, RosterMember, StandingsRow, TeamRosters } from "./types";

type Rosters = FunctionReturnType<typeof api.gameweeks.seasonSchedule.teamRosters>;
/** A series with its length where it is known. */
type Row = ScheduleSeries & { bestOf?: number };

/** The results a team's last 5 shows. */
const FORM = 5;

/** Every series once, in order of start: a stored one, with its length from the league page where it is listed there,
 *  though on a later day (#1171), on that day until it is over (#1262), and those the page alone has, one that is
 *  over with the page's score. A moved one keeps its id and its week. */
export function rowsOf({ series, listed }: Pick<SeasonSchedule, "series" | "listed">): Row[] {
  const at = ({ teams, startsAt }: ScheduleSeries | (typeof listed)[number]) => ({ teams, startedAt: startsAt });
  const lists = (one: ScheduleSeries, listing: (typeof listed)[number]) => (one.listedAs === undefined ? isSame(at(one), at(listing)) : one.listedAs === listing.id);
  const stored = series.map((one): Row => {
    const listing = listed.find((other) => lists(one, other));
    const moved = one.score === null && listing !== undefined && listing.startsAt > one.startsAt;
    return { ...one, ...(moved && { startsAt: listing.startsAt }), bestOf: lengthOf(listing?.bestOf, one.score) };
  });
  const pageOnly = listed.filter((one) => !series.some((other) => lists(other, one))).map(({ wins, over, ...one }): Row => ({ ...one, score: pageScore({ wins, over, bestOf: one.bestOf }) }));
  return [...stored, ...pageOnly].sort((a, b) => a.startsAt - b.startsAt);
}

/** An instant's day, in `zone`: `Wed 20 Jan`. */
const dayIn = (instant: number, zone: string) => momentIn(instant, zone, { time: false });

/** A day's date alone, as a week's span has it: `20 Jan`. */
const dateOf = (day: string) => day.slice(day.indexOf(" ") + 1);

const shown = ({ id, startsAt, teams: [home, away], score }: Row, zone: string): HubSeries => ({
  id,
  day: dayIn(startsAt, zone),
  local: momentIn(startsAt, zone, { day: false }),
  home,
  away,
  ...(score && { score }),
});

/** A week's days: `20–24 Jan`, `30 Dec–3 Jan`, or its one day, `9 Jun`. */
export function datesOf(first: string, last: string): string {
  if (first === last) return first;
  const [day, month] = first.split(" ");
  return `${last.endsWith(` ${month}`) ? day : first}–${last}`;
}

/** A week, with those of its series one tab shows; its length only where all of its known ones agree. */
function weekOf(gameweek: number, all: readonly Row[], zone: string, on: (row: Row) => boolean): HubWeek {
  const days = all.map((row) => dateOf(dayIn(row.startsAt, zone)));
  const lengths = new Set(all.flatMap(({ bestOf }) => bestOf ?? []));
  return {
    week: gameweek,
    label: weekOfSeason(gameweek),
    dates: datesOf(days[0]!, days.at(-1)!),
    series: all.filter(on).map((row) => shown(row, zone)),
    ...(lengths.size === 1 && { bestOf: [...lengths][0] }),
  };
}

/** A stage's table: most series won, then fewest lost, then games won less lost, as the LCK ranks its own. */
export function standingsOf(rows: readonly Row[]): StandingsRow[] {
  const teams = [...new Set(rows.flatMap((row) => row.teams))].sort();
  const table = teams.map((team): StandingsRow => {
    const played = rows.flatMap(({ teams: pair, score }) => {
      const side = pair.indexOf(team);
      return side === -1 || !score ? [] : [{ won: score[side]!, lost: score[1 - side]! }];
    });
    const total = (key: "won" | "lost") => played.reduce((sum, one) => sum + one[key], 0);
    const results = played.map(({ won, lost }) => (won > lost ? "W" : "L"));
    const won = results.filter((one) => one === "W").length;
    return { team, won, lost: results.length - won, setsWon: total("won"), setsLost: total("lost"), last5: results.slice(-FORM) };
  });
  const diff = ({ setsWon, setsLost }: StandingsRow) => setsWon - setsLost;
  return table.sort((a, b) => b.won - a.won || a.lost - b.lost || diff(b) - diff(a));
}

/** Each team's record over `rows`, those over counted as the Series page counts them; a team yet to play is 0–0. */
function recordsOf(rows: readonly Row[]): HubStage["records"] {
  const played = rows.flatMap(({ teams, score }) => (score ? [{ teams, score }] : []));
  return Object.fromEntries([...new Set(rows.flatMap((row) => row.teams))].map((team) => [team, recordOf(played, team)]));
}

/** A date with no time, `2027-03-14`, is that day to every reader, so it is read and shown in UTC. */
const UTC = "UTC";
const dayOf = (date: string) => dayIn(Date.parse(date), UTC);

/** A stage's matches by round, each with its day and time in `zone` where they are out. */
const roundsOf = ({ bestOf, matches }: StageRounds, zone: string): HubRounds => ({
  bestOf,
  matches: matches.map(({ round, start, day }) => {
    if (start !== undefined) return { round, day: dayIn(Date.parse(start), zone), local: momentIn(Date.parse(start), zone, { day: false }) };
    return { round, ...(day !== undefined && { day: dayOf(day) }) };
  }),
});

/** A stage to come that the server has no gameweeks for yet, from its rounds' own first day. */
const stageToCome = (rounds: StageRounds, from: string, zone: string): HubStage => ({
  name: rounds.name,
  fixtures: [],
  results: [],
  thisWeek: 0,
  openResults: 0,
  starts: dayOf(from),
  rounds: roundsOf(rounds, zone),
  groups: [],
  records: {},
});

/** A stage: its standings over its own series, its records over its whole split's, `splitRows` (Craig, 30 Dec 2026). */
function stageOf({ name, startsAt, gameweeks }: ScheduleStage, all: readonly Row[], splitRows: readonly Row[], now: number, zone: string, rounds?: StageRounds): HubStage {
  const rows = all.filter((row) => gameweeks.includes(row.gameweek));
  const weeks = gameweeks.map((gameweek) => ({ gameweek, rows: rows.filter((row) => row.gameweek === gameweek) }));
  const isOver = (row: Row) => row.score !== null;
  const weeksWith = (on: (row: Row) => boolean) => weeks.filter((week) => week.rows.some(on)).map((week) => weekOf(week.gameweek, week.rows, zone, on));
  const results = weeksWith(isOver);
  return {
    name,
    fixtures: weeksWith((row) => !isOver(row)),
    results,
    thisWeek: 0,
    openResults: Math.max(0, results.length - 1),
    ...(startsAt > now && { starts: dayIn(startsAt, zone), ...(rounds && { rounds: roundsOf(rounds, zone) }) }),
    groups: rows.length === 0 ? [] : [{ name, rows: standingsOf(rows) }],
    records: recordsOf(splitRows),
  };
}

/** Some of a team's picks in role order, the dearest first in a role, the coach last; `held` are your nine, marked. */
const membersOf = (picks: Rosters[number]["picks"], held: ReadonlySet<string>) =>
  picks
    .map((pick): RosterMember & { priceWon: number } => ({ id: pageId(pick), name: pick.name, role: RIFT_SLOT_OF[pick.role], priceWon: pick.won, ...(held.has(pickKey(pick)) && { mine: true }) }))
    .sort((a, b) => PERSON_ROLES.indexOf(a.role) - PERSON_ROLES.indexOf(b.role) || b.priceWon - a.priceWon);

/** A team's roster, and its academy's beside it where the team has academy players and the region's teams file names its academy (spec/12, Teams). */
function rosterOf({ team, picks }: Rosters[number], held: ReadonlySet<string>): TeamRosters {
  const academy = academyOf(team);
  const academyPicks = academy === undefined ? [] : picks.filter((pick) => pick.academy === true);
  return {
    team,
    lck: { name: team, league: REGION.name, members: membersOf(picks.filter((pick) => !academyPicks.includes(pick)), held) },
    ...(academy && academyPicks.length > 0 && { academy: { ...academy, members: membersOf(academyPicks, held) } }),
  };
}

/** The manager's starters as Home's lineup holds them, marked on their week's series as Home marks them (approved/lck-hub/,
 *  What binds 8): each one's role, a Flex's own, the Captain, and the day of a series he isn't starting. */
function yoursOf(stages: readonly ScheduleStage[], { lineupWeek, lineup }: HubLineup, doubts: readonly Doubt[]): LckHubData["yours"] {
  const stage = stages.findIndex(({ gameweeks }) => gameweeks.includes(lineupWeek));
  if (stage === -1 || lineup.length === 0) return undefined;
  const newsOf = ({ name }: HubLineup["lineup"][number]) => doubts.find((one) => one.name === name);
  return {
    stage,
    week: weekOfSeason(lineupWeek),
    starters: lineup.map((p) => {
      const news = newsOf(p);
      return { team: p.team, name: p.name, role: p.plays ?? p.slot, ...(p.mark === "C" && { captain: true }), ...(news && { news: { flag: news.flag, day: news.note } }) };
    }),
  };
}

/** Home's lineup, as `lineupOf` gives it. */
type HubLineup = Pick<HomeIdleData, "lineupWeek" | "lineup">;

/** Your lineup's starters who may not play, given a week's series still to come: none for a week no longer being picked for. */
type DoubtsIn = (gameweek: number, toCome: readonly Row[]) => readonly Doubt[];

/** A visitor's nine, and a manager's before they have one. */
const NOBODY: ReadonlySet<string> = new Set();

/** The page's data at `now`, its times in `zone`, with the manager's starters marked where Home shows his lineup, and their nine, `held`, in the rosters. No news source is picked, so the headlines hide (Craig, 28 Dec 2026). */
export function hubOf(read: SeasonSchedule, rosters: Rosters, now: number, zone: string, lineup: HubLineup | null = null, doubtsIn: DoubtsIn = () => [], held: ReadonlySet<string> = NOBODY, stageRounds: readonly StageRounds[] = STAGE_ROUNDS): LckHubData {
  const rows = rowsOf(read);
  const toCome = rows.filter((row) => row.gameweek === lineup?.lineupWeek && row.score === null);
  const yours = lineup && yoursOf(read.stages, lineup, doubtsIn(lineup.lineupWeek, toCome));
  const splitRowsOf = ({ split }: ScheduleStage) => rows.filter((row) => read.stages.some((one) => one.split === split && one.gameweeks.includes(row.gameweek)));
  const unlisted = stageRounds.flatMap((rounds) => (rounds.from !== undefined && Date.parse(rounds.from) > now && !read.stages.some(({ name }) => name === rounds.name) ? [stageToCome(rounds, rounds.from, zone)] : []));
  const deadlineOf = (at: number) => ({ local: momentIn(at, zone), at: new Date(at).toISOString() });
  return {
    title: `${splitName(read.split)} ${REGION_SEASON.year}`,
    deadline: read.deadline === null ? null : { ...deadlineOf(read.deadline), countdown: "" },
    nextDeadline: read.nextDeadline === null ? null : deadlineOf(read.nextDeadline),
    openStage: Math.max(0, read.stages.findIndex(({ gameweeks }) => gameweeks.includes(read.gameweek))),
    stages: [
      ...read.stages.map((stage) => stageOf(stage, rows, splitRowsOf(stage), now, zone, stageRounds.find(({ name }) => name === stage.name))),
      ...unlisted,
    ],
    teams: rosters.map((roster) => rosterOf(roster, held)),
    news: null,
    ...(yours && { yours }),
  };
}
