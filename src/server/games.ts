// A game or a series off the server as a screen shows it, for Points, Home and the Series page.
import type { PlayedGame } from "../../convex/gameweeks/myPoints";
import { SECONDS_PER_MINUTE } from "../../shared/time";
import { LINE, type LineWord } from "../fixtures/games";
import { momentIn, type SeriesRow } from "../parts";
import type { ShownGame, ShownSeries, ToCome } from "./liveWeek";

/** A penta's size, over a quadra's. */
const PENTA = 5;

/** The scoring lines a game shows as words; kills, assists and deaths have their own columns. */
const LINE_WORD: Partial<Record<PlayedGame["lines"][number], LineWord>> = {
  goldLeadAt: LINE.gold,
  soloKill: LINE.solo,
  firstBlood: LINE.firstBlood,
  deathless: LINE.deathless,
  steal: LINE.steal,
  firstTower: LINE.firstTower,
  mostDrakes: LINE.drakes,
  mostBarons: LINE.baron,
  mostElders: LINE.elders,
  quickWin: LINE.quickWin,
};

/** The words for what a game scored, a solo kill or a steal once for each. */
export const wordsOf = ({ lines, player }: ShownGame): LineWord[] =>
  lines.flatMap((line) => (line === "multikill" ? [player?.multikill === PENTA ? LINE.penta : LINE.quadra] : (LINE_WORD[line] ?? [])));

/** A game's length, or its clock while it is played: `14:20`. */
export const clockOf = (seconds: number) => `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${String(seconds % SECONDS_PER_MINUTE).padStart(2, "0")}`;

/** A series in a week's panel, on Points and Home. */
export function seriesRow(series: ShownSeries | ToCome, zone: string): SeriesRow {
  const at = "score" in series ? series.startedAt : series.startsAt;
  const [home, away] = series.teams;
  const row = { id: series.id, day: momentIn(at, zone, { time: false }), local: momentIn(at, zone, { day: false }), home, away };
  return "score" in series ? { ...row, score: series.score, state: series.state } : { ...row, state: "next" };
}
