import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import { SIM_SETTING } from "../admin/clock";
import { refusal } from "../refusal.setup";
import schema from "../schema";
import { modules } from "../test.setup";
import { OE_2025_GAMES } from "../../tests/support/oe2025";
import { OE_2026_GAMES, OE_2026_ROWS } from "../../tests/support/oe2026";
import { oeGames, type OeRow } from "../feeds/oraclesElixir";
import { LCK_2026_SIM, SIM_PLAN, SIM_SCHEDULE, simIds, simRows, simSeasonFile, stageOf } from "./simSeason";
import { splitPrices } from "./simPrices";
import { onSaleRows, pickOfPrice, pricesFor } from "./season";
import { refuseOnMarket } from "../squads/weekStore";
import type { Pick } from "../squads/squad";
import lckTeams from "../../data/lck/teams.json";
import { MS_PER_DAY, MS_PER_MINUTE } from "../../shared/time";

const SIM_ROWS = simRows(SIM_PLAN, OE_2026_ROWS);
const SIM_GAMES = oeGames(SIM_ROWS, SIM_PLAN.league);
const DEADLINE_BEFORE_MS = 15 * MS_PER_MINUTE;
const weeksOf = (stage: string) => LCK_2026_SIM.gameweeks.filter((gw) => gw.stage === stage).map((gw) => gw.number);

describe("simSeasonFile", () => {
  test("data/lck/2026/season-2026.json is what the plan and the rows make", async () => {
    await expect(`${JSON.stringify(simSeasonFile(SIM_PLAN, OE_2026_GAMES, OE_2025_GAMES, SIM_SCHEDULE), null, 2)}\n`).toMatchFileSnapshot("../../data/lck/2026/season-2026.json");
  });

  test("2026 laid out as 2027: Split 1 with Road to MSI, Split 2 with Legend and Rise and the playoffs, one LCK week a gameweek", () => {
    expect(LCK_2026_SIM.splits.map((s) => s.name)).toEqual(["Split 1", "Split 2"]);
    expect(weeksOf("Rounds 1-2")).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(weeksOf("Road to MSI")).toEqual([10, 11]);
    expect(weeksOf("Legend and Rise")).toEqual([12, 13, 14, 15]);
    expect(weeksOf("Playoffs")).toEqual([16, 17, 18]);
    expect(LCK_2026_SIM.gameweeks.filter((gw) => gw.split === 1).map((gw) => gw.number)).toEqual([...weeksOf("Rounds 1-2"), ...weeksOf("Road to MSI")]);
  });

  test("the Cup is left out: the sim starts at Rounds 1-2, on 1 Apr 2026", () => {
    expect(SIM_ROWS.some((row) => row.split === "Cup")).toBe(false);
    expect(OE_2026_ROWS.filter((row) => row.split !== "Cup").every((row) => stageOf(SIM_PLAN, row) !== undefined)).toBe(true);
    expect(new Date(Math.min(...SIM_GAMES.map((g) => g.startedAt))).toISOString().slice(0, 10)).toBe("2026-04-01");
  });

  test("each deadline falls 15 minutes before its week's first scheduled series, not its first game's actual start (spec/15, The clock; SC-148)", () => {
    for (const gw of LCK_2026_SIM.gameweeks) {
      const deadline = Date.parse(gw.deadline);
      const firstScheduled = Math.min(...SIM_SCHEDULE.filter((at) => at > deadline));
      expect(firstScheduled - deadline, `gameweek ${gw.number}`).toBe(DEADLINE_BEFORE_MS);
      expect(SIM_GAMES.some((g) => g.startedAt <= deadline && g.startedAt > deadline - MS_PER_DAY), `a game before gameweek ${gw.number}'s deadline`).toBe(false);
    }
    // Week 1's first game started at 17:11:43 KST; its series was scheduled for 17:00.
    expect(LCK_2026_SIM.gameweeks[0]!.deadline).toBe("2026-04-01T07:45:00.000Z");
  });

  test("a week with games but no scheduled series is refused", () => {
    expect(() => simSeasonFile(SIM_PLAN, SIM_GAMES, OE_2025_GAMES, [])).toThrow(/has no scheduled series/);
  });

  test("knockouts loosen: 3 per team, ₩110m; every other stage 2 per team, ₩100m; none has unlimited transfers", () => {
    expect(LCK_2026_SIM.stages!.map((s) => [s.name, s.teamCap, s.budget, s.unlimitedTransfers])).toEqual([
      ["Rounds 1-2", 2, 100_000_000, false], ["Road to MSI", 3, 110_000_000, false],
      ["Legend and Rise", 2, 100_000_000, false], ["Playoffs", 3, 110_000_000, false],
    ]);
  });
});

