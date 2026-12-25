import type { ReactNode } from "react";
import { comingRowsOf, playedRowsOf, STRIP, type ComingRow, type PlayedRow } from "./card";
import { useCardReads } from "./useCard";

/** A tapped player's last 3 series, oldest first, and his next 3, as his full card's front shows them. */
export interface CardSeriesRows {
  last3: readonly PlayedRow[];
  next3: readonly ComingRow[];
}

/** Draws a short card with a player's series off the server (#837), read only while he is tapped; none until they are. */
export function CardSeries({ id, coach, children }: { id: string; coach: boolean; children: (rows: CardSeriesRows | undefined) => ReactNode }) {
  const read = useCardReads(id, coach);
  if (read.state !== "found") return children(undefined);
  return children({
    last3: playedRowsOf({ ...read, coach }, read.zone).slice(-STRIP),
    next3: comingRowsOf(read.schedule, read.pick.teamId, read.now, read.zone).slice(0, STRIP),
  });
}
