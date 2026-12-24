import { describe, expect, test } from "vitest";
import { byPick, coach, doran, faker, fourFromT1, keria, lucid, oner, playedExcept, validSquad } from "../squads/squads.fixture";
import { pickKey, type Squad } from "../squads/squad";
import { seriesAverage, seriesLine, seriesYou, type SeriesManager } from "./seriesLine";
import { weighPicks } from "./starAndFlop";

// T1 v DK: each pick's points from the series, the coach's +3 included once final.
const T1_DK = byPick([
  [faker, 10],
  [oner, 6],
  [keria, 5],
  [doran, 7],
  [coach("t1"), 8],
  [lucid, 4],
]);
const GAMEWEEK = 3;

const manager = (squad: Squad, more: Partial<SeriesManager> = {}): SeriesManager => ({
  squad,
  benchBoost: false,
  played: playedExcept(squad),
  ...more,
});

describe("You (spec/12, Series page)", () => {
  test("your starters' and your coach's points from the series, nobody else's", () => {
    // Faker 10, Oner 6, Keria 5 and T1's coach 8; Doran is T1's but not yours.
    expect(seriesYou(manager(fourFromT1()), T1_DK, true)).toBe(29);
  });

  test("a Captain in the series counts his plain points, with no ×1.5, so You adds up from the page", () => {
    // fourFromT1's Captain would be Faker: his 10 stays 10, as no armband reaches the line.
    expect(seriesYou(manager(fourFromT1()), byPick([[faker, 10]]), true)).toBe(10);
  });

  test("the coach counts his series points, the result included, and no Coach Diff multiplier", () => {
    expect(seriesYou(manager(fourFromT1()), byPick([[coach("t1"), 8]]), true)).toBe(8);
  });

  test("with nobody in the series, 0", () => {
    expect(seriesYou(manager(validSquad()), byPick([[faker, 10], [doran, 7]]), true)).toBe(0);
  });

  test("the bench adds nothing, save under Bench Boost, where its plain points count (Craig, 28 Nov 2026)", () => {
    // validSquad: Oner and Keria start, Lucid is on the bench.
    expect(seriesYou(manager(validSquad()), T1_DK, true)).toBe(11);
    expect(seriesYou(manager(validSquad(), { benchBoost: true }), T1_DK, true)).toBe(15);
  });

  test("a sub's points count once the subs are made at the week's end (Craig, 28 Nov 2026)", () => {
    // Oner sits the week out; Lucid, bench, played and comes on for him.
    const squad = validSquad();
    const benched = manager(squad, { played: playedExcept(squad, oner) });
    expect(seriesYou(benched, T1_DK, false)).toBe(11);
    expect(seriesYou(benched, T1_DK, true)).toBe(9);
  });

  test("while live it moves with the provisional points, the line-up as at the deadline", () => {
    const squad = validSquad();
    const live = manager(squad, { played: playedExcept(squad, oner, lucid) });
    expect(seriesYou(live, byPick([[oner, 3], [keria, 2]]), false)).toBe(5);
    expect(seriesYou(live, byPick([[oner, 4], [keria, 2]]), false)).toBe(6);
  });
});

/** The line from whole managers: each one's points from `points` by `seriesYou`, subs made, scoring from gameweek 1 unless he joined late. */
const lineOf = (mine: SeriesManager | null, managers: readonly (SeriesManager & { firstGameweek?: number })[], points: ReadonlyMap<string, number>) =>
  seriesLine(
    mine === null ? null : seriesYou(mine, points, true),
    managers.map((one) => ({ firstGameweek: one.firstGameweek ?? 1, points: seriesYou(one, points, true) })),
    GAMEWEEK,
  );

describe("the line", () => {
  const t1 = manager(fourFromT1()); // 29
  const twoIn = manager(validSquad(), { played: new Set() }); // Oner 6, Keria 5: 11
  const elsewhere = manager({ starters: [], bench: [] }); // 0

  test("the average is over every manager whose team scores, 0 for one with nobody in it, rounded down", () => {
    // (29 + 11 + 0) / 3 = 13.3, shown as 13.
    expect(lineOf(t1, [t1, twoIn, elsewhere], T1_DK)).toEqual({ you: 29, average: 13 });
  });

  test("a late joiner whose first gameweek is still to come is left out", () => {
    const late = { ...manager(fourFromT1()), firstGameweek: GAMEWEEK + 1 };
    expect(lineOf(t1, [twoIn, elsewhere, late], T1_DK).average).toBe(5);
  });

  test("the stored figures come to the same Average as every manager's own points, with no Captain's ×1.5", () => {
    const lineups = [t1, twoIn, elsewhere].map(({ squad }) => ({ lineup: squad.starters, multipliers: new Map([[pickKey(faker), 1.5]]) }));
    const picks = [...weighPicks(lineups)].map(([key, { counting }]) => ({ key, counting }));
    expect(seriesAverage(T1_DK, { managers: 3, picks })).toBe(13);
    expect(seriesAverage(T1_DK, { managers: 0, picks: [] })).toBeNull();
  });

  test("signed out or with no team: no You, the average alone", () => {
    expect(lineOf(null, [t1, twoIn], T1_DK)).toEqual({ you: null, average: 20 });
  });

  test("a negative average rounds down, and nobody scoring averages 0", () => {
    const minus = byPick([[oner, -1], [keria, 0]]);
    expect(lineOf(null, [twoIn, elsewhere], minus).average).toBe(-1);
    expect(lineOf(null, [], T1_DK).average).toBe(0);
  });
});
