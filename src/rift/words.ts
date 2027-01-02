// The Rift's words, named once. Every word a player reads in the Rift view and Card view lives here,
// with those the squad's screens share.

import { HEADS, pointsOf } from "../parts";
import type { Mark } from "./MarkBadge";
import type { PersonRole, RoleKey, SlotKey } from "./roles";

export const WORDS = {
  /** The bench bar's head. */
  bench: HEADS.bench,
  /** The player panel's foot, to his card. */
  fullStats: "Full stats",
  /** After a starter's points on a played week's Rift. */
  pts: "pts",
} as const;

/** The roles and lineup slots (spec/01; plate.md, Card view). */
export const ROLE_NAME: Record<SlotKey, string> = {
  top: "Top",
  jng: "Jungle",
  mid: "Mid",
  bot: "Bot",
  sup: "Support",
  flex: "Flex",
  coach: "Coach",
};

/** A role's players as a group: `Tops`. */
export const ROLE_PLURAL: Record<PersonRole, string> = {
  top: "Tops",
  jng: "Junglers",
  mid: "Mids",
  bot: "Bots",
  sup: "Supports",
  coach: "Coaches",
};

/** Why a pick would leave a role under the season's minimum: `You'd have no Top` with a minimum of one, `Min 2 Mids` past it (spec/01, The squad). */
export const roleShort = (role: RoleKey, min: number) => (min === 1 ? `You'd have no ${ROLE_NAME[role]}` : `Min ${min} ${ROLE_PLURAL[role]}`);

/** `10 mids`: who a season rank is among. */
export const rankedAmong = (n: number, role: PersonRole) => `${n} ${ROLE_PLURAL[role].toLowerCase()}`;

/** The words more than one of the squad's screens shows. */
export const SQUAD_WORDS = {
  save: "Save team",
  /** Why the squad can't change once the week's deadline passes: Pick Team's Save, and Transfers' Review and confirm when no next week is stored. */
  locked: "Deadline passed",
  fullCard: "Full card",
  last3: "Last 3",
  next3: "Next 3",
} as const;

/** The words both player lists show, Transfers' and the front door's, with each page's third view. */
export const LIST_WORDS = {
  players: "Players",
  /** The role filter, for a screen reader. */
  role: HEADS.role,
  allRoles: "All roles",
  /** What an empty Flex or bench place takes. */
  anyRole: "Any role",
  search: "Search a player",
  /** The two pickers, each its name over its choice. */
  sort: "Sort",
  team: "Team",
  /** After a row's figure: `18% owned`. */
  ownedBy: "owned",
  all: "All",
  noPlayers: "No players found",
} as const;

/** `Season 45`: his points since the season began, where no head stands over them. */
export const seasonPoints = (points: number) => `${HEADS.season} ${pointsOf(points)}`;

/** What a player list sorts by, each as its menu names it. */
export const SORT_WORDS = { points: HEADS.season, price: "Price", owned: "Owned" } as const;
export type SortKey = keyof typeof SORT_WORDS;

/** The Sort picker's choices. */
export const SORT_CHOICES = (Object.keys(SORT_WORDS) as SortKey[]).map((value) => ({ value, label: SORT_WORDS[value] }));

/** `Buy Chovy`, `Pick Chovy`, `Remove Zeus`: a key's name for a reader. */
export const keyFor = (key: string, name: string) => `${key} ${name}`;

/** The two ways a squad is drawn: the Rift view first. */
export const VIEWS = ["Rift view", "Card view"] as const;

/** The second view's key beside `Rift view` on Pick Team and Points: the nine a row each. */
export const LIST_VIEW = "List view";

/** `Bench 1`: a bench place's name, where it is empty. */
export const benchName = (order: number) => `${HEADS.bench} ${order}`;

export const MARK_NAME: Record<Mark, string> = { C: "Captain" };

/** What the live region says when a mark moves: `Faker is your Captain`. */
export const markNews = (name: string, mark: Mark) => `${name} is your ${MARK_NAME[mark]}`;

/** A mark's key on a card: `✓ Captain` while he has it, `Make Captain` until then. */
export const markKey = (mark: Mark, on: boolean) => (on ? `✓ ${MARK_NAME[mark]}` : `Make ${MARK_NAME[mark]}`);

/** Double Captain's second Captain (spec/04). */
export const SECOND_CAPTAIN = "2nd Captain";

/** The second Captain on a starter's card while Double Captain is on: `2nd Captain` as his state, `Make 2nd Captain` the key on the rest. */
export const secondCaptainKey = (on: boolean) => (on ? SECOND_CAPTAIN : `Make ${SECOND_CAPTAIN}`);

/** The choice of weeks the opponents show: `Week 4`, or `Next 3 weeks`. */
export const FIXTURES_WORDS = { name: "Fixtures", next: (weeks: number) => `Next ${weeks} weeks` } as const;
