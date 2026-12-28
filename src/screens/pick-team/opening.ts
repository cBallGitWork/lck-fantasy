import { CAPTAIN_SEARCH, SWAP_SEARCH } from "../../paths";
import { madeCaptain, slotOf, type PickState, type PickTeam, type PickView } from "./model";

/** What the address asks Pick Team to open with, as the player card's keys send it: `?swap=faker`, `?captain=faker`. */
export interface Asked {
  swapping?: string;
  captain?: string;
}

const named = (value: unknown) => (typeof value === "string" ? value : undefined);

/** The address's asks, from its search. */
export const askedOf = (search: Record<string, unknown>): Asked => ({ swapping: named(search[SWAP_SEARCH]), captain: named(search[CAPTAIN_SEARCH]) });

/** The page as it opens on a saved team: `swapping` tapped, and `captain` made Captain in the draft, unsaved (spec/12; Craig,
 *  28 Dec 2026, on #766). Anyone not in the squad, or a Captain asked off the bench, is ignored. */
export const openedOn = (team: PickTeam, view: PickView, asked: Asked): PickState => ({
  saved: team,
  draft: asked.captain === undefined ? team : madeCaptain(team, asked.captain),
  view,
  ...(asked.swapping && slotOf(team, asked.swapping) && { selected: asked.swapping }),
});
