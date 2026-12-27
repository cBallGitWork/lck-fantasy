// Compare's words, named once. Every word a player reads on this screen lives here.

import { DOT, faceOff, HEADS, weekNo } from "../../parts";
import { rankedAmong, ROLE_PLURAL, SQUAD_WORDS, type PersonRole } from "../../rift";

/** A role named as a group of players: the search's heads and the season rank (`2nd of 10 mids`). */
export { rankedAmong, ROLE_PLURAL };

export const WORDS = {
  /** Under the second player's price, and in a phone's top row: reopens the search. */
  change: "Change",
  /** An address naming nobody: `/compare/nobody`, with Stats › under it. */
  noSuchPlayer: "No such player",
  season: HEADS.season,
  form: HEADS.form,
  owned: HEADS.owned,
  last3: SQUAD_WORDS.last3,
  next3: SQUAD_WORDS.next3,
  total: HEADS.total,
  perGame: HEADS.perGame,
  pts: HEADS.pts,
  /** The first rows' name, for a reader: form, owned and the series. */
  now: "Form and series",
  /** After the higher figure of a pair, for a reader: `61, the higher`. */
  higher: ", the higher",
} as const;

/** `All mids · Other roles ›`: under the second player's role in the search, opens the rest. */
export const moreRoles = (role: PersonRole) => `All ${ROLE_PLURAL[role].toLowerCase()}${DOT}Other roles ›`;

/** `W4 · Wed`: a series' week and day, over its cell in Last 3 and Next 3. */
export const seriesWhen = (week: number, day: string) => `W${weekNo(week)}${DOT}${day}`;

/** `Find a player`, `Find a coach`: the search's hint and its name for a reader. */
export const findA = (role: PersonRole) => (role === "coach" ? "Find a coach" : "Find a player");

/** `T1 Faker`: a player is never named bare. */
export const teamAndName = ({ team, name }: { team: string; name: string }) => `${team} ${name}`;

/** `T1 Faker v GEN Chovy`: the sheet's name, for a reader. */
export const versus = (left: { team: string; name: string }, right: { team: string; name: string }) => faceOff(teamAndName(left), teamAndName(right));

/** `Compare T1 Faker`: the sheet's name before the second player is picked. */
export const compareOne = (player: string) => `Compare ${player}`;

/** `No players found`, `No coaches found`: under the search when no name matches. */
export const noneFound = (role: PersonRole) => (role === "coach" ? "No coaches found" : "No players found");
