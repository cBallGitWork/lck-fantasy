import { cx, Empty, formatWon, GoLink, NONE, pct, PickerKey, PlayerName, pointsOrNone, QuietKey, VERSUS, Warning, type SlotSeries } from "../../parts";
import { cardGo } from "../../paths";
import { highestFirst, keyFor, RoleIcon, RoleStrip, SORT_CHOICES, SORT_WORDS, type PersonRole, type SortKey } from "../../rift";
import { pageId } from "../../server/week";
import { listKey, pickOf, type GuestPlayer } from "./pick";
import { WORDS } from "./words";

/** The list's filters: a role (null for all), a search, a team (null for all), a sort. */
export interface ListFilters {
  role: PersonRole | null;
  search: string;
  team: string | null;
  sort: SortKey;
}

const SORTS: Record<SortKey, (p: GuestPlayer) => number | null> = { points: (p) => p.points, price: (p) => p.priceWon, owned: (p) => p.ownedPct };

/** The players a filter shows, highest first by its sort; one with no figure yet last. */
export function listed(players: readonly GuestPlayer[], f: ListFilters): GuestPlayer[] {
  const search = f.search.trim().toLowerCase();
  return players
    .filter((p) => (f.role === null || p.role === f.role) && (f.team === null || p.team === f.team) && p.name.toLowerCase().includes(search))
    .sort(highestFirst(SORTS[f.sort]));
}

/**
 * The list to pick from (approved/front-door/, What binds 10, 11 and 17): `Players` and the search; the role chips in
 * words, a filled strip with the chosen one underlined, on a phone each an icon with its name under it; Sort and Team
 * sharing a line; then a ruled row a player: his team's bar and code, his name, his price; under them his points, owned
 * and the week's opponents; `+` on a quiet key. A row leads with its role's icon on All roles only. No row is greyed: a refused `+` says why
 * under him.
 */
export function PlayerList({
  players,
  series,
  teams,
  filters,
  refused,
  onFilters,
  onPick,
}: {
  players: GuestPlayer[];
  series: Record<string, readonly SlotSeries[]>;
  teams: string[];
  filters: ListFilters;
  /** Why a `+` was refused, on the row it was pressed on. */
  refused: { key: string; text: string } | null;
  onFilters: (filters: ListFilters) => void;
  onPick: (player: GuestPlayer) => void;
}) {
  const rows = listed(players, filters);
  const allRoles = filters.role === null;
  return (
    <aside className="pick-team-signed-out__side" aria-labelledby="pick-team-signed-out-players">
      <div className="pick-team-signed-out__list-head">
        <h2 className="pick-team-signed-out__label" id="pick-team-signed-out-players">
          {WORDS.players}
        </h2>
        <input
          className="pick-team-signed-out__search"
          type="search"
          placeholder={WORDS.search}
          aria-label={WORDS.search}
          value={filters.search}
          onChange={(e) => onFilters({ ...filters, search: e.target.value })}
        />
      </div>
      <RoleStrip small chosen={filters.role} onChoose={(role) => onFilters({ ...filters, role })} />
      <div className="pick-team-signed-out__tools">
        <PickerKey fromLeft name={WORDS.sort} chosen={SORT_WORDS[filters.sort]} choices={SORT_CHOICES} onChoose={(sort) => onFilters({ ...filters, sort })} />
        <PickerKey
          name={WORDS.team}
          chosen={filters.team ?? WORDS.all}
          choices={[null, ...teams].map((team) => ({ value: team, label: team ?? WORDS.all }))}
          onChoose={(team) => onFilters({ ...filters, team })}
        />
      </div>
      {rows.length === 0 ? (
        <Empty title={WORDS.noPlayers} />
      ) : (
        <ul className="pick-team-signed-out__rows">
          {rows.map((p) => {
            const opponents = (series[p.team] ?? []).map((s) => s.opponent);
            return (
              <li key={listKey(p)} className={cx("pick-team-signed-out__row", allRoles && "pick-team-signed-out__row--icon")}>
                {allRoles && <RoleIcon role={p.role} solid className="pick-team-signed-out__row-icon" />}
                <GoLink go={cardGo(pageId(pickOf(p)), p.role === "coach")} className="pick-team-signed-out__who">
                  <PlayerName team={p.team} name={p.name} className="pick-team-signed-out__player" classes={{ team: "pick-team-signed-out__code", name: "pick-team-signed-out__nick" }} />{" "}
                  <b className="pick-team-signed-out__price num">{formatWon(p.priceWon)}</b>{" "}
                  <span className="pick-team-signed-out__facts num">
                    <span>
                      <b>{pointsOrNone(p.points)}</b> {WORDS.pts}
                    </span>{" "}
                    <span>
                      <b>{p.ownedPct === null ? NONE : pct(p.ownedPct)}</b> {WORDS.owned}
                    </span>{" "}
                    {opponents.length > 0 && (
                      <span>
                        {VERSUS} <b>{opponents.join(", ")}</b>
                      </span>
                    )}
                  </span>
                </GoLink>
                <QuietKey mark="plus" label={keyFor(WORDS.pick, p.name)} onClick={() => onPick(p)} />
                {refused?.key === listKey(p) && <Warning className="pick-team-signed-out__refused">{refused.text}</Warning>}
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
