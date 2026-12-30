import { describe, expect, test } from "vitest";
import { entryWeek } from "./leagues.fixture";
import { chaseTag, firstPageRanks, groupedSplits, groupingSplit, leagueTable, legendAndRise, legendRiseTable, overallSplits, ownGroup, rankMovement, type FirstPageCut, type LeagueMember } from "./tables";

// Fixture calendar: Split 1 is gameweeks 1–4 (Road to MSI is gameweek 4), Split 2 is 5–6.
const SEASON = { first: 1, last: 6 };
const SPLIT_1 = { first: 1, last: 4 };
const SPLIT_2 = { first: 5, last: 6 };

/** A member scoring `points[i]` in gameweek i + 1, with `transfers` each week. */
function member(entryId: string, points: number[], transfers = 0): LeagueMember {
  return { entryId, gameweeks: points.map((p, i) => entryWeek(i + 1, p, { transfers })), madeAt: 0 };
}

/** One gameweek level on points and transfers for everyone: only the later steps of the chain differ. */
function level(entryId: string, rest: { captainPoints?: number; teamValue?: number; madeAt?: number }): LeagueMember {
  const { madeAt = 0, ...week } = rest;
  return { entryId, gameweeks: [entryWeek(1, 50, { transfers: 1, ...week })], madeAt };
}

const ids = (rows: { entryId: string }[]) => rows.map((row) => row.entryId);

describe("leagueTable", () => {
  test("ranks on total points", () => {
    const table = leagueTable([member("a", [10, 20]), member("b", [40, 1])], SEASON, 1, 2);
    expect(table).toEqual([
      { entryId: "b", rank: 1, gameweekPoints: 1, total: 41, transfers: 0 },
      { entryId: "a", rank: 2, gameweekPoints: 20, total: 30, transfers: 0 },
    ]);
  });

  test("each split's table counts only its own points; Road to MSI is in Split 1's", () => {
    const members = [member("a", [10, 10, 10, 30, 1, 1]), member("b", [12, 12, 12, 12, 20, 20])];
    expect(leagueTable(members, SPLIT_1, 1, 6).map((r) => [r.entryId, r.total])).toEqual([["a", 60], ["b", 48]]);
    expect(leagueTable(members, SPLIT_2, 1, 6).map((r) => [r.entryId, r.total])).toEqual([["b", 40], ["a", 2]]);
    expect(leagueTable(members, SEASON, 1, 6).map((r) => [r.entryId, r.total])).toEqual([["b", 88], ["a", 62]]);
  });

  test("a private league counts from the gameweek its maker picked", () => {
    const members = [member("a", [50, 5, 5, 5]), member("b", [0, 10, 10, 10])];
    expect(ids(leagueTable(members, SEASON, 4, 4))).toEqual(["b", "a"]);
    expect(leagueTable(members, SEASON, 4, 4)[0]!.total).toBe(10);
  });

  test("a member with no row for the latest gameweek throws, rather than show 0", () => {
    expect(() => leagueTable([member("a", [9, 4]), member("b", [7])], SEASON, 1, 2)).toThrow("No points row for b in gameweek 2.");
  });

  test("a tie on points goes to fewer transfers", () => {
    const table = leagueTable([member("a", [20], 2), member("b", [20], 1), member("d", [5])], SEASON, 1, 1);
    expect(table.map((r) => [r.entryId, r.rank])).toEqual([["b", 1], ["a", 2], ["d", 3]]);
  });

  test("level on points and transfers, more Captain points ranks higher, the multiplier included (LG-404)", () => {
    // Faker 10 as Captain is 15; under Double Captain, Chovy 8 and Faker 10 are 36.
    const table = leagueTable([level("single", { captainPoints: 15 }), level("double", { captainPoints: 36 })], SEASON, 1, 1);
    expect(table.map((r) => [r.entryId, r.rank])).toEqual([["double", 1], ["single", 2]]);
  });

  test("still level, the lower team value ranks higher", () => {
    const table = leagueTable([level("rich", { teamValue: 1010 }), level("lean", { teamValue: 995 })], SEASON, 1, 1);
    expect(ids(table)).toEqual(["lean", "rich"]);
  });

  test("still level, the team made first ranks higher; no two managers share a rank", () => {
    const table = leagueTable([level("late", { madeAt: 200 }), level("early", { madeAt: 100 }), level("mid", { madeAt: 150 })], SEASON, 1, 1);
    expect(table.map((r) => [r.entryId, r.rank])).toEqual([["early", 1], ["mid", 2], ["late", 3]]);
  });

  test("transfers and Captain points count over the tab's weeks only (LG-404)", () => {
    // Season-long, a made 3 transfers to b's 1; in Split 2 both made 1, and a's Captains scored more.
    const a: LeagueMember = { entryId: "a", madeAt: 0, gameweeks: [entryWeek(1, 0, { transfers: 2, captainPoints: 0 }), ...[5, 6].map((gw) => entryWeek(gw, 10, { transfers: gw === 5 ? 1 : 0, captainPoints: 12 }))] };
    const b: LeagueMember = { entryId: "b", madeAt: 0, gameweeks: [entryWeek(1, 0, { captainPoints: 40 }), ...[5, 6].map((gw) => entryWeek(gw, 10, { transfers: gw === 5 ? 1 : 0, captainPoints: 8 }))] };
    expect(ids(leagueTable([b, a], SPLIT_2, 1, 6))).toEqual(["a", "b"]);
    expect(ids(leagueTable([a, b], SEASON, 1, 6))).toEqual(["b", "a"]);
  });

  test("team value is the one after the last gameweek counted", () => {
    const valued = (entryId: string, values: number[]): LeagueMember => ({ entryId, madeAt: 0, gameweeks: values.map((teamValue, i) => entryWeek(i + 1, 10, { teamValue })) });
    const members = [valued("a", [990, 1005]), valued("b", [1000, 1000])];
    expect(ids(leagueTable(members, SEASON, 1, 1))).toEqual(["a", "b"]);
    expect(ids(leagueTable(members, SEASON, 1, 2))).toEqual(["b", "a"]);
  });
});

