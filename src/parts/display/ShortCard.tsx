import type { ReactNode } from "react";
import { cx } from "../util/cx";
import { moveWords, VERSUS } from "../words";
import { Cake } from "./Cake";
import { Crest } from "./Crest";
import { NewsStrip, type PlayerNews } from "./NewsStrip";
import { ShirtTile } from "./ShirtTile";
import "./ShortCard.css";
import { TeamBar } from "./TeamBar";

/** One of the card's ruled rows: a figure and its rank, `Form` `11.0` `2nd`. */
export interface ShortCardRow {
  label: string;
  figure: string;
  rank?: string;
}

/** One of his last series: the other side and his points in it. */
export interface ShortCardSeries {
  opponent?: string;
  points: string;
}

/** One plain figure of a pair, with what stands small after it: `6` `of 15`. */
export interface ShortCardFigure {
  label: string;
  figure: string;
  after?: string;
}

/** One of his next series: the other side and its day. */
export interface ShortCardNext {
  opponent: string;
  day: string;
}

/** A team and name longer than this step the card's name down a size, so it is never cut. */
const LONG_NAME = 9;

/**
 * The short player card (approved/pick-team/, What binds 9; plate.md, Parts): his shirt on a tile of his team's colour;
 * the team's bar, code and his name (`T1 Faker`); the team's crest and his role; his price and its last move on the
 * flat chip, a rise green with ▲, a fall red with ▼. Then ruled rows: the group his ranks are among, said once; a row
 * for each figure with its rank; his last series, each the other side's crest and code and his points. Last, a row
 * the page fills: Captain as a state or its key, and the link to his full card.
 *
 * Transfers' card (approved/transfers/, What binds 6) adds `pairs`, ruled rows that hold two plain figures each with
 * no rank, and `next`, his next series, each the other side and its day.
 */
export function ShortCard({
  team,
  name,
  role,
  price,
  move,
  news,
  among,
  rows,
  pairs = [],
  last,
  next,
  children,
}: {
  team: string;
  name: string;
  /** His role in words: `Mid`, or a Flex's with his own. */
  role: string;
  /** His price, as the page writes money: `₩18.5m`. */
  price: string;
  /** His price's last move, its amount written as money; none before it first moves. */
  move?: { up: boolean; amount: string };
  news?: PlayerNews;
  /** The group his ranks are among: `Among 10 mids`. */
  among?: string;
  rows: readonly ShortCardRow[];
  /** Rows of two plain figures, no rank: `Kills per game` `2.5`, `Gold lead at 15` `6 of 15`. */
  pairs?: readonly (readonly [ShortCardFigure, ShortCardFigure])[];
  /** His last series, oldest first, under their label: `Last 3 series`. */
  last?: { label: string; series: readonly ShortCardSeries[] };
  /** His next series under their label: `Next 3 series`. */
  next?: { label: string; series: readonly ShortCardNext[] };
  /** The card's last row: his state and keys, then the link to his full card. */
  children: ReactNode;
}) {
  return (
    <section className="short-card" aria-label={`${team} ${name}`}>
      <div className="short-card__who">
        <ShirtTile team={team} size="card" />
        <div className="short-card__facts">
          <h2 className={cx("short-card__name", team.length + name.length > LONG_NAME && "short-card__name--long")}>
            <TeamBar team={team} wide />
            <span className="short-card__team">{team}</span> <span className="short-card__handle">{name}</span>
            <Cake name={name} />
          </h2>
          <p className="short-card__role">
            <Crest team={team} size="crestGame" /> {role}
          </p>
          <p className="short-card__price">
            <b>{price}</b>{" "}
            {move && (
              <span className={cx(move.up ? "rise" : "fall", "short-card__move")} role="img" aria-label={moveWords(move.up, move.amount)}>
                {move.amount}
              </span>
            )}
          </p>
        </div>
      </div>
      {news && <NewsStrip news={news} className="short-card__news" />}
      {among !== undefined && <p className="short-card__among">{among}</p>}
      <dl className="short-card__rows">
        {rows.map((row) => (
          <div key={row.label} className="short-card__row">
            <dt>{row.label}</dt>
            <dd className="short-card__figure num">{row.figure}</dd>
            <dd className="short-card__rank">{row.rank}</dd>
          </div>
        ))}
        {pairs.map((pair) => (
          <div key={pair[0].label} className="short-card__pair">
            {pair.map((one) => (
              <div key={one.label}>
                <dt>{one.label}</dt>
                <dd className="num">
                  {one.figure}
                  {one.after !== undefined && <small> {one.after}</small>}
                </dd>
              </div>
            ))}
          </div>
        ))}
        {last && (
          <div className="short-card__last">
            <dt>{last.label}</dt>
            {last.series.map((one, i) => (
              <dd key={i} className="short-card__series">
                {one.opponent !== undefined && (
                  <>
                    {VERSUS} <Crest team={one.opponent} size="crestCell" /> {one.opponent}
                  </>
                )}
                <b className="num">{one.points}</b>
              </dd>
            ))}
          </div>
        )}
        {next && (
          <div className="short-card__last short-card__last--next">
            <dt>{next.label}</dt>
            {next.series.map((one, i) => (
              <dd key={i} className="short-card__series">
                {VERSUS} <Crest team={one.opponent} size="crestCell" /> {one.opponent}
                <b>{one.day}</b>
              </dd>
            ))}
          </div>
        )}
      </dl>
      <div className="short-card__foot">{children}</div>
    </section>
  );
}
