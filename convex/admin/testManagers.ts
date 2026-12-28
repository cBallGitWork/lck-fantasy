// Test managers (spec/10, The road to launch, steps 1 and 2): 1,000 of them play the sim and the
// January tests beside the real managers, each in one style. A week's decisions come from one pure
// function, and pass the same squad, money, transfer, armband and buff rules a manager's do.
import { autoFill } from "../signIn/autoFill";
import { arrangeByRole, transferProblems } from "../squads/squadAfterTransfers";
import { bankAfterTransfers, priceOf, requireSellingPrice, squadCost, type Prices, type Transfer } from "../squads/budget";
import { buffProblems, freesTransfers, isLimitless, type Buff, type BuffGameweek, type BuffPlay } from "../squads/buffs";
import type { Armband } from "../squads/carry";
import { allPicks, pickKey, pickKeysOf, startingPlayers, type Pick, type Squad, type SquadSettings } from "../squads/squad";
import { oneOf } from "../../shared/seeded";

/** Chases form; loyal to one team; the cheap stars, the most points for the money; close to random. */
export const TEST_MANAGER_STYLES = ["form", "loyal", "cheapStars", "random"] as const;
export type TestManagerStyle = (typeof TEST_MANAGER_STYLES)[number];

/** The edges some also test (spec/15, Test managers): gone quiet from a week on; plays every buff at
 *  the first chance; makes his week in the deadline's last minutes; tries what the rules forbid, each
 *  try refused; follows, cheers, jeers and joins leagues. */
export const TEST_MANAGER_EDGES = ["goneQuiet", "buffSpammer", "latePanicker", "ruleBreaker", "social"] as const;
export type TestManagerEdge = (typeof TEST_MANAGER_EDGES)[number];

export interface TestManager {
  style: TestManagerStyle;
  /** The team a loyal manager favours. */
  teamId?: string;
  /** The edge he tests, if any. */
  edge?: TestManagerEdge;
}

/** How test managers play, the same for every style: the sim's data, never code. */
export interface TestManagerHabits {
  /** The chance he banks this week's free transfers rather than use them. */
  bankChance: number;
  /** The chance he makes one transfer more than he has free: the odd −6. */
  hitChance: number;
  /** The chance he plays a buff he may play this week. */
  buffChance: number;
  /** How many transfers he makes in a week with unlimited transfers. */
  unlimitedTransfers: number;
  /** How many of the best picks for his style he chooses from at random, so no two think alike. */
  shortlist: number;
}

/** What he holds going into the week: no squad before his first deadline. */
interface TestManagerEntry {
  squad: Squad | null;
  /** Money in the bank, in won. */
  bank: number;
  /** What he bought each pick for, by `pickKey`: a sale pays its selling price (spec/02, Selling). */
  buyPrices: Prices;
  /** Free transfers this week (`freeTransfersFor`). */
  free: number;
  buffPlays: readonly BuffPlay[];
}

/** What a first squad is picked from: the stage's squad rules, money, picks, prices and form. */
export interface FirstSquadWeek {
  squadSettings: SquadSettings;
  /** In won; null when the stage has the budget off. */
  budget: number | null;
  /** How far under the budget a first squad aims to spend at most (Auto-fill's gap, spec/09). */
  autoFillGap: number;
  pool: readonly Pick[];
  prices: Prices;
  /** Each pick's recent points, by `pickKey`; a pick with none has 0. */
  form: ReadonlyMap<string, number>;
}

/** The week's data: the stage's settings, the picks on offer, their prices and form, its buffs. */
interface TestManagerWeek extends FirstSquadWeek {
  gameweek: BuffGameweek;
  buffs: readonly Buff[];
}

export interface TestManagerDecisions {
  squad: Squad;
  /** This week's transfers, already netted (none bought back), in the order made. */
  transfers: Transfer[];
  /** The bank after them, in won. */
  bank: number;
  armband: Armband;
  buffId: string | null;
}

/** The week's decisions before the deadline. `random` returns a number in [0, 1), as Math.random
 *  does; the sim seeds it per manager. */