describe("rankMovement", () => {
  test("up is positive, down negative, and a new member has none", () => {
    const members = [member("a", [10, 0]), member("b", [5, 20])];
    const before = leagueTable(members, SEASON, 1, 1);
    const after = leagueTable([...members, member("c", [0, 1])], SEASON, 1, 2);
    expect(rankMovement(before, after)).toEqual(new Map([["b", 1], ["a", -1], ["c", null]]));
  });
});

describe("legendRiseTable", () => {
  test("on the Split 2 tab the total is season points, with Split 2's beside it", () => {
    const members = [member("a", [30, 0, 0, 0, 1, 1]), member("b", [20, 0, 0, 0, 5, 5])];
    expect(legendRiseTable(members, SEASON, SPLIT_2, 6).map((r) => [r.entryId, r.total, r.splitTotal])).toEqual([
      ["a", 32, 2],
      ["b", 30, 10],
    ]);
  });
});

describe("chaseTag", () => {
  const table = leagueTable([member("a", [50]), member("b", [34]), member("c", [34], 1), member("d", [10])], SEASON, 1, 1);

  test("the points to the rank above: 16 pts to 1st", () => {
    expect(chaseTag(table, "b")).toEqual({ kind: "chasing", points: 16, rank: 1 });
    expect(chaseTag(table, "d")).toEqual({ kind: "chasing", points: 24, rank: 3 });
  });

  test("1st shows the lead over 2nd: +16 clear", () => {
    expect(chaseTag(table, "a")).toEqual({ kind: "clear", points: 16 });
  });

  test("nothing when level", () => {
    expect(chaseTag(table, "c")).toBeNull();
    const tiedTop = leagueTable([member("a", [20]), member("b", [20])], SEASON, 1, 1);
    expect(chaseTag(tiedTop, "a")).toBeNull();
    expect(chaseTag(tiedTop, "b")).toBeNull();
  });

  test("a manager not in the table throws", () => {
    expect(() => chaseTag(table, "z")).toThrow("z is not in this table.");
  });
});

describe("legendAndRise", () => {
  test("the top half of Split 1's Overall is Legend, the rest Rise", () => {
    const split1 = leagueTable([member("a", [9, 0, 0, 0]), member("b", [7, 0, 0, 0]), member("c", [5, 0, 0, 0]), member("d", [3, 0, 0, 0])], SPLIT_1, 1, 4);
    expect(legendAndRise(split1, ["a", "b", "c", "d"])).toEqual({ legend: ["a", "b"], rise: ["c", "d"] });
  });

  const split1Of = (size: number) => leagueTable(Array.from({ length: size }, (_, i) => member(`m${i + 1}`, [100 - i, 0, 0, 0])), SPLIT_1, 1, 4);
  const legendCount = (size: number) => legendAndRise(split1Of(size), ids(split1Of(size))).legend.length;

  test("10 managers: ranks 1 to 5 are Legend", () => {
    expect(legendCount(10)).toBe(5);
  });

  test("on an odd count the middle manager goes to Legend: 11 managers, ranks 1 to 6", () => {
    expect(legendCount(11)).toBe(6);
  });

  test("Overall's Split 2 tab opens on your own group: Legend, Rise, or Rise when you joined in Split 2 (spec/08-leagues.md:55)", () => {
    const split1 = split1Of(11);
    expect(ownGroup(split1, "m6")).toBe("legend");
    expect(ownGroup(split1, "m7")).toBe("rise");
    expect(ownGroup(split1, "joined-in-split-2")).toBe("rise");
  });

  test("a tie on the line is broken by the chain, so Legend is never over half (LG-056, LG-405)", () => {
    const tied = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ ...member(`m${n}`, [n < 4 ? 100 - n : n <= 6 ? 50 : 40 - n, 0, 0, 0]), madeAt: n }));
    const { legend, rise } = legendAndRise(leagueTable(tied, SPLIT_1, 1, 4), tied.map((m) => m.entryId));
    expect(legend).toEqual(["m1", "m2", "m3", "m4", "m5"]);
    expect(rise).toEqual(["m6", "m7", "m8", "m9", "m10"]);
  });

  test("a manager who joins in Split 2 goes into Rise", () => {
    const split1 = leagueTable([member("a", [9, 0, 0, 0]), member("b", [7, 0, 0, 0])], SPLIT_1, 1, 4);
    expect(legendAndRise(split1, ["a", "b", "new"])).toEqual({ legend: ["a"], rise: ["b", "new"] });
  });

  test("Legend and Rise rank on season points, Split 1 included", () => {
    const members = [member("a", [30, 0, 0, 0, 1, 1]), member("b", [20, 0, 0, 0, 5, 5])];
    const legend = leagueTable(members, SEASON, 1, 6);
    expect(legend.map((r) => [r.entryId, r.total])).toEqual([["a", 32], ["b", 30]]);
  });
});

