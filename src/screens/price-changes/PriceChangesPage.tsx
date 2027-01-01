import { useId, useState } from "react";
import { Backdrop, type Column, cx, Empty, GoLink, ArrowLink, Yours, money, mToWon, NONE, PageFrame, pct, PlayerName, PriceMove as MoveChip, RuledHead, SectionHead, ShirtTile, Table, TabPanel, Tabs, Time, useWrapped, weekLines, weekOfSeason, WeekStep } from "../../parts";
import { cardGo, type Go } from "../../paths";
import { ROLE_NAME, RoleIcon } from "../../rift";
import type { PriceMove, PriceWeek } from "./types";
import "./price-changes.css";
import { noneThatWay, ownedBy, wayName, WORDS } from "./words";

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

/** Moves as rows, each marked where he is yours. */
const Moves = ({ label, rows }: { label: string; rows: readonly PriceMove[] }) => (
  <Table own="price-changes__table" columns={COLUMNS} rows={[...rows]} rowKey={(row) => row.id} rowClass={(row) => (row.mine ? "price-changes__mine" : undefined)} label={label} />
);

type Way = "rise" | "fall";
const WAYS = ["rise", "fall"] as const;

/** A list's name after its ▲ or ▼. `other` where your own players stand in their band above. */
const WayName = ({ way, other }: { way: Way; other: boolean }) => (
  <>
    <span className={cx(way, "price-changes__way")} aria-hidden="true" />
    <span className="price-changes__way-name">{wayName(way, other)}</span>
  </>
);

/** Your players' moves as two columns: rises and falls over the lists of the same, or both columns filled where all went one way. */
export const yourColumns = (rises: readonly PriceMove[], falls: readonly PriceMove[]): (readonly PriceMove[])[] =>
  rises.length > 0 && falls.length > 0 ? [rises, falls] : [0, 1].map((column) => [...rises, ...falls].filter((_, i) => i % 2 === column)).filter((rows) => rows.length > 0);

/** Your own players who moved, on a band over the week's lists (What binds 3). */
function YourPlayers({ rises, falls, oneColumn }: { rises: readonly PriceMove[]; falls: readonly PriceMove[]; oneColumn: boolean }) {
  const columns = oneColumn ? [[...rises, ...falls]].filter((rows) => rows.length > 0) : yourColumns(rises, falls);
  return (
    <section className="price-changes__yours">
      <SectionHead band>{WORDS.yourPlayers}</SectionHead>
      {columns.length === 0 ? (
        <Empty title={WORDS.noMoves} />
      ) : (
        <div className="price-changes__lists">
          {columns.map((rows) => (
            <Moves key={rows[0]!.id} label={WORDS.yourPlayers} rows={rows} />
          ))}
        </div>
      )}
    </section>
  );
}

/** Everyone else's rises and falls: side by side, each on its band, or one at a time under two tabs where the window has no room for both (What binds 4 and 9). */
function WeekMoves({ lists, other, oneColumn }: { lists: Record<Way, readonly PriceMove[]>; other: boolean; oneColumn: boolean }) {
  const id = useId();
  const [chosen, setChosen] = useState<Way>("rise");
  const list = (way: Way) => (lists[way].length === 0 ? <Empty title={noneThatWay(way, other)} /> : <Moves label={wayName(way, other)} rows={lists[way]} />);
  if (oneColumn)
    return (
      <div className="price-changes__tabs">
        <Tabs id={id} tabs={WAYS} nameOf={(way) => <WayName way={way} other={other} />} chosen={chosen} onChoose={setChosen} label={WORDS.title} band />
        <TabPanel id={id} className="price-changes__panel">
          {list(chosen)}
        </TabPanel>
      </div>
    );
  return (
    <div className="price-changes__lists price-changes__week-lists">
      {WAYS.map((way) => (
        <section key={way}>
          <SectionHead band>
            <WayName way={way} other={other} />
          </SectionHead>
          {list(way)}
        </section>
      ))}
    </div>
  );
}

/** The week's moves: yours first, then everyone else's. Before the season's first move, or in a week nobody moved, one line says so. */
function Body({ week, hasSquad }: { week: PriceWeek; hasSquad: boolean }) {
  const oneColumn = useWrapped();
  const [rises, falls] = [biggestFirst(week.rises), biggestFirst(week.falls)];
  if (rises.length + falls.length === 0) return <Empty title={week.set ? WORDS.noMoves : WORDS.noMovesYet} />;
  const mine = (row: PriceMove) => row.mine;
  const others = (row: PriceMove) => !row.mine;
  return (
    <>
      {hasSquad && <YourPlayers rises={rises.filter(mine)} falls={falls.filter(mine)} oneColumn={oneColumn} />}
      <WeekMoves lists={{ rise: rises.filter(others), fall: falls.filter(others) }} other={[...rises, ...falls].some(mine)} oneColumn={oneColumn} />
    </>
  );
}

/**
 * Price changes (docs/design/approved/price-changes/): one week's new prices. The head: the page's name beside when they
 * changed and How prices move; the week, the head figure, on the region's backdrop between its two keys. Then your own
 * players who moved, and everyone else's rises at the left and falls at the right, the biggest move first; where the
 * window is too narrow for both, one at a time. ‹ › go to the week before or after by its address
 * (`/price-changes/3`), off where there is none.
 */
export function PriceChangesPage({
  account,
  hasSquad,
  week,
  prev,
  next,
  howPricesMove,
}: {
  /** The account menu's team name; null for a visitor. */
  account: string | null;
  /** Whether the reader has a squad, so whether Your players is drawn. */
  hasSquad: boolean;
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
      <Body week={week} hasSquad={hasSquad} />
    </PageFrame>
  );
}
