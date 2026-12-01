import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { DRX, OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS, OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import schema from "../schema";
import { modules } from "../test.setup";
import { ENTRIES_PER_PAGE, storedGameweek } from "./pointsStore";
import { LCK_2027, type SeasonFile } from "../world/season";
import lckTeams from "../../data/lck/teams.json";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";

const store = internal.gameweeks.pointsStore;

/** DRX's 2025 team stands in for Kiwoom DRX, KRX, whose Oracle's Elixir id is 2026's. */
const KRX_OE_ID = lckTeams.teams.find((team) => team.code === "KRX")!.oeId;

type Slot = "top" | "jungle" | "mid" | "bot" | "support" | "flex" | "coach" | "bench";
/** A pick: its slot, team code, role and handle (none for the coach), and whether he is Captain. */
type Row = [Slot, string, string, string?, boolean?];

/** HANJIN BRION's five and its coach, a KRX flex, and two KRX players on the bench; Clozer is Captain. */
const BRO_SQUAD: Row[] = [
  ["top", "BRO", "top", "Morgan"],
  ["jungle", "BRO", "jungle", "HamBak"],
  ["mid", "BRO", "mid", "Clozer", true],
  ["bot", "BRO", "bot", "Hype"],
  ["support", "BRO", "support", "Pollu"],
  ["flex", "KRX", "mid", "Ucal"],
  ["coach", "BRO", "coach"],
  ["bench", "KRX", "top", "Rich"],
  ["bench", "KRX", "jungle", "Sponge"],
];

/** T1's, nobody in the series: Faker is Captain. */
const T1_SQUAD: Row[] = [
  ["top", "T1", "top", "Doran"],
  ["jungle", "T1", "jungle", "Oner"],
  ["mid", "T1", "mid", "Faker", true],
  ["bot", "T1", "bot", "Gumayusi"],
  ["support", "T1", "support", "Keria"],
  ["flex", "T1", "bot", "Smash"],
  ["coach", "T1", "coach"],
  ["bench", "T1", "top", "Zeus"],
  ["bench", "T1", "jungle", "Guwon"],
];

/** BRION v DRX loaded, as gameweek 1 of the LCK's 2027 season, DRX's row as KRX's. */
async function world() {
  const t = convexTest(schema, modules);
  const season = await t.mutation(internal.world.season.loadSeason, {});
  await t.mutation(internal.feeds.load.loadOracleElixir, { rows: OE_FIXTURE_ROWS, league: OE_FIXTURE_LEAGUE });
  const { series, t1 } = await t.run(async (ctx) => {
    const drx = (await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", DRX)).unique())!;
    await ctx.db.patch(drx._id, { oeId: KRX_OE_ID });
    const t1 = await ctx.db.insert("teams", { name: "T1", oeId: lckTeams.teams.find((team) => team.code === "T1")!.oeId });
    for (const [number, deadline] of [[1, OE_GAME_1.startedAt - MS_PER_HOUR], [2, OE_GAME_1.startedAt + MS_PER_DAY]]) {
      const row = (await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).eq("number", number!)).unique())!;
      await ctx.db.patch(row._id, { deadline: deadline! });
    }
    return { series: (await ctx.db.query("series").first())!._id, t1 };
  });
  const entry = (name: string, rows: Row[], firstGameweek = 1, buff?: string) =>
    t.run(async (ctx) => {
      const manager = await ctx.db.insert("managers", { account: name, country: "KR", agreed: { at: 0, version: "test" } });
      const id = await ctx.db.insert("entries", { manager, season, teamName: name, favouriteTeam: t1, firstGameweek, bank: 0 });
      let bench = 0;
      for (const [slot, team, role, handle, captain] of rows) {
        const benchOrder = slot === "bench" ? ++bench : undefined;
        await ctx.db.insert("picks", { entry: id, gameweek: firstGameweek, slot, benchOrder, team, role: role as never, handle, captain: captain ?? false, buyPrice: 0 });
      }
      if (buff !== undefined) await ctx.db.insert("buffPlays", { entry: id, gameweek: firstGameweek, buff });
      return id;
    });
  return { t, season, series, entry };
}

