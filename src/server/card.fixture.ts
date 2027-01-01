// The season the cards' and Compare's server tests read: two weeks counted, T1 v DK being played in the third.
import type { SeasonSchedule } from "../../convex/gameweeks/seasonSchedule";
import type { PickSeriesPoints, SeasonStats, StatsPick } from "../../convex/gameweeks/weekStats";
import { WON_PER_M } from "../../shared/money";
import type { ShownWeek } from "./liveWeek";
import type { CardReads } from "./useCard";

export const ZONE = "UTC";
export const HOUR = 3_600_000;
export const START = Date.UTC(2027, 0, 13, 8);
export const M = WON_PER_M;

export const pick = (id: string, teamId: string, role: StatsPick["role"], more: Partial<StatsPick> = {}): StatsPick => ({
  id, teamId, role, won: 10 * M, name: id, move: 0, form: 0, owned: null, ...more,
});

export const FAKER = pick("Faker", "T1", "mid", { name: "Faker", won: 18.5 * M, move: 0.5 * M, form: 9, owned: 0.4 });
export const CHOVY = pick("Chovy", "GEN", "mid", { form: 11, owned: 0.6 });
export const BDD = pick("Bdd", "KT", "mid");
export const ZEUS = pick("Zeus", "T1", "top", { owned: 0.2 });
export const T1_COACH = pick("T1", "T1", "coach", { name: "kkOma", form: 4, owned: 0.3 });

/** Two weeks counted: Faker 12 then 9, Chovy 20 and Zeus 5; Bdd has played none. Faker's third game in week 2 was
 *  dropped, so his line points count 7 of his 8 kills. */
export const STATS: SeasonStats = {
  picks: [FAKER, CHOVY, BDD, ZEUS, T1_COACH],
  weeks: [
    { gameweek: 1, picks: [
      { key: "player:Faker", games: 2, series: 1, points: 12, lines: { kills: 5, deaths: 2 }, linePoints: { kills: 5, deaths: -2 } },
      { key: "player:Chovy", games: 2, series: 1, points: 20, lines: { kills: 9 }, linePoints: { kills: 9 } },
      { key: "player:Zeus", games: 2, series: 1, points: 5, lines: {}, linePoints: {} },
      { key: "coach:T1", games: 2, series: 1, seriesWon: 1, points: 7, lines: { firstTower: 1 }, linePoints: { firstTower: 1 } },
    ] },
    { gameweek: 2, picks: [
      { key: "player:Faker", games: 3, series: 1, points: 9, lines: { kills: 3 }, linePoints: { kills: 2 } },
      { key: "coach:T1", games: 3, series: 1, seriesWon: 0, points: 1, lines: { drakes: 2 }, linePoints: { drakes: 2 } },
    ] },
  ],
};

/** `stats` with its first week stored before line points were (#1021). */
export const firstWeekWithoutLinePoints = (stats: SeasonStats): SeasonStats => ({
  ...stats,
  weeks: stats.weeks.map((week, i) => (i > 0 ? week : { ...week, picks: week.picks.map((row) => ({ ...row, linePoints: undefined })) })),
});

export const series = (id: string, gameweek: number, startsAt: number, teams: [string, string], score: [number, number] | null) => ({ id, gameweek, startsAt, teams, score });

export const SCHEDULE: SeasonSchedule = {
  split: 1,
  gameweek: 3,
  deadline: null,
  nextDeadline: null,
  stages: [],
  series: [
    series("s1", 1, START, ["T1", "KT"], [2, 0]),
    series("s2", 2, START + 168 * HOUR, ["GEN", "T1"], [2, 1]),
    series("s3", 3, START + 336 * HOUR, ["T1", "DK"], null),
    series("s4", 4, START + 504 * HOUR, ["HLE", "T1"], null),
  ],
  listed: [{ id: "m4", gameweek: 4, startsAt: START + 504 * HOUR, teams: ["HLE", "T1"], bestOf: 5, over: false }],
  simNow: null,
};

export const stored = (seriesId: string, gameweek: number, opponent: string, points: number, won: number | null, champions: string[], more: Partial<PickSeriesPoints> = {}): PickSeriesPoints => ({
  gameweek, series: seriesId as PickSeriesPoints["series"], startedAt: SCHEDULE.series.find((one) => one.id === seriesId)!.startsAt, opponent, started: true, champions, points, won, ...more,
});

/** This week: T1 v DK being played, Faker 1–0 up with a game in. */
export const WEEK: ShownWeek = {
  final: false,
  series: [{
    id: "s3" as ShownWeek["series"][number]["id"], startedAt: START + 336 * HOUR, teams: ["T1", "DK"], score: [1, 0], state: "live",
    picks: [{ key: "player:Faker", team: "T1", points: 6, games: [
      { game: 1, points: 6, counted: true, lines: [], linePoints: {}, lengthSeconds: 1800, won: true, player: { role: "mid", champion: "Azir", kda: [4, 1, 6], multikill: 1 } },
    ] }],
  }],
  toCome: [],
};

export const reads = (over: Partial<CardReads>): CardReads => ({
  stats: STATS, pick: FAKER, stored: [], schedule: SCHEDULE, week: WEEK, mine: null, news: [], transfers: null, now: START + 337 * HOUR, zone: ZONE, ...over,
});
