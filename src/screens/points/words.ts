// Points' words, named once. Every word a player reads on this screen lives here.

import { against, DOT, faceOff, HEADS, hitPts } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import type { StartersProgress } from "./progress";
import type { WeekPick } from "./types";

export const WORDS = {
  title: SCREEN_NAME.points,
  /** The two views' name for a screen reader. */
  view: HEADS.view,
  /** The seven, named for a screen reader. */
  lineup: "Lineup",
  bench: HEADS.bench,
  average: HEADS.average,
  highest: HEADS.highest,
  perfect: "Perfect score",
  watch: "Watch",
  /** A player with no games this week, under his name on his slot and his bench row. */
  didntPlay: "Didn't play",
  noWeek: "No points for this week",
  /** Before the team's first deadline. */
  noPoints: HEADS.noPoints,
  yourWeek: "Your week",
  leagues: "Leagues",
  allLeagues: HEADS.allLeagues,
  fullCard: "Full card",
  /** Before what Captains averaged, by the Captain's total. */
  captainsAveraged: "Captains averaged",
  /** The heads over a series' games; a coach's has no K D A. */
  game: "Game",
  kda: "K D A",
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

/** A view's key on a phone, its last word left off: `Rift`, `Slots`. */
export const shortView = (view: string) => view.replace(/ view$/, "");

/** `≈6`: a tier gap's points, ≈ as others still score; `pts to` or `pts clear of` and the tier follow. */
export const approx = (points: number) => `≈${points}`;

/** `× 1.5`: the Captain's multiplier after his own points, once, by his total: `22 × 1.5` (spec/12). */
export const captainTimes = (by: number) => `× ${by}`;

/** `8/1/7`: a game's kills, deaths and assists under `K D A`. */
export const kdaLine = (kda: readonly [number, number, number]) => kda.join("/");

/** `−6 pts · 1 extra transfer`: under the total in a week with a points hit (Craig, 24 Dec 2026). */
export const hitLine = (points: number, transfers: number) => `${hitPts(points)}${DOT}${transfers} extra transfer${transfers === 1 ? "" : "s"}`;
