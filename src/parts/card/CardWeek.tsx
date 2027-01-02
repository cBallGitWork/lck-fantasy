import type { ReactNode } from "react";
import { seriesGo } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { ResultSquare, SeriesOutcome } from "../display/ResultSquare";
import { PointsTile } from "../display/PointsTile";
import { Time } from "../display/Time";
import { Versus } from "../display/Versus";
import { SectionHead } from "../frame/SectionHead";
import { gameNo, NONE, pointsOf, type Score } from "../text/figures";
import { cx } from "../util/cx";
import { HEADS, weekName } from "../words";
import "./CardWeek.css";

/** A series in the week: one started has its score, his team's first; one still to come its time, yours. */
type WeekSeriesFacts = { id: string; day: string; opponent: string } & ({ state: "final" | "live"; score: Score } | { state: "upcoming"; local: string });

/**
 * This week on both full cards (approved/coach-card/, What binds 4): the week on a band with his total, `beside` what
 * stands before it, then each series. A dash until his first game.
 */
export function CardWeek({ week, total, beside, children }: { week: number; total: number | undefined; beside?: ReactNode; children: ReactNode }) {
  return (
    <div className="card-week">
      <SectionHead band="card" className="full-card__title">
        {weekName(week)}
        <span className="card-week__sum">
          {beside} <b className="num">{total === undefined ? NONE : pointsOf(total)}</b>
        </span>
      </SectionHead>
      {children}
    </div>
  );
}

/** A series of the week: its head on a strip, opening its page, with the day, the other side, the result or your time and his points; then its games. */
export function CardWeekSeries({ s, points, children }: { s: WeekSeriesFacts; points: number | undefined; children?: ReactNode }) {
  return (
    <section className="card-week__series">
      <h3>
        <GoLink go={seriesGo(s.id)} className="strip card-week__head">
          <span className="card-week__day">{s.day}</span>
          <Versus team={s.opponent} className="card-week__versus" />
          <span className="card-week__result num">{s.state === "upcoming" ? <Time local={s.local} /> : <SeriesOutcome s={s.score} live={s.state === "live"} />}</span>
          <PointsTile series off={points === undefined} className="card-week__series-points">
            {points === undefined ? NONE : pointsOf(points)}
          </PointsTile>
        </GoLink>
      </h3>
      {children}
    </section>
  );
}

/** One game of a series: what stands between its result and its points. */
export interface CardGameRow {
  /** Its number in the series: a sub may have come on in game 2 or 3. */
  game: number;
  result?: "W" | "L";
  counts: boolean;
  points: number;
  cells: readonly ReactNode[];
}

/**
 * A series' games under their heads, a row a game: `G1`, `W` or `L` on its square, the card's own cells, his points. A
 * dropped game is in quiet ink, all but its square. `heads` name the cells; `last` is a row after the games, its label and its points.
 */
export function CardGames({ first, heads, games, last }: { first: string; heads: readonly { head: string; className?: string }[]; games: readonly CardGameRow[]; last?: readonly [label: string, points: string] }) {
  return (
    <table className="card-week__games">
      <thead>
        <tr>
          <th scope="col" colSpan={2}>
            {first}
          </th>
          {heads.map(({ head, className }) => (
            <th key={head} scope="col" className={className}>
              {head}
            </th>
          ))}
          <th scope="col" className="card-week__points">
            {HEADS.pts}
          </th>
        </tr>
      </thead>
      <tbody>
        {games.map((game) => (
          <tr key={game.game} className={cx(!game.counts && "card-week__dropped")}>
            <td className="card-week__game-no">{gameNo(game.game)}</td>
            <td className="card-week__game-result">{game.result && <ResultSquare won={game.result === "W"} />}</td>
            {game.cells.map((cell, at) => (
              <td key={at} className={heads[at]?.className}>
                {cell}
              </td>
            ))}
            <td className="card-week__points">
              <PointsTile off={!game.counts}>{pointsOf(game.points)}</PointsTile>
            </td>
          </tr>
        ))}
        {last && (
          <tr>
            <td colSpan={2 + heads.length} className="card-week__last">
              {last[0]}
            </td>
            <td className="card-week__points">
              <PointsTile>{last[1]}</PointsTile>
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
