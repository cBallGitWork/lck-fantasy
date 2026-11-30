// A manager's week saved (#523): transfers confirmed and undone, the lineup and Captain, and a buff,
// each before the gameweek's deadline. Each checks the pure rules (spec/01, 03, 04, 06), then writes
// the gameweek's picks and what was spent. Real and test managers alike call these and nothing else.
// Internal until Convex Auth is wired: the signed-in account is passed in, as for Save team.
import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, type MutationCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { entryOf, pick, season as seasonArgs, squad as squadArg } from "../signIn/store";
import { pickOfPrice, pricedPickOf, pricesFor, requireSeason } from "../world/season";
import { bankAfterTransfers, priceOf, requirePrice, type Prices } from "./budget";
import { buffProblems, type BuffProblem } from "./buffs";
import { armbandProblems, type Armband, type ArmbandProblem } from "./carry";
import { allPicks, pickKey, pickKeysOf, squadProblems, STARTER_SLOTS, type Squad, type SquadProblem } from "./squad";
import { arrangeByRole, transferProblems, type TransferProblem } from "./squadAfterTransfers";
import { gameweeksOf, storedWeek, transferWeek, transfersIn, weekRules, weekTransfers, writeWeek, type StoredWeek } from "./storedWeek";
import { transfersOpen } from "./transfers";

/** Why a save was refused, for the screen to say; never a silent no. */
export type WeekRefusal =
  | { rule: "noEntry" }
  /** The gameweek's deadline has passed: nothing sent now changes it. */
  | { rule: "deadlinePassed"; gameweek: number }
  /** An earlier gameweek's deadline is still to come. */
  | { rule: "notOpen"; gameweek: number }
  /** Between the splits, until `opensAt` (spec/03). */
  | { rule: "transfersLocked"; opensAt: number }
  | { rule: "transfers"; problems: TransferProblem[] }
  | { rule: "unpriced"; pickId: string }
  /** The bank the confirm would leave, below what the stage allows. */
  | { rule: "overBudget"; bank: number }
  | { rule: "nothingToUndo" }
  | { rule: "notLatestConfirm"; latest: number }
  /** The lineup holds other picks than the squad. */
  | { rule: "notYourSquad" }
  | { rule: "lineup"; problems: (SquadProblem | ArmbandProblem)[] }
  /** A second Captain sent without Double Captain played, or none with it. */
  | { rule: "secondCaptain"; doubleCaptain: boolean }
  | { rule: "noSuchBuff"; buff: string }
  | { rule: "buff"; problems: BuffProblem[] }
  | { rule: "noBuffPlayed" };

const refuse = (refusal: WeekRefusal) => new ConvexError(refusal);

/** Who is saving, for which season, and the gameweek they are picking for. */
const weekArgs = { account: v.string(), ...seasonArgs, gameweek: v.number() };

/** The gameweek being picked for, refused once its deadline has passed or while an earlier one's is
 *  still to come; with the account's entry and its squad as it stands. */
async function openWeek(ctx: MutationCtx, args: { account: string; competition: string; year: number; gameweek: number }) {
  const at = await now(ctx);
  const { season } = await requireSeason(ctx, args.competition, args.year);
  const entry = await entryOf(ctx, args.account, season._id);
  if (entry === null) throw refuse({ rule: "noEntry" });
  const gameweeks = await gameweeksOf(ctx, season._id);
  const gameweek = gameweeks.find((one) => one.number === args.gameweek);
  if (gameweek === undefined) throw new Error(`No gameweek ${args.gameweek} in ${args.competition} ${args.year}.`);
  if (at >= gameweek.deadline) throw refuse({ rule: "deadlinePassed", gameweek: gameweek.number });
  const before = gameweeks.find((one) => one.number === gameweek.number - 1);
  if (before !== undefined && at < before.deadline) throw refuse({ rule: "notOpen", gameweek: gameweek.number });
  const stored = await storedWeek(ctx, entry._id, gameweek.number);
  if (stored === null) throw new Error(`Entry ${entry._id} has no squad for gameweek ${gameweek.number}.`);
  return { at, season, entry, gameweeks, gameweek, stored };
}

