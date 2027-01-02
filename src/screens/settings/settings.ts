// Settings' rules (spec/12, Settings; spec/09, Signing up): what has changed, and how times show in the manager's zone.

import { isBlankName, nameLength } from "../../../shared/names";

/** Whether Flol sends managers the deadline reminder and weekly recap. Not yet: until it does, the page shows neither
 *  and keeps the stored choices (Craig, #761, 29 Dec 2026); sending them at the public launch (#1395) turns it on. */
export const MANAGER_EMAILS_SENT = false;

/** The time zone value meaning "the one the browser reports". */
export const BROWSER = "browser";

export interface SettingsValues {
  teamName: string;
  banner: string;
  /** One of the region's teams, by its code. */
  favouriteTeam: string;
  country: string;
  /** `BROWSER`, or a zone the manager picked. */
  timeZone: string;
  deadlineReminder: boolean;
  weeklyRecap: boolean;
}

export interface Account {
  email: string;
  provider: "Google" | "Discord";
}

/** A line of the Delete sheet: what goes, and its detail where the sentence above hasn't said it. `account` marks
 *  a line that is the person's, not a region's team's (follows, spec/16), so deleting one region's team keeps it. */
export interface DeleteRow {
  what: string;
  detail?: string;
  account?: true;
}

/** What a delete erases: this region's team alone, or the whole account with every team (spec/12, Settings). */
export type Deleting = "team" | "account";

/** The Delete sheet's lines for what is deleted: deleting one region's team leaves the person's own lines. */
export const rowsDeleted = (rows: DeleteRow[], deleting: Deleting) => (deleting === "team" ? rows.filter((row) => !row.account) : rows);

/** Every setting, in the order the save bar names them. */
const FIELDS = ["teamName", "banner", "favouriteTeam", "country", "timeZone", "deadlineReminder", "weeklyRecap"] as const satisfies readonly (keyof SettingsValues)[];

/** The settings the draft changes from what is saved. */
export function changedFields(saved: SettingsValues, draft: SettingsValues): (keyof SettingsValues)[] {
  return FIELDS.filter((key) => saved[key] !== draft[key]);
}

/** The draft once the saved settings change under an open page, as from another device or an admin: each setting not
 *  edited here takes the new value, and each edited keeps its edit (spec/12: every open page shows the latest save). */
export const rebased = (saved: SettingsValues, next: SettingsValues, draft: SettingsValues): SettingsValues => ({
  ...next,
  ...Object.fromEntries(changedFields(saved, draft).map((key) => [key, draft[key]])),
});

/** The count at the end of the team name's field, hangul syllables one each: `14/20`. */
export const counter = (text: string, max: number) => `${nameLength(text)}/${max}`;

/** Save is offered once something has changed and the team still has a name: spaces alone, or
 *  invisible characters, count as empty (spec/09, as sign-up). */
export const canSave = (changed: (keyof SettingsValues)[], draft: SettingsValues) => changed.length > 0 && !isBlankName(draft.teamName);

/** The zone a time shows in: the browser's, or the one picked. */
export const zoneOf = (timeZone: string, browserZone: string) => (timeZone === BROWSER ? browserZone : timeZone);
