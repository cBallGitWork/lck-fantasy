import type { Dispatch } from "react";
import type { PickTeamData } from "./fixtures";
import type { PickAction, PickState } from "./rules";

/** What each of the page's pieces is drawn from. */
export interface ViewProps {
  data: PickTeamData;
  state: PickState;
  dispatch: Dispatch<PickAction>;
}