describe("the sim's first prices (spec/02, The formula; Craig, 30 Nov 2026)", () => {
  const S = LCK_2026_SIM.settings.prices;
  const split1 = LCK_2026_SIM.prices[0]!;
  const split2 = LCK_2026_SIM.prices[1]!;
  const priceOf = (picks: typeof split1.picks, handle: string) => picks.find((p) => p.handle === handle);
  const gamesOfSplit = (n: number) => SIM_GAMES.filter((g) => stageOf(SIM_PLAN, g.teams[0].raw)!.split === n);
  const firstTeams = (n: number) => {
    const team = new Map<string, string>();
    for (const g of [...gamesOfSplit(n)].sort((a, b) => a.startedAt - b.startedAt)) for (const p of g.players) if (!team.has(p.playerName)) team.set(p.playerName, p.teamId);
    return team;
  };
  const IDS = simIds(SIM_PLAN.league);
  /** Split 1's prices and line as the formula gives them. */
  const SPLIT_1 = splitPrices(gamesOfSplit(1), [OE_2025_GAMES], IDS, LCK_2026_SIM.settings);
  const codeOf = new Map(lckTeams.teams.map((t) => [t.oeId, t.code]));

  test("each split starts on fresh prices: Split 1 from gameweek 1, Split 2 from its first, gameweek 12", () => {
    expect(LCK_2026_SIM.prices.map((p) => p.fromGameweek)).toEqual([1, 12]);
  });

  test("everyone who plays a game in a split is priced at its start, on the team of his first game in it, with every coach", () => {
    for (const [n, prices] of [[1, split1], [2, split2]] as const) {
      const players = [...firstTeams(n)].map(([handle, teamId]) => [handle, codeOf.get(teamId)]).sort();
      expect(prices.picks.filter((p) => p.role !== "coach").map((p) => [p.handle, p.team]).sort()).toEqual(players);
      expect(prices.picks.filter((p) => p.role === "coach").map((p) => p.team).sort()).toEqual(lckTeams.teams.map((t) => t.code).sort());
    }
  });

  test("a rookie takes the first-team floor, ₩6m, and nobody is under it: the sim has no academy players", () => {
    // Kanavi, Peyz and Scout played 2025 in the LPL, so Split 1 sees them as rookies; Split 2 prices
    // them on 2026's Split 1 too.
    for (const handle of ["Kanavi", "Peyz", "Scout"]) {
      expect(priceOf(split1.picks, handle)!.won, handle).toBe(S.floor);
      expect(priceOf(split2.picks, handle)!.won, handle).toBeGreaterThan(S.floor);
    }
    expect(Math.min(...[...split1.picks, ...split2.picks].map((p) => p.won))).toBe(S.floor);
  });

  test("Split 1 reads 2025 under 2026's ids: Doran's new id and DRX as Kiwoom DRX", () => {
    expect(priceOf(split1.picks, "Doran")!.won).toBeGreaterThan(S.floor);
    expect(split1.picks.find((p) => p.role === "coach" && p.team === "KRX")!.won).toBeGreaterThan(S.floor);
  });

  test("Split 2 is priced on 2026's Split 1 (75%) and 2025 (25%), on Split 2's rosters", () => {
    expect(SIM_PLAN.splits.length).toBe(2);
    expect(LCK_2026_SIM.settings.prices.seasonWeights).toEqual([0.75, 0.25]);
    expect(split2.picks).toEqual(splitPrices(gamesOfSplit(2), [gamesOfSplit(1), OE_2025_GAMES], IDS, LCK_2026_SIM.settings).picks);
    expect(split1.picks).toEqual(SPLIT_1.picks);
  });

  describe("from Split 2's first gameweek only its own prices are on sale (spec/02, Price moves; #1051)", () => {
    const rows = LCK_2026_SIM.prices.flatMap(({ fromGameweek, picks }) => picks.map((pick) => ({ ...pick, fromGameweek })));
    const market = (gameweek: number) => {
      const onSale = onSaleRows(rows, LCK_2026_SIM.gameweeks, gameweek);
      return { onSale, prices: pricesFor(rows, gameweek), roster: new Map([...onSale].map(([key, row]) => [key, pickOfPrice(row)])) };
    };
    const loki: Pick = { id: "Loki", teamId: "BRO", role: "mid" };

    test("65 on sale at gameweek 12, where 75 picks have a price by then: Loki and the other nine left after Split 1", () => {
      expect(market(11).onSale.size).toBe(split1.picks.length);
      expect(market(12).onSale.size).toBe(split2.picks.length);
      expect(split2.picks).toHaveLength(65);
      expect(market(12).prices.size).toBe(75);
      expect(market(12).onSale.has("player:Loki")).toBe(false);
    });

    test("Save team refuses Loki in Split 2, yet a Split 1 squad holding him is still priced", async () => {
      const { prices, roster } = market(12);
      expect(await refusal(() => refuseOnMarket([loki], prices, roster))).toEqual({ rule: "offRoster", pickId: "Loki" });
      expect(prices.get("player:Loki")).toBe(priceOf(split1.picks, "Loki")!.won);
      expect(() => refuseOnMarket([loki], market(11).prices, market(11).roster)).not.toThrow();
    });
  });

  test("each split's line and team strengths are kept with the season, so form is priced on the same line", () => {
    const { line, teamShares } = SPLIT_1;
    expect(LCK_2026_SIM.priceLines!.map((l) => l.split)).toEqual([1, 2]);
    expect(LCK_2026_SIM.priceLines![0]).toEqual({ split: 1, line, teamShares });
  });
});

