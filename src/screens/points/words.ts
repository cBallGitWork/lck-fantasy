// Points' words, named once. Every word a player reads on this screen lives here.

import { against, DOT, faceOff, HEADS, pointsOf } from "../../parts";
import type { StartersProgress } from "./progress";
import type { WeekPick } from "./types";

export const WORDS = {
  seriesTitle: HEADS.weeksSeries,
  total: HEADS.total,
  average: HEADS.average,
  highest: HEADS.highest,
  watch: "Watch",
  view: HEADS.view,
  /** A player with no games this week, on his tile, his bench tile and his card. */
  didntPlay: "Didn't play",
  noWeek: "No points for this week",
  /** Before the team's first deadline. */
  noPoints: "No points yet",
  yourWeek: "Your week",
  leagues: "Leagues",
  allLeagues: HEADS.allLeagues,
  fullStats: "Full stats",
  /** The heads of the player's card's table; a coach's has no K, D and A. */
  game: "Game",
  kills: "K",
  deaths: "D",
  assists: "A",
  scored: "Scored",
  pts: HEADS.pts,
  /** Your week's head over who owns each pick. */
  owned: HEADS.owned,
  /** The coach's row under a series' games, before his +3 or −1. */
  seriesWin: "Series win",
  seriesLoss: "Series loss",
  /** Under Overall, after the bold `≈6`, before the tier above: `≈6 pts to Diamond IV`. */
  ptsTo: "pts to",
  /** Under Overall, before the tier below: `≈5 pts clear of Emerald II`. */
  ptsClearOf: "pts clear of",
} as const;

/** Your week's groups, each word on its group's first row. */
export const PICK_WORDS = { Star: "Stars", Flop: "Flop", Killer: "Killers" } as const satisfies Record<WeekPick["label"], string>;

/** `4 played · 1 live · 1 to play`: the starters so far, under the week's total until it is final; a part at 0 is left out. */
export const progressLine = ({ played, live, toPlay }: StartersProgress) =>
  [played > 0 && `${played} played`, live > 0 && `${live} live`, toPlay > 0 && `${toPlay} to play`].filter(Boolean).join(DOT);

/** `T1 v DK, game 2`: the live game, in the Total panel. */
export const liveGame = (home: string, away: string, game: number) => `${faceOff(home, away)}, game ${game}`;

/** `, v GEN`: after a tile's total, the series he still has to play. */
export const stillToPlay = (opponent: string) => `, ${against([opponent])}`;

/** `≈6`: a tier gap's points, ≈ as others still score; `pts to` or `pts clear of` and the tier follow. */
export const approx = (points: number) => `≈${points}`;

/** `17 ×1.5 · Average Captain 19`: the Captain's working and the average Captain's points (spec/12) where they are known, once, on his card. */
export const captainNote = (before: number, by: number, who: string, average: number | null) =>
  [`${pointsOf(before)} ×${by}`, average !== null && `Average ${who} ${pointsOf(average)}`].filter(Boolean).join(DOT);
