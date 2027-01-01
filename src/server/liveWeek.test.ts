// The live games laid over the stored ones (spec/11, Live; #515).
import { describe, expect, test } from "vitest";
import type { Id } from "../../convex/_generated/dataModel";
import type { LiveGame, WeekSeries } from "../../convex/gameweeks/liveWeek";
import type { PlayedGame, PlayedWeekSeries } from "../../convex/gameweeks/myPoints";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";
import { SCHEDULE } from "../testing/serverWeek";
import { seriesAt, shownWeek, teamSeries, type ShownWeek } from "./liveWeek";

const T0 = Date.UTC(2027, 0, 13, 8);
const BEST = 2;
const KDA: [number, number, number] = [1, 2, 3];
const player = { role: "mid" as const, champion: "Azir", kda: KDA, multikill: 0 };

/** T1 v GEN stored: `won` says who took each game, and Faker scored `points` in it. */
function stored(won: ("T1" | "GEN")[], points: number[]): PlayedWeekSeries {
  const games = (team: string, of: (i: number) => number): PlayedGame[] => won.map((winner, i) => ({ id: `oe${i + 1}`, game: i + 1, won: winner === team, points: of(i), counted: true, lengthSeconds: 1800, lines: [], linePoints: {} }));
  const winsOf = (team: string) => won.filter((one) => one === team).length;
  return {
    id: "s1" as Id<"series">, startedAt: T0, endedAt: T0 + 2 * MS_PER_HOUR, teams: ["T1", "GEN"], score: [winsOf("T1"), winsOf("GEN")], final: true,
    picks: [
      { key: "player:Faker", team: "T1", points: 0, games: games("T1", (i) => points[i]!).map((game) => ({ ...game, player })) },
      { key: "coach:T1", team: "T1", points: 3, coachResult: 3, games: games("T1", () => 0) },
      { key: "coach:GEN", team: "GEN", points: -1, coachResult: -1, games: games("GEN", () => 0) },
    ],
  };
}

const reading = (points: number, finished: boolean, startedAt = T0): NonNullable<LiveGame["reading"]> => ({
  startedAt, lengthSeconds: 600, finished, teams: ["GEN", "T1"], picks: [{ key: "player:Faker", team: "T1", points, lines: [], linePoints: {}, player }, { key: "coach:T1", team: "T1", points: 1, lines: ["firstTower"], linePoints: { firstTower: 1 } }],
});
const game = (id: string, state: LiveGame["state"], read: LiveGame["reading"]): LiveGame => ({ id, state, reading: read });
const listed = (more: Partial<WeekSeries> = {}): WeekSeries => ({
  id: "m1", teams: ["GEN", "T1"], startsAt: T0, wins: [0, 0], bestOf: 3, over: false, games: [1, 2, 3].map((number) => ({ id: `x${number}`, number })), ...more,
});
const week = (series: PlayedWeekSeries[], live: LiveGame[], schedule: WeekSeries[] = [], final = false) => shownWeek({ final, series }, live, schedule, BEST);
const faker = ({ series }: ShownWeek) => series[0]!.picks.find((pick) => pick.key === "player:Faker");

