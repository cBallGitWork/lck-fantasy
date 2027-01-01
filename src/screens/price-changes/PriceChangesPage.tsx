import { Backdrop, type Column, cx, Empty, GoLink, ArrowLink, Yours, money, mToWon, NONE, PageFrame, pct, PlayerName, PriceMove as MoveChip, RuledHead, SectionHead, ShirtTile, Table, Time, weekLines, weekOfSeason, WeekStep } from "../../parts";
import { cardGo, type Go } from "../../paths";
import { ROLE_NAME, RoleIcon } from "../../rift";
import type { PriceMove, PriceWeek } from "./types";
import "./price-changes.css";
import { ownedBy, WORDS } from "./words";

/** A name opens the player's card, or the coach's. */
export const cardOf = (row: PriceMove) => cardGo(row.id, row.role === "coach");

/** How far a price moved, up or down, in whole won: in decimals, equal moves differ by rounding. */
const moveWon = (row: PriceMove) => Math.abs(mToWon(row.nowM) - mToWon(row.wasM));

/** A list's rows, the biggest move first, then the most owned (spec/12, Price changes). */
export const biggestFirst = (rows: readonly PriceMove[]): PriceMove[] =>
  [...rows].sort((a, b) => moveWon(b) - moveWon(a) || (b.ownedPct ?? 0) - (a.ownedPct ?? 0));

const COLUMNS: Column<PriceMove>[] = [
  { key: "shirt", head: WORDS.player, headSpan: 2, width: "pricesLead", className: "price-changes__shirt", cell: (row) => <ShirtTile team={row.team} size="row" className="price-changes__tile" /> },
  {
    key: "player",
    className: "price-changes__who",
    cell: (row) => (
      <>
        <GoLink go={cardOf(row)} className="price-changes__name hover-line hit-target">
          <PlayerName team={row.team} id={row.id} name={row.name} classes={{ name: "price-changes__handle" }} />
        </GoLink>
        {row.mine && <Yours />}
        <span className="price-changes__role">
          <RoleIcon role={row.role} solid unread className="price-changes__icon" />
          {ROLE_NAME[row.role]}
          {row.ownedPct !== null && <span className="price-changes__owned-phone"> · {ownedBy(pct(row.ownedPct))}</span>}
        </span>
      </>
    ),
  },
  { key: "was", head: WORDS.was, figure: true, width: "pricesWas", className: "price-changes__was", cell: (row) => money(row.wasM) },
  { key: "move", figure: true, width: "pricesMove", className: "price-changes__move", cell: (row) => <MoveChip money={row.nowM - row.wasM} className="price-changes__chip" /> },
  { key: "now", head: WORDS.now, figure: true, width: "pricesNow", className: "price-changes__now", cell: (row) => money(row.nowM) },
  { key: "owned", head: WORDS.owned, figure: true, width: "pricesOwned", className: "price-changes__owned", headClass: "price-changes__owned", cell: (row) => (row.ownedPct === null ? NONE : pct(row.ownedPct)) },
];

function MoveList({ kind, title, rows }: { kind: "rise" | "fall"; title: string; rows: PriceMove[] }) {
  return (
    <section className="price-changes__list">
      <SectionHead className="price-changes__list-head">
        <span className={cx(kind, "price-changes__way")} aria-hidden="true" />
        {title}
      </SectionHead>
      {rows.length === 0 ? <Empty title={WORDS.noMoves} /> : <Table own="price-changes__table" columns={COLUMNS} rows={biggestFirst(rows)} rowKey={(row) => row.id} rowClass={(row) => (row.mine ? "price-changes__mine" : undefined)} label={title} />}
    </section>
  );
}

/**
 * Price changes (docs/design/approved/price-changes/): one week's new prices. The head: the page's name beside when they
 * changed and How prices move; the week, the head figure, on the region's backdrop between its two keys. Then rises at
 * the left and falls at the right, the biggest move first, one list over the other where the window is too narrow for
 * both. Before the first move both read `No moves yet`. ‹ › go to the week before or after by its address
 * (`/price-changes/3`), off where there is none.
 */
export function PriceChangesPage({
  account,
  week,
  prev,
  next,
  howPricesMove,
}: {
  /** The account menu's team name; null for a visitor. */
  account: string | null;
  week: PriceWeek;
  prev?: Go;
  next?: Go;
  /** The Help page's formula (spec/02). */
  howPricesMove?: Go;
}) {
  return (
    <PageFrame screen="price-changes" active="stats" account={account}>
      <RuledHead className="price-changes__head">
        <div className="price-changes__title">
          <h1>{WORDS.title}</h1>
          <div className="price-changes__when">
            {week.set && (
              <span className="price-changes__set">
                {WORDS.changed} <Time local={week.set.local} />
              </span>
            )}
            {howPricesMove && <ArrowLink go={howPricesMove}>{WORDS.howPricesMove}</ArrowLink>}
          </div>
        </div>
        <div className="price-changes__scene">
          <Backdrop className="price-changes__backdrop" />
          <WeekStep prev={prev} next={next} className="price-changes__step" quiet>
            <span className="price-changes__week display-face">
              {weekLines(weekOfSeason(week.week)).map((line, i, lines) => (
                <span key={line} className={i < lines.length - 1 ? "price-changes__split" : undefined}>
                  {line}{" "}
                </span>
              ))}
              <small>{WORDS.prices}</small>
            </span>
          </WeekStep>
        </div>
      </RuledHead>
      <div className="price-changes__lists">
        <MoveList kind="rise" title={WORDS.rises} rows={week.rises} />
        <MoveList kind="fall" title={WORDS.falls} rows={week.falls} />
      </div>
    </PageFrame>
  );
}
