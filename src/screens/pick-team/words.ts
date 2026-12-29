// Pick Team's words, named once. Every word a player reads on this screen lives here.

import { CARD_WORDS, HEADS, askBuff, plural, SAVED_NEWS } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { SQUAD_WORDS } from "../../rift";

/** Save's reason and a refusal while the next split's transfers are shut: `Transfers open 15 Jul 8:45am`, as Transfers says it. */
export { notSavedTill } from "../pick-team-signed-out/words";
export { opensOn } from "../transfers/words";

export const WORDS = {
  title: SCREEN_NAME.pickTeam,
  /** The seven slots' name for a screen reader: they have no title. */
  /** The two views' name for a screen reader. */
  view: HEADS.view,
  noChanges: "No changes",
  /** In No changes' place just after a save, the word the live region says. */
  saved: SAVED_NEWS,
  reset: "Reset",
  save: SQUAD_WORDS.save,
  /** Save's reason once the week's deadline passes on the open page (spec/12). */
  locked: "Deadline passed",
  /** The save bar's name for a screen reader: it has no title. */
  saveLabel: "Your changes",
  buffs: "Buffs",
  bench: HEADS.bench,
  owned: HEADS.owned,
  season: HEADS.season,
  last3: CARD_WORDS.last3,
  fullCard: SQUAD_WORDS.fullCard,
} as const;

/** Double Captain's second Captain (spec/04). */
const SECOND_CAPTAIN = "2nd Captain";

/** The second Captain on a starter's card while Double Captain is on: `2nd Captain` as his state, `Make 2nd Captain` the key on the rest. */
export const secondCaptainKey = (on: boolean) => (on ? SECOND_CAPTAIN : `Make ${SECOND_CAPTAIN}`);

/** What the live region says when the second C lands or moves: `Ruler is your 2nd Captain`. */
export const secondCaptainNews = (name: string) => `${name} is your ${SECOND_CAPTAIN}`;

/** The sheet that asks before a buff plays: its title, `Play Double Captain?`; its line is the buff's own. */
export const buffAsk = askBuff;

/** `1 change`, `2 changes`. */
export const changes = (n: number) => plural(n, "change");

/** Said once over the card's ranks: `Among 10 mids`. */
export const { among } = CARD_WORDS;

/** Why the server refused a save, by its rule (convex/squads/weekStore.ts). The page keeps the changes. */
export const SAVE_REFUSED = {
  /** Log in opens with it; once back, the save goes through (spec/12). */
  signedOut: "Not saved yet. Log in to finish.",
  noEntry: "Not saved. Pick a team first.",
  deadlinePassed: "Not saved. The deadline has passed.",
  notOpen: "Not saved. This week isn't open yet.",
  noTeamYet: "Not saved. Pick your team for the new split first.",
  notYourSquad: "Not saved. Your squad has changed. Check it and try again.",
  lineup: "Not saved. That lineup isn't allowed. Change it.",
  secondCaptain: "Not saved. Check your Captains and try again.",
  noSuchBuff: "Not saved. That buff isn't available. Cancel it.",
  buff: "Not saved. You can't play that buff this week. Cancel it.",
  buffStays: "Not saved. You've already played a buff this week. Check your team and try again.",
} as const;

/** `Not saved. Too many saves. Try again Thu 9:00am.`: the account's limit on saves. */
export const savesTill = (when: string) => `Not saved. Too many saves. Try again ${when}.`;

/** A save the server couldn't be asked for, or failed at. */
export const SAVE_FAILED = "Couldn't save. Try again.";
