// A manager's week saved (#523): transfers confirmed and undone, the lineup and Captain, and a buff,
// each before the gameweek's deadline. Each checks the pure rules (spec/01, 03, 04, 06), then writes
// the gameweek's picks and what was spent. Real and test managers alike call these and nothing else.
// The pages call `myWeek`, `confirmTransfers`, `undoTransfers` and `saveTeam` (#814), and Transfers
// `playBuff` for Remake (#752) and Limitless (#753). Each reads or saves
// for the signed-in account, read from the sign-in and never from an argument (SQ-809); a test manager,
// who never signs in, runs the same save for his own account from server code
// (convex/admin/testManagerDeadline.ts).
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { isSim, now } from "../admin/clock";
import { refuse } from "../refusal";
import { deadlinePassed, openGameweek, splitStart, stagesToLoad } from "../gameweeks/gameweek";
import { entryOf, requireSignedIn } from "../signIn/store";
import { countWrite, type WriteKind } from "../signIn/writeLimits";
import { settledGameweeksOf } from "../world/gameweekSettings";
import { findSeason, pickOfPrice, pricedPickKey, pricedPickOf, requireSeason, seasonArgs } from "../world/season";
import { marketAt } from "../world/markets";
import { bankAfterTransfers, heldPrices, priceOf, priciestStarter, requirePrice, requireSellingPrice, type Prices, type Transfer } from "./budget";
import { buffProblems, freesTransfers, isLimitless, type BuffProblem } from "./buffs";
import { armbandProblems, type Armband, type ArmbandProblem } from "./carry";
import { allPicks, offRoster, onRoster, pickArg, pickKey, squadArg, squadProblems, type Pick, type Roster, type Squad, type SquadProblem } from "./squad";
import { arrangeByRole, transferProblems, type TransferProblem } from "./squadAfterTransfers";
import { buffPlaysOf, buffRules, lastTeam, passArmband, playedBuff, requireWiped, startLimitless, storedWeek, teamFrom, transfersAt, transferWeek, transfersIn, writeWeek } from "./storedWeek";
import { rulesUnder } from "./weekRules";
import { fixesShown } from "./capFixStore";
import { transfersOpen, type TransferGameweek } from "./transfers";
import { addToWeekPicks, transfersChange, type PicksWeek } from "./weekPicks";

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
  /** Limitless is on and the confirm was made before it: its picks are in the squad that comes back (spec/06). */
  | { rule: "beforeLimitless" }
  /** The lineup holds other picks than the squad. */
  | { rule: "notYourSquad" }
  | { rule: "lineup"; problems: (SquadProblem | ArmbandProblem)[] }
  /** A second Captain sent without Double Captain played, or none with it. */
  | { rule: "secondCaptain"; doubleCaptain: boolean }
  | { rule: "noSuchBuff"; buff: string }
  | { rule: "buff"; problems: BuffProblem[] }
  | { rule: "noBuffPlayed" }
  /** Remake or Limitless is on, and neither can be cancelled (spec/06). */
  | { rule: "buffStays"; buff: string };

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
  const account = await requireSignedIn(ctx);
  const { season, competition } = await requireSeason(ctx, args.competition, args.year);
  const at = await now(ctx);
  await countWrite(ctx, account, kind, season.settings.writeLimits, at);
  return { account, at, season, competition };
}

/** The gameweek being picked for, refused once its deadline has passed or while an earlier one's is
 *  still to come; with the account's entry, the gameweek's prices and roster, and its squad as it
 *  stands, each pick on the team the roster lists him with now (spec/01; Craig, 8 Dec 2026). A
 *  later split wipes every team, so nothing can be changed until a new one is saved, in its first week or
 *  any after it (spec/03, Between the splits). */
export async function openWeek(ctx: MutationCtx, saver: Saver, args: WeekArgs) {
  const { stored, ...open } = await openedWeek(ctx, saver, args);
  if (stored === null) throw refuseWeek({ rule: "noTeamYet", gameweek: args.gameweek });
  return { ...open, stored: { ...stored, squad: onRoster(stored.squad, open.roster) } };
}

