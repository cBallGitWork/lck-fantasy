// The weekly saves' test world (weekStore.ts): data/lck's 2027 season, one manager signed in with a
// squad, and each save as he sends it. Its name's two dots keep it out of the deployment. A test file
// using it mocks convex/world/teams with the made-up LEC, as weekStore.test.ts does.
import { convexTest } from "convex-test";
import { WON_PER_M } from "../../shared/money";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";
import { api, internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { gameweeksOf } from "../gameweeks/gameweek";
import schema from "../schema";
import { modules, signedInAs } from "../test.setup";
import { pricedPickOf, requireSeasonById, type SeasonFile } from "../world/season";
import { MADE_UP_2027 } from "../world/season.fixture";
import { lckOeId } from "../world/teams.fixture";
import type { Pick, Squad } from "./squad";
import { storedWeek, transfersAt } from "./storedWeek";

export const week = internal.squads.weekStore;
export const LCK = { competition: "LCK", year: 2027 };
export const ACCOUNT = "craig";
const at = (ms: number) => new Date(ms).toISOString();
export const player = (id: string, teamId: string, role: Pick["role"]): Pick => ({ id, teamId, role });
export const m = (won: number) => won * WON_PER_M;
/** A player's made-up first price, by handle. */
export const won = (handle: string) => MADE_UP_2027.prices[0]!.picks.find((p) => p.handle === handle)!.won;

export const zeus = player("Zeus", "HLE", "top");
export const oner = player("Oner", "T1", "jungle");
export const faker = player("Faker", "T1", "mid");
export const ruler = player("Ruler", "GEN", "bot");
export const delight = player("Delight", "HLE", "support");
export const clozer = player("Clozer", "BRO", "mid");
export const kt = player("KT", "KT", "coach");
export const clear = player("Clear", "BFX", "top");
export const hype = player("Hype", "KRX", "bot");
export const scout = player("Scout", "NS", "mid");
export const kingen = player("Kingen", "NS", "top");
export const diable = player("Diable", "BFX", "bot");
export const kellin = player("Kellin", "BFX", "support");

// ₩94m of 100: a bank of 6. Faker, the priciest starter, is Captain.
export const SQUAD: Squad = {
  starters: [
    { slot: "top", pick: zeus },
    { slot: "jungle", pick: oner },
    { slot: "mid", pick: faker },
    { slot: "bot", pick: ruler },
    { slot: "support", pick: delight },
    { slot: "flex", pick: clozer },
    { slot: "coach", pick: kt },
  ],
  bench: [clear, hype],
};

/** Long enough ago that the gameweek after has loaded: past data/lck's loading minutes (spec/03). */
const LOADED = 2 * MS_PER_HOUR;

/** data/lck's 2027 season on the made-up prices, with three gameweeks a week apart, the first a day
 *  off; `splits` gives each gameweek's split. */
export function season(splits = [1, 1, 1]): SeasonFile {
  return {
    ...MADE_UP_2027,
    splits: [{ number: 1, name: "Split 1" }, { number: 2, name: "Split 2" }],
    gameweeks: splits.map((split, i) => ({ number: i + 1, split, deadline: at(Date.now() + MS_PER_DAY + i * 7 * MS_PER_DAY), state: "toCome" as const })),
  };
}

export async function world(data = season()) {
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, { data });
  const t1 = await t.run((ctx) => ctx.db.insert("teams", { name: "T1", oeId: lckOeId("T1") }));
  const me = signedInAs(t, ACCOUNT);
  const { entry } = await me.mutation(api.signIn.store.saveNewTeam, {
    ...LCK,
    squad: SQUAD,
    teamName: "Baron Steal FC",
    favouriteTeam: t1,
    country: "GB",
    agreedVersion: "2026-11-18",
  });
  const args = (gameweek: number) => ({ ...LCK, gameweek });
  return {
    t,
    t1,
    me,
    entry,
    confirm: (gameweek: number, ...transfers: [Pick, Pick][]) =>
      me.mutation(week.confirmTransfers, { ...args(gameweek), transfers: transfers.map(([out, pickIn]) => ({ out, in: pickIn })) }),
    undo: (gameweek: number, confirm: number) => me.mutation(week.undoTransfers, { ...args(gameweek), confirm }),
    lineup: (gameweek: number, squad: Squad, captain: string, secondCaptain?: string) =>
      me.mutation(week.saveLineup, { ...args(gameweek), squad, captain, ...(secondCaptain === undefined ? {} : { secondCaptain }) }),
    buff: (gameweek: number, buff: string | null) => me.mutation(week.playBuff, { ...args(gameweek), buff }),
    saveSplitTeam: (gameweek: number, squad: Squad) => me.mutation(internal.squads.splitBreakStore.saveSplitTeam, { ...args(gameweek), squad }),
    read: (gameweek: number) => weekOf(t, entry, gameweek),
    bank: () => t.run(async (ctx) => (await ctx.db.get(entry))!.bank),
    /** A price for `pick` from `fromGameweek`, as a move or a split's fresh prices store it. */
    price: (pick: Pick, fromGameweek: number, money: number) =>
      t.run(async (ctx) => {
        const { _id } = (await ctx.db.query("seasons").first())!;
        await ctx.db.insert("prices", { season: _id, fromGameweek, ...pricedPickOf(pick), won: money });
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
    const read = await storedWeek(ctx, entry, gameweek);
    return read && { ...read, buyPrices: Object.fromEntries(read.buyPrices) };
  });

/** An entry's free transfers and hits for `gameweek`, its season read for it. */
export async function weekTransfers(ctx: QueryCtx, entry: Doc<"entries">, gameweek: number) {
  const { season, competition } = await requireSeasonById(ctx, entry.season, `Entry ${entry._id}`);
  const { free, hits, hit } = await transfersAt(ctx, season, await gameweeksOf(ctx, entry.season), entry, gameweek, competition.timeZone);
  return { free, hits, hit };
}
