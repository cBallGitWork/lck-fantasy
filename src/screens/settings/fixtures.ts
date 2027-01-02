// The Settings picture's made-up data (docs/design/approved/settings/): Baron Steal FC on Week 4's
// Tuesday, before the deadline. Not roster data.
// Both emails are off, as spec/12 sets them by default.

import { SAMPLE_MANAGER, WEEK4_DEADLINE } from "../../fixtures/week3";
import { SEASON_DATA } from "../../../shared/region";
import { regionTeams } from "../../parts";
import { BROWSER, type Account, type DeleteRow, type SettingsValues } from "./settings";
import { followCounts, leagueList, passesTo, ranksIn, weeksPoints, WORDS } from "./words";

/** What Baron Steal FC has saved. */
export const SAVED: SettingsValues = {
  teamName: SAMPLE_MANAGER.team,
  banner: "",
  favouriteTeam: regionTeams[0]!,
  country: SAMPLE_MANAGER.country,
  timeZone: BROWSER,
  deadlineReminder: false,
  weeklyRecap: false,
};

/** The pictures' moment, opened by `?state=` in dev: the team's name typed, not yet saved. */
export const DRAFT: SettingsValues = { ...SAVED, teamName: "Baron Steal Club" };

export const ACCOUNT: Account = { email: "barons.steal.fc@gmail.com", provider: "Google" };

/** How long before a deadline the reminder email goes: a value Craig may tune, per competition. */
export const REMINDER_HOURS = 24;

/** Week 4's deadline as an instant: Wed 20 Jan 2027, 16:45 KST. */
export const DEADLINE_AT = WEEK4_DEADLINE.at;

/** The zone the picture's browser reports. */
export const BROWSER_ZONE = "Europe/London";

/** The countries a manager may pick, until the backend gives the full list. */
export { COUNTRIES } from "../../../shared/countries";

/** The first deadline has passed, so favourite team and country are locked. */
export const LOCKED = { locked: true, at: WEEK4_DEADLINE.at };

/** Before it, for the `?state=` picture of a new team. */
export const OPEN = { ...LOCKED, locked: false };

/** Baron Steal FC's points so far. */
export const POINTS = 187;

/** The season's cap on the team name, as sign-up reads it: data/lck's season settings. */
export const NAME_MAX = SEASON_DATA.settings.teamNameMaxLength;

/** Baron Steal FC's team in the other region, for the `?state=` pictures of a manager in both (spec/16's example name). */
export const OTHER_TEAM = "Baron Steal EU";

/** What the Delete sheet lists for Baron Steal FC. */
export const DELETE_ROWS: DeleteRow[] = [
  { what: WORDS.teamAndSquad },
  { what: WORDS.pointsAndHistory, detail: weeksPoints(1, 3, POINTS) },
  { what: ranksIn(5), detail: leagueList(["Overall", "United Kingdom", SAVED.favouriteTeam], 2) },
  { what: WORDS.follows, detail: followCounts(12, 9), account: true },
  { what: "Pub League", detail: passesTo("Haru's Tower Divers") },
];
