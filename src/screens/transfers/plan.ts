// The transfers a manager is making before he confirms: who he sold, who he bought, what it costs.
// Pure, so the page's every control is tested without a browser. The rules themselves are built
// in convex/squads/; this is only what the page shows while the manager is still choosing.

import { against } from "../../parts";
import { BENCH_SLOTS, LINEUP_ORDER, ROLE_KEYS, ROLE_NAME, type Mark, type PersonRole, type SquadSlot } from "../../rift";
import { teamFull } from "../../parts";
import { added, removed, restored, roleEmpty, toBuy, WORDS } from "./words";

/** A player or coach as Transfers shows him: price in won, the last week's points, form, season total. */
export interface ListPlayer {
  id: string;
  name: string;
  team: string;
  role: PersonRole;
  priceWon: number;
  /** The last week's points. */
  weekPoints: number;
  form: number;
  /** Season points. */
  points: number;
  ownedPct: number;
}

/** One of the nine: his slot, his sell price, his C. */
export interface SquadPlayer extends ListPlayer {
  slot: SquadSlot;
  mark?: Mark;
}

/** What the manager has done: each slot he sold, with who he bought (null until he picks). */
export interface Plan {
  sold: Partial<Record<SquadSlot, ListPlayer | null>>;
  /** The slot the list is filling. */
  replacing: SquadSlot | null;
}

export const EMPTY_PLAN: Plan = { sold: {}, replacing: null };

/** The rules for this week, as data from the backend (spec/03, spec/01). */
export interface TransferRules {
  /** Free transfers left before any made now. */
  freeTransfers: number;
  /** Unlimited transfers with no hits: a season's or split's first window, or a knockout week (spec/03).
   *  The free transfers are kept as they were, for the week after. */
  unlimited: boolean;
  /** Points each transfer past the free ones costs. */
  hitPoints: number;
  /** Players and coach from one LCK team, at most. */
  teamCap: number;
  /** The bank before any transfer made now, in won. */
  bank: number;
}

/** A step's outcome: the plan after it, and the toast that says what happened or why not. */
export interface Step {
  plan: Plan;
  toast: string;
  /** A buy or a ↺ refused: the toast says why, and carries the error's warning triangle (plate.md, States). */
  refused?: true;
}

/** What the last step did, as the list's top says it. */
export type Note = Pick<Step, "toast" | "refused">;

/** The nine slots in squad order. */
export const SQUAD_SLOTS: readonly SquadSlot[] = [...LINEUP_ORDER, ...BENCH_SLOTS];

const soldSlots = (plan: Plan) => SQUAD_SLOTS.filter((slot) => slot in plan.sold);
const isEmpty = (plan: Plan, slot: SquadSlot) => slot in plan.sold && !plan.sold[slot];
const emptyList = (plan: Plan) => SQUAD_SLOTS.filter((slot) => isEmpty(plan, slot));

export function outOf(squad: SquadPlayer[], slot: SquadSlot): SquadPlayer {
  const out = squad.find((p) => p.slot === slot);
  if (!out) throw new Error(`Transfers: no squad player in the ${slot} slot`);
  return out;
}

/** Who stands in a slot now: the one bought into it, the one there before, or no one while it is empty. */
export function inSlot(squad: SquadPlayer[], plan: Plan, slot: SquadSlot): ListPlayer | null {
  if (slot in plan.sold) return plan.sold[slot] ?? null;
  return squad.find((p) => p.slot === slot) ?? null;
}

/** The coach's slot takes a coach; any other takes a player of any role (the squad rule, 16 Nov 2026). */
export const fits = (slot: SquadSlot, role: PersonRole) => (slot === "coach") === (role === "coach");

/** Takes the one standing in a slot out: an original sold, or a buy undone. The list then fills that slot. */
export function remove(squad: SquadPlayer[], plan: Plan, slot: SquadSlot): Step {
  const who = inSlot(squad, plan, slot) ?? outOf(squad, slot);
  return { plan: { sold: { ...plan.sold, [slot]: null }, replacing: slot }, toast: removed(who.name) };
}

