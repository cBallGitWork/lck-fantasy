// How every page writes its figures, once each: counts, places, signed points and scores. The minus
// sign and a count are shared/figures.ts's, which the server shares.
import { count, MINUS } from "../../../shared/figures";
import { against, DOT } from "../words";

export { count, MINUS };

const EN_DASH = "–";

/** A count and its noun, one or many: `1 manager`, `12 managers`. */
export const plural = (n: number, noun: string) => `${count(n)} ${noun}${n === 1 ? "" : "s"}`;

/** `15 games`, `1 game`: beside a card's Season. */
export const gamesCount = (n: number) => plural(n, "game");

const SUFFIX: Record<number, string> = { 1: "st", 2: "nd", 3: "rd" };

/** A place: `1st`, `2nd`, `11th`, `1,402nd`. */
export function ordinal(n: number): string {
  const tens = n % 100;
  return `${count(n)}${tens >= 11 && tens <= 13 ? "th" : (SUFFIX[n % 10] ?? "th")}`;
}

/** Points as a line scores them: `+6`, `0`, `−1`. */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `${MINUS}${-n}` : "0");

/** Points as a total shows them, a minus its only sign: `6`, `0`, `−1`. */
export const pointsOf = (n: number) => (n < 0 ? signed(n) : String(n));

/** Points, or `—` where there are none yet. */
export const pointsOrNone = (n: number | null | undefined) => orNone(n, pointsOf);

/** A figure as `shown` writes it, or `—` where there is none yet: a player's form before his first series. */
export const orNone = <T>(value: T | null | undefined, shown: (value: T) => string) => (value === null || value === undefined ? NONE : shown(value));

/** The word after a count of points: `1 pt`, `16 pts`. */
export const ptsWord = (n: number) => (Math.abs(n) === 1 ? "pt" : "pts");

/** What a week's extra transfers cost, saying it's points: `−6 pts` (spec/03). */
export const hitPts = (hit: number) => `${signed(-hit)} pts`;

/** A series' score, one side's games first. */
export type Score = readonly [number, number];

/** `2–1`. */
export const score = ([a, b]: Score) => `${a}${EN_DASH}${b}`;

/** `W` or `L`. */
export const outcome = (won: boolean) => (won ? "W" : "L");

/** Whether the first side won a series; none while it is level. */
export const wonBy = (s: Score) => (s[0] === s[1] ? undefined : s[0] > s[1]);

/** A finished series from the first side: `W 2–1`, `L 1–2`; one level so far is its score alone, `1–1`. */
export function result(s: Score) {
  const won = wonBy(s);
  return won === undefined ? score(s) : `${outcome(won)} ${score(s)}`;
}

/** A series' score as a player's or coach's week shows it: `1–0` while live or level (no W or L yet), else `W 2–1`. */
export const seriesResult = (s: Score, live: boolean) => (live ? score(s) : result(s));

/** A figure to one decimal: form, an average. `9.0`, `−0.5`. */
export const oneDecimal = (n: number) => n.toFixed(1).replace("-", MINUS);

/** A figure per game as a number, 0 where there are no games; for sorting. */
export const perGameValue = (total: number, games: number) => (games === 0 ? 0 : total / games);

/** A figure per game, to one decimal: `4.9`; `—` with no games (spec/12, Stats). */
export const perGame = (total: number, games: number) => (games === 0 ? NONE : oneDecimal(total / games));

/** A per cent: owned, a win rate. `46%`. */
export const pct = (n: number) => `${n}%`;

/** Absence: a figure or a line there is none of (plate.md, Words). */
export const NONE = "—";

/** A series' length, written out (plate.md, Words): `Best of 3`, never `Bo3`. */
export const bestOfWords = (n: number) => `Best of ${n}`;

/** A game of a series: `G2`. */
export const gameNo = (n: number) => `G${n}`;

/** A series by its day and the other side: `Wed · v HLE`. */
export const seriesTitle = (day: string, opponent: string) => day + DOT + against([opponent]);

/** A place, alone or among so many: `2nd`, `2nd of 10 mids`. */
export const placeOf = (place: number, of?: string) => (of === undefined ? ordinal(place) : `${ordinal(place)} of ${of}`);

