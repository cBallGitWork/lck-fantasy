import { score, type Score } from "../text/figures";
import { LiveTag, NotFinalTag } from "./Tag";
import { Time } from "./Time";

export type SeriesState = "final" | "notFinal" | "live" | "next";

/** One series as a list shows it. */
export interface SeriesRow {
  id: string;
  day: string;
  /** The manager's time. */
  local: string;
  home: string;
  away: string;
  /** Games won, home then away; absent until it starts. */
  score?: Score;
  state: SeriesState;
}

/** A series' score and its state, or its time before it starts. */
export function SeriesResult({ s }: { s: SeriesRow }) {
  if (s.state === "next" || !s.score) return <Time local={s.local} />;
  const games = score(s.score);
  if (s.state === "live")
    return (
      <>
        {games} <LiveTag />
      </>
    );
  if (s.state === "notFinal")
    return (
      <>
        {games} <NotFinalTag />
      </>
    );
  return <>{games}</>;
}