export function testManagerWeek(
  manager: TestManager,
  entry: TestManagerEntry,
  week: TestManagerWeek,
  habits: TestManagerHabits,
  random: () => number,
): TestManagerDecisions {
  const best = bestFirst(manager, week, random);
  const shortlisted = shortlister(manager, best, habits, random);
  // The buff first: under Remake or Limitless he makes an unlimited week's transfers.
  const buff = playableBuff(manager, entry, week, habits, random);

  const limitless = isLimitless(buff);

  let squad: Squad;
  let transfers: Transfer[] = [];
  let bank: number;
  if (entry.squad === null) {
    squad = firstSquad(week, shortlisted);
    bank = week.budget === null ? entry.bank : week.budget - squadCost(squad, week.prices);
  } else {
    const rules = limitless ? { ...week, budget: null, squadSettings: { ...week.squadSettings, teamCap: null } } : week;
    transfers = weekTransfers(entry.squad, entry.bank, entry.buyPrices, transferCount(entry, week.gameweek.unlimited || freesTransfers(buff), habits, random), rules, best, shortlisted);
    squad = arrangeByRole(entry.squad, transfers);
    bank = limitless ? entry.bank : bankAfterTransfers(entry.bank, transfers, week.prices, entry.buyPrices);
  }

  // The armband goes on a starting player, never the coach (spec/04).
  const players = startingPlayers(squad);
  const captain = shortlisted(players).id;
  const armband: Armband = buff?.effect === "doubleCaptain"
    ? { captain, secondCaptain: shortlisted(players.filter((pick) => pick.id !== captain)).id }
    : { captain };
  return { squad, transfers, bank, armband, buffId: buff?.id ?? null };
}

/** A test manager's first squad, as he signs up: Auto-fill with his style as its chooser. */
export function testManagerFirstSquad(manager: TestManager, week: FirstSquadWeek, habits: TestManagerHabits, random: () => number): Squad {
  return firstSquad(week, shortlister(manager, bestFirst(manager, week, random), habits, random));
}

function firstSquad(week: FirstSquadWeek, shortlisted: (picks: readonly Pick[]) => Pick): Squad {
  const money = { budget: week.budget, gap: week.autoFillGap };
  return autoFill({ starters: [], bench: [] }, week.pool, week.prices, week.squadSettings, money, shortlisted);
}

/** One of the best few for his style, at random; a loyal fan takes his own team's best whenever he can. */
function shortlister(manager: TestManager, best: (picks: readonly Pick[]) => Pick[], habits: TestManagerHabits, random: () => number) {
  return (picks: readonly Pick[]): Pick => {
    const ranked = best(picks);
    const top = ranked[0];
    if (manager.style === "loyal" && top !== undefined && top.teamId === manager.teamId) return top;
    return ranked[Math.floor(random() * Math.min(habits.shortlist, ranked.length))]!;
  };
}

/** The picks in the style's order, best first: by form; the favourite team's first, then form; by
 *  form for the price; or shuffled. */
function bestFirst(manager: TestManager, week: FirstSquadWeek, random: () => number) {
  const form = (pick: Pick) => week.form.get(pickKey(pick)) ?? 0;
  const value = (pick: Pick) => form(pick) / (priceOf(pick, week.prices) ?? Infinity);
  const loyal = (pick: Pick) => Number(pick.teamId === manager.teamId);
  return (picks: readonly Pick[]): Pick[] => {
    switch (manager.style) {
      case "form":
        return [...picks].sort((a, b) => form(b) - form(a));
      case "loyal":
        return [...picks].sort((a, b) => loyal(b) - loyal(a) || form(b) - form(a));
      case "cheapStars":
        return [...picks].sort((a, b) => value(b) - value(a));
      case "random":
        return picks.map((pick) => ({ pick, key: random() })).sort((a, b) => a.key - b.key).map(({ pick }) => pick);
    }
  };
}

/** Unlimited weeks: his set number. Otherwise his free ones, unless he banks them, and the odd one
 *  more for a hit. */