/** `openWeek` for a split's new team: refused once one is saved. */
export async function openNewTeamWeek(ctx: MutationCtx, saver: Saver, args: WeekArgs) {
  const { stored, ...open } = await openedWeek(ctx, saver, args);
  if (stored !== null) throw refuseWeek({ rule: "teamSaved", gameweek: args.gameweek });
  return open;
}

async function openedWeek(ctx: MutationCtx, { account, at, season, competition }: Saver, args: WeekArgs) {
  const entry = await entryOf(ctx, account, season._id);
  if (entry === null) throw refuseWeek({ rule: "noEntry" });
  const gameweeks = await settledGameweeksOf(ctx, season);
  const gameweek = gameweeks.find((one) => one.number === args.gameweek);
  if (gameweek === undefined) throw new Error(`No gameweek ${args.gameweek} in ${competition.name} ${season.year}.`);
  if (deadlinePassed(gameweek.deadline, at)) throw refuseWeek({ rule: "deadlinePassed", gameweek: gameweek.number });
  const before = gameweeks.find((one) => one.number === gameweek.number - 1);
  if (before !== undefined && at < before.deadline) throw refuseWeek({ rule: "notOpen", gameweek: gameweek.number });
  const stored = await storedWeek(ctx, entry._id, gameweeks, gameweek.number);
  const window = transferWeek(gameweeks, gameweek, await teamFrom(ctx, entry._id, gameweeks, gameweek.number), competition.timeZone);
  if (stored === null) {
    requireWiped(entry, gameweeks, gameweek.number);
    refuseLocked(window, at);
  }
  const { prices, roster } = await marketAt(ctx, season._id, gameweek.number);
  const played = await playedBuff(ctx, entry._id, gameweek.number, season.settings.buffs);
  return { at, season, zone: competition.timeZone, entry, gameweeks, gameweek, window, prices, roster, stored, limitless: isLimitless(played), rules: rulesUnder(gameweek, played) };
}

/** Where a gameweek is, as All managers' counts are kept by. */
const picksWeekOf = (season: Doc<"seasons">, gameweeks: readonly Doc<"gameweeks">[], gameweek: Doc<"gameweeks">): PicksWeek => ({ season: season._id, gameweek: gameweek.number, splitStart: splitStart(gameweeks, gameweek.number) });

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

/** Refused unless each pick sold has the team and role his squad holds him with, his team the roster's
 *  now: a held pick can always be sold, one the season file has dropped (#1191) or given a new role
 *  since he was bought (#1193). */
function refuseUnheldOut(outs: readonly Pick[], squad: Squad) {
  const held = new Map(allPicks(squad).map((pick) => [pickKey(pick), pick]));
  const [forged] = offRoster(outs, held);
  if (forged !== undefined) throw refuseWeek({ rule: "offRoster", pickId: forged.id });
}

/** Refused when the bank a save would leave is below zero by more than the stage's raise (spec/10);
 *  never with the budget off, when either is null. */
export function refuseOverBudget(bank: number | null, raise: number | null) {
  if (bank !== null && raise !== null && bank + raise < 0) throw refuseWeek({ rule: "overBudget", bank });
}

/** Confirm transfers together (spec/03): each pick out sells at his selling price (spec/02, Selling)
 *  and each pick in costs his current one, the bank kept at zero or more (with a stage's raise), the
 *  squad arranged by role and the armband passed. Each is a transfer, a pick bought back from an
 *  earlier confirm included, bought at his price now (Craig, 8 Dec 2026). Under Limitless neither the
 *  budget nor the team cap is checked and the bank stays as it was, back with the saved squad (spec/06). Returns the confirm's
 *  number, the bank and the gameweek's free transfers and hit so far. */
export const confirmTransfers = mutation({
  args: { ...weekArgs, transfers: v.array(v.object({ out: pickArg, in: pickArg })) },
  handler: async (ctx, args) => confirmTransfersFor(ctx, await requireAccount(ctx, args, "transfers"), args),
});