/** A sold player back in his slot, as if never sold. */
function backIn(squad: SquadPlayer[], plan: Plan, slot: SquadSlot): Step {
  const sold = { ...plan.sold };
  delete sold[slot];
  const next = { sold, replacing: plan.replacing };
  if (plan.replacing === slot) next.replacing = emptyList(next)[0] ?? null;
  return { plan: next, toast: restored(outOf(squad, slot).name) };
}

/** The slot a buy goes into: the one being filled if it is empty and he fits it, else the first empty one he fits. */
function targetFor(plan: Plan, role: PersonRole): SquadSlot | undefined {
  const open = emptyList(plan).filter((slot) => fits(slot, role));
  return open.find((slot) => slot === plan.replacing) ?? open[0];
}

/**
 * Why a buy or a ↺ into a slot can never be valid, or nothing: his team at the cap, or a role left with no one
 * that the other empty slots can't still fill (the squad keeps at least one of each role). Over the
 * budget is allowed while choosing; it only stops the confirm, as FPL.
 */
function refusal(squad: SquadPlayer[], plan: Plan, slot: SquadSlot, player: ListPlayer, rules: TransferRules): string | undefined {
  const others = SQUAD_SLOTS.filter((s) => s !== slot).map((s) => inSlot(squad, plan, s));
  if (others.filter((p) => p?.team === player.team).length >= rules.teamCap) return teamFull(rules.teamCap, player.team);
  if (player.role === "coach") return undefined;
  const roles = new Set([...others.map((p) => p?.role), player.role]);
  const missing = ROLE_KEYS.filter((role) => !roles.has(role));
  const stillOpen = emptyList(plan).filter((s) => s !== slot && s !== "coach").length;
  return missing.length > stillOpen ? roleEmpty(ROLE_NAME[missing[0]!]) : undefined;
}

/** An empty slot's ↺: its sold player back, refused as a buy is, with why. With nobody bought he always can be: the squad is then only as it was. */
export function restore(squad: SquadPlayer[], plan: Plan, slot: SquadSlot, rules: TransferRules): Step {
  const why = transfersMade(squad, plan) > 0 ? refusal(squad, plan, slot, outOf(squad, slot), rules) : undefined;
  return why ? { plan, toast: why, refused: true } : backIn(squad, plan, slot);
}

/** No empty slot he fits: sell a player, or the coach, first (spec/12, Before anyone is sold). */
const noRoom = (role: PersonRole) => (role === "coach" ? WORDS.sellCoach : WORDS.sellPlayer);

/**
 * One of the nine bought back: he returns to his own slot at his old price, no buy at all (spec/03,
 * Undoing a transfer). Whoever was bought into it moves to the open slot first.
 */
function buyBack(squad: SquadPlayer[], plan: Plan, own: SquadSlot, open: SquadSlot): Step {
  const inHis = plan.sold[own];
  return backIn(squad, inHis ? { sold: { ...plan.sold, [open]: inHis }, replacing: own } : plan, own);
}

/**
 * A row's `+`: buys him into the slot being filled, or the first empty one he fits, then moves on to the
 * next empty slot, if any; one of the nine is bought back. Refused, with why, when no slot is open or the
 * move can never be valid.
 */
export function add(squad: SquadPlayer[], plan: Plan, player: ListPlayer, rules: TransferRules): Step {
  const slot = targetFor(plan, player.role);
  if (!slot) return { plan, toast: noRoom(player.role), refused: true };
  const why = refusal(squad, plan, slot, player, rules);
  if (why) return { plan, toast: why, refused: true };
  const own = squad.find((p) => p.id === player.id)?.slot;
  if (own) return buyBack(squad, plan, own, slot);
  const sold = { ...plan.sold, [slot]: player };
  return { plan: { sold, replacing: SQUAD_SLOTS.find((s) => s in sold && !sold[s]) ?? null }, toast: added(player.name) };
}

