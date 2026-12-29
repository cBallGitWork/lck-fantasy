// Flol's money and transfer rules, written from the spec alone (SPEC.md, spec/01-16, docs/decisions.md,
// docs/research/prices-formula.md, which spec/02 points to). The project's code, tests and git history
// were not opened. The settings block and first rows of data/<region>/season-2027.json (the prices' and
// settings' home, spec/02) were seen; every value below is still the one the spec's own words give.
//
// Flol's spec has no numbered IDs, so a rule is cited as file + section: "spec/02 Selling".
// "FPL" beside a citation: the spec is silent there and says FPL's rule then holds (SPEC.md, The base
// assumption).
//
// MONEY IS WHOLE WON: ₩1m = 1_000_000, ₩0.1m = 100_000. The LEC's euros use the same scale (spec/16).
//
// Error("silent: ...")     a case the spec doesn't settle.
// Error("bad input: ...")  something no real squad or price can hold.

export function silent(what: string): never {
  throw new Error("silent: " + what);
}
function bad(what: string): never {
  throw new Error("bad input: " + what);
}
const sum = (ns: readonly number[]): number => ns.reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------------------------------------
// 1. Values. All are data per competition (spec/02 The formula; spec/03 Free transfers).
// ---------------------------------------------------------------------------------------------

export const M = 1_000_000;
export const TENTH = 100_000; // the smallest money step shown, spec/02 Money

export type Role = "top" | "jungle" | "mid" | "bot" | "support";
export type Kind = Role | "coach";
export const ROLES: readonly Role[] = ["top", "jungle", "mid", "bot", "support"];

export const VALUES = {
  // spec/02 First prices; spec/10 Knockouts
  budget: 100 * M,
  knockoutBudget: 110 * M,
  teamCap: 2,
  knockoutTeamCap: 3,
  // spec/01 The squad
  squadSize: 9,
  starters: 7,
  bench: 2,
  // spec/03 Free transfers
  freePerWeek: 1,
  bankCap: 3,
  hit: 6,
  freeAfterOpening: 3,
  // spec/09 Joining late
  freeAfterLateStart: 1,
  // spec/03 After a deadline; Between the splits
  loadingMinutes: 60,
  reopenDays: 14,
  // spec/02 The formula
  lastSeasonWeight: 0.75,
  seasonBeforeWeight: 0.25,
  ownWeight: 0.55,
  teamWeight: 0.45,
  power: 1.1,
  floor: 6 * M,
  top: 20 * M,
  coachTop: 16.5 * M,
  academy: 5 * M,
  rounding: 0.5 * M,
  spacing: 0.5 * M,
  minSeries: 10,
  // spec/02 Price moves
  formWeeks: 2,
  lowOwnershipPercent: 2,
  lowOwnershipStep: 0.1 * M,
  moves: [
    // strongest first: size, gap between form and price, net transfers as % of managers
    { step: 0.3 * M, gap: 5 * M, percent: 15 },
    { step: 0.2 * M, gap: 3 * M, percent: 10 },
    { step: 0.1 * M, gap: 1 * M, percent: 5 },
  ],
};

/** spec/02 Money: `₩18.5m`, one decimal. spec/16 The LEC: `€18.5m`. */
export function showMoney(won: number, region: "lck" | "lec" = "lck"): string {
  if (won < 0) silent("how an amount below zero is written (the page says by how much it is over)");
  if (won % TENTH !== 0) bad("money is held to ₩0.1m");
  return (region === "lck" ? "₩" : "€") + (won / M).toFixed(1) + "m";
}

// ---------------------------------------------------------------------------------------------
// 2. Stages: the budget and the team cap.
// ---------------------------------------------------------------------------------------------

export type Limits = { budget: number; teamCap: number };

/**
 * spec/10 Knockouts: cap 2 and ₩100m in the regular season, 3 and ₩110m in every knockout stage of both
 * regions. spec/03 Knockouts names them: Road to MSI, the playoffs, the LEC's playoffs. spec/10 The road
 * to launch: the LCK Cup's play-in and playoffs are knockouts, its groups and Super Week are not.
 * The final week stays at 3.
 */
export function stageLimits(
  stage: "regular" | "groups" | "superWeek" | "roadToMsi" | "playIn" | "playoffs",
  competition: "lckCup" | "lckMain" | "lec",
): Limits {
  if (stage === "playIn" && competition !== "lckCup") {
    silent("whether a play-in outside the LCK Cup is a knockout week (spec/03 doesn't name it)");
  }
  const knockout = stage === "roadToMsi" || stage === "playIn" || stage === "playoffs";
  return knockout
    ? { budget: VALUES.knockoutBudget, teamCap: VALUES.knockoutTeamCap }
    : { budget: VALUES.budget, teamCap: VALUES.teamCap };
}

/**
 * The money left when the stage changes inside a split: the raise is added, and taken back after.
 * spec/10 Knockouts ("raised"); spec/03 The cap dropping inside a split ("while the bank is below zero");
 * docs/decisions.md Knockouts grill ("the raise taken back").
 */
export function bankAfterStageChange(bank: number, from: Limits, to: Limits): number {
  return bank + (to.budget - from.budget);
}

// ---------------------------------------------------------------------------------------------
// 3. The squad's limits.
// ---------------------------------------------------------------------------------------------

