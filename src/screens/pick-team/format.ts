import type { Dispatch } from "react";
import { opponent, seriesOf } from "../../fixtures/series";
import { against } from "../../parts";
import type { Series } from "../../fixtures/week3";
import type { PickTeamData } from "./fixtures";
import type { PickAction, PickState } from "./model";

/** What each of the page's pieces is drawn from. */
export interface ViewProps {
  data: PickTeamData;
  state: PickState;
  dispatch: Dispatch<PickAction>;
}

/** The week's opponents on one line, as FPL's fixtures: `v KT, GEN`. */
export const fixtureLine = (series: readonly Series[], team: string) => against(seriesOf(series, team).map((s) => opponent(s, team)));

/** C or nothing, from the draft: both Captains wear C under Double Captain (spec/04). */
export const markOf = (state: PickState, id: string) => (state.draft.captain === id || state.draft.secondCaptain === id ? "C" : undefined);
