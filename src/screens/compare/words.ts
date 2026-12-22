// Compare's words, named once. Every word a player reads on this screen lives here.

import { DOT, HEADS, weekName } from "../../parts";
import type { PersonRole } from "../../rift";

export const WORDS = {
  /** Under the second player: reopens the search. */
  change: "Change ›",
  /** The portrait's placeholder, until the photos come. */
  portrait: "portrait",
  season: HEADS.season,
  form: HEADS.form,
  price: HEADS.price,
  owned: HEADS.owned,
  last3: "Last 3",
  next3: "Next 3",
  total: HEADS.total,
  perGame: "Per game",
  pts: HEADS.pts,
} as const;

/** A role named as a group of players: the search's heads and the season rank (`2nd of 10 mids`). */
export const ROLE_PLURAL: Record<PersonRole, string> = {
  top: "Tops",
  jng: "Junglers",
  mid: "Mids",
  bot: "Bots",
  sup: "Supports",
  coach: "Coaches",
};

/** `10 mids`: who a season rank is among. */
export const rankedAmong = (n: number, role: PersonRole) => `${n} ${ROLE_PLURAL[role].toLowerCase()}`;

/** `All mids · Other roles ›`: under the second player's role in the search, opens the rest. */
export const moreRoles = (role: PersonRole) => `All ${ROLE_PLURAL[role].toLowerCase()}${DOT}Other roles ›`;

/** `Week 4 · Wed`: a series' week and day, in the Last 3 and Next 3 strips. */
export const seriesWhen = (week: number, day: string) => `${weekName(week)}${DOT}${day}`;

/** `Find a player`, `Find a coach`: the search's hint and its name for a reader. */
export const findA = (role: PersonRole) => (role === "coach" ? "Find a coach" : "Find a player");

/** `Compare Faker`: the card's title before the second player is picked. */
export const compareOne = (name: string) => `Compare ${name}`;

/** `No players found`, `No coaches found`: under the search when no name matches. */
export const noneFound = (role: PersonRole) => (role === "coach" ? "No coaches found" : "No players found");