/** `team` is his team now (spec/01 The coach: a move counts at once). An academy player's is his LCK team. */
export type Pick = { id: string; kind: Kind; team: string };
export type Problem =
  | "size"
  | "duplicate"
  | "coach" // not exactly one
  | `no ${Role}`
  | `over cap: ${string}`;

/** spec/01 The coach, Academy players: the coach and academy players count towards the cap. */
export function teamCounts(squad: readonly Pick[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const p of squad) counts[p.team] = (counts[p.team] ?? 0) + 1;
  return counts;
}

/**
 * spec/01 The squad: 9 picks, exactly one coach (no bench coach), at least one of each role; past that
 * roles are free. The cap is the stage's. spec/06 Limitless: no cap that week, the rest stands.
 */
export function squadProblems(squad: readonly Pick[], teamCap: number, limitless = false): Problem[] {
  const out: Problem[] = [];
  if (squad.length !== VALUES.squadSize) out.push("size");
  if (new Set(squad.map((p) => p.id)).size !== squad.length) out.push("duplicate"); // FPL
  if (squad.filter((p) => p.kind === "coach").length !== 1) out.push("coach");
  for (const r of ROLES) if (!squad.some((p) => p.kind === r)) out.push(`no ${r}`);
  if (!limitless) {
    for (const [team, n] of Object.entries(teamCounts(squad))) {
      if (n > teamCap) out.push(`over cap: ${team}`);
    }
  }
  return out;
}

export type Slot = Role | "flex" | "coach" | "bench1" | "bench2";
/** spec/01 The squad, Roles: who may stand in a slot, by his listed role. Limitless keeps this (spec/06). */
export function fitsSlot(kind: Kind, slot: Slot): boolean {
  if (slot === "coach") return kind === "coach";
  if (kind === "coach") return false;
  if (slot === "flex" || slot === "bench1" || slot === "bench2") return true;
  return kind === slot;
}

// ---------------------------------------------------------------------------------------------
// 4. Buying and selling values.
// ---------------------------------------------------------------------------------------------

/**
 * spec/02 Selling: the buying price plus half of any rise; a fall in full. A half that isn't a whole
 * ₩0.1m rounds down (FPL). 15.0 -> 15.4 sells 15.2; 18.2 -> 18.8 sells 18.5; 15.0 -> 14.6 sells 14.6;
 * 15.0 -> 15.1 sells 15.0; 15.0 -> 15.3 sells 15.1.
 */
export function sellValue(bought: number, now: number): number {
  if (now <= bought) return now;
  const halfInTenths = Math.floor(Math.round((now - bought) / TENTH) / 2);
  return bought + halfInTenths * TENTH;
}

export type Owned = Pick & { bought: number };
export type Prices = Record<string, number>; // id -> price now; missing = off sale
const priceOf = (prices: Prices, id: string): number =>
  prices[id] ?? silent("a pick in a squad, or a buy, with no price");

/**
 * A first squad, and each split's (spec/03 Between the splits: from scratch, the split's budget, its
 * prices, nothing carried). spec/09 Signing up: bought at that moment's prices; refused when over budget,
 * and `over` says by how much. Exactly the budget is allowed.
 */
export function buyFirstSquad(
  squad: readonly Pick[],
  prices: Prices,
  limits: Limits,
): { ok: true; squad: Owned[]; bank: number } | { ok: false; over: number; problems: Problem[] } {
  const problems = squadProblems(squad, limits.teamCap);
  const cost = sum(squad.map((p) => priceOf(prices, p.id)));
  const over = Math.max(0, cost - limits.budget);
  if (over > 0 || problems.length > 0) return { ok: false, over, problems };
  return {
    ok: true,
    squad: squad.map((p) => ({ ...p, bought: priceOf(prices, p.id) })),
    bank: limits.budget - cost,
  };
}

/**
 * spec/08 Tables: team value is that week's squad at that week's prices (not selling values), plus the
 * bank held at that week's deadline. `prices` are the ones before that deadline's move.
 */
export function teamValue(squad: readonly Pick[], prices: Prices, bank: number, limitlessWeek = false): number {
  if (limitlessWeek) silent("team value in a Limitless week: the week's squad has no budget, so no bank");
  return sum(squad.map((p) => priceOf(prices, p.id))) + bank;
}

// ---------------------------------------------------------------------------------------------
// 5. Free transfers.
// ---------------------------------------------------------------------------------------------

/**
 * Whether this week's transfers are free and unlimited.
 * spec/03 Free transfers: before a season's and every split's first deadline, in every region.
 * spec/09 Joining late; spec/03 Between the splits: a manager with no team locked at a deadline yet this
 * split picks and changes freely until his first one. spec/06: Remake and Limitless.
 * Knockout weeks are not (spec/03 Knockouts).
 */
export function isUnlimited(w: {
  splitsFirstDeadlineIsNext: boolean;
  hadTeamAtAnEarlierDeadlineThisSplit: boolean;
  buff?: "remake" | "limitless" | "doubleCaptain" | null;
}): boolean {
  return (
    w.splitsFirstDeadlineIsNext ||
    !w.hadTeamAtAnEarlierDeadlineThisSplit ||
    w.buff === "remake" ||
    w.buff === "limitless"
  );
}

