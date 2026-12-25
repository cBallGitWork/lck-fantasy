import { seriesGo } from "../../paths";
import { score, type Score } from "../text/figures";
import { VERSUS } from "../words";
import { GoLink } from "../controls/GoLink";
import "./SeriesList.css";
import { TeamBar } from "./TeamBar";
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

/**
 * The week's series, one row each: day, `T1 v DK`, then the score and its state, or the time. `ruled`:
 * 40px rows under 1px `--rule` rules, edge to edge in a banded panel, each day named once, on its first
 * series (approved/points/, approved/home/). Every row's teams open its Series page (spec/12-pages.md:88).
 */
export function SeriesList({ series, ruled }: { series: readonly SeriesRow[]; ruled?: boolean }) {
  return (
    <div className={ruled ? "series-list series-list--ruled" : "series-list"}>
      {series.map((s, i) => {
        const day = ruled && series[i - 1]?.day === s.day ? "" : s.day;
        const teams = (
          <>
            <TeamBar team={s.home} />
            <b>{s.home}</b>
            {` ${VERSUS} `}
            <TeamBar team={s.away} />
            <b>{s.away}</b>
          </>
        );
        return (
          <div key={s.id} className="series-list__row">
            <span className="quiet">{day}</span>
            <span>
              <GoLink go={seriesGo(s.id)} className="series-list__go hover-line hit-target">
                {teams}
              </GoLink>
            </span>
            <span className="series-list__result num">
              <SeriesResult s={s} />
            </span>
          </div>
        );
      })}
    </div>
  );
}
