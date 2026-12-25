import { describe, expect, test } from "vitest";
import type { SeasonSchedule } from "../../convex/gameweeks/seasonSchedule";
import type { PickSeriesPoints, SeasonStats, StatsPick } from "../../convex/gameweeks/weekStats";
import { WON_PER_M } from "../../shared/money";
import { coachCardOf } from "../screens/coach-card/server";
import { playerCardOf } from "../screens/player-card/server";
import { headOf, pickAt, placeIn } from "./card";
import type { ShownWeek } from "./liveWeek";
import type { CardReads } from "./useCard";
import type { ServerWeek } from "./week";

const ZONE = "UTC";
const HOUR = 3_600_000;
const START = Date.UTC(2027, 0, 13, 8);
const M = WON_PER_M;

const pick = (id: string, teamId: string, role: StatsPick["role"], more: Partial<StatsPick> = {}): StatsPick => ({
  id, teamId, role, won: 10 * M, name: id, move: 0, form: 0, owned: null, ...more,
});

const FAKER = pick("Faker", "T1", "mid", { name: "Faker", won: 18.5 * M, move: 0.5 * M, form: 9, owned: 0.4 });
const CHOVY = pick("Chovy", "GEN", "mid", { form: 11, owned: 0.6 });
const BDD = pick("Bdd", "KT", "mid");
const ZEUS = pick("Zeus", "T1", "top", { owned: 0.2 });
const T1_COACH = pick("T1", "T1", "coach", { name: "kkOma", form: 4, owned: 0.3 });

/** Two weeks counted: Faker 12 then 9, Chovy 20 and Zeus 5; Bdd has played none. */
const STATS: SeasonStats = {
  picks: [FAKER, CHOVY, BDD, ZEUS, T1_COACH],
  weeks: [
    { gameweek: 1, picks: [
      { key: "player:Faker", games: 2, series: 1, points: 12, lines: { kills: 5, deaths: 2 } },
      { key: "player:Chovy", games: 2, series: 1, points: 20, lines: { kills: 9 } },
      { key: "player:Zeus", games: 2, series: 1, points: 5, lines: {} },
      { key: "coach:T1", games: 2, series: 1, seriesWon: 1, points: 7, lines: { firstTower: 1 } },
    ] },
    { gameweek: 2, picks: [
      { key: "player:Faker", games: 3, series: 1, points: 9, lines: { kills: 3 } },
      { key: "coach:T1", games: 3, series: 1, seriesWon: 0, points: 1, lines: { drakes: 2 } },
    ] },
  ],
};

const series = (id: string, gameweek: number, startsAt: number, teams: [string, string], score: [number, number] | null) => ({ id, gameweek, startsAt, teams, score });