/** What the week just locked was, for a manager. `free` counts are of free transfers. */
export type LockedWeek =
  | { was: "ordinary"; freeLeft: number }
  | { was: "splitOpening" } // his team was locked at the split's (or season's) first deadline
  | { was: "lateStart"; newManager: boolean } // his first deadline this split, but not the split's first
  | { was: "remake"; freeAtWeekStart: number }
  | { was: "limitless" }
  | { was: "noTeam" };

/** The free transfers for the next gameweek of the same split. */
export function freeNextWeek(w: LockedWeek): number | "unlimited" {
  const add = (n: number) => Math.min(VALUES.bankCap, n + VALUES.freePerWeek);
  switch (w.was) {
    case "ordinary": // spec/03 Free transfers: 1 a week, unused ones bank, up to 3
      return add(w.freeLeft);
    case "splitOpening": // spec/03 Free transfers: 3 free in gameweek 2, every split, every region
      return VALUES.freeAfterOpening;
    case "lateStart":
      // spec/09 Joining late: 1 free for the gameweek after his first deadline
      if (w.newManager) return VALUES.freeAfterLateStart;
      return silent("an existing manager who missed the split's first deadline: 1 free after his first, or 3");
    case "remake":
      // spec/06 Remake: banked ones kept (every transfer that week is free, earlier ones too, so none is
      // used) and the next week still adds 1. 2 banked -> 3.
      return add(w.freeAtWeekStart);
    case "limitless":
      // spec/06 gives the +1 for Remake alone; docs/decisions.md (12 Nov) said neither chip rolls.
      return silent("free transfers in the week after Limitless");
    case "noTeam": // spec/03 Between the splits: still unlimited until he has one
      return "unlimited";
  }
}

/**
 * spec/03 Top-ups: an admin tops every manager up to the cap for a gameweek. Later weeks then bank as
 * usual, through freeNextWeek.
 */
export function topUp(hitsAlreadyTakenThisWeek: number): number {
  if (hitsAlreadyTakenThisWeek > 0) silent("whether a top-up mid-week hands back hits already taken");
  return VALUES.bankCap;
}

/** spec/03 Free transfers: each transfer beyond the free ones is -6; the coach counts as one. */
export function transferCost(
  transfers: number,
  free: number | "unlimited",
): { freeUsed: number; hits: number; points: number } {
  if (free === "unlimited") return { freeUsed: 0, hits: 0, points: 0 };
  const freeUsed = Math.min(transfers, free);
  const hits = transfers - freeUsed;
  return { freeUsed, hits, points: hits === 0 ? 0 : -hits * VALUES.hit };
}

// ---------------------------------------------------------------------------------------------
// 6. A confirm, its undo, Remake and Limitless.
// ---------------------------------------------------------------------------------------------

export type Team = {
  squad: Owned[];
  bank: number;
  free: number | "unlimited";
  hits: number; // this gameweek, so far
};
export type Swap = { out: string; in: Pick };
export type Refusal = { ok: false; over: number; problems: Problem[]; offSale: string[] };

/**
 * Several transfers confirmed together (spec/03 Undoing a transfer).
 * - Sold and bought back in the same confirm cancels out: no transfer, old buying price kept. So the
 *   count is of the picks who are new once all is done.
 * - Bought back in a later confirm is a new transfer, at the price now.
 * - The money: bank + what the sold sell for - what the bought cost, never below zero (spec/12 Pick Team
 *   and Transfers: over budget turns the confirm off). Exactly zero is allowed.
 * - The squad must be legal after it, a team pushed over the cap by a player's move included (spec/01 The
 *   coach). A coach swaps only for a coach (spec/03 Roles in a transfer), as a squad holds exactly one.
 * - `limitless`: no budget, no cap (spec/06); that week's squad is scratch, so `bank` is left alone.
 */
export function confirm(
  team: Team,
  swaps: readonly Swap[],
  prices: Prices,
  teamCap: number,
  limitless = false,
): { ok: true; team: Team; transfers: number } | Refusal {
  let working: Pick[] = [...team.squad];
  for (const s of swaps) {
    if (!working.some((p) => p.id === s.out)) bad("sells a pick he doesn't hold: " + s.out);
    working = working.filter((p) => p.id !== s.out).concat({ id: s.in.id, kind: s.in.kind, team: s.in.team });
  }
  const before = new Map(team.squad.map((p) => [p.id, p]));
  const afterIds = new Set(working.map((p) => p.id));
  const sold = team.squad.filter((p) => !afterIds.has(p.id));
  const bought = working.filter((p) => !before.has(p.id));

  const offSale = bought.filter((p) => prices[p.id] === undefined).map((p) => p.id); // spec/02 First prices
  const problems = squadProblems(working, teamCap, limitless);
  if (offSale.length > 0) return { ok: false, over: 0, problems, offSale };

  const bank = limitless
    ? team.bank
    : team.bank +
      sum(sold.map((p) => sellValue(p.bought, priceOf(prices, p.id)))) -
      sum(bought.map((p) => priceOf(prices, p.id)));
  if (bank < 0 && !limitless) return { ok: false, over: -bank, problems, offSale };
  if (problems.length > 0) return { ok: false, over: 0, problems, offSale };

  const cost = transferCost(bought.length, limitless ? "unlimited" : team.free);
  return {
    ok: true,
    transfers: bought.length,
    team: {
      squad: working.map((p) => before.get(p.id) ?? { ...p, bought: priceOf(prices, p.id) }),
      bank,
      free: team.free === "unlimited" ? "unlimited" : team.free - cost.freeUsed,
      hits: team.hits + cost.hits,
    },
  };
}

