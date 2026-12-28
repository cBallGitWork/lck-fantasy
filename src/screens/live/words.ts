// The Live page's words, named once (approved/live/, as the pictures have them).

import { HEADS, pointsOf, TAG_WORD, VERSUS } from "../../parts";

export const WORDS = {
  /** Before the team's first deadline, as Points. */
  noPoints: HEADS.noPoints,
  live: TAG_WORD.live,
  lastSeries: "Last series",
  next: HEADS.next,
  yourWeek: "Your week",
  average: HEADS.average,
  highest: HEADS.highest,
  rest: "Rest of your week",
  points: "Points",
  more: "More ▾",
  /** A stream that is not live, on its chip. */
  off: "Off",
  /** The stream picker, for a screen reader. */
  streams: "Stream",
  /** A player's kills, deaths and assists in the live game, for a screen reader. */
  kda: "Kills, deaths, assists",
  downTitle: "Live points down",
  downNote: "Final points follow",
  won: "won",
  lost: "lost",
} as const;

/** `Game 2`: the game being played. */
export const gameOf = (game: number) => `Game ${game}`;

/** `Best of 3`: a series' length, in the head and in the stream's place. */
export const bestOfLong = (games: number) => `Best of ${games}`;

/** `17 × 1.5`: the Captain's sum, under his figure. */
export const captainSum = (before: number, by: number) => `${pointsOf(before)} × ${by}`;

/** The video's name for a screen reader: `Stream: T1 v DK, Game 2`. */
export const streamOf = (home: string, away: string, game: number) => `Stream: ${home} ${VERSUS} ${away}, ${gameOf(game)}`;

const LANGUAGES = new Intl.DisplayNames(["en-GB"], { type: "language" });

/**
 * A stream's language, written in English from its code: `ko` is `Korean` (approved/live/, What binds 5). A code
 * with no English name stands as the code, never as the stream's own word for it, which may not be in English.
 */
export const languageOf = (code: string) => {
  try {
    return LANGUAGES.of(code) ?? code;
  } catch {
    return code;
  }
};
