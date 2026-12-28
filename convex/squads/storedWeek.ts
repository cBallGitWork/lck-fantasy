// A manager's week as stored (#523): the squad and Captains of an entry's latest picks, the rules its
// gameweek runs under, and its free transfers, hits and bank worked out from the confirms stored. Read by
// weekStore.ts, which writes the week, by Points (convex/gameweeks/pointsStore.ts), by the price move
// (priceMoveStore.ts) and by Overall's Captains by tier (convex/leagues/tierPicksStore.ts).
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { WithoutSystemFields } from "convex/server";
import { gameweekIn, gameweeksOf } from "../gameweeks/gameweek";
import type { SettledGameweek } from "../world/gameweekSettings";
import { pickOfPrice, pricedPickKey, pricedPickOf } from "../world/season";
import { freesTransfers, isLimitless, type Buff, type BuffGameweek, type BuffPlay } from "./buffs";
import type { Armband } from "./carry";
import { pickKey, startingPlayers, STARTER_SLOTS, type Squad, type SquadSettings } from "./squad";
import { freeTransfersFor, settleTransfers, type ConfirmedTransfer, type TransferGameweek } from "./transfers";
import { addToWeekPicks, squadsChange, transfersChange, type PicksWeek, type StandingSquads } from "./weekPicks";
import { sum } from "../../shared/sum";
import { MS_PER_MINUTE } from "../../shared/time";
import { daysBefore } from "../../shared/zone";

/** An entry's squad for a gameweek, its Captains, and the price each pick was bought at by `pickKey`. */
export interface StoredWeek {
  squad: Squad;
  armband: Armband;
  buyPrices: ReadonlyMap<string, number>;
}

/** An entry's week as it stands for `gameweek`: its Limitless squad in the week that is played (spec/06),
 *  the saved one in every other. Null with no team in the split yet. `gameweeks` is the season's. */
export async function storedWeek(ctx: QueryCtx, entry: Id<"entries">, gameweeks: readonly Doc<"gameweeks">[], gameweek: number): Promise<StoredWeek | null> {
  const limitless = await limitlessPicks(ctx, entry, gameweek);
  return limitless.length > 0 ? weekFrom(entry, gameweek, limitless) : savedWeek(ctx, entry, gameweeks, gameweek);
}

/** An entry's saved week for `gameweek`, Limitless or not: its picks from the latest gameweek of the split up to
 *  it, so a squad nobody changed carries over each deadline as it stood, but never into the next split, which
 *  wipes every team (spec/03, Between the splits). It is the squad the market and the tie-break read. */
export async function savedWeek(ctx: QueryCtx, entry: Id<"entries">, gameweeks: readonly Doc<"gameweeks">[], gameweek: number): Promise<StoredWeek | null> {
  return weekFrom(entry, gameweek, await latestPicks(ctx, entry, gameweek, splitStart(gameweeks, gameweek)));
}