export type Confirmed = {
  kind: "ordinary" | "remake" | "limitless" | "laterInABuffWeek";
  before: Team; // the team as it stood just before this confirm
  freeUsed: number;
  hits: number;
};

/**
 * spec/03 Undoing a transfer: the latest confirm only, until the deadline. The squad, bank and buying
 * prices go back as they were; its free transfers return, never above the cap; its hits go.
 * A Remake or Limitless confirm can't be undone (spec/06), and it blocks the older ones, as undo runs
 * newest first. `confirms` is oldest first. Returns null when nothing can be undone.
 */
export function undoLatest(now: Team, confirms: readonly Confirmed[], deadlinePassed: boolean): Team | null {
  const last = confirms[confirms.length - 1];
  if (last === undefined || deadlinePassed) return null;
  if (last.kind === "laterInABuffWeek") silent("undoing a confirm made after Remake or Limitless was played");
  if (last.kind !== "ordinary") return null;
  return {
    squad: last.before.squad,
    bank: last.before.bank,
    free: now.free === "unlimited" ? "unlimited" : Math.min(VALUES.bankCap, now.free + last.freeUsed),
    hits: now.hits - last.hits,
  };
}

/**
 * spec/06 Remake, Limitless: neither can be played in a week already unlimited; one buff a gameweek;
 * one of each a split. (Whether Limitless is live in a real season yet is data, not asked here.)
 */
export function canPlayRebuild(w: {
  alreadyUnlimited: boolean;
  buffPlayedThisWeek: boolean;
  usedThisSplit: boolean;
}): boolean {
  return !w.alreadyUnlimited && !w.buffPlayedThisWeek && !w.usedThisSplit;
}

/**
 * spec/06 Remake: every transfer that week is free, those confirmed before it too: the hits go and none
 * of the week's free transfers is used. `hits` 0 and the week's opening count carried to freeNextWeek.
 */
export function playRemake(team: Team, freeAtWeekStart: number): { team: Team; freeAtWeekStart: number } {
  return { team: { ...team, free: "unlimited", hits: 0 }, freeAtWeekStart };
}

/**
 * spec/06 Limitless: the squad saved before it comes back at the next deadline, with its bank. A hit
 * confirmed before it still counts that week. `saved` is the team as it stood when Limitless was played.
 */
export function limitlessEnds(saved: Team): { squad: Owned[]; bank: number; hitsChargedInTheLimitlessWeek: number } {
  return { squad: saved.squad, bank: saved.bank, hitsChargedInTheLimitlessWeek: saved.hits };
}

/** spec/08 Tables; spec/03 The cap dropping inside a split: which transfers the leagues' tie-break counts. */
export function countsForTieBreak(t: {
  by: "manager" | "flol";
  weekUnlimited: boolean; // an opening week, a Remake week or a Limitless week
}): boolean {
  return t.by === "manager" && !t.weekUnlimited;
}

// ---------------------------------------------------------------------------------------------
// 7. When transfers are open.
// ---------------------------------------------------------------------------------------------

/**
 * spec/03 After a deadline: locked for the loading window (1 hour) after each deadline, then open for the
 * next week at the new prices. 16:45 -> 17:45, open from 17:45 itself. After a split's last deadline there
 * is no next week, so they stay shut to the next split's window (spec/03 Between the splits).
 * A confirm at the very moment of the deadline is too late (FPL). Times are epoch ms.
 */
export function transfersOpen(
  now: number,
  split: { opensAt: number; deadlines: readonly number[] }, // the split's deadlines, in order
  savingAFirstTeam = false, // a manager with no team yet this split
): { open: boolean; forWeek: number | null } {
  if (now < split.opensAt) return { open: false, forWeek: null };
  const next = split.deadlines.findIndex((d) => now < d);
  if (next === -1) return { open: false, forWeek: null };
  if (next > 0 && now < split.deadlines[next - 1] + VALUES.loadingMinutes * 60_000) {
    if (savingAFirstTeam) silent("whether a first team can be saved in the hour after a deadline");
    return { open: false, forWeek: null };
  }
  return { open: true, forWeek: next + 1 };
}

/**
 * spec/03 Between the splits: transfers reopen 2 weeks before the next split's first deadline, by the
 * calendar at the same local clock time, whatever the clocks did between. Local in, local out:
 * "2027-07-28T16:45" -> "2027-07-14T16:45".
 */
export function reopensAtLocal(firstDeadlineLocal: string): string {
  const d = new Date(firstDeadlineLocal + ":00Z"); // UTC used only as a plain calendar
  if (Number.isNaN(d.getTime())) bad("local time must read YYYY-MM-DDTHH:MM");
  d.setUTCDate(d.getUTCDate() - VALUES.reopenDays);
  return d.toISOString().slice(0, 16);
}

/**
 * spec/02 First prices: a player signed mid-split is off sale until an admin prices him, then on sale from
 * the next transfer window to open after that. Returns that opening, or null if none is left.
 */
export function onSaleFrom(pricedAt: number | null, windowOpenings: readonly number[]): number | null {
  if (pricedAt === null) return null;
  return windowOpenings.find((o) => o > pricedAt) ?? null;
}

