// @vitest-environment node
// The server's reads as the page's shapes (spec/08, The Leagues page).
import { ConvexError } from "convex/values";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { Id } from "../../../convex/_generated/dataModel";
import type { MyLeague } from "../../../convex/leagues/page";
import type { StandingsRow } from "../../../convex/leagues/standings";
import type { TablePage } from "../../../convex/leagues/tablePage";
import { overallTier } from "../../../convex/leagues/tiers";
import { TIER_CUTOFFS } from "../../../shared/region";
import { HEADS } from "../../parts";
import { leagueName } from "../../server/leagues";
import { earlyMembersOf, groupArg, offTableListOf, pageOf, pageWithMe, refusalLine, rowsOf, scoringWeekOf, SERVER_TABS, splitOf, splitRowOf, summaryOf, viewOf, withCaptains } from "./server";
import { atCap, WORDS } from "./words";

const LONDON = "Europe/London";

const id = <T extends "leagues" | "entries">(s: string) => s as Id<T>;

/** A table's row: ranked by its place, yours where `mine`. */
const row = (rank: number, mine = false): StandingsRow => ({
  entry: id(`e${rank}`),
  rank,
  move: mine ? 2 : null,
  teamName: `Team ${rank}`,
  manager: rank === 1 ? null : `Manager ${rank}`,
  country: "United Kingdom",
  week: 40,
  total: 400 - rank,
  mine,
  hasTier: true,
  chase: null,
});

/** A table the server read whole on one page: `rows` its only run. */
const table = (league: TablePage["league"], rows: StandingsRow[], week: number | null = 3): TablePage => ({ league, week, rows, size: rows.length, runs: rows.length === 0 ? [] : [rows] });

const overall: MyLeague = { id: id("overall"), kind: "overall", size: 100 };
const pub: MyLeague = { id: id("pub"), kind: "private", name: "Pub League", code: "PUB-7K2Q", startGameweek: 1, maker: true, size: 12 };

afterEach(() => vi.restoreAllMocks());

describe("your split's row under Overall's (spec/08, Overall tiers)", () => {
  const SPLIT_2 = { name: "Split 2", rank: 31, move: 2 };
  const opens = () => ({ openTab: vi.fn(), showAll: vi.fn() });
  const rowAt = (leagueId: string, tab: string, does = opens()) => splitRowOf([overall, pub], SPLIT_2, { leagueId, tab }, does)!;

  test("your rank there, out of everyone on Overall; none in the first split, or before Overall is read", () => {
    expect(rowAt("pub", HEADS.season)).toMatchObject({ ...SPLIT_2, size: 100, open: false });
    expect(splitRowOf([overall], undefined, { leagueId: "overall", tab: HEADS.season }, opens())).toBeUndefined();
    expect(splitRowOf([pub], SPLIT_2, { leagueId: "pub", tab: HEADS.season }, opens())).toBeUndefined();
  });

  test("marked open only on Overall's tab for that split", () => {
    expect(rowAt("overall", "Split 2").open).toBe(true);
    expect(rowAt("overall", HEADS.season).open).toBe(false);
    expect(rowAt("pub", "Split 2").open).toBe(false);
  });

  test("pressed on Overall or another league, it opens Overall on the split's tab, on everyone's table", () => {
    for (const on of ["overall", "pub"]) {
      const does = opens();
      rowAt(on, HEADS.season, does).onOpen();
      expect(does.openTab.mock.calls, on).toEqual([["overall", "Split 2"]]);
      expect(does.showAll.mock.calls, on).toEqual([["overall"]]);
    }
  });

  test("Overall's own row goes back to the season's tab and leaves the group alone", () => {
    const does = opens();
    rowAt("overall", "Split 2", does).onSeason();
    expect(does.openTab.mock.calls).toEqual([["overall", SERVER_TABS.seasonTab]]);
    expect(does.showAll).not.toHaveBeenCalled();
  });
});

describe("the list", () => {
  test("spec/08: Overall, a country, `T1 supporters` and a private league, each by its name", () => {
    expect([overall, { id: id("c"), kind: "country", country: "United Kingdom", size: 3 } as MyLeague, { id: id("t"), kind: "team", team: "T1", size: 3 } as MyLeague, pub].map(leagueName)).toEqual([
      "Overall",
      "United Kingdom",
      "T1 supporters",
      "Pub League",
    ]);
  });

  test("spec/08: each league with your rank and its move from its season table; Overall with your tier from it", () => {
    const rows = Array.from({ length: 100 }, (_, i) => row(i + 1, i === 0));
    expect(summaryOf(overall, table({ kind: "overall" }, rows))).toEqual({
      id: "overall",
      name: "Overall",
      kind: "general",
      mark: { kind: "tier", tier: overallTier(1, 100, TIER_CUTOFFS) },
      rank: 1,
      move: 2,
      size: 100,
    });
    // Gameweek 1 under way: a rank, and no tier until the week is final (Craig, 23 Dec 2026).
    const underWay = table({ kind: "overall" }, rows.map((one) => ({ ...one, hasTier: false })));
    expect(summaryOf(overall, underWay)).toMatchObject({ rank: 1, move: 2, mark: { kind: "tier", tier: { tier: "unranked" } } });
    expect(rowsOf(underWay, true)[0]).toMatchObject({ rank: 1, tier: { tier: "unranked" } });
    expect(summaryOf(pub, table({ kind: "private", name: "Pub League", startGameweek: 1, role: "maker" }, [row(1), row(2, true)]))).toMatchObject({ kind: "private", mark: { kind: "group" }, rank: 2 });
  });

  test("spec/08, Overall tiers: with no table yet, or while it loads, no rank, and Overall is Unranked", () => {
    for (const read of [undefined, null, table({ kind: "overall" }, [], null)]) {
      expect(summaryOf(overall, read)).toMatchObject({ rank: null, move: null, mark: { kind: "tier", tier: { tier: "unranked" } } });
    }
  });
});

