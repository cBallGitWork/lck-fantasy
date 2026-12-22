// A manager's week saved (#523): transfers confirmed and undone, the lineup and Captain, and a buff,
// each before the gameweek's deadline. Each checks the pure rules (spec/01, 03, 04, 06), then writes
// the gameweek's picks and what was spent. Real and test managers alike call these and nothing else.
// Each mutation saves for the signed-in account, read from the sign-in and never from an argument
// (SQ-809); a test manager, who never signs in, runs the same save for his own account from server
// code (convex/admin/testManagerDeadline.ts).
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, type MutationCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { refuse } from "../refusal";
import { deadlinePassed, gameweeksOf } from "../gameweeks/gameweek";
import { entryOf, signedInAccount } from "../signIn/store";
import { countWrite, type WriteKind } from "../signIn/writeLimits";
import { marketAt, pickOfPrice, pricedPickOf, requireSeason, seasonArgs } from "../world/season";
import { bankAfterTransfers, priceOf, requirePrice, requireSellingPrice, type Prices, type Transfer } from "./budget";
import { buffProblems, type BuffProblem } from "./buffs";
import { armbandProblems, type Armband, type ArmbandProblem } from "./carry";
import { allPicks, offRoster, onRoster, pickArg, pickKey, squadArg, squadProblems, STARTER_SLOTS, type Pick, type Roster, type Squad, type SquadProblem } from "./squad";
import { arrangeByRole, transferProblems, type TransferProblem } from "./squadAfterTransfers";
import { buffPlaysOf, buffRules, buyPricesIn, passArmband, playedBuff, startsAnew, storedWeek, transfersAt, transferWeek, transfersIn, weekRules, writeWeek } from "./storedWeek";
import { transfersOpen, type TransferGameweek } from "./transfers";

/** Why a save was refused, for the screen to say; never a silent no. */
export type WeekRefusal =
  /** Nobody is signed in. */
  | { rule: "signedOut" }
  | { rule: "noEntry" }
  /** The gameweek's deadline has passed: nothing sent now changes it. */
  | { rule: "deadlinePassed"; gameweek: number }
  /** An earlier gameweek's deadline is still to come. */
  | { rule: "notOpen"; gameweek: number }
  /** Between the splits, until `opensAt` (spec/03). */
  | { rule: "transfersLocked"; opensAt: number }
  /** Just after the deadline before, while the gameweek loads and its prices move, until `opensAt`
   *  (spec/03, After a deadline): no trade at the old prices. */
  | { rule: "loading"; opensAt: number }
  /** Split 2 starts anew: no change to the Split 1 team until a team is saved for the split (spec/03). */
  | { rule: "noTeamYet"; gameweek: number }
  /** A team is already saved for the split, or the gameweek doesn't open one: changes go through transfers. */
  | { rule: "teamSaved"; gameweek: number }
  /** A new team that breaks the squad's rules (spec/01). */
  | { rule: "squad"; problems: SquadProblem[] }
  /** A confirm that sends no transfers. */
  | { rule: "noTransfers" }
  | { rule: "transfers"; problems: TransferProblem[] }
  | { rule: "unpriced"; pickId: string }
  /** A pick sent with another team or role than his roster's (spec/01, Roles). */
  | { rule: "offRoster"; pickId: string }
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

export const refuseWeek = refuse<WeekRefusal>;

/** The season and the gameweek being picked for; who is saving comes from the sign-in. */
export const weekArgs = { ...seasonArgs, gameweek: v.number() };

export type WeekArgs = { gameweek: number };

/** Whose week is being saved, and when: his account, now, and the season with its competition, read
 *  once for the whole save. */
export interface Saver {
  account: string;
  at: number;
  season: Doc<"seasons">;
  competition: Doc<"competitions">;
}

/** The signed-in account making a `kind` of write; refused as `signedOut` when nobody is signed in,
 *  and when the account's limit for that kind is reached (#617). Test managers' saves, which the
 *  server makes, don't count. */
export async function requireAccount(ctx: MutationCtx, args: { competition: string; year: number }, kind: WriteKind): Promise<Saver> {
  const account = await signedInAccount(ctx);
  if (account === null) throw refuseWeek({ rule: "signedOut" });
  const { season, competition } = await requireSeason(ctx, args.competition, args.year);
  const at = await now(ctx);
  await countWrite(ctx, account, kind, season.settings.writeLimits, at);
  return { account, at, season, competition };
}

