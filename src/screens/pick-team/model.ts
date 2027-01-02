// Pick Team's rules, kept apart from the page so they are tested without a browser (spec/12,
// Pick Team; the picture's README, Controls). Swaps, the Captain and buffs change
// only the draft; Save makes the draft the saved team, Reset drops it.

import { SAVED_NEWS } from "../../parts";
import { isBench, LINEUP_ORDER, markNews, SQUAD_SLOTS, type PersonRole, type SquadSlot } from "../../rift";
import type { BuffEffect } from "../../../convex/squads/buffs";
import { secondCaptainNews } from "./words";

/** The buffs, each played and cancelled on this page (spec/06). */
export type PickBuff = BuffEffect;

/** A manager's team as the page edits it: who stands in each slot, the marks, the buff. */
export interface PickTeam {
  /** Each slot's player id. */
  slots: Record<SquadSlot, string>;
  captain: string;
  /** The second Captain, only while Double Captain is on (spec/04, The armband). */
  secondCaptain?: string;
  buff?: PickBuff;
}

/** The buff that brings a second Captain (spec/06). */
export const DOUBLE_CAPTAIN: PickBuff = "doubleCaptain";

/** The page's two views (spec/12; Craig, 24 Dec 2026): the Rift, each lane holding one starter, and the row of slots. */
export type PickView = "rift" | "slots";

export interface PickState {
  saved: PickTeam;
  draft: PickTeam;
  view: PickView;
  /** The tapped player: his card is open and those he can swap with light up (FPL's one-tap swap). */
  selected?: string;
  /** Where Double Captain put the second C when it was played in this draft, so moving it on
   *  counts one change and the landing none (spec/04). */
  landed?: string;
  /** The last thing done was a save, so the panel says Saved until the draft next changes. */
  justSaved?: boolean;
  /** A save is with the server: the draft can't change until it answers. */
  saving?: boolean;
  /** The buff whose Play was pressed: its sheet asks before it plays, and nothing changes until it does (Craig, 30 Nov 2026). */
  asking?: PickBuff;
}

export type PickAction =
  | { type: "select"; id: string }
  | { type: "close" }
  | { type: "view"; view: PickView }
  | { type: "makeCaptain"; id: string }
  | { type: "makeSecondCaptain"; id: string }
  | { type: "askBuff"; buff: PickBuff }
  | { type: "keepBuffs" }
  | { type: "playBuff"; buff: PickBuff }
  | { type: "cancelBuff" }
  | { type: "reset" }
  | { type: "save" }
  /** The save has gone to the server; `save` follows if it goes through, `refused` if not. */
  | { type: "sending" }
  | { type: "refused" }
  /** The server's team has changed: this save landing, or one from another page. */
  | { type: "server"; team: PickTeam };

/** The slot a player stands in. */
export function slotOf(team: PickTeam, id: string): SquadSlot | undefined {
  return SQUAD_SLOTS.find((slot) => team.slots[slot] === id);
}

/** Whether a player can stand in a slot: a role slot takes its own role, the Flex and the bench any role, the coach's slot only the coach (spec/01). */
function fits(slot: SquadSlot, role: PersonRole): boolean {
  if (slot === "coach" || role === "coach") return false;
  return slot === "flex" || isBench(slot) || slot === role;
}

/**
 * The ids of the players a tapped player can swap with: two of the squad trade places when each fits
 * the other's slot. A role starter swaps with a bench player or a Flex of his role; the Flex with
 * anyone whose slot his role fits; the two bench players with each other, as FPL sets its bench
 * order (Craig, 16 Nov 2026); the coach with nobody.
 */
export function swapIds(team: PickTeam, id: string, roleOf: (id: string) => PersonRole): Set<string> {
  const from = slotOf(team, id);
  if (!from) return new Set();
  const partners = SQUAD_SLOTS.filter((to) => {
    if (to === from) return false;
    return fits(to, roleOf(id)) && fits(from, roleOf(team.slots[to]));
  });
  return new Set(partners.map((to) => team.slots[to]));
}

/** Who can be Captain: a starter who isn't the coach (spec/01, spec/04). */
const isMarkable = (team: PickTeam, id: string) => {
  const slot = slotOf(team, id);
  return slot !== undefined && !isBench(slot) && slot !== "coach";
};

/** The team with `id` made Captain, or the same team when he can't be or already is. The second Captain made Captain hands his second C to the old one. */
export function madeCaptain(team: PickTeam, id: string): PickTeam {
  if (!isMarkable(team, id) || team.captain === id) return team;
  return team.secondCaptain === id ? { ...team, captain: id, secondCaptain: team.captain } : { ...team, captain: id };
}

/** The starters who can take the second C, in the broadcast's order: those who can be Captain, bar the Captain. */
const secondCandidates = (team: PickTeam) => LINEUP_ORDER.map((slot) => team.slots[slot]).filter((id) => isMarkable(team, id) && id !== team.captain);