/** `confirmTransfers` for `saver`. */
export async function confirmTransfersFor(ctx: MutationCtx, saver: Saver, args: WeekArgs & { transfers: Transfer[] }) {
  const { at, season, zone, entry, gameweeks, gameweek, window, prices, roster, stored, limitless, rules } = await openWeek(ctx, saver, args);
  if (args.transfers.length === 0) throw refuseWeek({ rule: "noTransfers" });
  refuseLocked(window, at);
  refuseOnMarket(args.transfers.map((t) => t.in), prices, roster);
  refuseUnheldOut(args.transfers.map((t) => t.out), stored.squad);
  const problems = transferProblems(stored.squad, args.transfers, rules.squad);
  if (problems.length > 0) throw refuseWeek({ rule: "transfers", problems });
  const bank = entry.bank === null || limitless ? entry.bank : bankAfterTransfers(entry.bank, args.transfers, prices, stored.buyPrices);
  refuseOverBudget(bank, rules.raise);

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
      ...(limitless && { limitless }),
    });
    buyPrices.set(pickKey(pickIn), requirePrice(pickIn, prices));
  }
  // A Limitless week's transfers count too: each is a buy for the week (#1019).
  await addToWeekPicks(ctx, picksWeekOf(season, gameweeks, gameweek), transfersChange(args.transfers.map((t) => ({ out: pickKey(t.out), in: pickKey(t.in) })), 1));
  const squad = arrangeByRole(stored.squad, args.transfers);
  await writeWeek(ctx, entry._id, gameweek.number, { squad, armband: passArmband(stored, squad), buyPrices });
  if (bank !== null) await ctx.db.patch(entry._id, { bank });
  const { free, hits, hit } = await transfersAt(ctx, gameweeks, entry, gameweek.number, zone);
  return { confirm, bank, free, hits, hit };
}

/** The armband an Undo puts back: the one before the confirm (spec/03; Craig, 8 Dec 2026). Double
 *  Captain's second C follows the buff as it stands now: kept from before if it was played then too,
 *  landed anew if played since, and off if cancelled since (spec/04). */
function armbandBefore(before: Armband, now: Armband, squad: Squad, prices: Prices): Armband {
  const { captain } = before;
  if (now.secondCaptain === undefined) return { captain };
  return { captain, secondCaptain: before.secondCaptain ?? priciestStarter(squad, prices, captain)!.id };
}

/** Undo a whole confirm, the latest only (spec/03): the squad goes back exactly as it was before it,
 *  the Captain included, its old players at their old prices; the bank gets back what it spent, and
 *  the free transfers and hits it used are no longer counted. A buff stays on, Remake and
 *  Limitless too; under Limitless only its own confirms can be undone, and no money moves (spec/06). A confirm
 *  saved before its rows kept
 *  the week before it (#686) is undone by arranging the squad and passing the armband again. */
export const undoTransfers = mutation({
  args: { ...weekArgs, confirm: v.number() },
  handler: async (ctx, args) => {
    const { season, zone, entry, gameweeks, gameweek, prices, roster, stored, limitless } = await openWeek(ctx, await requireAccount(ctx, args, "transfers"), args);
    const rows = await transfersIn(ctx, entry._id, gameweek.number);
    if (rows.length === 0) throw refuseWeek({ rule: "nothingToUndo" });
    const latest = Math.max(...rows.map((row) => row.confirm));
    if (args.confirm !== latest) throw refuseWeek({ rule: "notLatestConfirm", latest });
    const undone = rows.filter((row) => row.confirm === latest).reverse();
    if (limitless && undone[0]!.limitless !== true) throw refuseWeek({ rule: "beforeLimitless" });
    const back = undone.map((row) => ({ out: pickOfPrice(row.in), in: pickOfPrice(row.out) }));
    const buyPrices = new Map(stored.buyPrices);
    for (const row of undone) buyPrices.set(pricedPickKey(row.out), row.outBuyPrice);
    const before = undone[0]!.weekBefore;
    const squad = before ? onRoster(before.squad, roster) : arrangeByRole(stored.squad, back);
    const armband = before ? armbandBefore(before.armband, stored.armband, squad, heldPrices(prices, buyPrices)) : passArmband(stored, squad);
    await writeWeek(ctx, entry._id, gameweek.number, { squad, armband, buyPrices });
    for (const row of undone) await ctx.db.delete(row._id);
    await addToWeekPicks(ctx, picksWeekOf(season, gameweeks, gameweek), transfersChange(undone.map((row) => ({ out: pricedPickKey(row.out), in: pricedPickKey(row.in) })), -1));
    const bank = entry.bank === null || limitless ? entry.bank : entry.bank + undone.reduce((total, row) => total + row.inPrice - row.outPrice, 0);
    if (bank !== null) await ctx.db.patch(entry._id, { bank });
    const { free, hits, hit } = await transfersAt(ctx, gameweeks, entry, gameweek.number, zone);
    return { bank, free, hits, hit };
  },
});