/** The gameweek being picked for, refused once its deadline has passed or while an earlier one's is
 *  still to come; with the account's entry, the gameweek's prices and roster, and its squad as it
 *  stands, each pick on the team the roster lists him with now (spec/01; Craig, 8 Dec 2026). In a
 *  later split's first week, once its window opens, the Split 1 team can't be changed until a new one
 *  is saved (spec/03, Between the splits); `newTeam` is that save, refused once one is. */
export async function openWeek(ctx: MutationCtx, { account, at, season, competition }: Saver, args: WeekArgs, newTeam = false) {
  const entry = await entryOf(ctx, account, season._id);
  if (entry === null) throw refuseWeek({ rule: "noEntry" });
  const gameweeks = await gameweeksOf(ctx, season._id);
  const gameweek = gameweeks.find((one) => one.number === args.gameweek);
  if (gameweek === undefined) throw new Error(`No gameweek ${args.gameweek} in ${competition.name} ${season.year}.`);
  if (deadlinePassed(gameweek.deadline, at)) throw refuseWeek({ rule: "deadlinePassed", gameweek: gameweek.number });
  const before = gameweeks.find((one) => one.number === gameweek.number - 1);
  if (before !== undefined && at < before.deadline) throw refuseWeek({ rule: "notOpen", gameweek: gameweek.number });
  const stored = await storedWeek(ctx, entry._id, gameweek.number);
  if (stored === null) throw new Error(`Entry ${entry._id} has no squad for gameweek ${gameweek.number}.`);
  const anew = startsAnew(gameweeks, gameweek, stored.savedFor);
  if (anew) refuseLocked(transferWeek(season, gameweeks, gameweek, entry, competition.timeZone), at);
  if (anew !== newTeam) throw refuseWeek({ rule: anew ? "noTeamYet" : "teamSaved", gameweek: gameweek.number });
  const { prices, roster } = await marketAt(ctx, season._id, gameweek.number);
  const buyPrices = await buyPricesIn(ctx, gameweeks, gameweek, stored);
  return { at, season, zone: competition.timeZone, entry, gameweeks, gameweek, prices, roster, stored: { ...stored, squad: onRoster(stored.squad, roster), buyPrices } };
}

/** Refused while the gameweek's transfers are shut: between the splits, or while it loads (spec/03). */
function refuseLocked(window: TransferGameweek, at: number) {
  if (!transfersOpen(window, at)) throw refuseWeek({ rule: window.opensSplit ? "transfersLocked" : "loading", opensAt: window.opensAt });
}

/** Refused unless each pick sent is priced and has his roster's team and role, checked before any
 *  rule counts them (spec/01). */
export function refuseOnMarket(sent: readonly Pick[], prices: Prices, roster: Roster) {
  const unpriced = sent.find((p) => priceOf(p, prices) === undefined);
  if (unpriced !== undefined) throw refuseWeek({ rule: "unpriced", pickId: unpriced.id });
  const [forged] = offRoster(sent, roster);
  if (forged !== undefined) throw refuseWeek({ rule: "offRoster", pickId: forged.id });
}

/** Confirm transfers together (spec/03): each pick out sells at his selling price (spec/02, Selling)
 *  and each pick in costs his current one, the bank kept at zero or more (with a stage's raise), the
 *  squad arranged by role and the armband passed. Each is a transfer, a pick bought back from an
 *  earlier confirm included, bought at his price now (Craig, 8 Dec 2026). Returns the confirm's
 *  number, the bank and the gameweek's free transfers and hit so far. */
export const confirmTransfers = internalMutation({
  args: { ...weekArgs, transfers: v.array(v.object({ out: pickArg, in: pickArg })) },
  handler: async (ctx, args) => confirmTransfersFor(ctx, await requireAccount(ctx, args, "transfers"), args),
});