describe("a series read from the feed", () => {
  test("is live from its first reading to the page saying it is over, and its best games count", () => {
    const now = week([], [game("x1", "finished", reading(2, true)), game("x2", "finished", reading(6, true)), game("x3", "polling", reading(4, false))], [listed({ wins: [1, 1] })]);
    expect(now.series).toMatchObject([{ id: "m1", teams: ["GEN", "T1"], score: [1, 1], state: "live", live: { game: 3, down: false }, bestOf: 3 }]);
    expect(faker(now)).toMatchObject({ points: 10, games: [{ game: 1, counted: false }, { counted: true }, { counted: true, lengthSeconds: 600 }] });
  });

  test("a game over names its winner only where one side has won them all; the one in play has none", () => {
    const one = week([], [game("x1", "finished", reading(2, true)), game("x2", "polling", reading(1, false))], [listed({ wins: [0, 1] })]);
    expect(faker(one)!.games.map(({ won }) => won)).toEqual([true, undefined]);
    // The page hasn't said who won yet.
    const unsaid = week([], [game("x1", "finished", reading(2, true))], [listed()]);
    expect(faker(unsaid)!.games.map(({ won }) => won)).toEqual([null]);
    expect(unsaid.series[0]).toMatchObject({ state: "live", live: { game: 2 } });
  });

  test("a feed that went down keeps its last reading and says so; once the series is over it is Not final", () => {
    const down = [game("x1", "down", reading(3, false))];
    expect(week([], down, [listed()]).series[0]).toMatchObject({ state: "live", live: { game: 1, down: true } });
    const over = week([], down, [listed({ over: true, wins: [0, 2] })]);
    expect(over.series[0]).toMatchObject({ state: "notFinal", score: [0, 2] });
    expect(over.series[0]!.live).toBeUndefined();
    expect(faker(over)).toMatchObject({ points: 3, games: [{ won: true }] });
  });

  test("a game whose feed died is over once a later one is read: the later one is live, the dead one's points stand", () => {
    const now = week([], [game("x1", "finished", reading(2, true)), game("x2", "down", reading(9, false)), game("x3", "polling", reading(4, false))], [listed({ wins: [1, 1] })]);
    expect(now.series[0]).toMatchObject({ score: [1, 1], state: "live", live: { game: 3, down: false } });
    expect(faker(now)).toMatchObject({ points: 13, games: [{ game: 1, counted: false }, { game: 2, counted: true, won: null }, { game: 3, counted: true, live: true }] });
    expect(faker(now)!.games.filter((one) => one.live).map((one) => one.game)).toEqual([3]);
  });

  test("a game an admin pasted in is its two teams' series, its games in the order they started", () => {
    const pasted = week([], [game("p2", "polling", reading(1, false, T0 + MS_PER_HOUR)), game("p1", "finished", reading(5, true))]);
    expect(pasted.series).toMatchObject([{ teams: ["GEN", "T1"], state: "live", live: { game: 2 } }]);
    expect(faker(pasted)!.games.map(({ game: number, points }) => [number, points])).toEqual([[1, 5], [2, 1]]);
  });
});

