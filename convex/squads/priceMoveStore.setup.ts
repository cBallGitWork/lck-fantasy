// A season set up for the price move's tests (convex/squads/priceMoveStore.ts): its managers and squads,
// BRION v DRX's stored games, and the prices a move stores.
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { DRX, OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS, OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { newEntry, world, type T } from "../leagues/store.setup";
import { MADE_UP_2027 } from "../world/season.fixture";
import { lckOeId } from "../world/teams.fixture";
import { fullStrengthLine } from "./squads.fixture";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";

export const movePrices = internal.squads.priceMoveStore.movePrices;
const FIRST = MADE_UP_2027.prices[0]!.picks;
export const PRICE_LINES = [fullStrengthLine(1)];
/** A price row's pick by handle, or a coach by its team's code. */
export const pick = (name: string) => FIRST.find((p) => p.handle === name || (p.role === "coach" && p.team === name))!;

/** Gameweeks 1 to 3's deadlines an hour ago and split 1's line stored, `managers` entries, and their
 *  squads saved at gameweek 1. */
export async function season(managers: number, squad: string[]) {
  const { t, t1, lck } = await world();
  await t.run(async (ctx) => {
    await ctx.db.patch(lck, { priceLines: PRICE_LINES });
    for (const gameweek of await ctx.db.query("gameweeks").collect()) if (gameweek.number <= 3) await ctx.db.patch(gameweek._id, { deadline: Date.now() - MS_PER_HOUR });
  });
  const entries: Id<"entries">[] = [];
  for (let i = 0; i < managers; i++) entries.push(await newEntry(t, `Team ${i}`, "South Korea", t1, lck));
  for (const entry of entries) await save(t, entry, 1, squad);
  return { t, t1, lck, entries };
}

/** BRION v DRX stored as gameweek 1's series, DRX's team as KRX's; gameweeks 2 and 3 a day and two
 *  after, with no series. */
export async function seasonWithGames() {
  const { t, lck } = await season(0, []);
  await t.mutation(internal.feeds.load.loadOracleElixir, { rows: OE_FIXTURE_ROWS, league: OE_FIXTURE_LEAGUE });
  await t.run(async (ctx) => {
    const drx = (await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", DRX)).unique())!;
    await ctx.db.patch(drx._id, { oeId: lckOeId("KRX") });
    for (const gameweek of await ctx.db.query("gameweeks").collect()) {
      if (gameweek.number <= 3) await ctx.db.patch(gameweek._id, { deadline: OE_GAME_1.startedAt - MS_PER_HOUR + (gameweek.number - 1) * MS_PER_DAY });
    }
  });
  return { t, lck };
}

/** An entry's squad saved for a gameweek. */
export const save = (t: T, entry: Id<"entries">, gameweek: number, names: string[]) =>
  t.run(async (ctx) => {
    for (const name of names) {
      const { won, ...priced } = pick(name);
      await ctx.db.insert("picks", { entry, gameweek, slot: "bench", ...priced, captain: false, buyPrice: won });
    }
  });

/** The price rows stored from a gameweek. */
export const rowsFrom = (t: T, lck: Id<"seasons">, gameweek: number) =>
  t.run((ctx) => ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", lck).eq("fromGameweek", gameweek)).collect());

/** The prices stored from a gameweek, by handle or coach's team. */
export async function storedFrom(t: T, lck: Id<"seasons">, gameweek: number) {
  return new Map((await rowsFrom(t, lck, gameweek)).map((row) => [row.handle ?? row.team, row.won]));
}

export const move = (t: T, lck: Id<"seasons">, gameweek: number) => t.action(movePrices, { season: lck, gameweeks: [gameweek] });