/** Pick Team's Save (spec/12, Pick Team and Transfers): the lineup, the Captain and the week's buff
 *  (`null` for none) saved together, or none of them when any is refused. A second Captain is sent
 *  exactly when the buff is Double Captain. Remake and Limitless are Transfers' and stay, so a page opened before one was
 *  played, which sends no buff, still saves. */
export const saveTeam = mutation({
  args: { ...weekArgs, squad: squadArg, captain: v.string(), secondCaptain: v.optional(v.string()), buff: v.union(v.string(), v.null()) },
  handler: async (ctx, args) => {
    const saver = await requireAccount(ctx, args, "saves");
    const { season, entry, gameweek } = await openWeek(ctx, saver, args);
    const played = await playedBuff(ctx, entry._id, gameweek.number, season.settings.buffs);
    const staysOn = args.buff === null && freesTransfers(played);
    if (!staysOn && args.buff !== (played?.name ?? null)) {
      if (played !== null) await playBuffFor(ctx, saver, { ...args, buff: null });
      if (args.buff !== null) await playBuffFor(ctx, saver, args);
    }
    await saveLineupFor(ctx, saver, args);
  },
});

/** A lineup saved alone (spec/01, spec/04): the same nine placed anew, bench order included, and the
 *  Captain, with a second Captain exactly while Double Captain is played. The team cap isn't checked:
 *  no pick changes. */
export const saveLineup = internalMutation({
  args: { ...weekArgs, squad: squadArg, captain: v.string(), secondCaptain: v.optional(v.string()) },
  handler: async (ctx, args) => saveLineupFor(ctx, await requireAccount(ctx, args, "saves"), args),
});

/** `saveLineup` for `saver`. */
export async function saveLineupFor(ctx: MutationCtx, saver: Saver, args: WeekArgs & { squad: Squad; captain: string; secondCaptain?: string }) {
  const { season, entry, gameweek, stored, rules } = await openWeek(ctx, saver, args);
  // The same picks, each with the team and role his roster lists now: a Save only places them.
  const held = new Map(allPicks(stored.squad).map((p) => [pickKey(p), p]));
  const sent = allPicks(args.squad);
  const same = sent.length === held.size && new Set(sent.map(pickKey)).size === held.size && offRoster(sent, held).length === 0;
  if (!same) throw refuseWeek({ rule: "notYourSquad" });
  const armband: Armband = args.secondCaptain === undefined ? { captain: args.captain } : { captain: args.captain, secondCaptain: args.secondCaptain };
  const problems = [...squadProblems(args.squad, { ...rules.squad, teamCap: null }), ...armbandProblems(args.squad, armband)];
  if (problems.length > 0) throw refuseWeek({ rule: "lineup", problems });
  const doubleCaptain = (await playedBuff(ctx, entry._id, gameweek.number, season.settings.buffs))?.effect === "doubleCaptain";
  if (doubleCaptain !== (args.secondCaptain !== undefined)) throw refuseWeek({ rule: "secondCaptain", doubleCaptain });
  await writeWeek(ctx, entry._id, gameweek.number, { squad: args.squad, armband, buyPrices: stored.buyPrices });
}

/** Play a buff for the gameweek, or cancel the one played with `null` (spec/06): one a gameweek, its
 *  number a split, in every stage. Double Captain puts the second C on the priciest starter who isn't
 *  Captain, the first in slot order on a tie; cancelling it takes the second C off (spec/04). Remake frees
 *  the week's transfers, those confirmed already too. Limitless starts the week's own squad from the one he has,
 *  the saved one left as it stands with the transfers confirmed before it. Neither can be cancelled. */
export const playBuff = mutation({
  args: { ...weekArgs, buff: v.union(v.string(), v.null()) },
  handler: async (ctx, args) => playBuffFor(ctx, await requireAccount(ctx, args, "saves"), args),
});

