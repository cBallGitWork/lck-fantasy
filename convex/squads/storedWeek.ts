// A manager's week as stored (#523): the squad and Captains of an entry's latest picks, the rules its
// gameweek runs under, and its free transfers, hits and bank worked out from the confirms stored. Read by
// weekStore.ts, which writes the week, by Points (convex/gameweeks/pointsStore.ts), by the price move
// (priceMoveStore.ts) and by Overall's Captains by tier (convex/leagues/tierPicksStore.ts).
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { gameweekIn } from "../gameweeks/gameweek";
import { pickOfPrice, pricedPickKey, pricedPickOf, pricesAt, settingsOf } from "../world/season";
import { freesTransfers, type Buff, type BuffGameweek, type BuffPlay } from "./buffs";
import type { Armband } from "./carry";
import { pickKey, startingPlayers, STARTER_SLOTS, type Squad, type SquadSettings } from "./squad";
import { freeTransfersFor, settleTransfers, type ConfirmedTransfer, type TransferGameweek } from "./transfers";
import { sum } from "../../shared/sum";
import { MS_PER_MINUTE } from "../../shared/time";
import { daysBefore } from "../../shared/zone";

/** An entry's squad for a gameweek, its Captains, and the price each pick was bought at by `pickKey`. */
export interface StoredWeek {
  squad: Squad;
  armband: Armband;
  buyPrices: ReadonlyMap<string, number>;
}

/** A stored week with the gameweek its picks were saved for. */
type SavedWeek = StoredWeek & { savedFor: number };

/** An entry's week as it stands for `gameweek`: its picks from the latest gameweek up to it, so a
 *  squad nobody changed carries over each deadline as it stood; starters in slot order. The Captain is
 *  the first captain row stored. The second Captain is the next, only in the gameweek the picks were
 *  saved for: Double Captain is that week's alone (spec/04), so it never carries over. Null before its
 *  first gameweek: no squad yet. */
export async function storedWeek(ctx: QueryCtx, entry: Id<"entries">, gameweek: number): Promise<SavedWeek | null> {
  const picks = await latestPicks(ctx, entry, gameweek);
  if (picks === null) return null;
  const squad: Squad = {
    starters: STARTER_SLOTS.flatMap((slot) => picks.filter((row) => row.slot === slot).map((row) => ({ slot, pick: pickOfPrice(row) }))),
    bench: picks.filter((row) => row.slot === "bench").sort((a, b) => a.benchOrder! - b.benchOrder!).map(pickOfPrice),
  };
  const [captain, second] = picks.filter((row) => row.captain).map((row) => pickOfPrice(row).id);
  if (captain === undefined) throw new Error(`Entry ${entry} has no Captain in gameweek ${gameweek}.`);
  const savedFor = picks[0]!.gameweek;
  const secondCaptain = savedFor === gameweek ? second : undefined;
  return {
    squad,
    armband: secondCaptain === undefined ? { captain } : { captain, secondCaptain },
    buyPrices: new Map(picks.map((row) => [pricedPickKey(row), row.buyPrice])),
    savedFor,
  };
}

/** The buying prices `gameweek`'s sales read (spec/02, Selling): those stored, but for a squad last
 *  saved in an earlier split, each pick's fresh price at the split's start, so Split 1's rises aren't
 *  halved again (Craig, 8 Dec 2026). `gameweeks` is the season's, in number order. */
export async function buyPricesIn(ctx: QueryCtx, gameweeks: readonly Doc<"gameweeks">[], gameweek: Doc<"gameweeks">, { buyPrices, savedFor }: SavedWeek) {
  const splitStart = gameweeks.find((one) => one.split === gameweek.split)!;
  if (savedFor >= splitStart.number) return buyPrices;
  const fresh = await pricesAt(ctx, gameweek.season, splitStart.number);
  return new Map([...buyPrices].map(([key, won]) => [key, fresh.get(key) ?? won]));
}

/** The armband after the squad is arranged (spec/04): a Captain still starting keeps it; one sold or
 *  benched passes it to whoever now starts in his slot. Where both
 *  would land on one player, the second goes to whoever starts in the seat that player left: a kept Captain
 *  moved into the sold second's slot (Craig, 23 Dec 2026), or a kept second into the sold Captain's. */
