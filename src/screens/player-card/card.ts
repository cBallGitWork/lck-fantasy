// What a player card shows, as props: the backend feeds these once it is wired (#36, #22, #23, #20, #19).

import type { CardFacts, CardFixture, CardSeasons, Score } from "../../parts";
import type { Mark, RoleKey } from "../../rift";
import type { TABS } from "./words";

/** A team by its code, in either region: `T1`, `G2`. */
type TeamCode = string;

/** The card's tabs, in order (`words.ts`). */
export type CardTab = (typeof TABS)[number];

/** One game in This week. `counts` is false for a game whose points don't count, struck through. */
export interface CardGame {
  /** Its number in the series. */
  game: number;
  champion: string;
  /** The result once the game is over. */
  outcome?: "W" | "L";
  /** The live game's clock. */
  clock?: string;
  kda: string;
  points: number;
  counts: boolean;
}

/** A series in This week once it has started: his team's score first. */
export interface PlayedSeries {
  id: string;
  day: string;
  opponent: TeamCode;
  score: Score;
  state: "final" | "live";
  games: CardGame[];
}

/** A series in This week not yet started: its time, yours, and no points yet (spec/12, The player card). */
export interface UpcomingSeries {
  id: string;
  day: string;
  opponent: TeamCode;
  state: "upcoming";
  local: string;
}

export type WeekSeries = PlayedSeries | UpcomingSeries;

export interface CardWeek {
  week: number;
  series: WeekSeries[];
  /** The Captain's multiplier, when he is your Captain. */
  captain?: number;
  /** What Captains averaged this week, on your Captain's card (Craig, 26 Dec 2026); null before anyone has scored. */
  captainsAverage?: number | null;
  /** His effective ownership for the week, in per cent, once its deadline has fixed the teams (Craig, 9 Dec 2026). */
  eoPct?: number;
  /** The week's points, after the Captain. */
  total: number;
}

export interface ChampionRow {
  champion: string;
  games: number;
  /** His results and average points on the champion; none where a series of his is stored without each game's figures. */
  scored?: { wins: number; losses: number; average: number };
}

export interface PlayerCardData extends CardFacts {
  role: RoleKey;
  team: TeamCode;
  /** His media-day portrait for the split; his team's crest until it is saved. */
  photo?: string;
  /** Each tab's content; a tab without it says so. */
  thisWeek?: CardWeek;
  fixtures?: CardFixture[];
  history?: CardSeasons;
  champions?: ChampionRow[];
}

/** Your Captain's C, as Pick Team holds it. */
export type CardMark = Mark | undefined;

/** The one transfer key, on a card opened from any page but Pick Team and Points: Sell for one of your nine, Buy for anyone else. */
export interface CardTransfer {
  mine: boolean;
  onTransfer: () => void;
}

/** The Pick Team keys, shown when the card opens from Pick Team; from Points there are none. */
export interface CardActions {
  /** In the starting five: only a starter can be Captain (spec/04), so a bench player's card has no Captain key. */
  starter: boolean;
  mark: CardMark;
  /** Double Captain's second Captain: he wears C too (spec/04), and Make Captain swaps the two (spec/06). */
  second?: boolean;
  onMark: (mark: Mark) => void;
  onSwap: () => void;
  onTransferOut: () => void;
}
