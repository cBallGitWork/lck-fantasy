// A game or a series off the server as a screen shows it, for Points, Home and the Series page.
import type { PlayedGame } from "../../convex/gameweeks/myPoints";
import { SECONDS_PER_MINUTE } from "../../shared/time";
import { LINE, type LineWord } from "../fixtures/games";
import { SCORING_LINE, momentIn, type SeriesRow } from "../parts";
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

/** Kills, assists and deaths as words, where a page shows what each was worth. */
const KDA_WORD = { kills: SCORING_LINE.kills, assists: SCORING_LINE.assists, deaths: SCORING_LINE.deaths } as const;

const wordOf = (line: PlayedGame["lines"][number], player: ShownGame["player"]): LineWord | undefined =>
  line === "multikill" ? (player?.multikill === PENTA ? LINE.penta : LINE.quadra) : LINE_WORD[line];

/** The words for what a game scored, a solo kill or a steal once for each. */
export const wordsOf = ({ lines, player }: ShownGame): LineWord[] =>
  lines.flatMap((line) => wordOf(line, player) ?? []);

/** A line that scored in a game, as a word, and what it gave or took in all. */
export interface WorkedLine {
  word: string;
  points: number;
}

/** What gave and took a game's points, line by line, kills, assists and deaths with them: `Kills` 2, `Deaths` −1 (Points). */
export const workedLines = ({ lines, linePoints, player }: Pick<ShownGame, "lines" | "linePoints" | "player">): WorkedLine[] =>
  [...new Set(lines)].map((line) => {
    const points = linePoints[line];
    const word = line in KDA_WORD ? KDA_WORD[line as keyof typeof KDA_WORD] : wordOf(line, player);
    if (points === undefined || word === undefined) throw new Error(`The line ${line} scored with no ${points === undefined ? "points" : "word"}.`);
    return { word, points };
  });

/** A game's length, or its clock while it is played: `14:20`. */
export const clockOf = (seconds: number) => `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${String(seconds % SECONDS_PER_MINUTE).padStart(2, "0")}`;

/** A series in a week's panel, on Points and Home. */
export function seriesRow(series: ShownSeries | ToCome, zone: string): SeriesRow {
  const at = "score" in series ? series.startedAt : series.startsAt;
  const [home, away] = series.teams;
  const row = { id: series.id, day: momentIn(at, zone, { time: false }), local: momentIn(at, zone, { day: false }), home, away };
  return "score" in series ? { ...row, score: series.score, state: series.state } : { ...row, state: "next" };
}
