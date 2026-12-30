// The weekly saves' test world (weekStore.ts): sign-up's (signIn/store.setup.ts, which never imports
// this one), its manager signed up with SQUAD, and each weekly save as he sends it. Its name's two
// dots keep it out of the deployment. A test file using it mocks convex/world/teams with the made-up
// LEC, as weekStore.test.ts does.
import type { convexTest } from "convex-test";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";
import { api, internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { gameweeksOf } from "../gameweeks/gameweek";
import { settledGameweeksOf } from "../world/gameweekSettings";
import { world as signUpWorld } from "../signIn/store.setup";
import { pricedPickKey, pricedPickOf, requireSeasonById, type SeasonFile } from "../world/season";
import { LCK, MADE_UP_2027, TWO_SPLITS } from "../world/season.fixture";
import { storeMarkets } from "../world/markets";
import type { Pick, Squad } from "./squad";
import { storedWeek, transfersAt } from "./storedWeek";

/** The weekly calls: those the pages make are public, a lineup saved alone internal. */
export const week = {
  myWeek: api.squads.weekStore.myWeek,
  confirmTransfers: api.squads.weekStore.confirmTransfers,
  undoTransfers: api.squads.weekStore.undoTransfers,
  saveTeam: api.squads.weekStore.saveTeam,
  saveLineup: internal.squads.weekStore.saveLineup,
  playBuff: api.squads.weekStore.playBuff,
};
const at = (ms: number) => new Date(ms).toISOString();
/** A player's made-up first price, by handle. */
export const won = (handle: string) => MADE_UP_2027.prices[0]!.picks.find((p) => p.handle === handle)!.won;

/** Long enough ago that the gameweek after has loaded: past data/lck's loading minutes (spec/03). */
const LOADED = 2 * MS_PER_HOUR;

/** data/lck's 2027 season on the made-up prices, with three gameweeks a week apart, the first a day
 *  off; `splits` gives each gameweek's split. Each split starts on the made-up prices again, from its
 *  first gameweek (spec/02, Price moves). */
export function season(splits = [1, 1, 1]): SeasonFile {
  const [first] = MADE_UP_2027.prices;
  const starts = [...new Set(splits)].map((split) => splits.indexOf(split) + 1);
  return {
    ...MADE_UP_2027,
    prices: starts.map((fromGameweek) => ({ ...first!, fromGameweek })),
    splits: TWO_SPLITS,
    gameweeks: splits.map((split, i) => ({ number: i + 1, split, deadline: at(Date.now() + MS_PER_DAY + i * 7 * MS_PER_DAY), state: "toCome" as const })),
  };
}

export async function world(data = season()) {
  const { t, t1, seasonId, as, save } = await signUpWorld(data);
  const me = as();
  const { entry } = await save();
  const args = (gameweek: number) => ({ ...LCK, gameweek });
  return {
    t,
    t1,
    seasonId,
    as,
    save,
    me,
    entry,
    confirm: (gameweek: number, ...transfers: [Pick, Pick][]) =>
      me.mutation(week.confirmTransfers, { ...args(gameweek), transfers: transfers.map(([out, pickIn]) => ({ out, in: pickIn })) }),
    undo: (gameweek: number, confirm: number) => me.mutation(week.undoTransfers, { ...args(gameweek), confirm }),
    lineup: (gameweek: number, squad: Squad, captain: string, secondCaptain?: string) =>
      me.mutation(week.saveLineup, { ...args(gameweek), squad, captain, ...(secondCaptain === undefined ? {} : { secondCaptain }) }),
    buff: (gameweek: number, buff: string | null) => me.mutation(week.playBuff, { ...args(gameweek), buff }),
    /** Pick Team's Save: the lineup, the Captain and the buff together. */
    saveTeam: (gameweek: number, team: { squad: Squad; captain: string; secondCaptain?: string; buff: string | null }) => me.mutation(week.saveTeam, { ...args(gameweek), ...team }),
    myWeek: () => me.query(week.myWeek, LCK),
    saveSplitTeam: (gameweek: number, squad: Squad) => me.mutation(api.squads.splitBreakStore.saveSplitTeam, { ...args(gameweek), squad }),
    read: (gameweek: number) => weekOf(t, entry, gameweek),
    bank: () => t.run(async (ctx) => (await ctx.db.get(entry))!.bank),
    /** A price for `pick` from `fromGameweek`, as a move or a split's fresh prices store it, in place of one stored there. */
    price: (pick: Pick, fromGameweek: number, money: number) =>
      t.run(async (ctx) => {
        const key = pricedPickKey(pricedPickOf(pick));
        const rows = await ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", seasonId)).collect();
        const held = rows.find((row) => row.fromGameweek === fromGameweek && pricedPickKey(row) === key);
        if (held === undefined) await ctx.db.insert("prices", { season: seasonId, fromGameweek, ...pricedPickOf(pick), won: money });
        else await ctx.db.patch(held._id, { won: money });
        await storeMarkets(ctx, seasonId, fromGameweek);
      }),
    /** Moves gameweek `number`'s deadline `ago` into the past, the week after loaded by default, and
     *  every earlier one an hour apart before it. */
    pass: (number: number, ago = LOADED) =>
      t.run(async (ctx) => {
        for (const row of await ctx.db.query("gameweeks").collect()) {
          if (row.number <= number) await ctx.db.patch(row._id, { deadline: Date.now() - ago - MS_PER_HOUR * (number - row.number) });
        }
      }),
  };
}

/** An entry's week as `gameweek` reads it, its buy prices as an object, as a run returns them. */
export const weekOf = (t: ReturnType<typeof convexTest>, entry: Id<"entries">, gameweek: number) =>
  t.run(async (ctx) => {
    const read = await storedWeek(ctx, entry, await gameweeksOf(ctx, (await ctx.db.get(entry))!.season), gameweek);
    return read && { ...read, buyPrices: Object.fromEntries(read.buyPrices) };
  });

/** An entry's free transfers and hits for `gameweek`, its season read for it. */
export async function weekTransfers(ctx: QueryCtx, entry: Doc<"entries">, gameweek: number) {
  const { season, competition } = await requireSeasonById(ctx, entry.season, `Entry ${entry._id}`);
  const { free, hits, hit } = await transfersAt(ctx, await settledGameweeksOf(ctx, season), entry, gameweek, competition.timeZone);
  return { free, hits, hit };
}
