// Pick Team's words, named once. Every word a player reads on this screen lives here.

import { SAVED_NEWS } from "../../parts";

export const WORDS = {
  title: "Pick Team",
  hangul: "팀 선택",
  seriesTitle: "This week's series",
  sponsor: "Sponsor",
  view: "View",
  noChanges: "No changes",
  /** In No changes' place just after a save, the word the live region says. */
  saved: SAVED_NEWS,
  reset: "Reset",
  save: "Save team",
  /** The Save panel's name for a screen reader: it has no title. */
  saveLabel: "Your changes",
  buffs: "Buffs",
  form: "Form",
  owned: "Owned",
  season: "Season",
  last3: "Last 3 series",
  plays: "plays",
  fullCard: "Full card",
  versus: "v",
} as const;

/** Double Captain's second Captain (spec/04). */
const SECOND_CAPTAIN = "2nd Captain";

/** The second Captain's key on a starter's card while Double Captain is on: `✓ 2nd Captain` on him, `Make 2nd Captain` on the rest. */
export const secondCaptainKey = (on: boolean) => (on ? `✓ ${SECOND_CAPTAIN}` : `Make ${SECOND_CAPTAIN}`);

/** What the live region says when the second C lands or moves: `Ruler is your 2nd Captain`. */
export const secondCaptainNews = (name: string) => `${name} is your ${SECOND_CAPTAIN}`;

/** `1 change`, `2 changes`. */
export const changes = (n: number) => `${n} ${n === 1 ? "change" : "changes"}`;

/** Said once over the card's ranks: `Among 10 mids`. */
export const among = (group: string) => `Among ${group}`;

export const dot = " · ";
