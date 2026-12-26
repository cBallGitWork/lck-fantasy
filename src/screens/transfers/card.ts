// What the tapped player's strip under Transfers' squad shows past what the list knows (spec/12, Pick Team and
// Transfers): his price's last move and his next 3 series. The rest is behind Full card.

/** One person's strip figures, as data from the backend. */
export interface CardFacts {
  /** His price's last move, in won: above zero a rise; none before it first moves. */
  priceMoveWon?: number;
  /** His next 3 series' opponents. On the server these are read as he is tapped. */
  next3?: readonly { opponent: string }[];
}

/** His next 3 series, read as he is tapped. */
export type CardSeriesFacts = Pick<CardFacts, "next3">;