// ---------------------------------------------------------------------------------------------
// 8. First prices. spec/02 First prices, The formula (steps numbered as there).
// ---------------------------------------------------------------------------------------------

export type Season = { points: number; series: number } | null; // null: nothing on file for him that season

/**
 * Whether the formula prices him or a hand does. spec/02 First prices and step 8.
 * An academy player is ₩5m; under 10 series, or a last season in another league, is by hand.
 */
export function pricedBy(p: {
  academy: boolean;
  lastSeasonInAnotherLeague?: boolean;
  last: Season;
  before: Season;
}): "formula" | "hand" | "academy" {
  if (p.academy) return "academy";
  if (p.lastSeasonInAnotherLeague) return "hand";
  const last = p.last?.series ?? 0;
  const both = last + (p.before?.series ?? 0);
  if (last >= VALUES.minSeries) return "formula";
  if (both < VALUES.minSeries) return "hand";
  return silent("under 10 series last season but 10 or more over the two: formula or hand");
}

/**
 * Step 1's and 7's record: points per series, 75% last season, 25% the one before.
 * `noEarlierFile`: the season before isn't held for anyone, so last season counts alone (spec/15 The replay).
 */
export function ownRecord(last: Season, before: Season, noEarlierFile = false): number {
  if (last === null || last.series === 0) return silent("a formula price with no series last season");
  const l = last.points / last.series;
  if (noEarlierFile) return l;
  if (before === null || before.series === 0) {
    return silent("a player with last season but not the one before: last season alone, or 25% of nothing");
  }
  return VALUES.lastSeasonWeight * l + VALUES.seasonBeforeWeight * (before.points / before.series);
}

/** Step 2's record: share of series won, weighted the same way. */
export function teamShare(
  last: { won: number; played: number },
  before: { won: number; played: number } | null,
  noEarlierFile = false,
): number {
  if (last.played === 0) return silent("a team with no series last season");
  const l = last.won / last.played;
  if (noEarlierFile) return l;
  if (before === null || before.played === 0) return silent("a team with no series the season before last");
  return VALUES.lastSeasonWeight * l + VALUES.seasonBeforeWeight * (before.won / before.played);
}

/**
 * Step 1's zero mark, the 10th percentile. The spec doesn't say how a percentile between two records is
 * read, so it answers only where the usual ways agree.
 */
export function tenthPercentile(records: readonly number[]): number {
  if (records.length === 0) bad("no records");
  const s = [...records].sort((a, b) => a - b);
  const at = (i: number) => {
    const c = Math.min(s.length - 1, Math.max(0, i));
    const lo = Math.floor(c);
    return s[lo] + (s[Math.ceil(c)] - s[lo]) * (c - lo);
  };
  const n = s.length;
  const ways = [at(0.1 * (n - 1)), at(0.1 * (n + 1) - 1), at(Math.ceil(n / 10) - 1), at(Math.floor(n / 10))];
  if (ways.some((w) => Math.abs(w - ways[0]) > 1e-9)) silent("how the 10th percentile is read between two records");
  return ways[0];
}

/** Steps 1 and 2: scaled 0 to 1, at or below `low` 0, at or above `high` 1. */
export function scale(x: number, low: number, high: number): number {
  if (high <= low) return silent("scaling when every record is the same");
  return Math.min(1, Math.max(0, (x - low) / (high - low)));
}

/**
 * What a split's line is drawn on. Players: `ownLow` is the 10th percentile and `ownHigh` the best record;
 * `teamLow` and `teamHigh` the worst and best team shares; `topBlend` the best blend. Coaches: `coachLow`
 * and `coachHigh`, the worst and best coach records. Who counts among "the best" (hand-priced players in or
 * out) isn't said, so these are inputs.
 */
export type Line = {
  ownLow: number;
  ownHigh: number;
  teamLow: number;
  teamHigh: number;
  topBlend: number;
  coachLow: number;
  coachHigh: number;
};

/** Step 3: 55% own record, 45% team strength, each already 0 to 1. */
export function blend(own: number, team: number): number {
  return VALUES.ownWeight * own + VALUES.teamWeight * team;
}

/** Step 4 before rounding: the blend against the best, to the power 1.1, from ₩6m to ₩20m. */
function onLine(ratio: number, from: number, to: number, power: number): number {
  return from + (to - from) * Math.pow(Math.max(0, ratio), power);
}

/** Step 4: to the nearest ₩0.5m. */
export function roundHalfMillion(won: number): number {
  const steps = won / VALUES.rounding;
  if (Math.abs(steps - Math.floor(steps) - 0.5) < 1e-9) silent("rounding a price exactly between two ₩0.5m steps");
  return Math.round(steps) * VALUES.rounding;
}

/** Steps 1 to 4 for one player, before the dearest (5) and spacing (6). `raw` orders ties in step 6. */
export function playerBasePrice(record: number, share: number, line: Line): { price: number; raw: number } {
  const b = blend(scale(record, line.ownLow, line.ownHigh), scale(share, line.teamLow, line.teamHigh));
  const raw = onLine(Math.min(1, b / line.topBlend), VALUES.floor, VALUES.top, VALUES.power);
  return { price: roundHalfMillion(raw), raw };
}

