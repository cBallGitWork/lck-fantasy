// The transfers a manager is making before he confirms: who he sold and who he bought, step by step.
// What they cost is in costs.ts, the list to buy from in list.ts, and the confirm in confirm.ts. All pure,
// so the page's every control is tested without a browser. The rules themselves are built in
// convex/squads/; this is only what the page shows while the manager is still choosing.

import type { PlayerNews } from "../../parts";
import { teamFull } from "../../parts";
import { roleShort, roleShortfall, SQUAD_SLOTS, type Mark, type PersonRole, type RoleKey, type SquadSlot } from "../../rift";
import { added, removed, restored, WORDS } from "./words";

/** A player's figures: his season total and owned. */
interface PlayerFigures {
  /** Season points; none before his first game. */
  points: number | null;
  /** None before the first deadline. */
  ownedPct: number | null;
}

/** One of a team's series this week: who against, and the day. */
export interface Fixture {
  opponent: string;
  day: string;
}

/** A player or coach as Transfers shows him: price in won, and his figures, none where the season has none on him. */
export interface ListPlayer {
  id: string;
  name: string;
  team: string;
  role: PersonRole;
  priceWon: number;
  stats: PlayerFigures | null;
  /** An admin's flag on him, `Not starting` `Wed`, while it stands (spec/12, News). */
  news?: PlayerNews;
  /** An LEC player's country, for his flag (spec/16, Flags). */
  nationality?: string;
}

/** One of the nine: his slot, his sell price, what he cost and costs now, his C. */
export interface SquadPlayer extends ListPlayer {
  slot: SquadSlot;
  /** What he was bought at and his price now, which his sell price comes from (spec/02, Selling); none on a wiped team. */
  bought?: { paidWon: number; nowWon: number };
  mark?: Mark;
}

/** What the manager has done: each slot he sold, with who he bought (null until he picks). */
export interface Plan {
  /** In buying order, first bought first, as the server arranges by it (spec/03, Craig 23 Dec 2026): each buy
   *  is written last (`boughtInto`), and no slot name is an integer key, so the object keeps that order. */
  sold:Partial<Record<SquadSlot, ListPlayer | null>>;
  /** The slot the list is filling. */
  replacing: SquadSlot | null;
}

export const EMPTY_PLAN: Plan = { sold: {}, replacing: null };

/** The rules for this week, as data from the backend (spec/03, spec/01). */
export interface TransferRules {
  /** Free transfers left before any made now. */
  freeTransfers: number;
  /** Unlimited transfers with no hits: a split's first window, or a late joiner's first week (spec/03, spec/09).
   *  The free transfers are kept as they were, for the week after. */
  unlimited: boolean;
  /** Points each transfer past the free ones costs. */
  hitPoints: number;
  /** Players and coach from one LCK team, at most. */
  teamCap: number;
  /** The fewest of each role the nine hold, wherever they sit (spec/01, The squad). */
  minPerRole: Record<RoleKey, number>;
  /** The bank before any transfer made now, in won; null with the budget off. */
  bank: number | null;
}

/** A step's outcome: the plan after it, and the toast that says what happened or why not. */
export interface Step {
  plan: Plan;
  toast: string;
  /** A buy or a `Put back` refused: `toast` says why, and the page says it where it was pressed. */
  refused?: true;
}

const soldSlots = (plan: Plan) => Object.keys(plan.sold) as SquadSlot[];
const isEmpty = (plan: Pick<Plan, "sold">, slot: SquadSlot) => slot in plan.sold && !plan.sold[slot];
const emptyList = (plan: Pick<Plan, "sold">) => SQUAD_SLOTS.filter((slot) => isEmpty(plan, slot));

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