const limitlessPicks = (ctx: QueryCtx, entry: Id<"entries">, gameweek: number) =>
  ctx.db.query("limitlessPicks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek)).collect();

/** A stored pick, the saved squad's or a Limitless week's. */
type PickRow = WithoutSystemFields<Doc<"picks">>;

/** The last team an entry saved, an earlier split's too: what a page shows until he picks the split's own. */
export async function lastTeam(ctx: QueryCtx, entry: Id<"entries">, gameweek: number): Promise<StoredWeek | null> {
  return weekFrom(entry, gameweek, await latestPicks(ctx, entry, gameweek, 1));
}

/** The first gameweek of `gameweek`'s split. */
export function splitStart(gameweeks: readonly Doc<"gameweeks">[], gameweek: number): number {
  const { split } = gameweeks.find((one) => one.number === gameweek)!;
  return Math.min(...gameweeks.filter((one) => one.split === split).map((one) => one.number));
}

/** Refused as a data fault unless `entry` can be without a team in `gameweek`: only a split that started
 *  after he joined wipes one, as signing up saves his first (spec/03, Between the splits). */
export function requireWiped(entry: Doc<"entries">, gameweeks: readonly Doc<"gameweeks">[], gameweek: number) {
  if (splitStart(gameweeks, gameweek) <= entry.firstGameweek) throw new Error(`Entry ${entry._id} has no squad for gameweek ${gameweek}.`);
}

/** The gameweek an entry's team in `gameweek`'s split was first saved for; null with none by then. */
export async function teamFrom(ctx: QueryCtx, entry: Id<"entries">, gameweeks: readonly Doc<"gameweeks">[], gameweek: number): Promise<number | null> {
  const first = await ctx.db
    .query("picks")
    .withIndex("by_entry", (q) => q.eq("entry", entry).gte("gameweek", splitStart(gameweeks, gameweek)).lte("gameweek", gameweek))
    .first();
  return first && first.gameweek;
}

/** `picks` as the week they make for `gameweek`, starters in slot order. The Captain is the first captain
 *  row stored. The second Captain is the next, only in the gameweek the picks were saved for: Double
 *  Captain is that week's alone (spec/04), so it never carries over. */
function weekFrom(entry: Id<"entries">, gameweek: number, picks: readonly PickRow[] | null): StoredWeek | null {
  if (picks === null) return null;
  const squad: Squad = {
    starters: STARTER_SLOTS.flatMap((slot) => picks.filter((row) => row.slot === slot).map((row) => ({ slot, pick: pickOfPrice(row) }))),
    bench: picks.filter((row) => row.slot === "bench").sort((a, b) => a.benchOrder! - b.benchOrder!).map(pickOfPrice),
  };
  const [captain, second] = picks.filter((row) => row.captain).map((row) => pickOfPrice(row).id);
  if (captain === undefined) throw new Error(`Entry ${entry} has no Captain in gameweek ${gameweek}.`);
  const secondCaptain = picks[0]!.gameweek === gameweek ? second : undefined;
  return {
    squad,
    armband: secondCaptain === undefined ? { captain } : { captain, secondCaptain },
    buyPrices: new Map(picks.map((row) => [pricedPickKey(row), row.buyPrice])),
  };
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

/** An entry's pick rows standing for `gameweek`: those of the latest gameweek from `from` up to it that
 *  has any, as a squad carries over each deadline nobody changed it, in the order stored. One index range, as a
 *  read over every entry counts them against Convex's limit. Null with none. */
export async function latestPicks(ctx: QueryCtx, entry: Id<"entries">, gameweek: number, from: number): Promise<Doc<"picks">[] | null> {
  const newestFirst = ctx.db
    .query("picks")
    .withIndex("by_entry", (q) => q.eq("entry", entry).gte("gameweek", from).lte("gameweek", gameweek))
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

/** The week stored as the entry's for `gameweek`, in place of any already there: over its Limitless squad
 *  once that has started, so the saved one is never touched, else over its picks. All managers' counts follow it. */
export async function writeWeek(ctx: MutationCtx, entry: Id<"entries">, gameweek: number, week: StoredWeek) {
  const limitless = await limitlessPicks(ctx, entry, gameweek);
  const before = await standingSquads(ctx, entry, gameweek, limitless);
  const old = limitless.length > 0 ? limitless : await ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek)).collect();
  for (const row of old) await ctx.db.delete(row._id);
  for (const row of rowsOf(entry, gameweek, week)) await ctx.db.insert(limitless.length > 0 ? "limitlessPicks" : "picks", row);
  await addToWeekPicks(ctx, before.week, squadsChange(before.squads, limitless.length > 0 ? { ...before.squads, limitless: week } : { saved: week, limitless: null }));
}

/** An entry's Limitless squad for `gameweek` started from the one it has, `writeWeek` writing there from now on (spec/06). */
export async function startLimitless(ctx: MutationCtx, entry: Id<"entries">, gameweek: number, week: StoredWeek) {
  const before = await standingSquads(ctx, entry, gameweek, []);
  for (const row of rowsOf(entry, gameweek, week)) await ctx.db.insert("limitlessPicks", row);
  await addToWeekPicks(ctx, before.week, squadsChange(before.squads, { ...before.squads, limitless: week }));
}

/** An entry's Captains and transfers taken off `gameweek`'s counts, as the entry goes (convex/admin/wipe.ts). */
export async function forgetWeekPicks(ctx: MutationCtx, entry: Id<"entries">, gameweek: number) {
  const before = await standingSquads(ctx, entry, gameweek, await limitlessPicks(ctx, entry, gameweek));
  await addToWeekPicks(ctx, before.week, squadsChange(before.squads, { saved: null, limitless: null }));
  await addToWeekPicks(ctx, before.week, transfersChange((await transfersIn(ctx, entry, gameweek)).map((row) => ({ out: pricedPickKey(row.out), in: pricedPickKey(row.in) })), -1));
}

/** An entry's squads standing for `gameweek`, as All managers counts them, with where the gameweek is; `limitless` its Limitless rows. */
async function standingSquads(ctx: QueryCtx, entry: Id<"entries">, gameweek: number, limitless: readonly PickRow[]): Promise<{ week: PicksWeek; squads: StandingSquads }> {
  const held = await ctx.db.get(entry);
  if (held === null) throw new Error(`No entry ${entry}.`);
  const from = splitStart(await gameweeksOf(ctx, held.season), gameweek);
  return {
    week: { season: held.season, gameweek, splitStart: from },
    squads: { saved: weekFrom(entry, gameweek, await latestPicks(ctx, entry, gameweek, from)), limitless: limitless.length > 0 ? weekFrom(entry, gameweek, limitless) : null },
  };
}

/** A week's rows: the Captain's first and the second Captain's next, as `weekFrom` reads them. */
function rowsOf(entry: Id<"entries">, gameweek: number, { squad, armband, buyPrices }: StoredWeek): PickRow[] {
  const rows = [
    ...squad.starters.map(({ slot, pick }) => ({ slot, pick, benchOrder: undefined })),
    ...squad.bench.map((pick, i) => ({ slot: "bench" as const, pick, benchOrder: i + 1 })),
  ];
  const rank = (id: string, slot: string) => (slot === "coach" || slot === "bench" ? 2 : id === armband.captain ? 0 : id === armband.secondCaptain ? 1 : 2);
  rows.sort((a, b) => rank(a.pick.id, a.slot) - rank(b.pick.id, b.slot));
  return rows.map(({ slot, pick, benchOrder }) => {
    const buyPrice = buyPrices.get(pickKey(pick));
    if (buyPrice === undefined) throw new Error(`No buy price for ${pickKey(pick)}.`);
    return {
      entry,
      gameweek,
      slot,
      ...(benchOrder === undefined ? {} : { benchOrder }),
      ...pricedPickOf(pick),
      captain: rank(pick.id, slot) < 2,
      buyPrice,
    };
  });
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

export function weekRules(gameweek: SettledGameweek): WeekRules {
  const { settings, stages } = gameweek.runsUnder;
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

/** A gameweek's rules for an entry with `buff` on: Limitless takes off the budget, the team cap and the limit on
 *  transfers, and leaves the rest (spec/06). */
export function rulesUnder(gameweek: SettledGameweek, buff: Pick<Buff, "effect"> | null): WeekRules {
  const rules = weekRules(gameweek);
  return isLimitless(buff) ? { squad: { ...rules.squad, teamCap: null }, raise: null, unlimited: true } : rules;
}

/** A gameweek's transfers (spec/03): open once the deadline before is `loadingMinutes` past, its
 *  price move run in them, or `reopenDays` calendar days before a later split's first deadline, at
 *  the same clock time in the competition's `zone` even across a clock change (Craig, 9 Dec 2026), so
 *  the break is locked; unlimited before a split's first deadline, in an
 *  unlimited stage, and until the first deadline of the entry's team in the split, saved first for
 *  `team` (`teamFrom`; null for none yet): a late joiner's (spec/09), or one who missed the split's
 *  first week (spec/03).
 *  Remake and Limitless are the entry's, so `transfersAt` adds it; a top-up is the gameweek's,
 *  an admin's (convex/admin/topUps.ts). */
export function transferWeek(
  gameweeks: readonly Doc<"gameweeks">[],
  gameweek: SettledGameweek,
  team: number | null,
  zone: string,
): TransferGameweek {
  const before = gameweeks.find((one) => one.number === gameweek.number - 1);
  const opensSplit = before === undefined || before.split !== gameweek.split;
  const { reopenDays, loadingMinutes = 0 } = gameweek.runsUnder.settings.transfers;
  const reopens = () => daysBefore(gameweek.deadline, reopenDays, zone);
  return {
    opensAt: before === undefined ? Number.NEGATIVE_INFINITY : opensSplit ? reopens() : before.deadline + loadingMinutes * MS_PER_MINUTE,
    deadline: gameweek.deadline,
    unlimited: opensSplit || weekRules(gameweek).unlimited || team === null || gameweek.number === team,
    opensSplit,
    remade: false,
    toppedUp: gameweek.toppedUp === true,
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

/** Transfers that moved money and count: all but those made in a Limitless squad, gone with it (spec/06). */
const kept = (rows: readonly Doc<"transfers">[]) => rows.filter((row) => row.limitless !== true);

/** An entry's bank as it stood at `gameweek`'s deadline (spec/08, Tables; Craig, 23 Dec 2026), null
 *  with the budget off. Only a confirm, its Undo and a later split's start change a bank, so it is the
 *  bank now less what the later confirms made. Once the entry has a team for a later split its bank
 *  has started again from that split's budget: it is then the split's own budget, less what the week's
 *  picks were bought at, plus what each sale since the split's start made on its buying price. A budget
 *  changed between a manager's sign-up and his first deadline is read as changed. */
export async function bankAtDeadline(ctx: QueryCtx, season: Doc<"seasons">, gameweeks: readonly SettledGameweek[], entry: Doc<"entries">, gameweek: number): Promise<number | null> {
  const { split } = gameweekIn(gameweeks, season._id, gameweek);
  const nextSplit = gameweeks.find((one) => one.number > gameweek && one.split !== split);
  const savedLater = nextSplit && (await ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", entry._id).gte("gameweek", nextSplit.number)).first());
  if (!savedLater) {
    if (entry.bank === null) return null;
    const later = await ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry._id).gt("gameweek", gameweek)).collect();
    return entry.bank - sum(kept(later).map((row) => row.outPrice - row.inPrice));
  }
  const first = (await teamFrom(ctx, entry._id, gameweeks, gameweek))!;
  const { budget } = gameweekIn(gameweeks, season._id, first).runsUnder.settings;
  if (budget === null) return null;
  const picks = (await latestPicks(ctx, entry._id, gameweek, first))!;
  const made = await ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry._id).gte("gameweek", first).lte("gameweek", gameweek)).collect();
  return budget - sum(picks.map((pick) => pick.buyPrice)) + sum(kept(made).map((row) => row.outPrice - row.outBuyPrice));
}

/** The free transfers an entry has for `gameweek`, and the hits its confirms there take so far and
 *  the points they cost, from every gameweek's confirms since its first: each settled under its own
 *  settings, its unused free ones banked (spec/03, spec/10). A Limitless week settles the confirms made
 *  before it, whose hits stay, and banks as any week (spec/06). Its season, the season's gameweeks and
 *  its competition's zone come already read: a read over every entry reads them once, not once an entry. */
export async function transfersAt(
  ctx: QueryCtx,
  gameweeks: readonly SettledGameweek[],
  entry: Doc<"entries">,
  gameweek: number,
  zone: string,
): Promise<WeekTransfers> {
  const rows = await ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry._id).lte("gameweek", gameweek)).collect();
  const plays = await buffPlaysOf(ctx, entry._id);
  // Unset before the entry's first gameweek, which starts from its own weekly free one.
  let carried: number | undefined;
  // Each split's team, by the split's number.
  const teams = new Map<number, number | null>();
  for (const row of gameweeks.filter((one) => one.number >= entry.firstGameweek && one.number <= gameweek)) {
    const { transfers: settings, buffs } = row.runsUnder.settings;
    const play = plays.find((one) => one.gameweek === row.number);
    if (!teams.has(row.split)) teams.set(row.split, await teamFrom(ctx, entry._id, gameweeks, lastOf(gameweeks, row.split, gameweek)));
    const buff = play && heldBuff(play, buffs);
    const week = { ...transferWeek(gameweeks, row, teams.get(row.split)!, zone), remade: freesTransfers(buff) && !isLimitless(buff) };
    const free = freeTransfersFor(carried ?? settings.freePerGameweek, week, settings);
    const made = kept(rows.filter((one) => one.gameweek === row.number)).map(confirmedOf);
    const settled = settleTransfers(free, made, week, settings);
    if (row.number === gameweek) {
      const unlimited = week.unlimited || freesTransfers(buff);
      return { free, hits: settings.hitPoints === 0 ? 0 : settled.hit / settings.hitPoints, hit: settled.hit, unlimited, regular: unlimited ? 0 : made.length };
    }
    carried = settled.nextFree;
  }
  throw new Error(`Gameweek ${gameweek} isn't one of entry ${entry._id}'s.`);
}

/** The last gameweek of `split`, up to `gameweek`. */
const lastOf = (gameweeks: readonly Doc<"gameweeks">[], split: number, gameweek: number) =>
  Math.max(...gameweeks.filter((one) => one.split === split && one.number <= gameweek).map((one) => one.number));

/** An entry's free transfers for a gameweek, and the hits its confirms there take and their points. */
export interface WeekTransfers {
  free: number;
  hits: number;
  hit: number;
  /** Free and unlimited this week: its window's (`transferWeek`), Remake's or Limitless's. */
  unlimited: boolean;
  /** The tie chain's first step (spec/08, Tables): every transfer made in a week with a limit, none in
   *  an unlimited one (a split's first, an unlimited stage's, the entry's own first, a Remake's or a
   *  Limitless's), as FPL leaves out a Wildcard's. */
  regular: number;
}
