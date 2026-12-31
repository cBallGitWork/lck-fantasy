// What both full cards show, as props: a player's card and a coach's add their own tabs.
import type { StripNext, StripPast } from "../display/SeriesStrip";
import type { Score } from "../text/figures";

/** A scoring line's season total, and the points it gave. A coach's series line is counted by series, so it has no per game. */
export interface SeasonLine {
  line: string;
  total: number;
  /** None while a week of his is stored without points by line. */
  points: number | null;
  series?: boolean;
}

/** A figure's place among his role, highest first; none before he has the figure. */
export type Place = number | null;

/** The head, act row's facts, strip and rail: what stands on every tab. */
export interface CardFacts {
  /** The id his card is reached by, which his birthday goes by. */
  id?: string;
  name: string;
  /** None for anyone his region's legal names file has no name for, and for a coach (shared/legalNames.ts). */
  legalName?: string;
  /** An LEC player's country, for his flag after his name (spec/16, Flags). */
  nationality?: string;
  team: string;
  /** An admin's news line, shown under the head. */
  news?: string;
  /** `field` is who his place is among: `10 mids`, `10 coaches`. Points are none before his first game. */
  season: { points: number | null; place: Place; field: string; games: number; lines: SeasonLine[] };
  /** None for one never priced (#1201). */
  priceM: number | null;
  /** The last move, in m. */
  priceMove: number;
  /** None before the first deadline. */
  ownedPct: number | null;
  ownedPlace: Place;
  /** The gameweek's transfers in and out, once the game is live; none before (spec/12-pages.md:301-302). */
  transfers?: { in: number; out: number };
  /** The last 3 series, then the next 3. */
  past: StripPast[];
  next: StripNext[];
}

/** A series in Fixtures. */
export interface CardFixture {
  id: string;
  week: number;
  day: string;
  opponent: string;
  /** Where the league page lists it. */
  bestOf?: number;
  local: string;
}

/** A series in History: his points, and that week's price. */
export interface CardSeries {
  id: string;
  week: number;
  day: string;
  opponent: string;
  score: Score;
  games: number;
  /** A player's, where it is kept by series; a coach has none. */
  kda?: string;
  /** None where no price is stored for the week. */
  priceM: number | null;
  /** His points, so far while `live`. */
  points: number;
  /** Being played: tagged Live, with the score so far. */
  live?: boolean;
}

/** A past season, scored by Flol. */
export interface CardPastSeason {
  name: string;
  games: number;
  /** A player's; a coach has none. */
  kda?: string;
  points: number;
}

export interface CardSeasons {
  competition: string;
  /** Newest first. */
  rows: CardSeries[];
  pastSeasons: CardPastSeason[];
}