/** `confirmTransfers` for `saver`. */
export async function confirmTransfersFor(ctx: MutationCtx, saver: Saver, args: WeekArgs & { transfers: Transfer[] }) {
  const { at, season, zone, entry, gameweeks, gameweek, prices, roster, stored } = await openWeek(ctx, saver, args);
  if (args.transfers.length === 0) throw refuseWeek({ rule: "noTransfers" });
  refuseLocked(transferWeek(season, gameweeks, gameweek, entry, zone), at);
  refuseOnMarket(args.transfers.flatMap((t) => [t.out, t.in]), prices, roster);
  const rules = weekRules(season, gameweek);
  const problems = transferProblems(stored.squad, args.transfers, rules.squad);
  if (problems.length > 0) throw refuseWeek({ rule: "transfers", problems });
  const bank = entry.bank === null ? null : bankAfterTransfers(entry.bank, args.transfers, prices, stored.buyPrices);
  if (bank !== null && rules.raise !== null && bank + rules.raise < 0) throw refuseWeek({ rule: "overBudget", bank });

  const earlier = await transfersIn(ctx, entry._id, gameweek.number);
  const confirm = Math.max(0, ...earlier.map((row) => row.confirm)) + 1;
  const buyPrices = new Map(stored.buyPrices);
  for (const { out, in: pickIn } of args.transfers) {
    await ctx.db.insert("transfers", {
      entry: entry._id,
      gameweek: gameweek.number,
      confirm,
      out: pricedPickOf(out),
      in: pricedPickOf(pickIn),
      outPrice: requireSellingPrice(out, prices, stored.buyPrices),
      inPrice: requirePrice(pickIn, prices),
      outBuyPrice: stored.buyPrices.get(pickKey(out))!,
      weekBefore: { squad: stored.squad, armband: stored.armband },
    });
    buyPrices.set(pickKey(pickIn), requirePrice(pickIn, prices));
  }
  const squad = arrangeByRole(stored.squad, args.transfers);
  await writeWeek(ctx, entry._id, gameweek.number, { squad, armband: passArmband(stored, squad), buyPrices });
  if (bank !== null) await ctx.db.patch(entry._id, { bank });
  const { free, hits, hit } = await transfersAt(ctx, season, gameweeks, entry, gameweek.number, zone);
  return { confirm, bank, free, hits, hit };
}

/** The armband an Undo puts back: the one before the confirm (spec/03; Craig, 8 Dec 2026). Double
 *  Captain's second C follows the buff as it stands now: kept from before if it was played then too,
 *  landed anew if played since, and off if cancelled since (spec/04). */
function armbandBefore(before: Armband, now: Armband, squad: Squad, prices: Prices): Armband {
  const { captain } = before;
  if (now.secondCaptain === undefined) return { captain };
  return { captain, secondCaptain: before.secondCaptain ?? landingOf({ squad, armband: { captain } }, prices) };
}

/** Undo a whole confirm, the latest only (spec/03): the squad goes back exactly as it was before it,
 *  the Captain included, its old players at their old prices; the bank gets back what it spent, and
 *  the free transfers and hits it used are no longer counted. A confirm saved before its rows kept
 *  the week before it (#686) is undone by arranging the squad and passing the armband again. */
export const undoTransfers = internalMutation({
  args: { ...weekArgs, confirm: v.number() },
  handler: async (ctx, args) => {
    const { season, zone, entry, gameweeks, gameweek, prices, roster, stored } = await openWeek(ctx, await requireAccount(ctx, args, "transfers"), args);
    const rows = await transfersIn(ctx, entry._id, gameweek.number);
    if (rows.length === 0) throw refuseWeek({ rule: "nothingToUndo" });
    const latest = Math.max(...rows.map((row) => row.confirm));
    if (args.confirm !== latest) throw refuseWeek({ rule: "notLatestConfirm", latest });
    const undone = rows.filter((row) => row.confirm === latest).reverse();
    const back = undone.map((row) => ({ out: pickOfPrice(row.in), in: pickOfPrice(row.out) }));
    const buyPrices = new Map(stored.buyPrices);
    for (const row of undone) buyPrices.set(pickKey(pickOfPrice(row.out)), row.outBuyPrice);
    const before = undone[0]!.weekBefore;
    const squad = before ? onRoster(before.squad, roster) : arrangeByRole(stored.squad, back);
    const armband = before ? armbandBefore(before.armband, stored.armband, squad, prices) : passArmband(stored, squad);
    await writeWeek(ctx, entry._id, gameweek.number, { squad, armband, buyPrices });
    for (const row of undone) await ctx.db.delete(row._id);
    const bank = entry.bank === null ? null : entry.bank + undone.reduce((total, row) => total + row.inPrice - row.outPrice, 0);
    if (bank !== null) await ctx.db.patch(entry._id, { bank });
    const { free, hits, hit } = await transfersAt(ctx, season, gameweeks, entry, gameweek.number, zone);
    return { bank, free, hits, hit };
  },
});

/** Pick Team's Save (spec/01, spec/04): the same nine placed anew, bench order included, and the
 *  Captain, with a second Captain exactly while Double Captain is played. The team cap isn't checked:
 *  no pick changes. */
