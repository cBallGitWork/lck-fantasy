// Stored points' test world, for pointsStore.test.ts and entryGameweeks.test.ts: BRION v DRX loaded as
// gameweek 1 of the LCK's 2027 season, and squads to enter in it.
import { convexTest, type TestConvex } from "convex-test";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { DRX, OE_FIXTURE_GAMES, OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS, OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import schema from "../schema";
import { modules } from "../test.setup";
import { lckOeId, storeTeam } from "../world/teams.fixture";
import { pickKey, type Pick } from "../squads/squad";
import { LCK_2027, pickOfPrice, priceRowsOf } from "../world/season";
import { withBenchBoost } from "../world/season.fixture";
import { storeMarkets } from "../world/markets";
import { WON_PER_M } from "../../shared/money";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";
import { patchGameweek } from "./gameweek.setup";

/** DRX's 2025 team stands in for Kiwoom DRX, KRX, whose Oracle's Elixir id is 2026's. */
export const KRX_OE_ID = lckOeId("KRX");

type Slot = "top" | "jungle" | "mid" | "bot" | "support" | "flex" | "coach" | "bench";
/** A pick: its slot, team code, role and handle (none for the coach), and whether he is Captain. */
export type Row = [Slot, string, string, string?, boolean?];

/** HANJIN BRION's five and its coach, a KRX flex, and two KRX players on the bench; Clozer is Captain. */
export const BRO_SQUAD: Row[] = [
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
export const T1_SQUAD: Row[] = [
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

/** Every pick of both squads costs ₩10m from gameweek 1, in place of any price the season file gives
 *  him, so a squad of nine is worth ₩90m. */
export const SQUAD_PRICE = 10 * WON_PER_M;

/** Every stored series' settled stats counted as in, with no Leaguepedia page loaded: each is final, long over. */
export const settleAll = (t: TestConvex<typeof schema>) =>
  t.run(async (ctx) => {
    for (const { _id } of await ctx.db.query("series").collect()) await ctx.db.patch(_id, { settledStatsIn: true, waiting: [] });
  });

/** BRION v KRX again, the same games `later` than the first series, loaded as the file would send them and settled;
 *  its games up to `games` alone for a file read part-way through it, and from `from` for the rest played another day. */
export const loadSecondSeries = (t: TestConvex<typeof schema>, later: number, games = OE_FIXTURE_GAMES.length, from = 0): Promise<void> =>
  loadCopies(t, "second", OE_FIXTURE_GAMES.slice(from, games).map((_, i) => ({ game: from + i, later })));

/** A copy of the fixture's game `game` (0 for its game 1, which BRION won; KRX won the other two), `later` than it,
 *  numbered `number` in its series, else as the fixture numbers it. */
export interface GameCopy {
  game: number;
  later: number;
  number?: number;
}

/** BRION v KRX, `copies` of the fixture's games loaded as the file would send them and settled, their ids marked
 *  `name`: a series of any score. */
export async function loadCopies(t: TestConvex<typeof schema>, name: string, copies: readonly GameCopy[]): Promise<void> {
  const rows = copies.flatMap(({ game, later, number }) =>
    OE_FIXTURE_ROWS.filter((row) => row.gameid === OE_FIXTURE_GAMES[game]!.gameId).map((row) => ({
      ...row,
      gameid: number === undefined ? `${row.gameid}-${name}` : `${row.gameid}-${name}-${number}`,
      game: number === undefined ? row.game! : String(number),
      teamid: row.teamid === DRX ? KRX_OE_ID : row.teamid!,
      date: new Date(Date.parse(`${row.date}Z`) + later).toISOString().slice(0, 19).replace("T", " "),
    })),
  );
  await t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: OE_FIXTURE_LEAGUE });
  await settleAll(t);
}

/** BRION v DRX loaded and final, as gameweek 1 of the LCK's 2027 season, DRX's row as KRX's, and both squads priced.
 *  Bench Boost can be played beside the season's own buffs, for the tests of its kept effect. */
export async function world() {
  const t = convexTest(schema, modules);
  const season = await t.mutation(internal.world.season.loadSeason, { data: withBenchBoost(LCK_2027) });
  await t.run(async (ctx) => {
    const picks = new Map([...BRO_SQUAD, ...T1_SQUAD].map(([, team, role, handle]) => {
      const priced = { team, role: role as Pick["role"], handle };
      return [pickKey(pickOfPrice(priced)), priced];
    }));
    for (const row of await priceRowsOf(ctx, season)) if (picks.has(pickKey(pickOfPrice(row)))) await ctx.db.delete(row._id);
    for (const priced of picks.values()) await ctx.db.insert("prices", { season, fromGameweek: 1, ...priced, won: SQUAD_PRICE });
    await storeMarkets(ctx, season);
  });
  await t.mutation(internal.feeds.load.loadOracleElixir, { rows: OE_FIXTURE_ROWS, league: OE_FIXTURE_LEAGUE });
  await settleAll(t);
  const { series, t1 } = await t.run(async (ctx) => {
    const drx = (await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", DRX)).unique())!;
    await ctx.db.patch(drx._id, { oeId: KRX_OE_ID });
    const t1 = await storeTeam(ctx, "T1");
    return { series: (await ctx.db.query("series").first())!._id, t1 };
  });
  await patchGameweek(t, season, 1, { deadline: OE_GAME_1.startedAt - MS_PER_HOUR });
  await patchGameweek(t, season, 2, { deadline: OE_GAME_1.startedAt + MS_PER_DAY });
  const entry = (name: string, rows: Row[], firstGameweek = 1, buff?: string) =>
    t.run(async (ctx) => {
      const manager = await ctx.db.insert("managers", { account: name, country: "South Korea", agreed: { at: 0, version: "test" } });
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

/** Four transfers stored for `entry` in `gameweek`, a confirm each, none netting with another. */
export const fourTransfers = (t: TestConvex<typeof schema>, entry: Id<"entries">, gameweek: number) =>
  t.run(async (ctx) => {
    const swaps = [
      [{ team: "KRX", role: "top", handle: "Rich" }, { team: "T1", role: "top", handle: "Zeus" }],
      [{ team: "KRX", role: "jungle", handle: "Sponge" }, { team: "T1", role: "jungle", handle: "Guwon" }],
      [{ team: "BRO", role: "top", handle: "Morgan" }, { team: "T1", role: "top", handle: "Doran" }],
      [{ team: "BRO", role: "jungle", handle: "HamBak" }, { team: "T1", role: "jungle", handle: "Oner" }],
    ] as const;
    for (const [i, [out, into]] of swaps.entries()) {
      await ctx.db.insert("transfers", { entry, gameweek, confirm: i + 1, out, in: into, outPrice: 0, inPrice: 0, outBuyPrice: 0 });
    }
  });