/**
 * Where Double Captain puts the second C when it is played: the priciest starter who isn't Captain
 * (spec/04). Two at the same price: the first in the broadcast's order, top to Flex.
 */
export function landingOf(team: PickTeam, priceOf: (id: string) => number): string | undefined {
  return secondCandidates(team).reduce<string | undefined>((best, id) => (best === undefined || priceOf(id) > priceOf(best) ? id : best), undefined);
}

/** The slots that traded players through `start`: each one's saved player stands in the next in the draft, round to `start`; alone while nobody left it. */
function tradedThrough(saved: PickTeam, draft: PickTeam, start: SquadSlot): SquadSlot[] {
  const slots = [start];
  let at = slotOf(draft, saved.slots[start]);
  while (at && at !== start) {
    slots.push(at);
    at = slotOf(draft, saved.slots[at]);
  }
  return slots;
}

/**
 * Whether the fewest swaps that make the draft's trade can hand `from`'s C to `to`, each benched wearer giving it to whoever
 * comes on (spec/04), in any order of those swaps: straight to the bench, or by way of the Flex. A role slot takes only the
 * two players who stand in it, saved or in the draft, the ones known to play it.
 */
function handedOn(saved: PickTeam, draft: PickTeam, from: string, to: string): boolean {
  const slot = slotOf(saved, from);
  if (slot === undefined) return false;
  const trade = tradedThrough(saved, draft, slot);
  const takes = (at: SquadSlot, id: string) => at === "flex" || isBench(at) || saved.slots[at] === id || draft.slots[at] === id;
  const seen = new Set<string>();
  const reaches = (team: PickTeam): boolean => {
    const key = [team.captain, ...trade.map((at) => team.slots[at])].join();
    if (seen.has(key)) return false;
    seen.add(key);
    const unsettled = trade.filter((at) => team.slots[at] !== draft.slots[at]);
    if (unsettled.length === 0) return team.captain === to;
    // Two still in one trade swap: each such swap is one of the fewest.
    return unsettled.some((at) =>
      tradedThrough(team, draft, at).some((other) => {
        const [a, b] = [team.slots[at], team.slots[other]];
        return other !== at && takes(at, b) && takes(other, a) && reaches(swap(team, a, b));
      }),
    );
  };
  return reaches({ slots: saved.slots, captain: from });
}

/** Whether a C went from one player to another by its own key: one the swaps hand on is no change of its own (spec/04). */
const markMoved = (saved: PickTeam, draft: PickTeam, from?: string, to?: string): boolean =>
  from !== undefined && to !== undefined && from !== to && !handedOn(saved, draft, from, to);

/**
 * How many things the draft changes from the saved team: each swap (the fewest that turn the saved
 * places into the draft's, bench order included), the C moved by its key, the buff, and the second C
 * moved on from where it was saved or where Double Captain `landed` it (spec/04: playing it counts
 * one, the C it lands included).
 */
export function changeCount(saved: PickTeam, draft: PickTeam, landed?: string): number {
  const seen = new Set<SquadSlot>();
  let swaps = 0;
  for (const start of SQUAD_SLOTS) {
    if (seen.has(start)) continue;
    const traded = tradedThrough(saved, draft, start);
    for (const slot of traded) seen.add(slot);
    swaps += traded.length - 1;
  }
  const moved = Number(markMoved(saved, draft, saved.captain, draft.captain));
  const secondMoved = Number(markMoved(saved, draft, saved.secondCaptain ?? landed, draft.secondCaptain));
  return swaps + moved + secondMoved + Number(saved.buff !== draft.buff);
}

/** Save team does something only while a change waits, so a second press or a double-click is harmless. */
export const canSave = (state: PickState) => changeCount(state.saved, state.draft, state.landed) > 0;

/** Whether two teams are the same: every place, both Captains and the buff. */
export const sameTeam = (a: PickTeam, b: PickTeam) =>
  SQUAD_SLOTS.every((slot) => a.slots[slot] === b.slots[slot]) && a.captain === b.captain && a.secondCaptain === b.secondCaptain && a.buff === b.buff;

/** Every action but those a save brings: each changes the draft, the tapped player or the view. */
type EditAction = Exclude<PickAction, { type: "save" | "sending" | "refused" | "server" }>;

/** The state once the server's team changes: its own save landing keeps the page as it is; any other is shown straight away,
 *  the latest save winning over what this page hadn't saved (spec/12; Craig, 8 Dec 2026). */
function fromServer(state: PickState, team: PickTeam): PickState {
  if (sameTeam(team, state.saved)) return state;
  if (state.saving && sameTeam(team, state.draft)) return { ...state, saved: team, landed: undefined };
  return { ...state, saved: team, draft: team, selected: undefined, landed: undefined, justSaved: undefined, asking: undefined };
}

