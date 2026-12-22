import { afterEach, describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { entryTotals, gameweeksPlayed, pointsTotals } from "./entryGameweeks";
import { ENTRIES_PER_PAGE } from "./pointsStore";
import { BRO_SQUAD, SQUAD_PRICE, T1_SQUAD, world, type Row } from "./pointsStore.fixture";
import { multiplied } from "../squads/carry";
import { LCK_2027 } from "../world/season";
import { WON_PER_M } from "../../shared/money";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";
import { gameOnePlayer, OE_GAME_1, OE_FIXTURE_GAMES, OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS } from "../feeds/fixtures/oe.fixture";
import { leaguepediaPage } from "../feeds/fixtures/leaguepedia.fixture";
import { leaguepediaGameKey } from "../feeds/leaguepedia";
import { gameByOeId } from "../feeds/load";

const store = internal.gameweeks.entryGameweeks.storeGameweekPoints;

type World = Awaited<ReturnType<typeof world>>;

/** Every stored row of `gameweek`, by entry. */
const rowsOf = ({ t, season }: World, gameweek: number) =>
  t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", gameweek)).collect());

/** Gameweek `number`'s row patched to `fields`. */
const patchGameweek = ({ t, season }: World, number: number, fields: { state: "live" | "final" }) =>
  t.run(async (ctx) => {
    const row = (await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).eq("number", number)).unique())!;
    await ctx.db.patch(row._id, fields);
  });

afterEach(() => vi.useRealTimers());

describe("each entry's gameweek points, stored (#622)", () => {
  test("a stored week is the same week Points scores; one whose team doesn't score yet is stored as 0", async () => {
    const w = await world();
    const ace = await w.entry("Ace", BRO_SQUAD);
    const bea = await w.entry("Bea", T1_SQUAD);
    const cal = await w.entry("Cal", BRO_SQUAD, 2);
    expect(await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null })).toEqual({ stored: 3, isDone: true });
    const points = new Map((await rowsOf(w, 1)).map((row) => [row.entry, row.points]));
    const scored = await w.t.action(internal.gameweeks.pointsStore.weekPointsOf, { season: w.season, gameweek: 1, entry: ace });
    expect(points.get(ace)).toBe(scored.mine!.total);
    expect(points.get(ace)).toBe(48);
    expect(points.get(bea)).toBe(0);
    expect(points.get(cal)).toBe(0);
  });

  test("a re-score overwrites: one row, with the new points", async () => {
    const w = await world();
    const ace = await w.entry("Ace", BRO_SQUAD);
    await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null });
    await w.t.run(async (ctx) => {
      const row = (await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", w.season).eq("number", 1)).unique())!;
      const { settings, stages } = row.ranUnder!;
      const player = { ...settings.scoring.player, deathless: { on: true, points: 4 } };
      await ctx.db.patch(row._id, { ranUnder: { settings: { ...settings, scoring: { ...settings.scoring, player } }, stages } });
    });
    await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null });
    const rescored = await w.t.action(internal.gameweeks.pointsStore.weekPointsOf, { season: w.season, gameweek: 1, entry: ace });
    expect(rescored.mine!.total).toBeGreaterThan(48);
    expect(await rowsOf(w, 1)).toMatchObject([{ entry: ace, points: rescored.mine!.total }]);
  });

  test("the hits come off the total and are stored beside it", async () => {
    const w = await world();
    const ace = await w.entry("Ace", BRO_SQUAD);
    // Three transfers in gameweek 2, after gameweek 1's unlimited: 2 free and one hit.
    await w.t.run(async (ctx) => {
      const swaps = [
        [{ team: "KRX", role: "top", handle: "Rich" }, { team: "T1", role: "top", handle: "Zeus" }],
        [{ team: "KRX", role: "jungle", handle: "Sponge" }, { team: "T1", role: "jungle", handle: "Guwon" }],
        [{ team: "BRO", role: "top", handle: "Morgan" }, { team: "T1", role: "top", handle: "Doran" }],
      ] as const;
      for (const [i, [out, into]] of swaps.entries()) {
        await ctx.db.insert("transfers", { entry: ace, gameweek: 2, confirm: i + 1, out, in: into, outPrice: 0, inPrice: 0, outBuyPrice: 0 });
      }
    });
    await w.t.mutation(store, { season: w.season, gameweek: 2, cursor: null });
    // Nobody plays in gameweek 2: the −6 alone.
    expect(await rowsOf(w, 2)).toMatchObject([{ points: -6, hitPoints: 6 }]);
  });

  test("a row keeps its gameweek's state: live until the gameweek is final", async () => {
    const w = await world();
    await w.entry("Ace", BRO_SQUAD);
    await patchGameweek(w, 1, { state: "live" });
    await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null });
    expect(await rowsOf(w, 1)).toMatchObject([{ state: "live" }]);
    await patchGameweek(w, 1, { state: "final" });
    await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null });
    expect(await rowsOf(w, 1)).toMatchObject([{ state: "final" }]);
  });

  test("past one page of entries, each page runs on its own and no entry is lost at the boundary", async () => {
    vi.useFakeTimers();
    const w = await world();
    const ids: Id<"entries">[] = [];
    for (let i = 0; i < ENTRIES_PER_PAGE; i++) ids.push(await w.entry(`Manager ${i}`, T1_SQUAD));
    ids.push(await w.entry("Ace", BRO_SQUAD));
    expect(await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null })).toEqual({ stored: ENTRIES_PER_PAGE, isDone: false });
    await w.t.finishAllScheduledFunctions(vi.runAllTimers);
    const rows = await rowsOf(w, 1);
    expect(rows.map((row) => row.entry).sort()).toEqual([...ids].sort());
    expect(rows.find((row) => row.entry === ids.at(-1))!.points).toBe(48);
  });
});