/** The sold slots with a buy into one, written last so the buys stay in the order they were made. */
function boughtInto(sold: Plan["sold"], slot: SquadSlot, player: ListPlayer): Plan["sold"] {
  const rest = { ...sold };
  delete rest[slot];
  return { ...rest, [slot]: player };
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
 * Why a buy or a ↺ into a slot can never be valid, or nothing: his team at the cap, or a role left under its
 * minimum by more than the other empty slots can still fill (spec/01, The squad). Over the
 * budget is allowed while choosing; it only stops the confirm, as FPL.
 */
function refusal(squad: SquadPlayer[], plan: Plan, slot: SquadSlot, player: ListPlayer, rules: TransferRules): string | undefined {
  const others = SQUAD_SLOTS.filter((s) => s !== slot).map((s) => inSlot(squad, plan, s));
  if (others.filter((p) => p?.team === player.team).length >= rules.teamCap) return teamFull(rules.teamCap, player.team);
  if (player.role === "coach") return undefined;
  const short = roleShortfall([...others.map((p) => p?.role), player.role], rules.minPerRole);
  const stillOpen = emptyList(plan).filter((s) => s !== slot && s !== "coach").length;
  return short.first && short.total > stillOpen ? roleShort(short.first, rules.minPerRole[short.first]) : undefined;
}

/**
 * The role an empty slot has to be filled with, or none where any player will do: the coach's a coach; any other the role
 * the rest of the nine leave under its minimum, past what the other empty slots can still fill (spec/03, Roles in a
 * transfer). Zeus sold with Siwoo in the Flex needs no Top. Where more than one role is short, his own comes first.
 */
export function roleNeeded(squad: SquadPlayer[], plan: Plan, slot: SquadSlot, minPerRole: TransferRules["minPerRole"]): PersonRole | undefined {
  if (slot === "coach") return "coach";
  const held = SQUAD_SLOTS.filter((s) => s !== slot).map((s) => inSlot(squad, plan, s)?.role);
  const short = roleShortfall(held, minPerRole);
  if (short.total <= emptyList(plan).filter((s) => s !== slot && s !== "coach").length) return undefined;
  const own = outOf(squad, slot).role;
  return own !== "coach" && held.filter((role) => role === own).length < minPerRole[own] ? own : short.first;
}

/** An empty slot's ↺: its sold player back, refused as a buy is, with why. With nobody bought he always can be: the squad is then only as it was. */
export function restore(squad: SquadPlayer[], plan: Plan, slot: SquadSlot, rules: TransferRules): Step {
  const why = transfersMade(squad, plan) > 0 ? refusal(squad, plan, slot, outOf(squad, slot), rules) : undefined;
  return why ? { plan, toast: why, refused: true } : backIn(squad, plan, slot);
}

/** A whole swap undone in one step: who came in goes out and who left is back. The slot being filled stays the one being filled. */
export function undoSwap(squad: SquadPlayer[], plan: Plan, slot: SquadSlot, rules: TransferRules): Step {
  const step = restore(squad, { ...plan, sold: { ...plan.sold, [slot]: null } }, slot, rules);
  return step.refused ? { ...step, plan } : step;
}

/** No empty slot he fits: sell a player, or the coach, first (spec/12, Before anyone is sold). */
const noRoom = (role: PersonRole) => (role === "coach" ? WORDS.sellCoach : WORDS.sellPlayer);

/**
 * One of the nine bought back: he returns to his own slot at his old price, no buy at all (spec/03,
 * Undoing a transfer). Whoever was bought into it moves to the open slot first, keeping his place in the buying order.
 */
function buyBack(squad: SquadPlayer[], plan: Plan, own: SquadSlot, open: SquadSlot): Step {
  const inHis = plan.sold[own];
  if (!inHis) return backIn(squad, plan, own);
  const moved = Object.entries(plan.sold).flatMap(([slot, p]) => (slot === open ? [] : [slot === own ? [open, inHis] : [slot, p]]));
  return backIn(squad, { sold: Object.fromEntries(moved) as Plan["sold"], replacing: own }, own);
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
  const sold = boughtInto(plan.sold, slot, player);
  return { plan: { sold, replacing: emptyList({ sold })[0] ?? null }, toast: added(player.name) };
}

/** A sold slot: who went out, and who came in (null until he picks). */
export interface Move {
  out: SquadPlayer;
  in: ListPlayer | null;
}

/** Each sold slot with who went out and who came in, in buying order, the order the confirm sends. One bought back is no move: his slot is no longer sold (buyBack). */
export function moves(squad: SquadPlayer[], plan: Plan): Move[] {
  return soldSlots(plan).map((slot) => ({ out: outOf(squad, slot), in: plan.sold[slot] ?? null }));
}

/** A transfer made: a sale with its buy. */
export const isMade = (move: Move): move is Move & { in: ListPlayer } => move.in !== null;

/** How many transfers are made. */
export const transfersMade = (squad: SquadPlayer[], plan: Plan) => moves(squad, plan).filter(isMade).length;

/** Slots sold and not yet filled. */
export const emptySlots = (plan: Plan) => emptyList(plan).length;

/** The slot a player stands in now, if he is one of the nine. */
export const slotHolding = (squad: SquadPlayer[], plan: Plan, id: string) => SQUAD_SLOTS.find((slot) => inSlot(squad, plan, slot)?.id === id);