const withDraft =(state: PickState, draft: PickTeam): PickState => ({
  ...state,
  draft,
});

/** The draft after two players trade places. Both Captains stay on the field: whoever comes on takes the C of whoever goes off (spec/04). */
function swap(draft: PickTeam, a: string, b: string): PickTeam {
  const aSlot = slotOf(draft, a) as SquadSlot;
  const bSlot = slotOf(draft, b) as SquadSlot;
  const slots = { ...draft.slots, [aSlot]: b, [bSlot]: a };
  const stays = (mark: string) => (mark === a && isBench(bSlot) ? b : mark === b && isBench(aSlot) ? a : mark);
  const { secondCaptain } = draft;
  return { ...draft, slots, captain: stays(draft.captain), ...(secondCaptain !== undefined && { secondCaptain: stays(secondCaptain) }) };
}

/** The draft with no second Captain. */
function withoutSecond(draft: PickTeam): PickTeam {
  const rest = { ...draft };
  delete rest.secondCaptain;
  return rest;
}

/**
 * What the live region says after an action: `Saved` for a save, the new Captain when the key
 * moved the C (`Faker is your Captain`), the second Captain when Double Captain or its key put the
 * second C on someone new (`Ruler is your 2nd Captain`); nothing else.
 */
export function pickNews(action: PickAction, before: PickState, after: PickState, nameOf: (id: string) => string): string | undefined {
  if (action.type === "save") return canSave(before) ? SAVED_NEWS : undefined;
  if (action.type === "makeCaptain" && after.draft.captain !== before.draft.captain) return markNews(nameOf(after.draft.captain), "C");
  const second = after.draft.secondCaptain;
  const secondKeys = action.type === "makeSecondCaptain" || action.type === "playBuff";
  if (secondKeys && second !== undefined && second !== before.draft.secondCaptain) return secondCaptainNews(nameOf(second));
  return undefined;
}

/** The page's state after one action; the roles say who can swap with whom, the prices where Double Captain's second C lands. */
export function pickReducer(roleOf: (id: string) => PersonRole, priceOf: (id: string) => number) {
  const edit = editReducer(roleOf, priceOf);
  return (state: PickState, action: PickAction): PickState => {
    switch (action.type) {
      case "save":
        if (!state.saving && !canSave(state)) return state;
        return { ...state, saved: state.draft, selected: undefined, landed: undefined, justSaved: true, saving: undefined };
      case "sending":
        return { ...state, saving: true };
      case "refused":
        return { ...state, saving: undefined };
      case "server":
        return fromServer(state, action.team);
    }
    if (state.saving && action.type !== "view") return state;
    const after = edit(state, action);
    // Saved stays said until the draft changes; tapping a player or switching view keeps it.
    return after.draft === state.draft ? after : { ...after, justSaved: undefined };
  };
}

function editReducer(roleOf: (id: string) => PersonRole, priceOf: (id: string) => number) {
  return (state: PickState, action: EditAction): PickState => {
    const { draft, selected } = state;
    switch (action.type) {
      case "select":
        // As FPL: tap a player, then one of those lit up to swap them; tap him again, or another, to change your mind.
        if (selected === action.id) return { ...state, selected: undefined };
        if (selected && swapIds(draft, selected, roleOf).has(action.id))
          return {
            ...state,
            draft: swap(draft, selected, action.id),
            selected: undefined,
          };
        return { ...state, selected: action.id };
      case "close":
        return { ...state, selected: undefined };
      case "view":
        return { ...state, view: action.view };
      // Either key lets go of him, so the next tap opens a player and swaps nobody (Craig, 2 Jan 2027).
      case "makeCaptain": {
        const next = madeCaptain(draft, action.id);
        return next === draft ? state : withDraft({ ...state, selected: undefined }, next);
      }
      case "makeSecondCaptain":
        if (draft.buff !== DOUBLE_CAPTAIN || !secondCandidates(draft).includes(action.id)) return state;
        return withDraft({ ...state, selected: undefined }, { ...draft, secondCaptain: action.id });
      case "askBuff":
        return draft.buff ? state : { ...state, asking: action.buff };
      case "keepBuffs":
        return { ...state, asking: undefined };
      case "playBuff": {
        if (draft.buff) return state;
        const asked = { ...state, asking: undefined };
        if (action.buff !== DOUBLE_CAPTAIN) return withDraft(asked, { ...draft, buff: action.buff });
        const landed = landingOf(draft, priceOf);
        return { ...asked, draft: { ...draft, buff: action.buff, ...(landed !== undefined && { secondCaptain: landed }) }, landed };
      }
      case "cancelBuff":
        // The second C goes; the first Captain keeps his (spec/04).
        return { ...state, draft: { ...withoutSecond(draft), buff: undefined }, landed: undefined };
      case "reset":
        return { ...state, draft: state.saved, selected: undefined, landed: undefined };
    }
  };
}