describe("overallSplits", () => {
  test("the season's data says whether Overall splits: the LCK's does, the LEC's stays whole (spec/16)", () => {
    expect(overallSplits({ overallSplits: true })).toBe(true);
    expect(overallSplits({ overallSplits: false })).toBe(false);
    expect(overallSplits({})).toBe(true);
  });

  test("Split 1's table makes the groups Split 2 plays in; none with one split, or where Overall stays whole", () => {
    const splits = [{ number: 2 }, { number: 1 }];
    expect(groupedSplits({ splits, settings: {} })).toEqual({ from: 1, grouped: 2 });
    expect(groupedSplits({ splits: [{ number: 1 }], settings: {} })).toBeNull();
    expect(groupedSplits({ splits, settings: { overallSplits: false } })).toBeNull();
  });

  test("Split 1 makes the groups where the season's split count has another to follow it, named yet or not (#1196)", () => {
    const cupAndSplit1 = [{ number: 1, closedTest: true }, { number: 2 }];
    expect(groupingSplit({ splits: cupAndSplit1, settings: {} }, 3)).toBe(2);
    expect(groupingSplit({ splits: [...cupAndSplit1, { number: 3 }], settings: {} }, undefined)).toBe(2);
    expect(groupingSplit({ splits: cupAndSplit1, settings: {} }, 2)).toBeNull();
    expect(groupingSplit({ splits: cupAndSplit1, settings: {} }, undefined)).toBeNull();
    expect(groupingSplit({ splits: [{ number: 1, closedTest: true }], settings: {} }, 3)).toBeNull();
    expect(groupingSplit({ splits: cupAndSplit1, settings: { overallSplits: false } }, 3)).toBeNull();
  });
});

describe("firstPageRanks", () => {
  /** `table` cut to its first page's runs, the manager's row the one `isMine` finds. */
  const firstPage = <R>(table: readonly R[], isMine: (row: R) => boolean, cut: FirstPageCut) =>
    firstPageRanks(table.length, table.findIndex(isMine) + 1, cut).map(({ first, last }) => table.slice(first - 1, last));
  /** Ranks 1 to `size`. */
  const ranks = (size: number) => Array.from({ length: size }, (_, i) => i + 1);
  const cut = { pageSize: 50, top: 5, around: 2 };
  const pageOf = (size: number, mine: number) => firstPage(ranks(size), (rank) => rank === mine, cut);

  test("spec/08's example: Flol Discord, 86 managers, yours 14th: 1st to 5th, a gap, then 12th to 16th", () => {
    expect(pageOf(86, 14)).toEqual([
      [1, 2, 3, 4, 5],
      [12, 13, 14, 15, 16],
    ]);
  });

  test("past one page and deep in it, as on Overall: the top rows, then yours with its neighbours", () => {
    expect(firstPage(ranks(1000), (rank) => rank === 900, { ...cut, top: 7 })).toEqual([
      [1, 2, 3, 4, 5, 6, 7],
      [898, 899, 900, 901, 902],
    ]);
  });

  test("among the top rows, the page is the page as it is", () => {
    expect(pageOf(86, 3)).toEqual([ranks(50)]);
  });

  test("no row is yours, as before a league's scoring starts: the whole first page, never a short cut", () => {
    expect(pageOf(86, 0)).toEqual([ranks(50)]);
    expect(firstPage(ranks(86), () => false, { ...cut, top: 0 })).toEqual([ranks(50)]);
  });

  test("where the top rows meet yours, one run with no gap", () => {
    expect(pageOf(86, 8)).toEqual([ranks(10)]);
  });

  test("a league on one page shows every row, wherever yours is", () => {
    expect(pageOf(12, 11)).toEqual([ranks(12)]);
  });
});