/**
 * Step 7: coaches on a line of their own, the worst ₩6m to the best ₩16.5m, on their own points alone.
 * Whether that line bends to the power 1.1 too isn't said, so it answers only where both give one price.
 */
export function coachBasePrice(record: number, line: Line): { price: number; raw: number } {
  const x = scale(record, line.coachLow, line.coachHigh);
  const straight = onLine(x, VALUES.floor, VALUES.coachTop, 1);
  const bent = onLine(x, VALUES.floor, VALUES.coachTop, VALUES.power);
  const price = roundHalfMillion(straight);
  if (roundHalfMillion(bent) !== price) silent("whether the coaches' line is straight or to the power 1.1");
  return { price, raw: straight };
}

/** Step 5: with a player set by hand at the top (₩20m), a formula price stops ₩0.5m under him. */
export function underTheDearest(price: number, handPrices: readonly number[]): number {
  return handPrices.some((h) => h >= VALUES.top) ? Math.min(price, VALUES.top - VALUES.spacing) : price;
}

/** Step 6: each team's most-played player in a role is its starter. */
export function starterOf(players: readonly { id: string; played: number }[]): string {
  if (players.length === 0) bad("no players");
  const most = Math.max(...players.map((p) => p.played));
  const tied = players.filter((p) => p.played === most);
  if (tied.length > 1) silent("two players of one team and role who played the same amount");
  return tied[0].id;
}

/**
 * Step 6: a role's ten starters, or the ten coaches, at least ₩0.5m apart, from the cheapest up: each is
 * lifted to ₩0.5m over the one below. A hand price stands, so a formula price too near one goes over it.
 * `ceiling`: the most a formula price may be here (step 5's ₩19.5m, or ₩20m; ₩16.5m for coaches).
 */
export function spaceStarters(
  formula: readonly { id: string; price: number; raw: number }[],
  hand: readonly { id: string; price: number }[],
  ceiling: number,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const h of hand) out[h.id] = h.price;
  const order = [...formula].sort((a, b) => a.price - b.price || a.raw - b.raw);
  let floor = 0;
  order.forEach((p, i) => {
    const prev = order[i - 1];
    if (prev && prev.price === p.price && prev.raw === p.raw) silent("spacing two starters level before rounding");
    let price = Math.max(p.price, floor);
    for (const h of [...hand].sort((a, b) => a.price - b.price)) {
      if (Math.abs(price - h.price) < VALUES.spacing) price = h.price + VALUES.spacing;
    }
    if (price > ceiling) silent("spacing that pushes a formula price past the top");
    out[p.id] = price;
    floor = price + VALUES.spacing;
  });
  return out;
}

/**
 * spec/02 First prices: until Craig prices a rookie he takes the formula's price on the record of whoever
 * played his role for his team in the last two seasons. In the sim he takes ₩6m instead (spec/15 The replay).
 */
export function rookiePrice(where: "real" | "sim", standIns: readonly { id: string; formulaPrice: number }[]): number {
  if (where === "sim") return VALUES.floor;
  if (standIns.length === 0) return silent("a rookie whose team had nobody in his role over two seasons");
  if (standIns.length > 1) return silent("a rookie whose role several players held for his team over two seasons");
  return standIns[0].formulaPrice;
}

/**
 * spec/02 First prices: the season file is the truth. Reloaded, a price row it no longer has is removed,
 * but a row for a week already played is kept, with an admin alert.
 */
export function reloadPrices(
  stored: readonly { id: string; fromWeek: number; price: number; weekPlayed: boolean }[],
  file: readonly { id: string; fromWeek: number; price: number }[],
): { rows: { id: string; fromWeek: number; price: number }[]; alerts: string[] } {
  const key = (r: { id: string; fromWeek: number }) => r.fromWeek + "|" + r.id;
  const inFile = new Set(file.map(key));
  const kept = stored.filter((r) => !inFile.has(key(r)) && r.weekPlayed);
  return {
    rows: [...file, ...kept.map(({ id, fromWeek, price }) => ({ id, fromWeek, price }))],
    alerts: kept.map((r) => r.id),
  };
}

// ---------------------------------------------------------------------------------------------
// 9. The weekly move. spec/02 Price moves.
// ---------------------------------------------------------------------------------------------

/** One gameweek this pick played in, this season. For a coach, his team's week. */
export type PlayedWeek = {
  points: number; // his own, no Captain multiplier
  series: number; // the series he played in
  seriesSatOut?: number; // his team's other series that week
  closedTest?: boolean; // a January test week
};

/**
 * Form: points per series over the last 2 gameweeks he played, this season's only. Byes are skipped, and
 * it reaches back into an earlier split of the season when this split has under 2. One week if that is all
 * there is; null with none. `weeks` is this season's, oldest first, up to the week before the deadline.
 */
export function form(weeks: readonly PlayedWeek[]): number | null {
  const used = weeks.filter((w) => w.series > 0).slice(-VALUES.formWeeks);
  if (used.length === 0) return null;
  if (used.some((w) => w.closedTest) && !used.every((w) => w.closedTest)) {
    silent("whether form in the launch split reaches back into January's test weeks");
  }
  if (used.some((w) => (w.seriesSatOut ?? 0) > 0)) {
    silent("form when he sat out one of his team's series in a week he played");
  }
  return sum(used.map((w) => w.points)) / sum(used.map((w) => w.series));
}