describe("once its games are stored", () => {
  test("the stored series stands, its reading and its place on the schedule gone", () => {
    const all = week([stored(["T1", "T1"], [7, 6])], [game("x1", "finished", reading(2, true)), game("x2", "finished", reading(2, true))], [listed({ over: true, wins: [0, 2] })]);
    expect(all.series).toEqual([expect.objectContaining({ id: "s1", state: "final", score: [2, 0] })]);
    expect(faker(all)!.games.map(({ points }) => points)).toEqual([7, 6]);
    expect(all.toCome).toEqual([]);
  });

  test("with only its first game stored, the rest is still read, and the coach's result waits", () => {
    const part = week([stored(["T1"], [7])], [game("x1", "finished", reading(2, true)), game("x2", "polling", reading(4, false))], [listed({ wins: [0, 1] })]);
    expect(part.series).toMatchObject([{ id: "s1", teams: ["T1", "GEN"], score: [1, 0], state: "live" }]);
    expect(faker(part)).toMatchObject({ points: 11, games: [{ points: 7, won: true }, { points: 4 }] });
    expect(part.series[0]!.picks.every((pick) => pick.coachResult === undefined)).toBe(true);
  });

  test("stored level with no reading of its next game, neither coach has won or lost it yet (#1079)", () => {
    const level = stored(["T1", "GEN"], [7, 2]);
    // As the server gives it (convex/gameweeks/myPoints.test.ts).
    const held = { ...level, final: false, picks: level.picks.map((pick) => ({ ...pick, coachResult: undefined })) };
    const [one] = week([held], [game("x3", "polling", null)], [listed({ wins: [1, 1] })]).series;
    expect(one).toMatchObject({ score: [1, 1], state: "notFinal" });
    expect(one!.picks.every((pick) => pick.coachResult === undefined)).toBe(true);
  });

  test("it keeps the league page's length, and in a final week, with no page read, works it out from its score (#1065)", () => {
    expect(week([stored(["T1", "T1"], [7, 6])], [], [listed({ over: true, wins: [0, 2], bestOf: 5 })]).series[0]).toMatchObject({ id: "s1", bestOf: 5 });
    expect(week([stored(["T1", "T1"], [7, 6])], [], [], true).series[0]).toMatchObject({ id: "s1", bestOf: 3 });
    expect(week([stored(["T1", "GEN", "T1", "GEN", "T1"], [1, 2, 3, 4, 5])], [], [], true).series[0]).toMatchObject({ bestOf: 5 });
    // Level, it may yet go either way: no length to tell.
    expect(week([stored(["T1", "GEN"], [7, 2])], [], [], true).series[0]!.bestOf).toBeUndefined();
  });

  test("not yet final, with no page read, a part-played series gets no length from its score so far (#1065)", () => {
    // 1–0 of a best of 3 isn't a best of 1, and 2–0 of a best of 5 isn't a best of 3.
    const notFinal = (won: ("T1" | "GEN")[]) => ({ ...stored(won, won.map(() => 7)), final: false });
    expect(week([notFinal(["T1"])], []).series[0]).toMatchObject({ state: "notFinal", bestOf: undefined });
    expect(week([notFinal(["T1", "T1"])], []).series[0]).toMatchObject({ state: "notFinal", bestOf: undefined });
  });

  test("a 1-0 cut short and finished two days on is one series: game 1 counted once, before and after the rest are stored (#1171)", () => {
    const later = T0 + 2 * MS_PER_DAY;
    const moved = listed({ startsAt: later, over: true, wins: [2, 1] });
    const live = [game("x1", "finished", reading(5, true)), game("x2", "finished", reading(4, true, later)), game("x3", "finished", reading(3, true, later))];
    const cutShort = week([stored(["T1"], [5])], live, [moved]);
    expect(cutShort.series).toMatchObject([{ id: "s1", score: [1, 2] }]);
    expect(faker(cutShort)).toMatchObject({ points: 9, games: [{ points: 5 }, { points: 4 }, { points: 3 }] });
    const all = week([{ ...stored(["T1", "GEN", "GEN"], [5, 4, 3]), endedAt: later + 2 * MS_PER_HOUR }], live, [moved]);
    expect(all.series).toMatchObject([{ id: "s1", score: [1, 2] }]);
    expect(faker(all)!.games.map(({ points }) => points)).toEqual([5, 4, 3]);
  });

  test("a link to the day a series was moved to opens its stored series, once the page's listing is dropped (#1199)", () => {
    const friday = T0 + 2 * MS_PER_DAY;
    const all = week([{ ...stored(["T1", "GEN", "GEN"], [5, 4, 3]), endedAt: friday + 2 * MS_PER_HOUR }], [], [listed({ startsAt: friday, over: true, wins: [2, 1] })]);
    expect(all.toCome).toEqual([]);
    expect(seriesAt(all, ["T1", "GEN"], friday)).toMatchObject({ id: "s1", score: [1, 2] });
    expect(seriesAt(all, ["T1", "GEN"], T0)).toMatchObject({ id: "s1" });
  });

  test("a link to the day a 1-0 resumed opens its stored series once the page has it over at 1-2, before its games are stored (#1262)", () => {
    const friday = T0 + 2 * MS_PER_DAY;
    const halted = { ...stored(["T1"], [5]), final: false };
    const moved = listed({ startsAt: friday, over: true, wins: [2, 1] });
    const read = week([halted], [game("x2", "finished", reading(4, true, friday)), game("x3", "finished", reading(3, true, friday))], [moved]);
    expect(seriesAt(read, ["T1", "GEN"], friday)).toMatchObject({ id: "s1", score: [1, 2] });
    const unread = week([halted], [], [moved]);
    expect(unread.toCome).toEqual([]);
    expect(seriesAt(unread, ["T1", "GEN"], friday)).toMatchObject({ id: "s1", bestOf: 3 });
  });

  test("a best of 5 two days after the pair's stored best of 3, in the same week, is its own series, live and over (#1278)", () => {
    const sunday = T0 + 2 * MS_PER_DAY;
    const rematch = (more: Partial<WeekSeries>) => listed({ id: "m2", startsAt: sunday, bestOf: 5, games: [1, 2, 3, 4, 5].map((number) => ({ id: `y${number}`, number })), ...more });
    const fakerIn = (one: ShownWeek["series"][number]) => one.picks.find((pick) => pick.key === "player:Faker");
    for (const won of [["T1", "GEN", "T1"], ["T1", "T1"]] as ("T1" | "GEN")[][]) {
      const old = stored(won, won.map(() => 7));
      const own = listed({ over: true, wins: [old.score[1]!, old.score[0]!] });
      const live = week([old], [game("y1", "finished", reading(5, true, sunday)), game("y2", "polling", reading(4, false, sunday))], [own, rematch({ wins: [0, 1] })]);
      expect(live.series).toMatchObject([{ id: "s1", score: old.score, state: "final" }, { id: "m2", startedAt: sunday, state: "live", live: { game: 2 }, bestOf: 5 }]);
      expect(fakerIn(live.series[0]!)!.games.map(({ points }) => points)).toEqual(won.map(() => 7));
      expect(fakerIn(live.series[1]!)).toMatchObject({ points: 9, games: [{ game: 1, points: 5 }, { game: 2, points: 4, live: true }] });
      expect(seriesAt(live, ["T1", "GEN"], sunday)).toMatchObject({ id: "m2" });
      const over = week([old], [], [own, rematch({ over: true, wins: [1, 3] })]);
      expect(over.series).toMatchObject([{ id: "s1", score: old.score }, { id: "m2", score: [1, 3], state: "notFinal", bestOf: 5 }]);
    }
  });

  test("stored part-way and listed over with more games, it shows the page's score, Not final, its stored points standing (#1331)", () => {
    const part = stored(["GEN", "GEN"], [7, 6]);
    const notFinal = { ...part, final: false, picks: part.picks.map((pick) => ({ ...pick, coachResult: undefined })) };
    const bestOf5 = (teams: [string, string], wins: number[]) => listed({ teams, bestOf: 5, over: true, wins });
    for (const listing of [bestOf5(["T1", "GEN"], [3, 2]), bestOf5(["GEN", "T1"], [2, 3])]) {
      const shown = week([notFinal], [], [listing]);
      expect(shown.series).toEqual([expect.objectContaining({ id: "s1", teams: ["T1", "GEN"], score: [3, 2], state: "notFinal" })]);
      expect(faker(shown)!.games.map(({ points }) => points)).toEqual([7, 6]);
    }
    // Stored in full, the stored score shows.
    const all = stored(["GEN", "GEN", "T1", "T1", "T1"], [1, 2, 3, 4, 5]);
    expect(week([all], [], [bestOf5(["GEN", "T1"], [2, 3])]).series[0]).toMatchObject({ score: [3, 2], state: "final" });
  });

  test("a best of 3 rematch later that week is its own series while the pair's first is still loading a game (#1331)", () => {
    const friday = T0 + 2 * MS_PER_DAY;
    const halfStored = { ...stored(["T1"], [7]), final: false };
    const own = listed({ over: true, wins: [1, 2] });
    const rematch = listed({ id: "m2", startsAt: friday, games: [1, 2, 3].map((number) => ({ id: `y${number}`, number })) });
    const fakerIn = (one: ShownWeek["series"][number]) => one.picks.find((pick) => pick.key === "player:Faker");
    const game1 = week([halfStored], [game("y1", "polling", reading(4, false, friday))], [own, rematch]);
    expect(game1.series).toMatchObject([{ id: "s1", score: [2, 1], state: "notFinal" }, { id: "m2", startedAt: friday, state: "live", live: { game: 1 } }]);
    expect(fakerIn(game1.series[1]!)).toMatchObject({ points: 4, games: [{ game: 1, live: true }] });
    const game2 = week([halfStored], [game("y1", "finished", reading(4, true, friday)), game("y2", "polling", reading(3, false, friday))], [own, { ...rematch, wins: [0, 1] }]);
    expect(fakerIn(game2.series[0]!)!.games.map(({ game: number }) => number)).toEqual([1]);
    expect(fakerIn(game2.series[1]!)).toMatchObject({ points: 7, games: [{ game: 1 }, { game: 2, live: true }] });
  });

  test("the same two teams days apart are two series", () => {
    expect(week([stored(["T1", "T1"], [7, 6])], [], [listed({ startsAt: T0 + 3 * MS_PER_DAY })])).toMatchObject({ series: [{ id: "s1" }], toCome: [{ id: "m1" }] });
  });
});

