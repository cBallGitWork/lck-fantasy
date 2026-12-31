// The server's facts as the pop-up shows them (convex/gameweeks/homeFacts.ts, `raisedStageFacts`).
import type { RaisedStageFacts } from "../../../convex/gameweeks/homeFacts";
import { MS_PER_WEEK } from "../../../shared/time";
import { momentIn } from "../../parts";
import type { PopupData } from "./types";

/** Whose shirts show the most from one team: the team the manager supports while it is in, else the top seed's. */
export const shirtOf = (teams: readonly string[] | null, favourite: string | null): string | null =>
  teams === null || (favourite !== null && teams.includes(favourite)) ? favourite : (teams[0] ?? null);

/** The pop-up's data, its deadline in `zone`; one a week or more past `now` with its date, as its day alone would be the wrong week's. */
export const popupOf = ({ stage, teams, favourite, budget, teamCap, freeTransfers, remake, deadline }: RaisedStageFacts, zone: string, now: number): PopupData => ({
  stage,
  teams,
  shirt: shirtOf(teams, favourite),
  budget,
  teamCap,
  freeTransfers,
  remake,
  deadline: momentIn(deadline, zone, deadline - now >= MS_PER_WEEK ? { date: true, dayName: false } : {}),
});