export function passArmband(before: StoredWeek, after: Squad): Armband {
  const starting = new Set(startingPlayers(after).map((pick) => pick.id));
  const holderOfSlot = (id: string) => {
    const slot = before.squad.starters.find((s) => s.slot !== "coach" && s.pick.id === id)?.slot;
    return after.starters.find((s) => s.slot === slot)!.pick.id;
  };
  const pass = (id: string) => (starting.has(id) ? id : holderOfSlot(id));
  const captain = pass(before.armband.captain);
  const { secondCaptain } = before.armband;
  if (secondCaptain === undefined) return { captain };
  const second = pass(secondCaptain);
  return { captain, secondCaptain: second === captain ? holderOfSlot(captain) : second };
}

/** Whether `gameweek` opens a later split and the entry has saved no team for it yet (`savedFor`
 *  before it): Split 2 is a reset, so its first week starts on an empty pitch with the split's budget,
 *  as the season's first does (spec/03, Between the splits; Craig, 10 Dec 2026). `gameweeks` is the
 *  season's. */
export function startsAnew(gameweeks: readonly Doc<"gameweeks">[], gameweek: Doc<"gameweeks">, savedFor: number): boolean {
  const before = gameweeks.find((one) => one.number === gameweek.number - 1);
  return before !== undefined && before.split !== gameweek.split && savedFor < gameweek.number;
}

/** An entry's pick rows standing for `gameweek`: those of the latest gameweek up to it that has any,
 *  as a squad carries over each deadline nobody changed it, in the order stored. One index range, as a
 *  read over every entry counts them against Convex's limit. Null before its first gameweek. */
export async function latestPicks(ctx: QueryCtx, entry: Id<"entries">, gameweek: number): Promise<Doc<"picks">[] | null> {
  const newestFirst = ctx.db
    .query("picks")
    .withIndex("by_entry", (q) => q.eq("entry", entry).lte("gameweek", gameweek))
    .order("desc");
  const picks: Doc<"picks">[] = [];
  for await (const row of newestFirst) {
    if (picks.length > 0 && row.gameweek !== picks[0]!.gameweek) break;
    picks.push(row);
  }
  return picks.length === 0 ? null : picks.reverse();
}

/** The buff an entry played in a gameweek, as its season's `buffs` hold it; null for none. */
export async function playedBuff(ctx: QueryCtx, entry: Id<"entries">, gameweek: number, buffs: Doc<"seasons">["settings"]["buffs"]) {
  const play = await ctx.db.query("buffPlays").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek)).unique();
  return play && heldBuff(play, buffs);
}

/** The buff a play names, as its season's `buffs` hold it. */
function heldBuff(play: Doc<"buffPlays">, buffs: Doc<"seasons">["settings"]["buffs"]) {
  const held = buffs.find((one) => one.name === play.buff);
  if (held === undefined) throw new Error(`Entry ${play.entry} played ${play.buff}, a buff its season doesn't hold.`);
  return held;
}

/** An entry's buffs played, every gameweek's. */
export const buffPlaysOf = (ctx: QueryCtx, entry: Id<"entries">) =>
  ctx.db.query("buffPlays").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();

/** The season's buffs, an entry's plays and the gameweek, as `buffProblems` takes them. Every buff can
 *  be played in every stage (spec/06), so each allows the gameweek's. `window` is the entry's `transferWeek`. */
export function buffRules(
  season: Doc<"seasons">,
  gameweeks: readonly Doc<"gameweeks">[],
  gameweek: Doc<"gameweeks">,
  plays: readonly Doc<"buffPlays">[],
  window: Pick<TransferGameweek, "unlimited">,
) {
  const splitOf = (number: number) => String(gameweeks.find((one) => one.number === number)?.split);
  const stageId = gameweek.stage ?? "";
  return {
    buffs: season.settings.buffs.map((held): Buff => ({ ...held, id: held.name, stageIds: [stageId] })),
    plays: plays.map((play): BuffPlay => ({ buffId: play.buff, gameweekId: String(play.gameweek), splitId: splitOf(play.gameweek) })),
    gameweek: { id: String(gameweek.number), splitId: String(gameweek.split), stageId, unlimited: window.unlimited } satisfies BuffGameweek,
  };
}

/** The week stored as the entry's picks for `gameweek`, in place of any already there: the Captain's
 *  row first and the second Captain's next, as `storedWeek` reads them. */
