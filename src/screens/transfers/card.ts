// What the tapped player's card under Transfers' squad shows (spec/12, Pick Team and Transfers): his
// season points and owned with their rank among his role, the scoring lines' season figures and no
// Form, his last 3 series each with its opponent, and his next 3.

/** A player's season in the scoring lines (spec/05): totals over his games. */
interface SeasonLines {
  games: number;
  kills: number;
  deaths: number;
  assists: number;
  /** Games with a gold lead at 15. */
  goldLead: number;
  soloKills: number;
  firstBlood: number;
}

/** One person's card figures, as data from the backend. */
export interface CardFacts {
  /** How many of his role his ranks are among. */
  among: number;
  /** No rank before he has the figure. */
  pointsRank: number | null;
  ownedRank: number | null;
  /** His price's last move, in won: above zero a rise; none before it first moves. */
  priceMoveWon?: number;
  /** The players' scoring lines; none for a coach. */
  season?: SeasonLines;
  /** His last 3 series, oldest first: his points and who against. On the server these and his next 3 are read as he is tapped. */
  last3?: readonly { points: number; opponent: string }[];
  /** His next 3 series: who against and the day. */
  next3?: readonly { opponent: string; day: string }[];
}

/** His last 3 and next 3 series, read as he is tapped. */
export type CardSeriesFacts = Pick<CardFacts, "last3" | "next3">;
