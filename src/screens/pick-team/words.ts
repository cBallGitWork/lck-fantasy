// Pick Team's words, named once. Every word a player reads on this screen lives here.

import { HEADS, playBuff, plural, SAVED_NEWS } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { SQUAD_WORDS } from "../../rift";

export const WORDS = {
  title: SCREEN_NAME.pickTeam,
  hangul: "팀 선택",
  seriesTitle: HEADS.weeksSeries,
  view: HEADS.view,
  noChanges: "No changes",
  /** In No changes' place just after a save, the word the live region says. */
  saved: SAVED_NEWS,
  reset: "Reset",
  save: SQUAD_WORDS.save,
  /** Save's reason once the week's deadline passes on the open page (spec/12). */
  locked: "Deadline passed",
  /** The Save panel's name for a screen reader: it has no title. */
  saveLabel: "Your changes",
  buffs: "Buffs",
  form: HEADS.form,
  owned: HEADS.owned,
  season: HEADS.season,
  last3: "Last 3 series",
  plays: "plays",
  fullCard: SQUAD_WORDS.fullCard,
} as const;

/** Double Captain's second Captain (spec/04). */
const SECOND_CAPTAIN = "2nd Captain";

/** The second Captain's key on a starter's card while Double Captain is on: `✓ 2nd Captain` on him, `Make 2nd Captain` on the rest. */
export const secondCaptainKey = (on: boolean) => (on ? `✓ ${SECOND_CAPTAIN}` : `Make ${SECOND_CAPTAIN}`);

/** What the live region says when the second C lands or moves: `Ruler is your 2nd Captain`. */
export const secondCaptainNews = (name: string) => `${name} is your ${SECOND_CAPTAIN}`;

/** The sheet that asks before a buff plays: its title, `Play Double Captain?`; its line is the buff's own. */
export const buffAsk = (buff: string) => `${playBuff(buff)}?`;

/** `1 change`, `2 changes`. */
export const changes = (n: number) => plural(n, "change");

/** Said once over the card's ranks: `Among 10 mids`. */
export const among = (group: string) => `Among ${group}`;