/** `playBuff` for `saver`. */
export async function playBuffFor(ctx: MutationCtx, saver: Saver, args: WeekArgs & { buff: string | null }) {
  const { season, entry, gameweeks, gameweek, window, prices, stored } = await openWeek(ctx, saver, args);
  const plays = await buffPlaysOf(ctx, entry._id);
  if (args.buff === null) {
    const played = plays.find((play) => play.gameweek === gameweek.number);
    if (played === undefined) throw refuseWeek({ rule: "noBuffPlayed" });
    if (freesTransfers(season.settings.buffs.find((one) => one.name === played.buff))) throw refuseWeek({ rule: "buffStays", buff: played.buff });
    await ctx.db.delete(played._id);
    const { captain } = stored.armband;
    if (stored.armband.secondCaptain !== undefined) await writeWeek(ctx, entry._id, gameweek.number, { ...stored, armband: { captain } });
    return { secondCaptain: null };
  }
  const held = season.settings.buffs.find((one) => one.name === args.buff);
  if (held === undefined) throw refuseWeek({ rule: "noSuchBuff", buff: args.buff });
  const rules = buffRules(season, gameweeks, gameweek, plays, window);
  const problems = buffProblems(rules.buffs.find((buff) => buff.id === held.name)!, rules.plays, rules.gameweek);
  if (problems.length > 0) throw refuseWeek({ rule: "buff", problems });
  await ctx.db.insert("buffPlays", { entry: entry._id, gameweek: gameweek.number, buff: held.name });
  if (isLimitless(held)) await startLimitless(ctx, entry._id, gameweek.number, stored);
  if (held.effect !== "doubleCaptain") return { secondCaptain: null };
  const { captain } = stored.armband;
  const secondCaptain = priciestStarter(stored.squad, heldPrices(prices, stored.buyPrices), captain)!.id;
  await writeWeek(ctx, entry._id, gameweek.number, { ...stored, armband: { captain, secondCaptain } });
  return { secondCaptain };
}

/** The signed-in manager's own week, the one open for picking: its squad, armband and buff, its bank and
 *  transfers, and the rules they run under. Null with no team this season, or once every deadline has
 *  passed. The players on sale and their prices are the front door's list (convex/signIn/frontDoor.ts),
 *  which is for this same gameweek. With `locked`, once every deadline stored has passed it is the last
 *  gameweek's, its team locked, until its last series finishes (spec/03, Between the splits): the next
 *  split's gameweeks may not be out yet. Past it too while a stage of its split has no weeks stored (#1198). Null then too for a manager with no team that split. */
export const myWeek = query({
  args: { ...seasonArgs, locked: v.optional(v.boolean()) },
  handler: async (ctx, { locked = false, ...args }) => {
    const account = await requireSignedIn(ctx);
    const found = await findSeason(ctx, args.competition, args.year);
    const entry = found && (await entryOf(ctx, account, found.season._id));
    return entry && readWeek(ctx, found, entry, locked);
  },
});