function transferCount(entry: TestManagerEntry, unlimited: boolean, habits: TestManagerHabits, random: () => number): number {
  if (unlimited) return habits.unlimitedTransfers;
  const free = random() < habits.bankChance ? 0 : entry.free;
  return free + Number(random() < habits.hitChance);
}

/** Up to `count` transfers, each selling one of his worst for the style and buying one of the
 *  best he can afford whose squad stays legal. A pick bought this week is never sold, nor one sold
 *  bought back, so the list is already netted. Fewer when no legal transfer is left. */
function weekTransfers(
  squad: Squad,
  bank: number,
  buyPrices: Prices,
  count: number,
  week: TestManagerWeek,
  best: (picks: readonly Pick[]) => Pick[],
  shortlisted: (picks: readonly Pick[]) => Pick,
): Transfer[] {
  const made: Transfer[] = [];
  while (made.length < count) {
    const transfer = nextTransfer(squad, bank, buyPrices, made, week, best, shortlisted);
    if (!transfer) break;
    made.push(transfer);
  }
  return made;
}

/** The next transfer after `made`: his worst unsold pick that has a legal, affordable buy. */
function nextTransfer(
  squad: Squad,
  bank: number,
  buyPrices: Prices,
  made: readonly Transfer[],
  week: TestManagerWeek,
  best: (picks: readonly Pick[]) => Pick[],
  shortlisted: (picks: readonly Pick[]) => Pick,
): Transfer | null {
  const sold = new Set(made.map((transfer) => pickKey(transfer.out)));
  const owned = pickKeysOf(arrangeByRole(squad, made));
  const left = bankAfterTransfers(bank, [...made], week.prices, buyPrices);
  for (const out of best(allPicks(squad).filter((pick) => !sold.has(pickKey(pick)))).reverse()) {
    const affordable = week.pool.filter((pickIn) => {
      const price = priceOf(pickIn, week.prices);
      return price !== undefined
        && !owned.has(pickKey(pickIn))
        && !sold.has(pickKey(pickIn))
        && (week.budget === null || price <= left + requireSellingPrice(out, week.prices, buyPrices))
        && transferProblems(squad, [...made, { out, in: pickIn }], week.squadSettings).length === 0;
    });
    if (affordable.length > 0) return { out, in: shortlisted(affordable) };
  }
  return null;
}

/** A buff he may play this week, now and then; a buff spammer the first he may, every week he may. */
function playableBuff(manager: TestManager, entry: TestManagerEntry, week: TestManagerWeek, habits: TestManagerHabits, random: () => number): Buff | null {
  const playable = week.buffs.filter((buff) => buffProblems(buff, entry.buffPlays, week.gameweek).length === 0);
  if (manager.edge === "buffSpammer") return playable[0] ?? null;
  if (playable.length === 0 || random() >= habits.buffChance) return null;
  return oneOf(playable, random);
}

/** A rule-breaker's over-budget try: a transfer the squad's rules allow that leaves the bank below what
 *  the stage's `raise` lets him spend, the dearest such; null when he can afford every buy, or the budget is off. */
export function overBudgetTransfer(
  squad: Squad,
  bank: number | null,
  buyPrices: Prices,
  week: { squadSettings: SquadSettings; pool: readonly Pick[]; prices: Prices },
  raise: number | null,
): Transfer | null {
  if (bank === null || raise === null) return null;
  const owned = pickKeysOf(squad);
  let dearest: { transfer: Transfer; left: number } | null = null;
  for (const out of allPicks(squad)) {
    for (const pickIn of week.pool) {
      if (owned.has(pickKey(pickIn)) || priceOf(pickIn, week.prices) === undefined) continue;
      const transfer = { out, in: pickIn };
      if (transferProblems(squad, [transfer], week.squadSettings).length > 0) continue;
      const left = bankAfterTransfers(bank, [transfer], week.prices, buyPrices);
      if (left + raise < 0 && (dearest === null || left < dearest.left)) dearest = { transfer, left };
    }
  }
  return dearest?.transfer ?? null;
}