/** A sold slot: who went out, and who came in (null until he picks). */
interface Move {
  out: SquadPlayer;
  in: ListPlayer | null;
}

/** Each sold slot with who went out and who came in. One bought back is no move: his slot is no longer sold (buyBack). */
export function moves(squad: SquadPlayer[], plan: Plan): Move[] {
  return soldSlots(plan).map((slot) => ({ out: outOf(squad, slot), in: plan.sold[slot] ?? null }));
}

/** A transfer made: a sale with its buy. */
export const isMade = (move: Move): move is Move & { in: ListPlayer } => move.in !== null;

/** How many transfers are made. */
export const transfersMade = (squad: SquadPlayer[], plan: Plan) => moves(squad, plan).filter(isMade).length;

/** Slots sold and not yet filled. */
export const emptySlots = (plan: Plan) => emptyList(plan).length;

/** Free transfers left: an unlimited week uses none. */
export function freeLeft(rules: TransferRules, made: number): number {
  return rules.unlimited ? rules.freeTransfers : Math.max(0, rules.freeTransfers - made);
}

/** The free transfers the transfers made now use. */
export const freeUsed = (rules: TransferRules, made: number) => Math.min(rules.freeTransfers, made);

/** A free-transfer figure as the page shows it: `Unlimited` in an unlimited week, as FPL, else the count. */
export const freeShown = (rules: TransferRules, count: number) => (rules.unlimited ? WORDS.unlimited : count);

/** The points the transfers made now cost: each past the free ones, none in an unlimited week. */
export function pendingHit(rules: TransferRules, made: number): number {
  return rules.unlimited ? 0 : Math.max(0, made - rules.freeTransfers) * rules.hitPoints;
}

/** The bank now: every sale in, every buy out. Below zero while over the budget. */
export function bankNow(squad: SquadPlayer[], plan: Plan, bank: number): number {
  return moves(squad, plan).reduce((sum, m) => sum + m.out.priceWon - (m.in?.priceWon ?? 0), bank);
}

/** The points the `i`th transfer made now costs: none in an unlimited week or while free ones are left, then the hit. */
export const hitOf = (rules: TransferRules, i: number) => (rules.unlimited || i < rules.freeTransfers ? 0 : rules.hitPoints);

/** Why Review and confirm is off: players still to buy, nothing to confirm, or over the budget. */
export function reviewBlock(squad: SquadPlayer[], plan: Plan, rules: TransferRules): string | undefined {
  if (emptySlots(plan) > 0) return toBuy(emptySlots(plan));
  if (transfersMade(squad, plan) === 0) return WORDS.noChanges;
  if (bankNow(squad, plan, rules.bank) < 0) return WORDS.overBudget;
  return undefined;
}

/** The list's no-filter value, for role and team alike. */
export const ALL = "all";
export type RoleFilter = PersonRole | typeof ALL;
export type SortKey = "points" | "price" | "owned";

export interface ListFilters {
  role: RoleFilter;
  search: string;
  team: string | typeof ALL;
  sort: SortKey;
}

/** The list with nothing filtered, best points first. */
export const NO_FILTERS: ListFilters = { role: ALL, search: "", team: ALL, sort: "points" };

const SORT_VALUE: Record<SortKey, (p: ListPlayer) => number> = {
  points: (p) => p.points,
  price: (p) => p.priceWon,
  owned: (p) => p.ownedPct,
};

/** The role tab the list opens on: the sold player's role once someone is sold, All roles before (approved/transfers/, What binds 9). */
export const roleFilterFor = (squad: SquadPlayer[], plan: Plan): RoleFilter => (plan.replacing ? outOf(squad, plan.replacing).role : ALL);

/**
 * The list: everyone not standing in the squad who matches the filters, best first by the sort. None is
 * greyed: a buy that can't be made is refused when tried, with why (Craig, 16 Nov 2026).
 */
