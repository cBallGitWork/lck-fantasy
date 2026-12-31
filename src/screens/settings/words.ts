// Settings' words, named once. Every word a player reads on this screen lives here.

import { BACK, plural, pointsOf } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import type { SettingsTab, SettingsValues, ThemeChoice } from "./settings";

export const WORDS = {
  title: SCREEN_NAME.settings,
  /** The tabs, for a reader. */
  tabs: "Settings",
  /** The dot after a tab holding an unsaved change, read out. */
  unsaved: "unsaved change",
  reset: "Reset",
  save: "Save",
  teamName: "Team name",
  favouriteTeam: "Favourite team",
  country: "Country",
  /** Under a locked field's label, with the padlock (approved/settings/, What binds 8); the picture's gameweek is a
   *  week, as the Glossary says a screen writes it. */
  locked: "Locked since your first week",
  timeZone: "Time zone",
  theme: "Theme",
  on: "On",
  off: "Off",
  deadlineReminder: "Deadline reminder",
  weeklyRecap: "Weekly recap",
  /** When the weekly recap goes. */
  recapWhen: "Once the week is final",
  /** The Emails tab while Flol sends managers no email. */
  noEmailsYet: "No emails yet. At launch, you can turn on the deadline reminder and weekly recap here.",
  email: "Email",
  signOut: "Sign out",
  /** When Sign out fails: still signed in. */
  signOutFailed: "Couldn't sign out. Try again.",
  public: "Public",
  publicList: "Team name, favourite team, country, points",
  yourData: "Your data",
  /** The feature's name in spec/12. */
  download: "Download my data",
  deleteAccount: "Delete account",
  /** Holds the privacy email's place until Flol's domain. */
  privacyEmail: "privacy email",
  /** The Delete sheet. */
  deleteTitle: "Delete account?",
  backups: "Backups are deleted within 30 days.",
  keepCopy: "first to keep a copy.",
  back: BACK,
  /** The Delete sheet's rows. */
  teamAndSquad: "Team and squad",
  pointsAndHistory: "Points and history",
  follows: "Following and followers",
  /** The one row for someone signed in with no team (Craig, 29 Dec 2026, #1170). */
  signInAndEmail: "Your sign-in and email",
  /** The sheet's sentence for them, with no team to name. */
  accountErased: "Your account is deleted at once. You can't undo this.",
  /** A private league with nobody else in it, deleted with its maker's team (spec/12, Settings). */
  leagueGoes: "Deleted. Nobody else is in it.",
  /** When a delete fails: nothing is deleted. */
  deleteFailed: "Couldn't delete. Try again.",
  /** When Download my data fails: no file is saved. */
  downloadFailed: "Couldn't download. Try again.",
} as const;

export const TAB_NAMES: Record<SettingsTab, string> = {
  Team: "Team",
  Display: "Display",
  Emails: "Emails",
  Account: "Account",
};

export const THEME_NAMES: Record<ThemeChoice, string> = {
  Device: "Device",
  Dark: "Dark",
};

/** Each setting's name in the save bar. */
const FIELD_NAMES: Record<keyof SettingsValues, string> = {
  teamName: "team name",
  /** Kept for the stored field; no page shows or changes it (spec/12: no hangul banner). */
  banner: "banner",
  favouriteTeam: "favourite team",
  country: "country",
  timeZone: "time zone",
  theme: "theme",
  deadlineReminder: "deadline reminder",
  weeklyRecap: "weekly recap",
};

/** The save bar's count: `1 change:`. */
export const changeCount = (changed: (keyof SettingsValues)[]) => `${plural(changed.length, "change")}:`;

/** The save bar's names, after its count: `team name, theme`. */
export const changeNames = (changed: (keyof SettingsValues)[]) => changed.map((key) => FIELD_NAMES[key]).join(", ");

/** The team name's count, read out: `16 of 20 characters`. */
export const countOf = (length: number, max: number) => `${length} of ${max} characters`;

/** The reminder's lead time as the Emails tab shows it: `24 hours before`. */
export const hoursBefore = (hours: number) => `${plural(hours, "hour")} before`;

/** `Browser · Europe/London`: the time zone the browser reports, as the first choice. */
export const browserZoneLabel = (zone: string) => `Browser · ${zone}`;

/** `Sent to barons.steal.fc@gmail.com`: where the emails go. */
export const sentTo = (email: string) => `Sent to ${email}`;

/** `from Google`: how the manager signs in. */
export const fromProvider = (provider: string) => `from ${provider}`;

/** The Delete sheet's sentence, erased at once (docs/decisions.md): `Baron Steal FC is deleted at once. You can't undo this.`,
 *  or with both regions' teams, `Baron Steal FC and Baron Steal EU are deleted at once. You can't undo this.` */
export const erased = (teams: readonly string[]) =>
  `${teams.join(" and ")} ${teams.length > 1 ? "are" : "is"} deleted at once. You can't undo this.`;

/** `Baron Steal EU and your account stay.`: what deleting one region's team keeps (spec/12, Settings). */
export const stays = (otherTeam: string) => `${otherTeam} and your account stay.`;

/** Why the server refused a Save, by its rule, over the save bar; what is unsaved stays. */
export const SAVE_REFUSED = {
  signedOut: "Not saved. Log in again, then save.",
  noTeam: "Not saved. Pick a team first.",
  noName: "Not saved. Your team needs a name.",
  unknownZone: "Not saved. Pick another time zone.",
  favouriteTeamFixed: "Not saved. Your favourite team is locked.",
  countryFixed: "Not saved. Your country is locked.",
} as const;

/** `Not saved. Names are 20 characters at most.`: the season's cap (spec/12). */
export const nameTooLong = (max: number) => `Not saved. Names are ${max} characters at most.`;

/** `Not saved. Too many saves. Try again Thu 9:00am.`: the account's limit on saves (#617). */
export const savesTill = (when: string) => `Not saved. Too many saves. Try again ${when}.`;

/** A Save the server couldn't be asked for, or failed at. */
export const SAVE_FAILED = "Couldn't save. Try again.";

/** `Delete LCK team`: the key deleting this region's team alone, for a manager with a team in another region too (spec/12). */
export const deleteTeam = (region: string) => `Delete ${region} team`;

/** `Delete LCK team?`: its sheet's title. */
export const deleteTeamTitle = (region: string) => `${deleteTeam(region)}?`;

/** `Weeks 1–3 · 187 pts`, or `Week 1 · 40 pts`: the weeks played and the points they scored. */
export const weeksPoints = (from: number, to: number, points: number) => `${from === to ? `Week ${from}` : `Weeks ${from}–${to}`} · ${pointsOf(points)} pts`;

/** `Ranks in 5 leagues`. */
export const ranksIn = (leagues: number) => `Ranks in ${plural(leagues, "league")}`;

/** `Overall, United Kingdom, T1, 2 private`: the general leagues by name, then the private ones counted. */
export const leagueList = (general: string[], privateCount: number) =>
  [...general, ...(privateCount > 0 ? [`${privateCount} private`] : [])].join(", ");

/** `12 following · 9 followers`. */
export const followCounts = (following: number, followers: number) => `${following} following · ${plural(followers, "follower")}`;

/** `Haru's Tower Divers becomes admin`: who a private league passes to (spec/12, Settings). */
export const passesTo = (team: string) => `${team} becomes admin`;
