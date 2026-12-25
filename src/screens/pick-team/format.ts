import type { Dispatch } from "react";
import { against, NONE, type SlotSeries } from "../../parts";
import type { PickSeries, PickTeamData } from "./fixtures";
import type { PickAction, PickState } from "./model";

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