describe("picks carried over from a Double Captain week (spec/04)", () => {
  /** BRO_SQUAD with Ucal, in the flex, the second Captain, Double Captain played in gameweek 1. */
  const TWO_CAPTAINS = BRO_SQUAD.map((row): Row => (row[3] === "Ucal" ? [row[0], row[1], row[2], row[3], true] : row));

  test("a manager who saved nothing since scores with one Captain, and so does everyone on the page", async () => {
    const w = await world();
    // Gameweek 1 is over, and the series is played in gameweek 2, whose picks nobody saved.
    await w.t.run(async (ctx) => {
      for (const [number, before] of [[1, MS_PER_DAY], [2, MS_PER_HOUR]] as const) {
        const row = (await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", w.season).eq("number", number)).unique())!;
        await ctx.db.patch(row._id, { deadline: OE_GAME_1.startedAt - before });
      }
    });
    const ace = await w.entry("Ace", TWO_CAPTAINS, 1, "Double Captain");
    const bea = await w.entry("Bea", BRO_SQUAD);
    await w.t.mutation(store, { season: w.season, gameweek: 2, cursor: null });
    const points = new Map((await rowsOf(w, 2)).map((row) => [row.entry, row.points]));
    expect(points.get(bea)).toBe(48);
    expect(points.get(ace)).toBe(48);
    const scored = await w.t.action(internal.gameweeks.pointsStore.weekPointsOf, { season: w.season, gameweek: 2, entry: ace });
    expect(scored.mine!.total).toBe(48);
    // The week it was played in still counts both.
    expect(await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null })).toEqual({ stored: 2, isDone: true });
  });
});

describe("the tie chain stored with each week (spec/08, Tables; #38)", () => {
  /** Three transfers stored for `entry` in `gameweek`. */
  const threeTransfers = ({ t }: World, entry: Id<"entries">, gameweek: number) =>
    t.run(async (ctx) => {
      const out = { team: "KRX", role: "top", handle: "Rich" } as const;
      const into = { team: "T1", role: "top", handle: "Zeus" } as const;
      for (const confirm of [1, 2, 3]) await ctx.db.insert("transfers", { entry, gameweek, confirm, out, in: into, outPrice: 0, inPrice: 0, outBuyPrice: 0 });
    });

  test("regular transfers count; an unlimited week's don't, as FPL leaves out a Wildcard's", async () => {
    const w = await world();
    const ace = await w.entry("Ace", BRO_SQUAD);
    // Gameweek 1 is the split's first and Ace's own: unlimited. Gameweek 2 has a limit.
    await threeTransfers(w, ace, 1);
    await threeTransfers(w, ace, 2);
    await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null });
    await w.t.mutation(store, { season: w.season, gameweek: 2, cursor: null });
    expect(await rowsOf(w, 1)).toMatchObject([{ transfers: 0 }]);
    expect(await rowsOf(w, 2)).toMatchObject([{ transfers: 3 }]);
  });

  test("the Captain's points, the multiplier included: Clozer's week as Points scores it, carried", async () => {
    const w = await world();
    const ace = await w.entry("Ace", BRO_SQUAD);
    await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null });
    const scored = await w.t.action(internal.gameweeks.pointsStore.weekPointsOf, { season: w.season, gameweek: 1, entry: ace });
    const clozer = scored.mine!.picks.find((one) => one.pick.handle === "Clozer")!.points;
    expect(clozer).toBeGreaterThan(0);
    expect(await rowsOf(w, 1)).toMatchObject([{ captainPoints: multiplied(clozer, LCK_2027.settings.carryMultiplier) }]);
  });

  test("the team's value: nine picks at ₩10m and ₩1.5m in the bank make ₩91.5m", async () => {
    const w = await world();
    const ace = await w.entry("Ace", BRO_SQUAD);
    await w.t.run((ctx) => ctx.db.patch(ace, { bank: 1.5 * WON_PER_M }));
    await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null });
    expect(await rowsOf(w, 1)).toMatchObject([{ teamValue: 9 * SQUAD_PRICE + 1.5 * WON_PER_M }]);
  });

  test("one whose team doesn't score yet stores 0 at every step", async () => {
    const w = await world();
    await w.entry("Cal", BRO_SQUAD, 2);
    await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null });
    expect(await rowsOf(w, 1)).toMatchObject([{ points: 0, transfers: 0, captainPoints: 0, teamValue: 0 }]);
  });
});

