// The made-up break between Split 1 and Split 2 (docs/design/approved/between-splits/), as Home, Pick Team and Transfers show it.
import type { BreakPageData, NextSplit } from "../rift";
import { leagueGo } from "../paths";
import { SIGNED_IN } from "./competition";
import { MY_OVERALL } from "./myLeagues";

/** The split that ended. */
export const SPLIT_OVER = "Split 1";
export const NEXT_SPLIT: NextSplit = { split: "Split 2", opens: "7 Jul 8:45am", countdown: "9d 4h", firstDeadline: "21 Jul 8:45am" };

/** The season's points once it ended. */
export const SEASON_POINTS = 1187;

export const BREAK: BreakPageData = { account: SIGNED_IN, over: SPLIT_OVER, next: NEXT_SPLIT, overall: MY_OVERALL, overallGo: leagueGo("overall"), points: SEASON_POINTS };

/** Before the next split's dates are out. */
export const BREAK_NO_DATES: BreakPageData = { ...BREAK, next: null };
