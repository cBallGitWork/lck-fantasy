import type { Dispatch } from "react";
import { CAPTAIN_MULTIPLIER, DOUBLE_CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { against, NONE, type SlotSeries, type SlotState } from "../../parts";
import type { PickPlayer, PickSeries, PickTeamData } from "./fixtures";
import { DOUBLE_CAPTAIN, swapIds, type PickAction, type PickState } from "./model";

/** What each of the page's pieces is drawn from. */
export interface ViewProps {
  data: PickTeamData;
  state: PickState;
  dispatch: Dispatch<PickAction>;
}

/** A team's series in the week, each its day and the other side: `Wed` `DK`; none where the page has none. */
export const seriesLines = (series: readonly PickSeries[], team: string): SlotSeries[] =>
  series.filter((s) => s.home === team || s.away === team).map((s) => ({ day: s.day, opponent: s.home === team ? s.away : s.home }));

/** Whether he wears a C in the draft: both Captains do under Double Captain (spec/04). */
export const isCaptain = (state: PickState, id: string) => state.draft.captain === id || state.draft.secondCaptain === id;

/** The week's opponents on one line, as a Rift tile's band says them: `v KT, GEN`; `—` with none. */
export function fixtureLine(series: readonly PickSeries[], team: string): string {
  const opponents = seriesLines(series, team).map((s) => s.opponent);
  return opponents.length > 0 ? against(opponents) : NONE;
}

/** What a C does to his points this week: Double Captain's while it is on (spec/04). */
export const captainMultiplier = (state: PickState) => (state.draft.buff === DOUBLE_CAPTAIN ? DOUBLE_CAPTAIN_MULTIPLIER : CAPTAIN_MULTIPLIER);

/**
 * Where each slot stands after a tap (approved/pick-team/, What binds 5): the tapped one, those he can swap with,
 * and the rest lowered a step. Nothing changes with nobody tapped.
 */
export function slotState({ data, state }: ViewProps): (id: string) => SlotState | undefined {
  const { selected } = state;
  if (!selected) return () => undefined;
  const swaps = swapIds(state.draft, selected, (id) => (data.players[id] as PickPlayer).role);
  // One who can swap with nobody, as the coach, rules nobody out: he alone is framed and nothing is lowered.
  return (id) => (id === selected ? "tapped" : swaps.has(id) ? "swap" : swaps.size > 0 ? "lowered" : undefined);
}