async function pricesAt(ctx: MutationCtx, season: Doc<"seasons">, gameweek: number): Promise<Prices> {
  return pricesFor(await ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", season._id)).collect(), gameweek);
}

/** The armband after the squad is arranged (spec/04): a Captain still starting keeps it; one sold or
 *  benched passes it to whoever now starts in his slot. A second Captain the first's pass landed on
 *  passes his own the same way. */
function passArmband(before: StoredWeek, after: Squad): Armband {
  const starting = new Set(after.starters.filter((s) => s.slot !== "coach").map((s) => s.pick.id));
  const holderOfSlot = (id: string) => {
    const slot = before.squad.starters.find((s) => s.slot !== "coach" && s.pick.id === id)?.slot;
    return after.starters.find((s) => s.slot === slot)!.pick.id;
  };
  const pass = (id: string) => (starting.has(id) ? id : holderOfSlot(id));
  const captain = pass(before.armband.captain);
  const { secondCaptain } = before.armband;
  if (secondCaptain === undefined) return { captain };
  const second = pass(secondCaptain);
  return { captain, secondCaptain: second === captain ? holderOfSlot(secondCaptain) : second };
}

/** Confirm transfers together (spec/03): each pick out sells at his current price and each pick in
 *  costs his, the bank kept at zero or more (with a stage's raise), the squad arranged by role and
 *  the armband passed. A pick bought back keeps his old price. Returns the confirm's number, the bank
 *  and the gameweek's free transfers and hit so far. */
export const confirmTransfers = internalMutation({
  args: { ...weekArgs, transfers: v.array(v.object({ out: pick, in: pick })) },
  handler: async (ctx, args) => {
    const { at, season, entry, gameweeks, gameweek, stored } = await openWeek(ctx, args);
    if (args.transfers.length === 0) throw new Error("A confirm with no transfers.");
    const window = transferWeek(season, gameweeks, gameweek, entry);
    if (!transfersOpen(window, at)) throw refuse({ rule: "transfersLocked", opensAt: window.opensAt });
    const rules = weekRules(season, gameweek);
    const problems = transferProblems(stored.squad, args.transfers, rules.squad);
    if (problems.length > 0) throw refuse({ rule: "transfers", problems });
    const prices = await pricesAt(ctx, season, gameweek.number);
    const unpriced = args.transfers.flatMap((t) => [t.out, t.in]).find((p) => priceOf(p, prices) === undefined);
    if (unpriced !== undefined) throw refuse({ rule: "unpriced", pickId: unpriced.id });
    const bank = entry.bank === null ? null : bankAfterTransfers(entry.bank, args.transfers, prices);
    if (bank !== null && rules.raise !== null && bank + rules.raise < 0) throw refuse({ rule: "overBudget", bank });

    const earlier = await transfersIn(ctx, entry._id, gameweek.number);
    const confirm = Math.max(0, ...earlier.map((row) => row.confirm)) + 1;
    const soldEarlier = new Map(earlier.map((row) => [pickKey(pickOfPrice(row.out)), row.outBuyPrice]));
    const buyPrices = new Map(stored.buyPrices);
    for (const { out, in: pickIn } of args.transfers) {
      await ctx.db.insert("transfers", {
        entry: entry._id,
        gameweek: gameweek.number,
        confirm,
        out: pricedPickOf(out),
        in: pricedPickOf(pickIn),
        outPrice: requirePrice(out, prices),
        inPrice: requirePrice(pickIn, prices),
        outBuyPrice: stored.buyPrices.get(pickKey(out))!,
      });
      buyPrices.set(pickKey(pickIn), soldEarlier.get(pickKey(pickIn)) ?? requirePrice(pickIn, prices));
    }
    const squad = arrangeByRole(stored.squad, args.transfers);
    await writeWeek(ctx, entry._id, gameweek.number, { squad, armband: passArmband(stored, squad), buyPrices });
    if (bank !== null) await ctx.db.patch(entry._id, { bank });
    return { confirm, bank, ...(await weekTransfers(ctx, entry, gameweek.number)) };
  },
});

/** Undo a whole confirm, the latest only (spec/03): its old players come back at their old prices,
 *  the bank gets back what it spent, and the free transfers and hits it used are no longer counted. */
export const undoTransfers = internalMutation({
  args: { ...weekArgs, confirm: v.number() },
  handler: async (ctx, args) => {
    const { entry, gameweek, stored } = await openWeek(ctx, args);
    const rows = await transfersIn(ctx, entry._id, gameweek.number);
    if (rows.length === 0) throw refuse({ rule: "nothingToUndo" });
    const latest = Math.max(...rows.map((row) => row.confirm));
    if (args.confirm !== latest) throw refuse({ rule: "notLatestConfirm", latest });
    const undone = rows.filter((row) => row.confirm === latest).reverse();
    const back = undone.map((row) => ({ out: pickOfPrice(row.in), in: pickOfPrice(row.out) }));
    const buyPrices = new Map(stored.buyPrices);
    for (const row of undone) buyPrices.set(pickKey(pickOfPrice(row.out)), row.outBuyPrice);
    const squad = arrangeByRole(stored.squad, back);
    await writeWeek(ctx, entry._id, gameweek.number, { squad, armband: passArmband(stored, squad), buyPrices });
    for (const row of undone) await ctx.db.delete(row._id);
    const bank = entry.bank === null ? null : entry.bank + undone.reduce((total, row) => total + row.inPrice - row.outPrice, 0);
    if (bank !== null) await ctx.db.patch(entry._id, { bank });
    return { bank, ...(await weekTransfers(ctx, entry, gameweek.number)) };
  },
});

/** Pick Team's Save (spec/01, spec/04): the same nine placed anew, bench order included, and the
 *  Captain, with a second Captain exactly while Double Captain is played. The team cap isn't checked:
 *  no pick changes. */
export const saveLineup = internalMutation({
  args: { ...weekArgs, squad: squadArg, captain: v.string(), secondCaptain: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const { season, entry, gameweek, stored } = await openWeek(ctx, args);
    const keys = pickKeysOf(args.squad);
    const same = allPicks(args.squad).length === allPicks(stored.squad).length && [...pickKeysOf(stored.squad)].every((key) => keys.has(key));
    if (!same) throw refuse({ rule: "notYourSquad" });
    const armband: Armband = args.secondCaptain === undefined ? { captain: args.captain } : { captain: args.captain, secondCaptain: args.secondCaptain };
    const problems = [...squadProblems(args.squad, { ...weekRules(season, gameweek).squad, teamCap: null }), ...armbandProblems(args.squad, armband)];
    if (problems.length > 0) throw refuse({ rule: "lineup", problems });
    const doubleCaptain = (await playedBuff(ctx, season, entry, gameweek.number))?.effect === "doubleCaptain";
    if (doubleCaptain !== (args.secondCaptain !== undefined)) throw refuse({ rule: "secondCaptain", doubleCaptain });
    await writeWeek(ctx, entry._id, gameweek.number, { squad: args.squad, armband, buyPrices: stored.buyPrices });
  },
});

/** Play a buff for the gameweek, or cancel the one played with `null` (spec/06): one a gameweek, its
 *  number a split, in every stage. Double Captain puts the second C on the priciest starter who isn't
 *  Captain, the first in slot order on a tie; cancelling it takes the second C off (spec/04). */
export const playBuff = internalMutation({
  args: { ...weekArgs, buff: v.union(v.string(), v.null()) },
  handler: async (ctx, args) => {
    const { season, entry, gameweeks, gameweek, stored } = await openWeek(ctx, args);
    const plays = await ctx.db.query("buffPlays").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect();
    if (args.buff === null) {
      const played = plays.find((play) => play.gameweek === gameweek.number);
      if (played === undefined) throw refuse({ rule: "noBuffPlayed" });
      await ctx.db.delete(played._id);
      const { captain } = stored.armband;
      if (stored.armband.secondCaptain !== undefined) await writeWeek(ctx, entry._id, gameweek.number, { ...stored, armband: { captain } });
      return { secondCaptain: null };
    }
    const held = season.settings.buffs.find((one) => one.name === args.buff);
    if (held === undefined) throw refuse({ rule: "noSuchBuff", buff: args.buff });
    const splitOf = (number: number) => String(gameweeks.find((one) => one.number === number)?.split);
    // Every buff can be played in every stage (spec/06), so each allows the gameweek's.
    const stageId = gameweek.stage ?? "";
    const problems = buffProblems(
      { ...held, id: held.name, stageIds: [stageId] },
      plays.map((play) => ({ buffId: play.buff, gameweekId: String(play.gameweek), splitId: splitOf(play.gameweek) })),
      { id: String(gameweek.number), splitId: String(gameweek.split), stageId },
    );
    if (problems.length > 0) throw refuse({ rule: "buff", problems });
    await ctx.db.insert("buffPlays", { entry: entry._id, gameweek: gameweek.number, buff: held.name });
    if (held.effect !== "doubleCaptain") return { secondCaptain: null };
    const secondCaptain = landingOf(stored, await pricesAt(ctx, season, gameweek.number));
    await writeWeek(ctx, entry._id, gameweek.number, { ...stored, armband: { captain: stored.armband.captain, secondCaptain } });
    return { secondCaptain };
  },
});

/** Where Double Captain's second C lands: the priciest starting player who isn't Captain, the first
 *  in slot order, top to flex, on a tie (spec/04). */
function landingOf({ squad, armband }: StoredWeek, prices: Prices): string {
  const order = (slot: string) => STARTER_SLOTS.indexOf(slot as (typeof STARTER_SLOTS)[number]);
  const candidates = squad.starters
    .filter((s) => s.slot !== "coach" && s.pick.id !== armband.captain)
    .sort((a, b) => order(a.slot) - order(b.slot));
  const best = candidates.reduce((top, s) => (requirePrice(s.pick, prices) > requirePrice(top.pick, prices) ? s : top));
  return best.pick.id;
}

/** The buff an entry played in a gameweek, as its season holds it; null for none. */
async function playedBuff(ctx: MutationCtx, season: Doc<"seasons">, entry: Doc<"entries">, gameweek: number) {
  const play = await ctx.db.query("buffPlays").withIndex("by_entry", (q) => q.eq("entry", entry._id).eq("gameweek", gameweek)).unique();
  if (play === null) return null;
  const held = season.settings.buffs.find((one) => one.name === play.buff);
  if (held === undefined) throw new Error(`Entry ${entry._id} played ${play.buff}, a buff its season doesn't hold.`);
  return held;
}
