// Leagues' own marks (approved/leagues/): the mark before each league in the list, and the calendar over a
// table that hasn't started. The crests and flags are fixed artwork, drawn by their parts; the name beside each says it.
import { Crest, Flag, TierCrest } from "../../parts";
import type { LeagueMark as Mark } from "./types";
import "./LeagueMark.css";

/** The mark before a league in the list (What binds 11): Overall's tier crest, a country's flag, a team's crest. A private league has none. */
export function LeagueMark({ mark }: { mark: Mark }) {
  switch (mark.kind) {
    case "tier":
      return <TierCrest tier={mark.tier.tier} className="leagues__mark-crest" />;
    case "flag":
      return <Flag country={mark.country} className="leagues__mark-flag" />;
    case "crest":
      return <Crest team={mark.team} size="leaguesListCrest" />;
    case "group":
      return null;
  }
}

/** Over a table that hasn't started: a calendar, line-drawn, 20 across. */
export const CalendarMark = () => (
  <svg className="leagues__mark" viewBox="0 0 20 20" aria-hidden="true">
    <rect x="2.5" y="4" width="15" height="13" />
    <path d="M2.5 8h15M6.5 2v4M13.5 2v4" />
  </svg>
);
