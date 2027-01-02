// Points' words, named once. Every word a player reads on this screen lives here.

import { against, faceOff, HEADS, hitPts, NONE, pointsOf, ptsWord } from "../../parts";
import { SCREEN_NAME } from "../../paths";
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
  /** Its head on an earlier week: the ranks are today's. */
  leaguesNow: "Leagues now",
  allLeagues: HEADS.allLeagues,
  fullCard: "Full card",
  /** The heads over a series' games; a coach's has no K D A. */
  game: "Game",
  kda: "K D A",
  pts: HEADS.pts,
  /** Your week's head over who owns each pick. */
  owned: HEADS.owned,
  /** The coach's row under a series' games, before his +3 or −1. */
  seriesWin: "Series win",
  seriesLoss: "Series loss",
  /** Under Overall, before the tier below when its nearest manager has the same points: `Just clear of Emerald II`. */
  justClear: "Just clear of",
} as const;

/** Your week's groups, each word on its group's first row. */
export const PICK_WORDS = { Star: "Stars", Flop: "Flop", Killer: "Killers" } as const satisfies Record<WeekPick["label"], string>;

/** `T1 v DK, game 2`: the live game. */
export const liveGame = (home: string, away: string, game: number) => `${faceOff(home, away)}, game ${game}`;

/** `v MKOI, G2`: who he met in the week, in the Rift view's tile and on its bench. */
export const opponentsOf = (series: readonly { opponent: string }[]) => (series.length > 0 ? against(series.map((s) => s.opponent)) : NONE);

/** `, v GEN`: after a tile's total, the series he still has to play. */
export const stillToPlay = (opponent: string) => `, ${against([opponent])}`;

/** A view's key on a phone, its last word left off: `Rift`, `List`. */
export const shortView = (view: string) => view.replace(/ view$/, "");

/** `≈6`: a tier gap's points, ≈ as others still score; `pts to` or `pts clear of` and the tier follow. */
export const approx = (points: number) => `≈${points}`;

/** After the bold `≈6`: `pts to` the tier above, `pts clear of` the tier below; `≈1 pt to`. */
export const gapWords = (side: "to" | "clear", points: number) => `${ptsWord(points)} ${side === "to" ? "to" : "clear of"}`;

/** `× 1.5 = 25`: after the Captain's own points in his week, the multiplier and what it makes: `× 1.5 = 25` (spec/12). */
export const captainTimes = (by: number, points: number) => `× ${by} = ${pointsOf(points)}`;

/** `8/1/7`: a game's kills, deaths and assists under `K D A`. */
export const kdaLine = (kda: readonly [number, number, number]) => kda.join("/");

/** `−6 pts` over `1 extra transfer`: beside the total in a week with a points hit (Craig, 24 Dec 2026). */
export const hitLines = (points: number, transfers: number) => [hitPts(points), `${transfers} extra transfer${transfers === 1 ? "" : "s"}`] as const;