export async function writeWeek(ctx: MutationCtx, entry: Id<"entries">, gameweek: number, { squad, armband, buyPrices }: StoredWeek) {
  const old = await ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek)).collect();
  for (const row of old) await ctx.db.delete(row._id);
  const rows = [
    ...squad.starters.map(({ slot, pick }) => ({ slot, pick, benchOrder: undefined })),
    ...squad.bench.map((pick, i) => ({ slot: "bench" as const, pick, benchOrder: i + 1 })),
  ];
  const rank = (id: string, slot: string) => (slot === "coach" || slot === "bench" ? 2 : id === armband.captain ? 0 : id === armband.secondCaptain ? 1 : 2);
  rows.sort((a, b) => rank(a.pick.id, a.slot) - rank(b.pick.id, b.slot));
  for (const { slot, pick, benchOrder } of rows) {
    const buyPrice = buyPrices.get(pickKey(pick));
    if (buyPrice === undefined) throw new Error(`No buy price for ${pickKey(pick)}.`);
    await ctx.db.insert("picks", {
      entry,
      gameweek,
      slot,
      ...(benchOrder === undefined ? {} : { benchOrder }),
      ...pricedPickOf(pick),
      captain: rank(pick.id, slot) < 2,
      buyPrice,
    });
  }
}

/** What a gameweek's stage sets over the settings it runs under (spec/10, Stages and their settings): the squad's
 *  rules with its team cap, how much more than the season's budget it allows (null with no budget),
 *  and whether its transfers are unlimited. A season with no stages runs on its own settings. */
interface WeekRules {
  squad: SquadSettings;
  /** The stage's budget less the season's: the knockouts' raise, spendable from the bank. */
  raise: number | null;
  unlimited: boolean;
}

export function weekRules(season: Doc<"seasons">, gameweek: Doc<"gameweeks">): WeekRules {
  const { settings, stages } = settingsOf(season, gameweek);
  if (gameweek.stage === undefined) {
    return { squad: settings.squad, raise: settings.budget === null ? null : 0, unlimited: false };
  }
  const stage = stages?.find((one) => one.name === gameweek.stage);
  if (stage === undefined) throw new Error(`Gameweek ${gameweek.number}'s stage ${gameweek.stage} isn't its season's.`);
  return {
    squad: { ...settings.squad, teamCap: stage.teamCap },
    raise: stage.budget === null || settings.budget === null ? null : stage.budget - settings.budget,
    unlimited: stage.unlimitedTransfers,
  };
}

/** A gameweek's transfers (spec/03): open once the deadline before is `loadingMinutes` past, its
 *  price move run in them, or `reopenDays` calendar days before a later split's first deadline, at
 *  the same clock time in the competition's `zone` even across a clock change (Craig, 9 Dec 2026), so
 *  the break is locked; unlimited before a split's first deadline, in an
 *  unlimited stage, and before the entry's own first deadline, as a late joiner's are (spec/09).
 *  Remake is the entry's, so `transfersAt` adds it. Top-ups aren't stored yet, so none is topped up. */
export function transferWeek(
  season: Doc<"seasons">,
  gameweeks: readonly Doc<"gameweeks">[],
  gameweek: Doc<"gameweeks">,
  entry: Pick<Doc<"entries">, "firstGameweek">,
  zone: string,
): TransferGameweek {
  const before = gameweeks.find((one) => one.number === gameweek.number - 1);
  const opensSplit = before === undefined || before.split !== gameweek.split;
  const { reopenDays, loadingMinutes = 0 } = settingsOf(season, gameweek).settings.transfers;
  const reopens = () => daysBefore(gameweek.deadline, reopenDays, zone);
  return {
    opensAt: before === undefined ? Number.NEGATIVE_INFINITY : opensSplit ? reopens() : before.deadline + loadingMinutes * MS_PER_MINUTE,
    deadline: gameweek.deadline,
    unlimited: opensSplit || weekRules(season, gameweek).unlimited || gameweek.number === entry.firstGameweek,
    opensSplit,
    remade: false,
    toppedUp: false,
  };
}

/** A stored transfer as the rules take it. */
const confirmedOf = (row: Doc<"transfers">): ConfirmedTransfer => ({
  out: pickOfPrice(row.out),
  in: pickOfPrice(row.in),
  outPrice: row.outPrice,
  inPrice: row.inPrice,
});