describe("a series' points from stored games (#503)", () => {
  test("each pick's game points and series points, a coach matched by its team's code", async () => {
    const { t, season, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    const week = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace });
    const of = (handle: string) => week.mine!.picks.find((one) => (one.pick.handle ?? one.pick.team) === handle)!;
    // Morgan, top: 5/0/6 ahead at 15 is 2 + 1 + 1 + 1 = 5; 1/2/3 is 0; 4/4/7 ahead is 2 + 1 − 1 + 1 = 3.
    // His best 2, 5 and 3, make 8.
    expect(of("Morgan").series).toMatchObject([{ games: [5, 0, 3], points: 8 }]);
    // BRION's coach: game 1's first tower, most drakes and most barons, 3; the series lost, −1.
    expect(of("BRO")).toMatchObject({ pick: { team: "BRO", role: "coach" }, series: [{ games: [3, 0, 0], points: 2 }], points: 2 });
    // KRX's Ucal, by the role he played: 0/4/1 at mid is −1.
    expect(of("Ucal").series).toMatchObject([{ games: [-1, 4, 5], points: 9 }]);
    // Clozer, Captain: 6 ×1.5 is 9, so the week is the starters' 45 and 3 more.
    expect(week.mine!.total).toBe(48);
  });

  test("a pick nobody stored a game for has no series and no points", async () => {
    const { t, season, entry } = await world();
    const bea = await entry("Bea", T1_SQUAD);
    const week = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: bea });
    expect(week.mine!.picks.find((one) => one.pick.handle === "Faker")).toMatchObject({ series: [], points: 0 });
  });

  test("the scoring table is the gameweek's data: a line's value changed, the stored games score by it", async () => {
    const { t, season, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    const before = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace });
    await t.run(async (ctx) => {
      const row = (await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season).eq("number", 1)).unique())!;
      const { settings, stages } = row.ranUnder!;
      const player = { ...settings.scoring.player, deathless: { on: true, points: 4 } };
      await ctx.db.patch(row._id, { ranUnder: { settings: { ...settings, scoring: { ...settings.scoring, player } }, stages } });
    });
    const after = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace });
    const morgan = (week: typeof before) => week.mine!.picks.find((one) => one.pick.handle === "Morgan")!.points;
    // Morgan's game 1 was deathless: 3 more points.
    expect(morgan(after)).toBe(morgan(before) + 3);
  });

  test("a team in the series with no code in data is said so", async () => {
    const { t, season, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    await t.run(async (ctx) => {
      const krx = (await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", KRX_OE_ID)).unique())!;
      await ctx.db.patch(krx._id, { oeId: "oe:team:in-no-competition" });
    });
    await expect(t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace })).rejects.toThrow("has no code in data");
  });
});

/** data/lck's season loaded again with `change` made to its settings, gameweeks 1 and 2 at `world`'s
 *  deadlines, both passed. */
async function reloaded(t: Awaited<ReturnType<typeof world>>["t"], change: (settings: SeasonFile["settings"]) => void) {
  const data = structuredClone(LCK_2027);
  change(data.settings);
  data.gameweeks[0]!.deadline = new Date(OE_GAME_1.startedAt - MS_PER_HOUR).toISOString();
  data.gameweeks[1]!.deadline = new Date(OE_GAME_1.startedAt + MS_PER_DAY).toISOString();
  await t.mutation(internal.world.season.loadSeason, { data });
}

describe("a closed gameweek keeps the settings it ran under (spec/10, Stages and their settings)", () => {
  test("the hit changed from −6 to −4 after gameweek 2 closes: its points don't move", async () => {
    const { t, season, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    // Three transfers in gameweek 2, after gameweek 1's unlimited: 2 free and one hit.
    await t.run(async (ctx) => {
      const swaps = [
        [{ team: "KRX", role: "top", handle: "Rich" }, { team: "T1", role: "top", handle: "Zeus" }],
        [{ team: "KRX", role: "jungle", handle: "Sponge" }, { team: "T1", role: "jungle", handle: "Guwon" }],
        [{ team: "BRO", role: "top", handle: "Morgan" }, { team: "T1", role: "top", handle: "Doran" }],
      ] as const;
      for (const [i, [out, into]] of swaps.entries()) {
        await ctx.db.insert("transfers", { entry: ace, gameweek: 2, confirm: i + 1, out, in: into, outPrice: 0, inPrice: 0, outBuyPrice: 0 });
      }
    });
    const week2 = () => t.action(store.weekPointsOf, { season, gameweek: 2, entry: ace });
    // Nobody plays in gameweek 2: the hit alone.
    expect((await week2()).mine!.total).toBe(-6);
    await reloaded(t, (settings) => {
      settings.transfers.hitPoints = 4;
    });
    expect((await week2()).mine!.total).toBe(-6);
  });

  test("a scoring line changed after gameweek 1 closes: its points don't move", async () => {
    const { t, season, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    const before = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace });
    await reloaded(t, (settings) => {
      settings.scoring.player.deathless = { on: true, points: 4 };
    });
    expect(await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace })).toEqual(before);
  });
});

