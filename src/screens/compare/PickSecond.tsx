import { useRef, useState } from "react";
import { cx, Empty, money, Opponents, orNone, PlayerName, pointsOrNone, SectionHead, ShirtTile } from "../../parts";
import { CompareHead } from "./Head";
import { searchGroups } from "./rules";
import type { ComparePlayer, SearchRow } from "./fixtures";
import { findA, noneFound, ROLE_PLURAL, WORDS } from "./words";

/** Over a list's columns: what each figure is. Unread, as each row says its own. */
const Heads = ({ second }: { second?: boolean }) => (
  <span className={cx("compare__heads", second && "compare__heads--second")}>
    <span className="compare__head-next">{WORDS.next}</span>
    <span>{WORDS.price}</span>
    <span>{WORDS.pts}</span>
  </span>
);

/** One who can be picked, the player row (plate.md, Parts): his shirt, team and name, his next series, price and points. */
function Result({ row, onPick }: { row: SearchRow; onPick?: () => void }) {
  const inside = (
    <>
      <ShirtTile team={row.team} size="row" className="compare__result-shirt" />
      <PlayerName team={row.team} id={row.id} name={row.name} className="compare__result-player" classes={{ name: "compare__result-handle" }} />{" "}
      <Opponents phoneLine series={row.next} className="compare__result-next" />{" "}
      <b className="compare__result-price num">{orNone(row.priceM, money)}</b>{" "}
      <b className="compare__result-points num">
        {pointsOrNone(row.points)}
        <span className="unseen"> {WORDS.pts}</span>
      </b>
    </>
  );
  return (
    <li>
      {onPick ? (
        <button type="button" className="compare__result compare__result--pick key-bare" onClick={onPick}>
          {inside}
        </button>
      ) : (
        <span className="compare__result">{inside}</span>
      )}
    </li>
  );
}

/**
 * The second player not picked yet (docs/design/approved/compare/, What binds 14): the head with the search in his place,
 * then his role on a band with `Other roles ›`, its rows in two columns on a desk. It opens in place of the Change pressed,
 * so its box takes focus. A row is a key only where Compare has his lines (`canPick`).
 */
export function PickSecond({
  first,
  rows,
  canPick,
  onPick,
}: {
  first: ComparePlayer;
  rows: readonly SearchRow[];
  canPick: (id: string) => boolean;
  onPick: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [wide, setWide] = useState(false);
  const find = useRef<HTMLInputElement>(null);
  const groups = searchGroups(rows, first, query, wide);
  // A coach is listed only against a coach, so a coach's list already holds every coach.
  const showMore = first.role !== "coach" && !wide && !query.trim();
  /** The key goes once pressed, so focus goes to the search over the list it widened. */
  const widen = () => {
    find.current?.focus();
    setWide(true);
  };
  return (
    <>
      <CompareHead left={first} right={null}>
        <input
          className="compare__find"
          ref={find}
          autoFocus
          type="search"
          placeholder={findA(first.role)}
          aria-label={findA(first.role)}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </CompareHead>
      <div className="compare__pick">
        {groups.length === 0 && <Empty title={noneFound(first.role)} />}
        {groups.map((group) => (
          <section key={group.role} aria-label={ROLE_PLURAL[group.role]}>
            <SectionHead
              band
              className="compare__group"
              noteClass="compare__more"
              note={
                showMore ? (
                  <button type="button" className="arrow-link key-bare" onClick={widen}>
                    {WORDS.otherRoles}
                  </button>
                ) : undefined
              }
            >
              {ROLE_PLURAL[group.role]}
            </SectionHead>
            <div className="compare__both" aria-hidden="true">
              <Heads />
              {group.rows.length > 1 && <Heads second />}
            </div>
            <ul className="compare__results">
              {group.rows.map((row) => (
                <Result key={row.id} row={row} onPick={canPick(row.id) ? () => onPick(row.id) : undefined} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