const SCHEDULE: SeasonSchedule = {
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

const stored = (seriesId: string, gameweek: number, opponent: string, points: number, won: number | null, champions: string[]): PickSeriesPoints => ({
  gameweek, series: seriesId as PickSeriesPoints["series"], startedAt: SCHEDULE.series.find((one) => one.id === seriesId)!.startsAt, opponent, started: true, champions, points, won,
});

/** This week: T1 v DK being played, Faker 1–0 up with a game in. */
const WEEK: ShownWeek = {
  final: false,
  series: [{
    id: "s3" as ShownWeek["series"][number]["id"], startedAt: START + 336 * HOUR, teams: ["T1", "DK"], score: [1, 0], state: "live",
    picks: [{ key: "player:Faker", team: "T1", points: 6, games: [
      { game: 1, points: 6, counted: true, lines: [], lengthSeconds: 1800, won: true, player: { role: "mid", champion: "Azir", kda: [4, 1, 6], multikill: 1 } },
    ] }],
  }],
  toCome: [],
};

const reads = (over: Partial<CardReads>): CardReads => ({
  stats: STATS, pick: FAKER, stored: [], schedule: SCHEDULE, week: WEEK, mine: null, now: START + 337 * HOUR, zone: ZONE, ...over,
});

describe("a card's address names one person (spec/12)", () => {
  test("a player by his handle, a coach by his team's code, never the other's card", () => {
    expect(pickAt(STATS, "faker", false)).toBe(FAKER);
    expect(pickAt(STATS, "t1", true)).toBe(T1_COACH);
    expect(pickAt(STATS, "t1", false)).toBeUndefined();
    expect(pickAt(STATS, "faker", true)).toBeUndefined();
    expect(pickAt(STATS, "nobody", false)).toBeUndefined();
  });
});

describe("the head's figures, ranked among his role", () => {
  test("season points, form and owned each place him among the mids", () => {
    const head = headOf(STATS, FAKER);
    expect(head).toMatchObject({ priceM: 18.5, moveM: 0.5, form: 9, formPlace: 2, ownedPct: 40, ownedPlace: 2 });
    expect(head.season).toMatchObject({ points: 21, place: 1, field: 3, games: 5, lines: { kills: 8, deaths: 2 } });
  });

  test("a player with no games yet shows none, not 0, and no place", () => {
    const head = headOf(STATS, BDD);
    expect(head).toMatchObject({ form: null, formPlace: null, ownedPct: null, ownedPlace: null });
    expect(head.season).toMatchObject({ points: null, place: null, games: 0 });
  });
});

describe("the player card off the server (#891)", () => {
  const card = playerCardOf(reads({ stored: [stored("s1", 1, "KT", 12, 18 * M, ["Azir", "Orianna"]), stored("s2", 2, "GEN", 9, 18.5 * M, ["Galio", "Sylas", "Azir"])] }));

  test("his own name, team, role and price, never another player's", () => {
    expect(card).toMatchObject({ name: "Faker", team: "T1", role: "mid", priceM: 18.5, priceMove: 0.5, season: { field: "3 mids" } });
    expect(card.news).toBeUndefined();
    expect(card.legalName).toBeUndefined();
    expect(card.photo).toBeUndefined();
    expect(card.transfers).toBeUndefined();
  });

  test("the strip: his last series with this week's live one, then his team's next, its length where listed", () => {
    expect(card.past).toMatchObject([
      { id: "s1", week: 1, day: "Wed", opponent: "KT", points: 12 },
      { id: "s2", week: 2, day: "Wed", opponent: "GEN", points: 9 },
      { id: "s3", week: 3, day: "Wed", opponent: "DK", points: 6, live: true },
    ]);
    expect(card.next).toEqual([{ id: "s4", week: 4, day: "Wed", opponent: "HLE", bestOf: 5, local: "8:00am" }]);
  });

  test("History: this week's live series tagged, then each stored, newest first, his games, the score his team's first and that week's price", () => {
    expect(card.history?.rows).toEqual([
      { id: "s3", week: 3, day: "Wed", opponent: "DK", score: [1, 0], games: 1, priceM: 18.5, points: 6, live: true },
      { id: "s2", week: 2, day: "Wed", opponent: "GEN", score: [1, 2], games: 3, priceM: 18.5, points: 9 },
      { id: "s1", week: 1, day: "Wed", opponent: "KT", score: [2, 0], games: 2, priceM: 18, points: 12 },
    ]);
    expect(card.history?.pastSeasons).toEqual([]);
  });

  test("This week by game: the champion, K/D/A, points and result", () => {
    expect(card.thisWeek).toEqual({
      week: 3,
      total: 6,
      series: [{ id: "s3", day: "Wed", opponent: "DK", score: [1, 0], state: "live", games: [{ champion: "Azir", kda: "4/1/6", points: 6, counts: true, outcome: "W" }] }],
    });
  });

  test("Champions: each he has played and his games on it, no results or averages the server doesn't keep", () => {
    expect(card.champions).toEqual([{ champion: "Azir", games: 2 }, { champion: "Orianna", games: 1 }, { champion: "Galio", games: 1 }, { champion: "Sylas", games: 1 }]);
  });

  test("before a season's first series, History, Fixtures and Champions hold nothing, so each says so", () => {
    const fresh = playerCardOf(reads({ pick: BDD, schedule: { ...SCHEDULE, series: [], listed: [] }, week: { ...WEEK, series: [] } }));
    expect([fresh.history, fresh.fixtures, fresh.champions]).toEqual([undefined, undefined, undefined]);
  });

  test("the Season panel counts each line, with no points by line the server doesn't keep", () => {
    expect(card.season.lines.find((line) => line.line === "Kills")).toEqual({ line: "Kills", total: 8, points: null });
  });
});

describe("the coach card off the server (#891)", () => {
  const card = coachCardOf(reads({ pick: T1_COACH, stored: [stored("s1", 1, "KT", 7, 10 * M, [])] }));

  test("his name is his own, and the series lines score by their values", () => {
    expect(card).toMatchObject({ team: "T1", name: "kkOma" });
    expect(card.season).toMatchObject({ points: 8, place: 1, field: "1 coaches", games: 5 });
    expect(card.season.lines.filter((line) => line.series)).toEqual([
      { line: "Series win", total: 1, points: 3, series: true },
      { line: "Series loss", total: 1, points: -1, series: true },
    ]);
  });

  test("History shows the series being played, tagged Live; a coach's games are his team's", () => {
    expect(card.history?.rows.map(({ id, games, live }) => ({ id, games, live }))).toEqual([
      { id: "s3", games: 1, live: true },
      { id: "s1", games: 2, live: undefined },
    ]);
  });

  test("Roster: his team's players, yours marked, one with no games yet with no points", () => {
    const mine = { sells: [{ id: "Zeus", teamId: "T1", role: "top", won: 10 * M }], squad: { starters: [], bench: [] } } as unknown as ServerWeek;
    expect(coachCardOf(reads({ pick: T1_COACH, mine })).roster).toEqual([
      { id: "zeus", role: "top", name: "Zeus", priceM: 10, points: 5, ownedPct: 20, mine: true },
      { id: "faker", role: "mid", name: "Faker", priceM: 18.5, points: 21, ownedPct: 40 },
    ]);
  });
});

test("only a starter can be Captain: a bench player isn't one (spec/04)", () => {
  const mine = {
    sells: [FAKER, ZEUS],
    squad: { starters: [{ slot: "mid", pick: { id: "Faker", teamId: "T1", role: "mid" } }], bench: [{ id: "Zeus", teamId: "T1", role: "top" }] },
  } as unknown as ServerWeek;
  expect(placeIn(mine, FAKER)).toEqual({ mine: true, starter: true });
  expect(placeIn(mine, ZEUS)).toEqual({ mine: true, starter: false });
  expect(placeIn(null, FAKER)).toEqual({ mine: false, starter: false });
});