describe("loadSimSeason", () => {
  afterEach(() => vi.unstubAllEnvs());

  test("off the sim it is refused, so the load stops at its first step with nothing stored (DA-091)", async () => {
    const t = convexTest(schema, modules);
    expect(await refusal(t.mutation(internal.world.simSeason.loadSimSeason, {}))).toEqual({ rule: "notSim" });
    expect(await t.run((ctx) => ctx.db.query("competitions").collect())).toEqual([]);
  });

  test("the loaded season matches 2026's series count and results", async () => {
    vi.stubEnv(SIM_SETTING, "true");
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.simSeason.loadSimSeason, {});
    // A pair's unplaced game is named again each time a later day's load regroups that pair.
    const unplaced = new Set<string>();
    const days = new Map<string, OeRow[]>();
    for (const row of SIM_ROWS) {
      const day = row.date!.slice(0, 10);
      days.set(day, [...(days.get(day) ?? []), row]);
    }
    for (const rows of days.values()) {
      for (const gameId of (await t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: SIM_PLAN.league })).unplaced) unplaced.add(gameId);
    }
    const stored = await t.run(async (ctx) => {
      const teams = new Map((await ctx.db.query("teams").collect()).map((team) => [team._id as string, team.oeId]));
      return Promise.all(
        (await ctx.db.query("series").collect()).map(async (s) => ({
          games: (await ctx.db.query("games").withIndex("by_series", (q) => q.eq("series", s._id)).collect()).map((g) => g.oeId),
          score: s.teams.map((team, i) => [teams.get(team)!, s.score[i]!] as const),
        })),
      );
    });
    // A series for each game 1 in the file; the one game out of sequence (DK v Gen.G's game 2, 1 Aug)
    // waits unplaced for an admin.
    expect(stored.length).toBe(SIM_GAMES.filter((g) => g.gameNumber === 1).length);
    expect(unplaced.size).toBe(1);
    expect(stored.flatMap((s) => s.games).length + unplaced.size).toBe(SIM_GAMES.length);
    for (const { games, score } of stored) {
      const wins = (teamId: string) => SIM_GAMES.filter((g) => games.includes(g.gameId) && g.teams.find((t) => t.teamId === teamId)!.won).length;
      expect(score, games[0]).toEqual(score.map(([teamId]) => [teamId, wins(teamId)]));
    }
  }, 120_000);
});