/** `entry`'s open week, or its locked last one, as `myWeek` returns it. */
async function readWeek(ctx: QueryCtx, { season, competition }: Omit<Saver, "account" | "at">, entry: Doc<"entries">, locked: boolean) {
  const at = await now(ctx);
  const gameweeks = await settledGameweeksOf(ctx, season, at);
  const open = openGameweek(gameweeks, at);
  const last = gameweeks.at(-1);
  const gameweek = open ?? (locked && last !== undefined && (last.state !== "final" || stagesToLoad(season, gameweeks, last).length > 0) ? last : undefined);
  if (gameweek === undefined) return null;
  const team = await storedWeek(ctx, entry._id, gameweeks, gameweek.number);
  if (open === undefined && team === null) return null;
  const shown = team ?? (await lastTeam(ctx, entry._id, gameweek.number));
  if (shown === null) throw new Error(`Entry ${entry._id} has no squad for gameweek ${gameweek.number}.`);
  const { prices, roster } = await marketAt(ctx, season._id, gameweek.number);
  const squad = onRoster(shown.squad, roster);
  const window = transferWeek(gameweeks, gameweek, await teamFrom(ctx, entry._id, gameweeks, gameweek.number), competition.timeZone);
  const { free, hits, hit, unlimited } = await transfersAt(ctx, gameweeks, entry, gameweek.number, competition.timeZone);
  const made = await transfersIn(ctx, entry._id, gameweek.number);
  const played = await playedBuff(ctx, entry._id, gameweek.number, season.settings.buffs);
  const rules = rulesUnder(gameweek, played);
  const buffs = buffRules(season, gameweeks, gameweek, await buffPlaysOf(ctx, entry._id), window);
  const after = gameweeks.find((one) => one.number === gameweek.number + 1);
  const playedEarlier = (buff: string) => {
    const play = buffs.plays.find((one) => one.buffId === buff && one.splitId === buffs.gameweek.splitId && one.gameweekId !== buffs.gameweek.id);
    return play === undefined ? null : Number(play.gameweekId);
  };
  return {
    /** The sim's moment, which its deadlines are on; null on the real site, where a page has the real time. */
    simNow: isSim() ? at : null,
    teamName: entry.teamName,
    gameweek: gameweek.number,
    split: gameweek.split,
    deadline: gameweek.deadline,
    /** The deadline after, for a page left open past this one; null in the last gameweek. */
    nextDeadline: after?.deadline ?? null,
    /** The gameweek after, which a squad carries over into; null in its split's last, as the next split wipes every team (spec/03). */
    carriesInto: after?.split === gameweek.split ? after.number : null,
    /** No team saved for this split yet, in its first week or any after it: `squad` is the split before's,
     *  wiped, and scores nothing (spec/03). */
    startsAnew: team === null,
    squad,
    armband: shown.armband,
    /** The buff played this gameweek, by name; and each buff with why it can't be played now, if it can't, and the
     *  earlier gameweek of this split it was played in, if it was. */
    buff: played?.name ?? null,
    buffs: buffs.buffs.map((buff) => ({ name: buff.name, effect: buff.effect, problems: buffProblems(buff, buffs.plays, buffs.gameweek), playedIn: playedEarlier(buff.id) })),
    bank: entry.bank,
    /** What each of the nine sells for now, and what the manager paid (spec/02, Selling); a wiped team's are its prices now,
     *  or what was paid for one with none (#1237), with nothing paid. */
    sells: allPicks(squad).map((pick) => ({
      ...pick,
      won: team === null ? requirePrice(pick, heldPrices(prices, shown.buyPrices)) : requireSellingPrice(pick, prices, team.buyPrices),
      paid: team === null ? null : requirePrice(pick, team.buyPrices),
    })),
    /** `raise` is how far below zero this stage lets the bank go (spec/10): null with no budget, as under Limitless,
     *  which has no team cap either. */
    rules: { squad: rules.squad, raise: rules.raise },
    transfers: {
      /** When this gameweek's transfers open; null once they have. */
      opensAt: transfersOpen(window, at) ? null : window.opensAt,
      /** The gameweek is its split's first, so shut transfers are the break's, not an hour's loading. */
      opensSplit: window.opensSplit,
      /** Free and unlimited: a split's or the manager's own first week, or Remake or Limitless on. */
      unlimited,
      /** Free transfers still to use. */
      freeLeft: unlimited ? free : Math.max(0, free - made.length),
      hitPoints: gameweek.runsUnder.settings.transfers.hitPoints,
      hits,
      hit,
      /** Each confirm in order, with its transfers; only the last can be undone, and with Limitless on only one
       *  made in it: `limitless`. */
      confirms: [...new Set(made.map((row) => row.confirm))].map((confirm) => {
        const rows = made.filter((row) => row.confirm === confirm);
        return {
          confirm,
          at: rows[0]!._creationTime,
          limitless: rows[0]!.limitless === true,
          transfers: rows.map((row) => ({ out: pickOfPrice(row.out), in: pickOfPrice(row.in), outPrice: row.outPrice, inPrice: row.inPrice })),
        };
      }),
      /** Flol's fix at the deadline just passed, of a squad over the cap as it dropped (spec/03): its moves and
       *  that deadline; null with none. No transfers: they count for nothing. */
      flol: await fixesShown(ctx, entry._id, gameweeks, gameweek, at),
    },
  };
}
