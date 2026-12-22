import { useRef, useState } from "react";
import { Cake, Empty, money, pointsOf, Table, TeamCode } from "../../parts";
import { searchGroups } from "./rules";
import type { ComparePlayer, SearchRow } from "./fixtures";
import { findA, moreRoles, noneFound, ROLE_PLURAL } from "./words";

/**
 * The second player not picked yet: a search, his role listed first, then `All mids · Other roles ›`.
 * It opens in place of the Change › pressed, so its box takes focus. A row is picked only where Compare has his lines (`canPick`).
 */
export function PickSecond({
  first,
  rows,
  canPick,
  onPick,
}: {
  first: ComparePlayer;
  rows: readonly SearchRow[];
  canPick: (name: string) => boolean;
  onPick: (name: string) => void;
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
          <h3 className="compare__group quiet">{ROLE_PLURAL[group.role]}</h3>
          <Table
            own="compare__results"
            rows={group.rows}
            rowKey={(row) => row.name}
            rowClass={(row) => (canPick(row.name) ? "compare__result--pick" : undefined)}
            onRow={(row) => (canPick(row.name) ? () => onPick(row.name) : undefined)}
            columns={[
              { key: "team", width: "colFigure", className: "quiet", cell: (row) => <TeamCode team={row.team} /> },
              {
                key: "name",
                className: "compare__result-name",
                cell: (row) => (
                  <>
                    {row.name}
                    <Cake name={row.name} />
                  </>
                ),
              },
              { key: "price", width: "colPrice", className: "compare__result-price", cell: (row) => money(row.priceM) },
              { key: "points", className: "compare__result-points", cell: (row) => pointsOf(row.points) },
            ]}
          />
        </section>
      ))}
      {showMore && (
        <button type="button" className="compare__go key-bare hover-line compare__more" onClick={widen}>
          {moreRoles(first.role)}
        </button>
      )}
    </div>
  );
}
