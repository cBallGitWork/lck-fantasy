import { useRef, useState } from "react";
import { Empty, money, orNone, PlayerName, pointsOrNone, Table } from "../../parts";
import { searchGroups } from "./rules";
import type { ComparePlayer, SearchRow } from "./fixtures";
import { findA, moreRoles, noneFound, ROLE_PLURAL } from "./words";

/**
 * The second player not picked yet: a search, his role listed first, then `All mids · Other roles ›`.
 * It opens in place of the Change pressed, so its box takes focus. A row is picked only where Compare has his lines (`canPick`).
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
    <div className="compare__pick">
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
      {groups.length === 0 && <Empty title={noneFound(first.role)} />}
      {groups.map((group) => (
        <section key={group.role}>
          <h3 className="compare__group display-face">{ROLE_PLURAL[group.role]}</h3>
          <Table
            own="compare__results"
            rows={group.rows}
            rowKey={(row) => row.id}
            rowClass={(row) => (canPick(row.id) ? "compare__result--pick" : undefined)}
            onRow={(row) => (canPick(row.id) ? () => onPick(row.id) : undefined)}
            columns={[
              { key: "name", className: "compare__result-name", cell: (row) => <PlayerName team={row.team} id={row.id} name={row.name} className="compare__result-player" classes={{ name: "compare__result-handle" }} /> },
              { key: "price", className: "compare__result-price num", cell: (row) => orNone(row.priceM, money) },
              { key: "points", className: "compare__result-points num", cell: (row) => pointsOrNone(row.points) },
            ]}
          />
        </section>
      ))}
      {showMore && (
        <button type="button" className="compare__more arrow-link key-bare" onClick={widen}>
          {moreRoles(first.role)}
        </button>
      )}
    </div>
  );
}
