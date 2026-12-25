// What both full cards show, as props: a player's card and a coach's add their own tabs.
import type { StripNext, StripPast } from "../display/SeriesStrip";
import type { Score } from "../text/figures";

/** A scoring line's season total, and the points it gave. A coach's series line is counted by series, so it has no per game. */
export interface SeasonLine {
  line: string;
  total: number;
  points: number;
  series?: boolean;
}

/** The head, act row's facts, strip and rail: what stands on every tab. */
export interface CardFacts {
  name: string;
  legalName: string;
  team: string;
  /** An admin's news line, shown under the head. */
  news?: string;
  /** `field` is who his place is among: `10 mids`, `10 coaches`. */
  season: { points: number; place: number; field: string; games: number; lines: SeasonLine[] };
  priceM: number;
  /** The last move, in m. */
  priceMove: number;
  form: number;
  formPlace: number;
  ownedPct: number;
  ownedPlace: number;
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
  bestOf: number;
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
  /** A player's; a coach has none. */
  kda?: string;
  priceM: number;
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