/** The form as a price: "put through the same line as first prices". Every fair reading of that. */
function formPrices(
  pointsPerSeries: number,
  pick: { coach: boolean; academy: boolean; teamShare: number },
  line: Line,
): number[] {
  const raws: number[] = [];
  if (pick.coach) {
    const x = scale(pointsPerSeries, line.coachLow, line.coachHigh);
    raws.push(onLine(x, VALUES.floor, VALUES.coachTop, 1), onLine(x, VALUES.floor, VALUES.coachTop, VALUES.power));
  } else {
    const own = scale(pointsPerSeries, line.ownLow, line.ownHigh);
    const ratio = blend(own, scale(pick.teamShare, line.teamLow, line.teamHigh)) / line.topBlend;
    // The line starts at the first-team ₩6m; whether an academy player's starts at his own ₩5m isn't said.
    for (const from of pick.academy ? [VALUES.floor, VALUES.academy] : [VALUES.floor]) {
      raws.push(onLine(Math.min(1, ratio), from, VALUES.top, VALUES.power));
      if (ratio > 1) raws.push(onLine(ratio, from, VALUES.top, VALUES.power)); // past the best blend
    }
  }
  // First prices are rounded to ₩0.5m; whether form is too isn't said.
  return raws.flatMap((r) => [r, Math.round(r / VALUES.rounding) * VALUES.rounding]);
}

export type MoveInput = {
  price: number;
  coach: boolean;
  academy: boolean;
  /** This deadline's place in the split. The first and last move nothing. */
  deadline: "first" | "between" | "last";
  /** Managers with a saved squad at this deadline. */
  managers: number;
  owners: number;
  /** Net transfers in, made for the week whose deadline this is. Negative is out. */
  netIn: number;
  /** Did he (for a coach, his team) play in the gameweek just gone? */
  playedLastWeek: boolean;
  /** From form(). null: no gameweek played this season. */
  form: number | null;
  teamShare: number;
  line: Line;
};

function moveOnReading(m: MoveInput, formPrice: number | null): { move: number; why: string } {
  const none = { move: 0, why: "none" };
  const floor = m.academy ? VALUES.academy : VALUES.floor;
  const fall = (step: number) => -Math.min(step, m.price - floor);

  // Form: ₩1m, ₩3m or ₩5m between form and price; only a pick who played that gameweek.
  const byForm = (): { move: number; why: string } | null => {
    if (!m.playedLastWeek || formPrice === null) return null;
    const gap = formPrice - m.price;
    const size = VALUES.moves.find((s) => Math.abs(gap) >= s.gap - 1e-3);
    if (!size) return null;
    return { move: gap > 0 ? size.step : fall(size.step), why: "form" };
  };

  // Net transfers first: 5%, 10%, 15% of managers. "Demand beats form."
  if (m.managers > 0) {
    const size = VALUES.moves.find((s) => Math.abs(m.netIn) * 100 >= s.percent * m.managers);
    if (size) {
      if (m.netIn > 0) return { move: size.step, why: "transfers" };
      const move = fall(size.step);
      if (move === 0) {
        // "the first that moves him decides": at the floor, sales can't move him.
        const f = byForm();
        if (f && f.move > 0) silent("a pick at his floor, sold by 5% or more, whose form says rise");
      }
      return { move, why: "transfers" };
    }
  }

  const f = byForm();
  if (f) return f;

  // Low ownership last: under 2%, form not above his price, never one who hasn't played yet.
  if (formPrice === null || formPrice > m.price + 1e-3) return none;
  if (m.managers === 0) return silent("low ownership with no managers at all");
  if (m.owners * 100 < VALUES.lowOwnershipPercent * m.managers) {
    return { move: fall(VALUES.lowOwnershipStep), why: "low ownership" };
  }
  return none;
}

/**
 * The one move at a deadline, and the new price. Never below the floor (₩6m, academy ₩5m); the coach moves
 * by the same rule on his own score. No ceiling is set (FPL has none). Where the readings of "the same
 * line" would move him differently, it is silent.
 */
export function weeklyMove(m: MoveInput): { move: number; price: number; why: string } {
  if (m.price < (m.academy ? VALUES.academy : VALUES.floor)) bad("a price under its floor");
  if (m.deadline !== "between") return { move: 0, price: m.price, why: "split's first or last deadline" };
  if (m.playedLastWeek && m.form === null) bad("played last week but has no form");
  const readings: (number | null)[] = m.form === null ? [null] : formPrices(m.form, m, m.line);
  const results = readings.map((r) => moveOnReading(m, r));
  if (results.some((r) => r.move !== results[0].move)) {
    silent(
      "form put through the line: rounded to ₩0.5m or not" +
        (m.coach ? ", the coaches' line straight or to the power 1.1" : "") +
        (m.academy ? ", an academy player's line from ₩5m or ₩6m" : ""),
    );
  }
  return { move: results[0].move, price: m.price + results[0].move, why: results[0].why };
}

/** One manager's week, for the counts a move reads at a deadline. */
export type ManagerWeek = {
  /** Had a squad saved at the last deadline of this split. A first squad is not transfers in. */
  hadSquadAtLastDeadline: boolean;
  /** Ids held at this deadline; for a Limitless week, the squad saved before it. */
  squad: readonly string[];
  /** Confirmed and not undone, for this week, Remake's included. Limitless's go in none. */
  transfers: readonly { out: string; in: string; by: "manager" | "flol" }[];
  limitless?: boolean;
};

