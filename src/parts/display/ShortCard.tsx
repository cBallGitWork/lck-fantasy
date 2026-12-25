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
      <CardHeadline team={team} name={name} role={role} price={price} move={move} />
      {news && <NewsStrip news={news} className="short-card__news" />}
      {among !== undefined && <p className="short-card__among">{among}</p>}
      <dl className="short-card__rows">
        {rows.map((row) => (
          <CardFigureRow key={row.label} {...row} />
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

/**
 * A card's headline, the short card's and the full card's (approved/player-card/, What binds 2): his shirt on its
 * tile, the team's bar, code and name, the crest and his role, his price and its last move on the chip. `full` is the
 * full card's: his name the page's own heading and never stepped down, the crest at 26 (spec/13), his legal name past
 * a thin rule after his role; on a phone a smaller tile and no name, which the sheet's pinned top row carries.
 */
export function CardHeadline({
  team,
  name,
  role,
  price,
  move,
  full,
}: {
  team: string;
  name: string;
  role: string;
  price: string;
  move?: { up: boolean; amount: string };
  full?: { legalName?: string };
}) {
  const Name = full ? "h1" : "h2";
  return (
    <div className={cx("short-card__who", full && "short-card__who--full")}>
      <ShirtTile team={team} size="card" />
      <div className="short-card__facts">
        <Name className={cx("short-card__name", !full && team.length + name.length > LONG_NAME && "short-card__name--long")}>
          <TeamBar team={team} wide />
          <span className="short-card__team">{team}</span> <span className="short-card__handle">{name}</span>
          <Cake name={name} />
        </Name>
        <p className="short-card__role">
          <Crest team={team} size={full ? "playerCardCrest" : "crestGame"} /> {role}
          {full?.legalName !== undefined && <span className="short-card__legal">{full.legalName}</span>}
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
  );
}

/** One of a card's ruled rows: its label, its figure, its rank. `tall` is the full card's rail row, 48 high, 44 on a phone. */
export function CardFigureRow({ label, figure, rank, tall }: ShortCardRow & { tall?: boolean }) {
  return (
    <div className={cx("short-card__row", tall && "short-card__row--tall")}>
      <dt>{label}</dt>
      <dd className="short-card__figure num">{figure}</dd>
      <dd className="short-card__rank">{rank}</dd>
    </div>
  );
}