export function listRows(squad: SquadPlayer[], plan: Plan, players: ListPlayer[], filters: ListFilters): ListPlayer[] {
  const inSquad = new Set(SQUAD_SLOTS.map((s) => inSlot(squad, plan, s)?.id));
  const query = filters.search.trim().toLowerCase();
  const value = SORT_VALUE[filters.sort];
  return players
    .filter((p) => !inSquad.has(p.id))
    .filter((p) => filters.role === ALL || p.role === filters.role)
    .filter((p) => filters.team === ALL || p.team === filters.team)
    .filter((p) => p.name.toLowerCase().includes(query))
    .sort((a, b) => value(b) - value(a));
}

/** One of a team's series this week: who against, and the day. */
export interface Fixture {
  opponent: string;
  day: string;
}

/** `v DK, NS`: both of a team's opponents this week, in the order played (Craig, 26 Nov 2026), or nothing. */
export function weekAgainst(fixtures: Record<string, Fixture[]>, team: string): string {
  const opponents = (fixtures[team] ?? []).map((f) => f.opponent);
  return opponents.length > 0 ? against(opponents) : "";
}

/** The slot a player stands in now, if he is one of the nine. */
export const slotHolding = (squad: SquadPlayer[], plan: Plan, id: string) => SQUAD_SLOTS.find((slot) => inSlot(squad, plan, slot)?.id === id);

/** One confirm this week: when, who went out and came in, and its hit (0 is free). */
export interface Confirm {
  id: string;
  /** When it was made, an ISO instant: what orders the week's confirms. */
  at: string;
  /** `Tue 9:10pm`: `at` in the manager's zone. */
  local: string;
  moves: { out: string; in: string }[];
  hit: number;
}

/** The week's confirms newest first by when each was made, whatever order they came in (approved/transfers/, What binds 5). */
export const newestFirst = (confirms: Confirm[]) => [...confirms].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

/** The week after a confirm: the nine as arranged, the bank and free transfers left, and the line Confirmed lists. */
interface AfterConfirm {
  squad: SquadPlayer[];
  rules: TransferRules;
  moves: Confirm["moves"];
  hit: number;
}

/**
 * A confirm applied, as the page hands it over: each transfer by id and the nine by slot. A player kept
 * keeps his C; a sold Captain's C goes to whoever starts in his slot once the squad is arranged
 * (spec/04, Selling the Captain); one bought comes at his list price. Free transfers and the bank are
 * what is left.
 */
export function confirmTransfers(
  squad: SquadPlayer[],
  players: ListPlayer[],
  rules: TransferRules,
  transfers: { out: string; in: string }[],
  lineup: Record<SquadSlot, string>,
): AfterConfirm {
  /** The squad's own over the list's copy, which has no C. */
  const byId = new Map<string, ListPlayer>([...players, ...squad].map((p) => [p.id, p]));
  const find = (id: string) => {
    const p = byId.get(id);
    if (!p) throw new Error(`Transfers: no player ${id}`);
    return p;
  };
  const pairs = transfers.map((t) => ({ out: find(t.out), in: find(t.in) }));
  const soldIds = new Set(transfers.map((t) => t.out));
  const passed = new Map(squad.filter((p) => p.mark && soldIds.has(p.id)).map((p) => [p.slot, p.mark]));
  return {
    squad: SQUAD_SLOTS.map((slot) => {
      const p: SquadPlayer = { ...find(lineup[slot]), slot };
      return p.mark || !passed.has(slot) ? p : { ...p, mark: passed.get(slot) };
    }),
    rules: { ...rules, freeTransfers: freeLeft(rules, pairs.length), bank: pairs.reduce((sum, m) => sum + m.out.priceWon - m.in.priceWon, rules.bank) },
    moves: pairs.map((m) => ({ out: m.out.name, in: m.in.name })),
    hit: pendingHit(rules, pairs.length),
  };
}