/**
 * spec/02 Price moves: managers, owners and net transfers for one pick. Only changes to a squad saved at the
 * last deadline count; a new manager still counts as an owner. Remake's transfers count (spec/06); Flol's
 * fixes don't (spec/03); a Limitless week's don't, and ownership reads the squad saved before it.
 * Not said: whether owners are read before or after a Flol fix made at the same deadline (`squad` decides).
 */
export function countDemand(id: string, all: readonly ManagerWeek[]): { managers: number; owners: number; netIn: number } {
  let netIn = 0;
  for (const m of all) {
    if (m.limitless && m.transfers.length > 0) {
      silent("whether transfers confirmed before Limitless, in the same week, count for price moves");
    }
    if (!m.hadSquadAtLastDeadline) continue;
    for (const t of m.transfers) {
      if (t.by === "flol") continue;
      if (t.in === id) netIn += 1;
      if (t.out === id) netIn -= 1;
    }
  }
  return { managers: all.length, owners: all.filter((m) => m.squad.includes(id)).length, netIn };
}

// ---------------------------------------------------------------------------------------------
// 10. Flol's fix when the cap drops inside a split. spec/03 The cap dropping inside a split.
// ---------------------------------------------------------------------------------------------

export type FixResult = { squad: Owned[]; bank: number; swaps: { out: string; in: string }[] };

/**
 * At the first deadline after the drop, for a squad still over the cap or with its bank below zero:
 *  1. each team over the cap sells its most expensive extra(s);
 *  2. while the bank is below zero, the most expensive pick left goes, the coach included;
 *  3. each sale buys the cheapest of the same role (or coach) that keeps the squad within the cap.
 * No points cost, no free transfers used. `bank` already has the raise taken back (bankAfterStageChange).
 * The spec doesn't say whether the buys come after all the sales or one by one, so both are run and it
 * answers only where they agree. `tie` picks among equals (ids given sorted); without it a tie is silent.
 * Not for a squad put over the cap by a player's move: that one is kept (spec/01 The coach).
 */
export function flolFix(
  squad: readonly Owned[],
  bank: number,
  teamCap: number,
  market: readonly (Pick & { price: number })[], // everyone on sale, the squad's own too
  tie?: (ids: string[]) => string,
): FixResult {
  const now = new Map(market.map((p) => [p.id, p]));
  const price = (id: string) => now.get(id)?.price ?? silent("a pick in a squad, or a buy, with no price");
  const choose = <T extends { id: string }>(from: readonly T[], best: "dearest" | "cheapest"): T => {
    if (from.length === 0) return silent("Flol's fix with nobody left to sell, or nobody who fits to buy");
    const ps = from.map((p) => price(p.id));
    const want = best === "dearest" ? Math.max(...ps) : Math.min(...ps);
    const tied = from.filter((p) => price(p.id) === want);
    if (tied.length === 1) return tied[0];
    if (!tie) return silent(`Flol's fix with two or more level for ${best}`);
    const id = tie(tied.map((p) => p.id).sort());
    return tied.find((p) => p.id === id) ?? bad("tie() chose nobody it was given");
  };

  const run = (buyAtOnce: boolean): FixResult => {
    let held: Owned[] = [...squad];
    let money = bank;
    const swaps: { out: string; in: string }[] = [];
    const waiting: Owned[] = [];
    const soldIds = new Set<string>();
    const boughtIds = new Set<string>();

    const buyFor = (gone: Owned) => {
      const counts = teamCounts(held);
      const fits = market.filter(
        (p) =>
          p.kind === gone.kind &&
          !soldIds.has(p.id) &&
          !held.some((h) => h.id === p.id) &&
          (counts[p.team] ?? 0) < teamCap,
      );
      const inn = choose(fits, "cheapest");
      held = [...held, { id: inn.id, kind: inn.kind, team: inn.team, bought: inn.price }];
      money -= inn.price;
      boughtIds.add(inn.id);
      swaps.push({ out: gone.id, in: inn.id });
    };
    const sell = (p: Owned) => {
      held = held.filter((h) => h.id !== p.id);
      money += sellValue(p.bought, price(p.id));
      soldIds.add(p.id);
      if (buyAtOnce) buyFor(p);
      else waiting.push(p);
    };

    for (const [team, n] of Object.entries(teamCounts(squad))) {
      for (let extra = n - teamCap; extra > 0; extra -= 1) {
        sell(choose(held.filter((p) => p.team === team && !boughtIds.has(p.id)), "dearest"));
      }
    }
    while (money < 0) sell(choose(held.filter((p) => !boughtIds.has(p.id)), "dearest"));
    for (const gone of waiting) buyFor(gone);
    if (money < 0) silent("Flol's fix when buying the replacements takes the bank below zero again");
    return { squad: held, bank: money, swaps };
  };

  const oneByOne = run(true);
  const salesFirst = run(false);
  const ids = (r: FixResult) => r.squad.map((p) => p.id).sort().join("|");
  if (ids(oneByOne) !== ids(salesFirst)) silent("Flol's fix: replacements bought after each sale, or after them all");
  return oneByOne;
}