export const saveLineup = internalMutation({
  args: { ...weekArgs, squad: squadArg, captain: v.string(), secondCaptain: v.optional(v.string()) },
  handler: async (ctx, args) => saveLineupFor(ctx, await requireAccount(ctx, args, "saves"), args),
});

/** `saveLineup` for `saver`. */
export async function saveLineupFor(ctx: MutationCtx, saver: Saver, args: WeekArgs & { squad: Squad; captain: string; secondCaptain?: string }) {
  const { season, entry, gameweek, stored } = await openWeek(ctx, saver, args);
  // The same picks, each with the team and role his roster lists now: a Save only places them.
  const held = new Map(allPicks(stored.squad).map((p) => [pickKey(p), p]));
  const sent = allPicks(args.squad);
  const same = sent.length === held.size && new Set(sent.map(pickKey)).size === held.size && offRoster(sent, held).length === 0;
  if (!same) throw refuseWeek({ rule: "notYourSquad" });
  const armband: Armband = args.secondCaptain === undefined ? { captain: args.captain } : { captain: args.captain, secondCaptain: args.secondCaptain };
  const problems = [...squadProblems(args.squad, { ...weekRules(season, gameweek).squad, teamCap: null }), ...armbandProblems(args.squad, armband)];
  if (problems.length > 0) throw refuseWeek({ rule: "lineup", problems });
  const doubleCaptain = (await playedBuff(ctx, entry._id, gameweek.number, season.settings.buffs))?.effect === "doubleCaptain";
  if (doubleCaptain !== (args.secondCaptain !== undefined)) throw refuseWeek({ rule: "secondCaptain", doubleCaptain });
  await writeWeek(ctx, entry._id, gameweek.number, { squad: args.squad, armband, buyPrices: stored.buyPrices });
}

/** Play a buff for the gameweek, or cancel the one played with `null` (spec/06): one a gameweek, its
 *  number a split, in every stage. Double Captain puts the second C on the priciest starter who isn't
 *  Captain, the first in slot order on a tie; cancelling it takes the second C off (spec/04). */
export const playBuff = internalMutation({
  args: { ...weekArgs, buff: v.union(v.string(), v.null()) },
  handler: async (ctx, args) => playBuffFor(ctx, await requireAccount(ctx, args, "saves"), args),
});

/** `playBuff` for `saver`. */
export async function playBuffFor(ctx: MutationCtx, saver: Saver, args: WeekArgs & { buff: string | null }) {
  const { season, entry, gameweeks, gameweek, prices, stored } = await openWeek(ctx, saver, args);
  const plays = await buffPlaysOf(ctx, entry._id);
  if (args.buff === null) {
    const played = plays.find((play) => play.gameweek === gameweek.number);
    if (played === undefined) throw refuseWeek({ rule: "noBuffPlayed" });
    await ctx.db.delete(played._id);
    const { captain } = stored.armband;
    if (stored.armband.secondCaptain !== undefined) await writeWeek(ctx, entry._id, gameweek.number, { ...stored, armband: { captain } });
    return { secondCaptain: null };
  }
  const held = season.settings.buffs.find((one) => one.name === args.buff);
  if (held === undefined) throw refuseWeek({ rule: "noSuchBuff", buff: args.buff });
  const rules = buffRules(season, gameweeks, gameweek, plays);
  const problems = buffProblems(rules.buffs.find((buff) => buff.id === held.name)!, rules.plays, rules.gameweek);
  if (problems.length > 0) throw refuseWeek({ rule: "buff", problems });
  await ctx.db.insert("buffPlays", { entry: entry._id, gameweek: gameweek.number, buff: held.name });
  if (held.effect !== "doubleCaptain") return { secondCaptain: null };
  const secondCaptain = landingOf(stored, prices);
  await writeWeek(ctx, entry._id, gameweek.number, { ...stored, armband: { captain: stored.armband.captain, secondCaptain } });
  return { secondCaptain };
}

/** Where Double Captain's second C lands: the priciest starting player who isn't Captain, the first
 *  in slot order, top to flex, on a tie (spec/04). */
function landingOf({ squad, armband }: { squad: Squad; armband: Armband }, prices: Prices): string {
  const order = (slot: string) => STARTER_SLOTS.indexOf(slot as (typeof STARTER_SLOTS)[number]);
  const candidates = squad.starters
    .filter((s) => s.slot !== "coach" && s.pick.id !== armband.captain)
    .sort((a, b) => order(a.slot) - order(b.slot));
  const best = candidates.reduce((top, s) => (requirePrice(s.pick, prices) > requirePrice(top.pick, prices) ? s : top));
  return best.pick.id;
}