describe("a table", () => {
  test("spec/08: tabs are the season and each split in the season's data", () => {
    expect(SERVER_TABS.tabs).toEqual([HEADS.season, "LCK Cup", "Split 1"]);
    expect(splitOf(HEADS.season)).toBeUndefined();
    expect(splitOf("LCK Cup")).toBe(1);
    expect(splitOf("Split 1")).toBe(2);
    expect(() => splitOf("Split 9")).toThrow();
  });

  test("spec/08: rows carry the manager's flag and a tier on Overall's season table only; no Captains until they are read", () => {
    const read = table({ kind: "overall" }, [row(1, true), row(2)]);
    const first = rowsOf(read, true)[0];
    expect(first).toMatchObject({ rank: 1, team: "Team 1", country: "United Kingdom", managerId: "e1", mine: true, tier: overallTier(1, 2, TIER_CUTOFFS) });
    expect(first).not.toHaveProperty("captains");
    expect(rowsOf(read, false)[0]!.tier).toBeUndefined();
  });

  test("spec/08: 50 rows a page, the page the server read drawn as it came; Find me opens the page holding your rank", () => {
    // Flol Discord, 86 managers, yours 14th.
    const read: TablePage = { ...table({ kind: "private", name: "Flol Discord", startGameweek: 3, role: "member" }, []), size: 86, runs: [Array.from({ length: 50 }, (_, i) => row(i + 1, i + 1 === 14))] };
    const first = pageOf(rowsOf(read, false), read.size);
    expect(first.pages).toBe(2);
    expect(first.rows.map((r) => r.rank)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    expect([1, 14, 50, 51, 61, 100, 101, null, undefined].map(pageWithMe)).toEqual([1, 1, 1, 2, 2, 2, 3, 1, 1]);
  });

  test("LG-1316: ranked past 50, your list still shows your rank and Overall your tier, from the row that comes with any page", () => {
    const past50: TablePage = { ...table({ kind: "overall" }, []), size: 712_480, runs: [Array.from({ length: 50 }, (_, i) => row(i + 1))], rows: [...Array.from({ length: 50 }, (_, i) => row(i + 1)), row(48_211, true)] };
    expect(summaryOf(overall, past50)).toMatchObject({ rank: 48_211, move: 2, mark: { tier: overallTier(48_211, 712_480, TIER_CUTOFFS) } });
    expect(rowsOf(past50, true).map((r) => r.rank)).not.toContain(48_211);
  });

  test("spec/08: a page's Captains join its rows, both under Double Captain, none for a manager with no team; unread, the page stays as it is", () => {
    const page = pageOf(rowsOf(table({ kind: "overall" }, [row(1), row(2), row(3)]), false), 3);
    const [faker, peyz] = [{ team: "T1", id: "Faker", name: "Faker" }, { team: "T1", id: "Peyz", name: "Peyz" }];
    const entry = (rank: number) => row(rank).entry;
    const read = [{ entry: entry(1), captains: [faker, peyz] }, { entry: entry(2), captains: [faker] }, { entry: entry(3), captains: [] }];
    expect(withCaptains(page, read).rows.map((r) => r.captains)).toEqual([[faker, peyz], [faker], []]);
    for (const none of [null, undefined]) expect(withCaptains(page, none)).toBe(page);
  });

  test("spec/08: a visitor reads a private league with no code; a member gets the code", () => {
    const visiting = viewOf("pub", table({ kind: "private", name: "Pub League", startGameweek: 1, role: "visitor" }, [row(1)]), HEADS.season, undefined, LONDON);
    expect(visiting).toMatchObject({ kind: "private", role: "visitor", code: "", name: "Pub League", week: 3, deadlinePassed: true });
    const member = viewOf("pub", table({ kind: "private", name: "Pub League", startGameweek: 1, role: "member", code: "PUB-7K2Q" }, [row(1)]), HEADS.season, undefined, LONDON);
    expect(member).toMatchObject({ role: "member", code: "PUB-7K2Q" });
  });

  test("spec/08: a league still to start says the week it starts, its deadline and who is in it, yours first; with no table, the Week column waits", () => {
    const members = earlyMembersOf([
      { entry: "e2" as Id<"entries">, teamName: "Zed Heads", country: "Japan", supports: "DK", mine: false },
      { entry: "e3" as Id<"entries">, teamName: "Blue Buff FC", country: "Ireland", supports: "KT", mine: false },
      { entry: "e1" as Id<"entries">, teamName: "Faker Fan", country: "Spain", supports: "T1", mine: true },
    ]);
    expect(members.map(({ team, supports, mine }) => [team, supports, mine])).toEqual([["Faker Fan", "T1", true], ["Blue Buff FC", "KT", false], ["Zed Heads", "DK", false]]);
    const view = viewOf("new", { ...table({ kind: "private", name: "Office Rift", startGameweek: 4, role: "maker", code: "OFF-9R3D" }, [], null), startsAt: Date.UTC(2027, 0, 20, 7, 45) }, HEADS.season, undefined, LONDON, members);
    expect(view).toMatchObject({ deadlinePassed: false, tables: {}, startsOn: { week: 4, starts: "Wed 20 Jan 7:45am" }, members });
  });

  test("a week a new league can count from comes with its deadline's day", () => {
    expect(scoringWeekOf({ gameweek: 4, deadline: Date.UTC(2027, 0, 20, 7, 45) }, LONDON)).toEqual({ week: 4, starts: "Wed 20 Jan" });
  });

  test("spec/08, Legend and Rise: Overall opens on the group the server read, and a group's rows carry Split 2's points under its own column", () => {
    const read = table({ kind: "overall", group: "rise" }, [{ ...row(1, true), split: 45 }, { ...row(2), split: 60 }]);
    const rows = rowsOf(read, false);
    expect(rows.map((r) => r.split)).toEqual([45, 60]);
    expect(pageOf(rows, 2, "Split 2").splitColumn).toBe("Split 2");
    expect(pageOf(rowsOf(table({ kind: "overall", group: "all" }, [row(1)]), false), 1, "Split 2")).not.toHaveProperty("splitColumn");
    expect(viewOf("o", read, "Split 2", undefined, LONDON)).toMatchObject({ kind: "overall", openGroup: WORDS.groups.rise });
    expect(viewOf("o", table({ kind: "overall" }, []), HEADS.season, undefined, LONDON)).toMatchObject({ openGroup: "" });
  });

  test("spec/08: with one split in the season's data, as LCK 2027's, no tab is grouped and no group is asked for", () => {
    expect(SERVER_TABS).toMatchObject({ groupedTab: "", groups: [] });
    expect(groupArg("Split 1", WORDS.groups.legend)).toBeUndefined();
  });

  test("Overall and the other general leagues open on the Season tab", () => {
    expect(viewOf("o", table({ kind: "overall" }, []), HEADS.season, undefined, LONDON)).toMatchObject({ kind: "overall", openTab: HEADS.season });
    expect(viewOf("t", table({ kind: "team", team: "T1" }, []), HEADS.season, undefined, LONDON)).toMatchObject({ kind: "general", name: "T1 supporters", openTab: HEADS.season });
  });
});

describe("a refused call says why (spec/08, Private leagues)", () => {
  test("at the cap, `25 leagues already`; Join paused, till when; anything else, that it couldn't be done", () => {
    expect(refusalLine(new ConvexError({ rule: "privateLeagueCap", cap: 25 }), "UTC")).toBe(atCap(25));
    expect(refusalLine(new ConvexError({ rule: "joinPaused", retryAt: Date.UTC(2027, 0, 20, 15, 40) }), "UTC")).toBe("Too many wrong codes. Try again Wed 20 Jan 3:40pm.");
    expect(refusalLine(new ConvexError({ rule: "notMaker" }), "UTC")).toBe(WORDS.actionFailed);
  });

  test("spec/09: over the league-write limit, till when it can be tried again", () => {
    const refused = new ConvexError({ rule: "tooManyWrites", kind: "leagues", retryAt: Date.UTC(2027, 0, 20, 15, 40) });
    expect(refusalLine(refused, "UTC")).toBe("Too many league changes. Try again Wed 20 Jan 3:40pm.");
  });

  test("a failure that isn't a refusal is logged as well as said", () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(refusalLine(new Error("offline"), "UTC")).toBe(WORDS.actionFailed);
    expect(logged).toHaveBeenCalled();
  });
});

test("#1169: the maker's Remove list off the table is every page read so far, by team name", () => {
  const member = (teamName: string) => ({ entry: teamName as Id<"entries">, teamName, country: "South Korea" });
  const list = offTableListOf([member("Moss Rock"), member("Baron Steal FC"), member("Kim's Kings")]);
  expect(list.map((one) => one.team)).toEqual(["Baron Steal FC", "Kim's Kings", "Moss Rock"]);
});