/** An entry's transfers in a gameweek, by confirm and in the order made. */
export const transfersIn = (ctx: QueryCtx, entry: Id<"entries">, gameweek: number) =>
  ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek)).collect();

/** An entry's bank as it stood at `gameweek`'s deadline (spec/08, Tables; Craig, 23 Dec 2026), null
 *  with the budget off. Only a confirm, its Undo and a later split's start change a bank, so it is the
 *  bank now less what the later confirms made. Once the entry has a team for the next split its bank
 *  has started again from that split's budget: it is then the split's own budget, less what the week's
 *  picks were bought at, plus what each sale since the split's start made on its buying price. A budget
 *  changed between a manager's sign-up and his first deadline is read as changed. */
export async function bankAtDeadline(ctx: QueryCtx, season: Doc<"seasons">, gameweeks: readonly Doc<"gameweeks">[], entry: Doc<"entries">, gameweek: number): Promise<number | null> {
  const { split } = gameweekIn(gameweeks, season._id, gameweek);
  const nextSplit = gameweeks.find((one) => one.number > gameweek && one.split !== split);
  const savedForNext = nextSplit && (await ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", entry._id).eq("gameweek", nextSplit.number)).first());
  if (!savedForNext) {
    if (entry.bank === null) return null;
    const later = await ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry._id).gt("gameweek", gameweek)).collect();
    return entry.bank - sum(later.map((row) => row.outPrice - row.inPrice));
  }
  const first = gameweeks.find((one) => one.split === split && one.number >= entry.firstGameweek)!;
  const { budget } = settingsOf(season, first).settings;
  if (budget === null) return null;
  const picks = (await latestPicks(ctx, entry._id, gameweek))!;
  const made = await ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry._id).gte("gameweek", first.number).lte("gameweek", gameweek)).collect();
  return budget - sum(picks.map((pick) => pick.buyPrice)) + sum(made.map((row) => row.outPrice - row.outBuyPrice));
}

/** The free transfers an entry has for `gameweek`, and the hits its confirms there take so far and
 *  the points they cost, from every gameweek's confirms since its first: each settled under its own
 *  settings, its unused free ones banked (spec/03, spec/10). Its season, the season's gameweeks and
 *  its competition's zone come already read: a read over every entry reads them once, not once an entry. */
export async function transfersAt(
  ctx: QueryCtx,
  season: Doc<"seasons">,
  gameweeks: readonly Doc<"gameweeks">[],
  entry: Doc<"entries">,
  gameweek: number,
  zone: string,
): Promise<WeekTransfers> {
  const rows = await ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry._id).lte("gameweek", gameweek)).collect();
  const plays = await buffPlaysOf(ctx, entry._id);
  // Unset before the entry's first gameweek, which starts from its own weekly free one.
  let carried: number | undefined;
  for (const row of gameweeks.filter((one) => one.number >= entry.firstGameweek && one.number <= gameweek)) {
    const { transfers: settings, buffs } = settingsOf(season, row).settings;
    const play = plays.find((one) => one.gameweek === row.number);
    const week = { ...transferWeek(season, gameweeks, row, entry, zone), remade: play !== undefined && freesTransfers(heldBuff(play, buffs)) };
    const free = freeTransfersFor(carried ?? settings.freePerGameweek, week, settings);
    const made = rows.filter((one) => one.gameweek === row.number).map(confirmedOf);
    const settled = settleTransfers(free, made, week, settings);
    if (row.number === gameweek) {
      const unlimited = week.unlimited || week.remade;
      return { free, hits: settings.hitPoints === 0 ? 0 : settled.hit / settings.hitPoints, hit: settled.hit, unlimited, regular: unlimited ? 0 : made.length };
    }
    carried = settled.nextFree;
  }
  throw new Error(`Gameweek ${gameweek} isn't one of entry ${entry._id}'s.`);
}

/** An entry's free transfers for a gameweek, and the hits its confirms there take and their points. */
export interface WeekTransfers {
  free: number;
  hits: number;
  hit: number;
  /** Free and unlimited this week: its window's (`transferWeek`), or Remake's. */
  unlimited: boolean;
  /** The tie chain's first step (spec/08, Tables): every transfer made in a week with a limit, none in
   *  an unlimited one (a split's first, an unlimited stage's, the entry's own first, a Remake's), as FPL leaves out
   *  a Wildcard's. */
  regular: number;
}