describe("the Series line from stored games (spec/12, Series page)", () => {
  test("You is your starters' and coach's plain points from the series; the Average is over every scoring manager", async () => {
    const { t, season, series, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    await entry("Bea", T1_SQUAD);
    await entry("Cal", BRO_SQUAD, 2);
    // Morgan 8, HamBak 5, Clozer 6 with no ×1.5, Hype 8, Pollu 7, Ucal 9 and the coach 2: 45. Bea
    // has nobody in it, 0; Cal joins in gameweek 2 and is left out: 45 / 2 rounds down to 22.
    expect(await t.action(store.seriesLineOf, { season, series, entry: ace })).toEqual({ you: 45, average: 22 });
  });

  test("Bench Boost: the bench's plain points count too (Craig, 28 Nov 2026)", async () => {
    const { t, season, series, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD, 1, "Bench Boost");
    // Rich 4 and Sponge 2 on the bench.
    expect(await t.action(store.seriesLineOf, { season, series, entry: ace })).toMatchObject({ you: 51 });
  });

  test("signed out, or before your team scores, the Average alone", async () => {
    const { t, season, series, entry } = await world();
    await entry("Ace", BRO_SQUAD);
    const cal = await entry("Cal", BRO_SQUAD, 2);
    expect(await t.action(store.seriesLineOf, { season, series })).toEqual({ you: null, average: 45 });
    expect(await t.action(store.seriesLineOf, { season, series, entry: cal })).toEqual({ you: null, average: 45 });
  });
});

describe("Points' week Average and average Captain (spec/12, Points; Craig, 30 Nov 2026)", () => {
  test("over every manager whose team scores that week, a late joiner left out and one with nobody playing as 0", async () => {
    const { t, season, entry } = await world();
    const ace = await entry("Ace", BRO_SQUAD);
    await entry("Bea", T1_SQUAD);
    await entry("Cal", BRO_SQUAD, 2);
    const week = await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace });
    // Ace 48 and Bea 0: 24. Captains: Clozer's 6 ×1.5 is 9, Faker played no game, 0: 4.
    expect(week).toMatchObject({ average: 24, captain: 4 });
  });

  test("under Double Captain only the first Captain counts towards the average Captain", async () => {
    const { t, season, entry } = await world();
    const twoCaptains = BRO_SQUAD.map((row): Row => (row[3] === "Hype" ? ["bot", "BRO", "bot", "Hype", true] : row));
    await entry("Ace", twoCaptains, 1, "Double Captain");
    // Clozer, stored first, 6 ×1.5 is 9; Hype's 8 is left out.
    expect(await t.action(store.weekPointsOf, { season, gameweek: 1 })).toMatchObject({ captain: 9 });
  });

  test("no entry, no breakdown", async () => {
    const { t, season } = await world();
    expect((await t.action(store.weekPointsOf, { season, gameweek: 1 })).mine).toBeNull();
  });
});

describe("one read for every manager (Convex's per-function read limit)", () => {
  /** `ctx` with its reads of the season row and of its gameweeks counted. */
  function counted(ctx: QueryCtx, season: Id<"seasons">) {
    const reads = { season: 0, gameweeks: 0 };
    const db = new Proxy(ctx.db, {
      get(target, prop) {
        if (prop === "get") {
          return (...args: unknown[]) => {
            if (args.includes(season)) reads.season++;
            return (target.get as (...a: unknown[]) => unknown)(...args);
          };
        }
        if (prop === "query") {
          return (table: "gameweeks") => {
            if (table === "gameweeks") reads.gameweeks++;
            return target.query(table);
          };
        }
        const value = Reflect.get(target, prop) as unknown;
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    return { ctx: { ...ctx, db } as QueryCtx, reads };
  }

  test("the season and its gameweeks are read as often for ten managers as for one", async () => {
    const { t, season, entry } = await world();
    const reads = () =>
      t.run(async (ctx) => {
        const watched = counted(ctx, season);
        await storedGameweek(watched.ctx, season, 1, { cursor: null, numItems: ENTRIES_PER_PAGE });
        return watched.reads;
      });
    await entry("Ace", BRO_SQUAD);
    const one = await reads();
    for (let i = 0; i < 9; i++) await entry(`Manager ${i}`, T1_SQUAD);
    expect(await reads()).toEqual(one);
  });

  test("past one page of managers, the averages count every page and yours is found on the last", async () => {
    const { t, season, series, entry } = await world();
    for (let i = 0; i < ENTRIES_PER_PAGE; i++) await entry(`Manager ${i}`, T1_SQUAD);
    const ace = await entry("Ace", BRO_SQUAD);
    const managers = ENTRIES_PER_PAGE + 1;
    const first = await t.query(store.weekPointsPage, { season, gameweek: 1, entry: ace, paginationOpts: { cursor: null, numItems: ENTRIES_PER_PAGE } });
    expect(first).toMatchObject({ isDone: false, mine: null });
    // Ace's 48 and a page of T1 managers' 0; Clozer's 9 as Captain the only Captain's points.
    expect(await t.action(store.weekPointsOf, { season, gameweek: 1, entry: ace })).toMatchObject({
      average: Math.floor(48 / managers),
      captain: Math.floor(9 / managers),
      mine: { total: 48 },
    });
    expect(await t.action(store.seriesLineOf, { season, series, entry: ace })).toEqual({ you: 45, average: Math.floor(45 / managers) });
  });
});

