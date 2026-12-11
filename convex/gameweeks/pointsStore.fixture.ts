// Stored points' test world, for pointsStore.test.ts and entryGameweeks.test.ts: BRION v DRX loaded as
// gameweek 1 of the LCK's 2027 season, and squads to enter in it.
import { convexTest } from "convex-test";
import { internal } from "../_generated/api";
import { DRX, OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS, OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import schema from "../schema";
import { modules } from "../test.setup";
import { lckOeId } from "../world/teams.fixture";
import { pickKey, type Pick } from "../squads/squad";
import { pickOfPrice, priceRowsOf } from "../world/season";
import { WON_PER_M } from "../../shared/money";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";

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

/** BRION v DRX loaded, as gameweek 1 of the LCK's 2027 season, DRX's row as KRX's, and both squads priced. */
export async function world() {
  const t = convexTest(schema, modules);
  const season = await t.mutation(internal.world.season.loadSeason, {});
  await t.run(async (ctx) => {
    const picks = new Map([...BRO_SQUAD, ...T1_SQUAD].map(([, team, role, handle]) => {
      const priced = { team, role: role as Pick["role"], handle };
      return [pickKey(pickOfPrice(priced)), priced];
    }));
    for (const row of await priceRowsOf(ctx, season)) if (picks.has(pickKey(pickOfPrice(row)))) await ctx.db.delete(row._id);
    for (const priced of picks.values()) await ctx.db.insert("prices", { season, fromGameweek: 1, ...priced, won: SQUAD_PRICE });
  });
  await t.mutation(internal.feeds.load.loadOracleElixir, { rows: OE_FIXTURE_ROWS, league: OE_FIXTURE_LEAGUE });
  const { series, t1 } = await t.run(async (ctx) => {
    const drx = (await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", DRX)).unique())!;
    await ctx.db.patch(drx._id, { oeId: KRX_OE_ID });
    const t1 = await ctx.db.insert("teams", { name: "T1", oeId: lckOeId("T1") });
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