describe("series with no game read", () => {
  test("one to come needs both its teams; one over shows its score alone", () => {
    const later = T0 + MS_PER_DAY;
    const all = week([], [], [listed({ id: "a", startsAt: later }), listed({ id: "b", startsAt: later, teams: ["DK", null] }), listed({ id: "c", over: true, wins: [2, 1] })]);
    expect(all.toCome).toEqual([{ id: "a", startsAt: later, teams: ["GEN", "T1"], bestOf: 3 }]);
    expect(all.series).toMatchObject([{ id: "c", score: [2, 1], state: "notFinal", picks: [] }]);
  });

  test("one over with no score, stopped on hours or called off on the day, is still to play, never a played 0-0 (#1217)", () => {
    const at = (id: string, hours: number, wins?: number[]) => listed({ id, startsAt: T0 + hours * MS_PER_HOUR, over: true, wins });
    const all = week([], [], [at("level", 0, [0, 0]), at("halfway", 0.5, [1, 1]), at("unsaid", 1), at("played", 1.5, [2, 1])]);
    expect(all.series).toMatchObject([{ id: "played", score: [2, 1], state: "notFinal" }]);
    expect(all.toCome.map(({ id }) => id)).toEqual(["level", "halfway", "unsaid"]);
  });

  test("a stored series halted at 1-0 and listed over with no score days on is neither added nor still to come (#1217)", () => {
    const halted = { ...stored(["T1"], [7]), final: false };
    const all = week([halted], [], [listed({ startsAt: T0 + 2 * MS_PER_DAY, over: true, wins: undefined })]);
    expect(all.series).toMatchObject([{ id: "s1" }]);
    expect(all.toCome).toEqual([]);
  });
});

