import type { Dispatch } from "react";
import { seriesOf, opponent } from "../../fixtures/series";
import type { SlotSeries } from "../../parts";
import type { Series } from "../../fixtures/week3";
import type { PickTeamData } from "./fixtures";
import type { PickAction, PickState } from "./model";

/** What each of the page's pieces is drawn from. */
export interface ViewProps {
  data: PickTeamData;
  state: PickState;
  dispatch: Dispatch<PickAction>;
}

/** A team's series in the week, each its day and the other side: `Wed` `DK`; none where the page has none. */
export const seriesLines = (series: readonly Series[], team: string): SlotSeries[] => seriesOf(series, team).map((s) => ({ day: s.day, opponent: opponent(s, team) }));

/** Whether he wears a C in the draft: both Captains do under Double Captain (spec/04). */
export const isCaptain = (state: PickState, id: string) => state.draft.captain === id || state.draft.secondCaptain === id;
