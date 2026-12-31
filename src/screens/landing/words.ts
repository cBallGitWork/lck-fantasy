// The landing page's words, named once. Every word a visitor reads on it lives here.

import { HEADS, LEAGUE_NAME } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import type { RegionKey } from "../../../shared/region";
import { WORDS as FRONT_DOOR_WORDS } from "../pick-team-signed-out/words";

/** The region's league as the sentence names it. */
const LEAGUE_OF: Record<RegionKey, string> = { lck: "Korea’s LCK", lec: "Europe’s LEC" };

export const WORDS = {
  pick: SCREEN_NAME.createTeam,
  /** Under the key. */
  start: "No sign-up to start. Join any week.",
  /** The crests, and the week on the Rift, for a screen reader. */
  teams: "Teams",
  exampleWeek: "An example week",
  /** The four steps. */
  squad: "Pick a squad of nine",
  starters: "Choose your starters",
  points: "Score points",
  friends: "Beat your friends",
  budget: "Budget",
  bench: HEADS.bench,
  dropped: "dropped",
  yourLeague: "Your league",
  joinWithCode: "Join with a code",
  overall: LEAGUE_NAME.overall,
  fullRules: "Full rules",
  nextDeadline: "Next deadline",
  /** In the key's place, over why (#1224): the front door's words. */
  shut: FRONT_DOOR_WORDS.shut,
  /** In the key's place while sign-up is by invite only and the visitor holds none (Craig, 30 Dec 2026). */
  inviteOnly: FRONT_DOOR_WORDS.inviteOnly,
} as const;

/** `Run your own LCK team`. */
export const runYourOwn = (league: string) => `Run your own ${league} team`;

/** The one sentence that says what Flol is. */
export const whatFlolIs = (region: RegionKey) =>
  `The free fantasy game for ${LEAGUE_OF[region]}. Pick real players, score from their games and beat your friends.`;

/** `Best 2 per series`: the games that count. */
export const bestPerSeries = (games: number) => `Best ${games} per series`;

/** `Captain 22 × 1.5`. */
export const captainSum = (points: number, by: number) => `Captain ${points} × ${by}`;
