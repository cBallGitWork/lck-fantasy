import { describe, expect, test } from "vitest";
import { BRION, DRX, OE_SERIES_GAMES as games } from "../feeds/fixtures/oe.fixture";
import { SPEC_FINAL, SPEC_FINAL_AFTER_MS } from "./world.fixture";
import { forfeitSeries, groupSeries, isFinalSeries, isSeriesOver, listingsNeeded } from "./series";
import { MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";

describe("groupSeries", () => {
  test("three games of BRION v DRX are one series, DRX winning 2–1", () => {
    const { series: [series, ...rest], unplaced } = groupSeries([...games].reverse());
    expect(rest).toEqual([]);
    expect(unplaced).toEqual([]);
    expect(series!.teamIds).toEqual([BRION, DRX]);
    expect(series!.games.map((g) => g.gameNumber)).toEqual([1, 2, 3]);
    expect(series!.score).toEqual([1, 2]);
    expect(series!.endedAt).toBe(Date.UTC(2025, 0, 15, 9, 54, 37) + 2480 * 1000);
  });

  test("a game 1 opens a new series for the same pair", () => {
    const later = games.map((g) => ({ ...g, gameId: `${g.gameId}-b`, startedAt: g.startedAt + 24 * MS_PER_HOUR }));
    expect(groupSeries([...games, ...later]).series.map((s) => s.games.length)).toEqual([3, 3]);
  });

  test("a game with no game before it in its series is set aside, and the rest still load", () => {
    const later = games.map((g) => ({ ...g, gameId: `${g.gameId}-b`, startedAt: g.startedAt + 24 * MS_PER_HOUR }));
    const { series, unplaced } = groupSeries([...games.slice(1), ...later]);
    expect(unplaced.map((g) => g.gameId)).toEqual(["LOLTMNT03_183538", "LOLTMNT03_183544"]);
    expect(series.map((s) => s.games.length)).toEqual([3]);
  });

  test("a remade game 2 gives way to its replay: only the finished game counts, the remake is set aside (SC-620, spec/15)", () => {
    const [one, two, three] = games;
    const remake = { ...two!, gameId: "remake", lengthSeconds: 180, winnerId: BRION };
    const replay = { ...two!, startedAt: two!.startedAt + MS_PER_HOUR / 2 };
    const later = { ...three!, startedAt: three!.startedAt + MS_PER_HOUR / 2 };
    const { series, unplaced } = groupSeries([one!, remake, replay, later]);
    expect(series.map((s) => s.games.map((g) => g.gameId))).toEqual([[one!.gameId, two!.gameId, three!.gameId]]);
    expect(series[0]!.score).toEqual([1, 2]);
    expect(unplaced.map((g) => g.gameId)).toEqual(["remake"]);
  });

  test("a remade game 1 gives way to its replay, even past midnight: one series, the remake set aside (SC-620, spec/11, Final)", () => {
    const [one, two, three] = games;
    const midnight = Date.UTC(2027, 0, 15, 15); // 00:00 KST
    const at = (g: typeof one, minutes: number) => ({ ...g!, startedAt: midnight + minutes * MS_PER_MINUTE });
    const remake = { ...at(one, -20), gameId: "remake", lengthSeconds: 180, winnerId: DRX };
    const { series, unplaced } = groupSeries([remake, at(one, 10), at(two, 70), at(three, 130)]);
    expect(series.map((s) => s.games.map((g) => g.gameId))).toEqual([[one!.gameId, two!.gameId, three!.gameId]]);
    expect(series[0]!.score).toEqual([1, 2]);
    expect(unplaced.map((g) => g.gameId)).toEqual(["remake"]);
  });

  test("a lone game 2 months after the pair's 2-0 is set aside, leaving the 2-0 as it was (#1050)", () => {
    const [one, two] = games;
    const april = [one!, { ...two!, winnerId: one!.winnerId }];
    const august = { ...two!, gameId: "august-2", startedAt: two!.startedAt + 110 * 24 * MS_PER_HOUR };
    const before = groupSeries(april).series;
    const { series, unplaced } = groupSeries([...april, august]);
    expect(series).toEqual(before);
    expect(unplaced.map((g) => g.gameId)).toEqual(["august-2"]);
  });

  test("a lone game 3 on a later day doesn't join the pair's last series either", () => {
    const [one, two, three] = games;
    const later = { ...three!, gameId: "later-3", startedAt: three!.startedAt + 3 * 24 * MS_PER_HOUR };
    const { series, unplaced } = groupSeries([one!, two!, later]);
    expect(series.map((s) => s.games.map((g) => g.gameId))).toEqual([[one!.gameId, two!.gameId]]);
    expect(unplaced.map((g) => g.gameId)).toEqual(["later-3"]);
  });

  describe("a series cut short and finished another day (#1171)", () => {
    const [one, two, three] = games;
    const twoDays = 2 * 24 * MS_PER_HOUR;
    const friday = [{ ...two!, startedAt: two!.startedAt + twoDays }, { ...three!, startedAt: three!.startedAt + twoDays }];
    const listing = (startedAt: number, bestOf = 3) => ({ teams: [BRION, DRX], startedAt, bestOf });

    test("its games 2 and 3 join game 1, the league page's listing moved to their day or kept on game 1's: one 1-2 series", () => {
      for (const startedAt of [friday[0]!.startedAt, one!.startedAt]) {
        const { series, unplaced } = groupSeries([one!, ...friday], [listing(startedAt)]);
        expect(series.map((s) => s.games.map((g) => g.gameNumber))).toEqual([[1, 2, 3]]);
        expect(series[0]!.score).toEqual([1, 2]);
        expect(unplaced).toEqual([]);
      }
    });

    test("with no listing, or one whose length game 1 already won, the later games stay set aside", () => {
      expect(groupSeries([one!, ...friday]).unplaced).toHaveLength(2);
      expect(groupSeries([one!, ...friday], [listing(friday[0]!.startedAt, 1)]).unplaced).toHaveLength(2);
    });

    test("a 2-0 never takes a later game 3, nor a cut-short series a game over a week on", () => {
      const twoNil = [one!, { ...two!, winnerId: one!.winnerId }];
      const later3 = { ...three!, gameId: "later-3", startedAt: three!.startedAt + twoDays };
      expect(groupSeries([...twoNil, later3], [listing(later3.startedAt)]).unplaced.map((g) => g.gameId)).toEqual(["later-3"]);
      const weekOn = { ...two!, gameId: "week-on", startedAt: one!.startedAt + 8 * 24 * MS_PER_HOUR };
      expect(groupSeries([one!, weekOn], [listing(one!.startedAt)]).unplaced.map((g) => g.gameId)).toEqual(["week-on"]);
    });

    test("a 2-0 over on its own best of 3 takes no lone game 3 from a best of 5 of the pair days later (#1267)", () => {
      const twoNil = [one!, { ...two!, winnerId: one!.winnerId }];
      const bestOf5 = { ...three!, gameId: "bo5-3", startedAt: three!.startedAt + 6 * 24 * MS_PER_HOUR };
      const listings = [listing(one!.startedAt), listing(bestOf5.startedAt, 5)];
      expect(groupSeries([...twoNil, bestOf5], listings).unplaced.map((g) => g.gameId)).toEqual(["bo5-3"]);
    });
  });

  describe("a game halted, abandoned and replayed another day, the league page's listing moved there (#1330, spec/11, Final)", () => {
    const [one, two, three] = games;
    const day = 24 * MS_PER_HOUR;
    const listing = { teams: [BRION, DRX], startedAt: two!.startedAt + day, bestOf: 3 };
    const thursday = [{ ...two!, startedAt: two!.startedAt + day }, { ...three!, startedAt: three!.startedAt + day }];
    const abandoned = (winnerId: string) => ({ ...two!, gameId: "abandoned", winnerId });
    const ids = (grouped: ReturnType<typeof groupSeries>) => ({ series: grouped.series.map((s) => s.games.map((g) => g.gameId)), unplaced: grouped.unplaced.map((g) => g.gameId) });
    const asPlayed = [[one!.gameId, two!.gameId, three!.gameId]];

    test("(a, b) the replayed game 2 takes the abandoned one's place, whoever led it: one 1-2 series, only the abandoned game unplaced", () => {
      for (const leader of [BRION, DRX]) {
        const grouped = groupSeries([one!, abandoned(leader), ...thursday], [listing]);
        expect(ids(grouped)).toEqual({ series: asPlayed, unplaced: ["abandoned"] });
        expect(grouped.series[0]!.score).toEqual([1, 2]);
      }
    });

    test("(c) game 2 remade again on the resumed day: only its last replay counts", () => {
      const remade = { ...thursday[0]!, gameId: "remade", startedAt: thursday[0]!.startedAt - MS_PER_HOUR / 2, lengthSeconds: 180 };
      const grouped = groupSeries([one!, abandoned(BRION), remade, ...thursday], [listing]);
      expect(ids(grouped)).toEqual({ series: asPlayed, unplaced: ["abandoned", "remade"] });
      expect(grouped.series[0]!.score).toEqual([1, 2]);
    });

    test("(d) game 1 abandoned and replayed the next day: one series, not a 1-0 and a 0-2", () => {
      const nextDay = games.map((g) => ({ ...g, startedAt: g.startedAt + day }));
      const firstAbandoned = { ...one!, gameId: "abandoned", winnerId: DRX };
      const grouped = groupSeries([firstAbandoned, ...nextDay], [{ ...listing, startedAt: nextDay[0]!.startedAt }]);
      expect(ids(grouped)).toEqual({ series: asPlayed, unplaced: ["abandoned"] });
      expect(grouped.series[0]!.score).toEqual([1, 2]);
    });

    test("with no listing moved there, or the series still listed on its game 1's day, nothing is replaced", () => {
      for (const listings of [[], [{ ...listing, startedAt: one!.startedAt }, listing]]) {
        expect(ids(groupSeries([one!, abandoned(BRION), ...thursday], listings)).unplaced).toEqual([two!.gameId, three!.gameId]);
      }
    });
  });

  test("listingsNeeded asks for none where nothing is in doubt, and for a game 1 a day after a lone game 1 with that game 1 (#1330)", () => {
    const [one] = games;
    expect(listingsNeeded(groupSeries(games))).toEqual([]);
    const nextDay = { ...one!, gameId: "next-day", startedAt: one!.startedAt + 20 * MS_PER_HOUR };
    expect(listingsNeeded(groupSeries([one!, nextDay])).map((g) => g.gameId)).toEqual(["next-day", one!.gameId]);
  });

  test("a one-game series, then the pair's next one the following day, are two series", () => {
    const [one] = games;
    const nextDay = { ...one!, gameId: "next-day", startedAt: one!.startedAt + 20 * MS_PER_HOUR };
    const { series, unplaced } = groupSeries([one!, nextDay]);
    expect(series.map((s) => s.games.map((g) => g.gameId))).toEqual([[one!.gameId], ["next-day"]]);
    expect(unplaced).toEqual([]);
  });
});

describe("forfeitSeries (SC-621, #661)", () => {
  const at = Date.UTC(2027, 3, 1, 8);
  test("BFX can't field five: DNS is given a 2-0 with no games, ending when it was to start", () => {
    expect(forfeitSeries("DNS", "BFX", 2, at)).toEqual({ teamIds: ["DNS", "BFX"], games: [], score: [2, 0], endedAt: at });
  });

  test("one team twice, or no game awarded, is refused", () => {
    expect(() => forfeitSeries("DNS", "DNS", 2, at)).toThrow("two teams");
    expect(() => forfeitSeries("DNS", "BFX", 0, at)).toThrow("at least one game");
  });
});

describe("isSeriesOver (#1050)", () => {
  test("a 1-0 stored against 1-2 on the league page isn't over, and is once all three games are in", () => {
    const listed = { over: true, gamesWon: 3 };
    expect(isSeriesOver({ score: [1, 0], listed })).toBe(false);
    expect(isSeriesOver({ score: [1, 1], listed })).toBe(false);
    expect(isSeriesOver({ score: [1, 2], listed })).toBe(true);
  });

  test("one the page still has going on isn't over, whatever is stored", () => {
    expect(isSeriesOver({ score: [2, 0], listed: { over: false, gamesWon: 2 } })).toBe(false);
  });

  test("a forfeit is over as an admin entered it, listed or not (#661)", () => {
    expect(isSeriesOver({ score: [2, 0], forfeitAt: 1, listed: { over: false, gamesWon: 0 } })).toBe(true);
    expect(isSeriesOver({ score: [2, 0], forfeitAt: 1, listed: null })).toBe(true);
  });

  test("level in games isn't over, though the page has it stopped: a row stopped on hours keeps its 1-1 (#1152)", () => {
    expect(isSeriesOver({ score: [1, 1], listed: { over: true, gamesWon: 2 } })).toBe(false);
  });

  test("one short of a win at the page's length isn't over, though a row stopped on hours has it over (#1194)", () => {
    expect(isSeriesOver({ score: [1, 0], listed: { over: true, gamesWon: 1, bestOf: 3 } })).toBe(false);
    expect(isSeriesOver({ score: [2, 1], listed: { over: true, gamesWon: 3, bestOf: 5 } })).toBe(false);
    expect(isSeriesOver({ score: [2, 0], listed: { over: true, gamesWon: 2, bestOf: 3 } })).toBe(true);
    expect(isSeriesOver({ score: [1, 0], forfeitAt: 1, listed: { over: true, gamesWon: 1, bestOf: 3 } })).toBe(true);
  });

  test("one the page never listed falls back to its score: level in games, it isn't over", () => {
    expect(isSeriesOver({ score: [1, 0], listed: null })).toBe(true);
    expect(isSeriesOver({ score: [1, 1], listed: null })).toBe(false);
  });
});

describe("isFinalSeries", () => {
  const endedAt = Date.UTC(2025, 0, 15, 10, 36);
  const series = { endedAt, settledStatsIn: true, score: [1, 2], listed: null };

  test("a 1-0 stored against 1-2 on the league page isn't final, however long after its game (#1050)", () => {
    expect(isFinalSeries({ ...series, score: [1, 0], listed: { over: true, gamesWon: 3 } }, SPEC_FINAL, endedAt + 10 * MS_PER_HOUR)).toBe(false);
    expect(isFinalSeries({ ...series, listed: { over: true, gamesWon: 3 } }, SPEC_FINAL, endedAt + SPEC_FINAL_AFTER_MS)).toBe(true);
  });
  test("final 3 hours after the series ends, once the settled stats are in", () => {
    expect(isFinalSeries(series, SPEC_FINAL, endedAt + SPEC_FINAL_AFTER_MS)).toBe(true);
    expect(isFinalSeries(series, SPEC_FINAL, endedAt + SPEC_FINAL_AFTER_MS - 1)).toBe(false);
  });

  test("provisional past 3 hours while the settled stats aren't in", () => {
    expect(isFinalSeries({ ...series, settledStatsIn: false }, SPEC_FINAL, endedAt + 10 * MS_PER_HOUR)).toBe(false);
  });

  test("one level in games was read part-way through, so it isn't final", () => {
    expect(isFinalSeries({ ...series, score: [1, 1] }, SPEC_FINAL, endedAt + 10 * MS_PER_HOUR)).toBe(false);
  });

  test("a season stored before it held the hours turns none final", () => {
    expect(isFinalSeries(series, {}, endedAt + 10 * MS_PER_HOUR)).toBe(false);
  });
});