describe("the sim's replay (spec/15, The replay)", () => {
  const SERIES = stored(["T1", "GEN", "T1"], [7, 6, 5]);
  const waiting = (id: string) => game(id, "polling", null);

  test("a stored series is still to come until its first reading, so its result never shows early", () => {
    expect(week([SERIES], ["oe1", "oe2", "oe3"].map(waiting))).toEqual({ final: false, series: [], toCome: [{ id: "s1", startsAt: T0, teams: ["T1", "GEN"] }] });
    // Its score so far isn't its length: only the league page's is.
    expect(week([SERIES], [game("oe1", "finished", reading(7, true)), waiting("oe2"), waiting("oe3")]).series[0]!.bestOf).toBeUndefined();
  });

  test("it shows only what has been replayed, and its stored self once every game has", () => {
    const now = week([SERIES], [game("oe1", "finished", reading(7, true)), game("oe2", "polling", reading(1, false)), waiting("oe3")]);
    expect(now.series).toMatchObject([{ score: [1, 0], state: "live", live: { game: 2, down: false } }]);
    expect(faker(now)).toMatchObject({ points: 8, games: [{ points: 7, won: true }, { points: 1, lengthSeconds: 600 }] });
    expect(week([SERIES], ["oe1", "oe2", "oe3"].map((id) => game(id, "finished", reading(1, true)))).series[0]).toMatchObject({ state: "final", score: [2, 1] });
  });
});

test("each team's series in the order played, on the reader's own days; none for a side not known yet", () => {
  expect(teamSeries(SCHEDULE, "Europe/London")).toEqual({
    KT: [{ opponent: "T1", day: "Wed 20 Jan" }],
    T1: [{ opponent: "KT", day: "Wed 20 Jan" }, { opponent: "HLE", day: "Sat 23 Jan" }],
    NS: [{ opponent: "BFX", day: "Thu 21 Jan" }],
    BFX: [{ opponent: "NS", day: "Thu 21 Jan" }],
    HLE: [{ opponent: "T1", day: "Sat 23 Jan" }],
  });
});