describe("a stats correction (spec/10; spec/11, Final; Craig, 8 Dec 2026, #662)", () => {
  /** Oracle's Elixir's file again with Clozer's game 1 kills corrected up by 5: he is Ace's Captain. */
  const correct = ({ t }: World) => {
    const clozer = gameOnePlayer("Clozer").raw;
    const rows = OE_FIXTURE_ROWS.map((row) => (row === clozer ? { ...row, kills: String(Number(row.kills) + 5) } : row));
    return t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: OE_FIXTURE_LEAGUE });
  };

  /** Gameweek 1 stored, corrected and stored again: Ace's Points total and the stored rows, before and after. */
  async function storedAround(state: "live" | "final") {
    const w = await world();
    const ace = await w.entry("Ace", BRO_SQUAD);
    await w.entry("Bea", T1_SQUAD);
    await patchGameweek(w, 1, { state });
    const read = async () => ({
      total: (await w.t.action(internal.gameweeks.pointsStore.weekPointsOf, { season: w.season, gameweek: 1, entry: ace })).mine!.total,
      rows: (await rowsOf(w, 1)).map(({ entry, points }) => ({ entry, points })),
    });
    await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null });
    const before = await read();
    const loaded = await correct(w);
    await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null });
    return { before, after: await read(), loaded };
  }

  test("in a week still open, it rescores the series", async () => {
    const { before, after, loaded } = await storedAround("live");
    expect(loaded.kept).toEqual([]);
    expect(after.total).toBeGreaterThan(before.total);
    expect(after.rows).not.toEqual(before.rows);
  });

  test("once the week is final, neither its points nor what its ranks read move", async () => {
    const { before, after, loaded } = await storedAround("final");
    expect(loaded.kept).toEqual(OE_FIXTURE_GAMES.map((game) => game.gameId));
    expect(after).toEqual(before);
  });

  test("once the week is final, a Leaguepedia page loaded again leaves its game as it stood", async () => {
    const w = await world();
    await patchGameweek(w, 1, { state: "final" });
    const gameId = OE_FIXTURE_GAMES[0]!.gameId;
    const key = leaguepediaGameKey(gameId);
    expect(await w.t.mutation(internal.feeds.load.loadLeaguepedia, { gameId, key, payload: leaguepediaPage(gameId), league: OE_FIXTURE_LEAGUE })).toEqual({ kept: true });
    expect(await w.t.run(async (ctx) => (await gameByOeId(ctx, gameId))!.matchDataKey ?? null)).toBeNull();
  });
});

describe("season and split totals from the stored rows (spec/08, Tables)", () => {
  const gameweeks = [
    { number: 1, split: 1 },
    { number: 2, split: 1 },
    { number: 3, split: 2 },
    { number: 4, split: 3 },
  ];

  test("the season is every row's points; each split its own gameweeks', 0 with none stored", () => {
    const rows = [
      { gameweek: 1, points: 48 },
      { gameweek: 2, points: -6 },
      { gameweek: 3, points: 30 },
    ];
    expect(pointsTotals(rows, gameweeks)).toEqual({
      season: 72,
      splits: [
        { split: 1, points: 42 },
        { split: 2, points: 30 },
        { split: 3, points: 0 },
      ],
    });
  });

  test("an entry's totals read from its stored weeks", async () => {
    const w = await world();
    const ace = await w.entry("Ace", BRO_SQUAD);
    await w.t.mutation(store, { season: w.season, gameweek: 1, cursor: null });
    const totals = await w.t.run(async (ctx) => entryTotals(ctx, (await ctx.db.get(ace))!));
    expect(totals.season).toBe(48);
    expect(totals.splits[0]).toEqual({ split: 1, points: 48 });
  });
});

describe("the gameweeks a move of the clock played games in", () => {
  const gameweeks = [
    { number: 1, deadline: 100 },
    { number: 2, deadline: 200 },
    { number: 3, deadline: 300 },
  ];

  test("from inside one gameweek to inside the next: both", () => {
    expect(gameweeksPlayed(gameweeks, 150, 250)).toEqual([1, 2]);
  });

  test("before the first deadline: none", () => {
    expect(gameweeksPlayed(gameweeks, 0, 99)).toEqual([]);
  });

  test("the last gameweek runs on with no next deadline", () => {
    expect(gameweeksPlayed(gameweeks, 350, 900)).toEqual([3]);
  });
});
