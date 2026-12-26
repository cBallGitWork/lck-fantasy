import { cx, Empty, firstClick, formatWon, Menu, NONE, oneDecimal, orNone, pct, PlayerName, pointsOrNone, QuietKey, SectionHead, ShirtTile, VERSUS, WarnMark } from "../../parts";
import { keyFor, PERSON_ROLES, ROLE_NAME, RoleIcon, SORT_WORDS, type SortKey } from "../../rift";
import { ALL, listRows, type ListFilters, type ListSort, type RoleFilter } from "./list";
import { outOf, type ListPlayer, type Note, type Plan, type SquadPlayer } from "./plan";
import { weekAgainst, type Fixture } from "./weekAgainst";
import { REPLACING, WORDS } from "./words";

/** All roles, the five roles, then Coach, so coaches can be browsed without selling yours first (Craig, 18 Nov 2026). */
const ROLE_TABS: { value: RoleFilter; label: string }[] = [{ value: ALL, label: WORDS.allRoles }, ...PERSON_ROLES.map((role) => ({ value: role, label: ROLE_NAME[role] }))];

/** A tool's key: its name small over what is chosen, as the picture's Sort and Team. */
function Tool({ name, chosen, items }: { name: string; chosen: string; items: { label: string; onChoose: () => void }[] }) {
  return (
    <Menu
      className="transfers__tool"
      label={
        <>
          <span className="transfers__tool-name">{name}</span>
          <b>{chosen}</b>
          <svg className="transfers__caret" viewBox="0 0 10 7" aria-hidden="true">
            <path d="M0 0h10L5 7z" />
          </svg>
        </>
      }
      items={items}
    />
  );
}

/** `v KT, GEN`: his team's opponents this week, or `—`. */
const Against = ({ opponents }: { opponents: string }) => (
  <span className="transfers__against">
    {opponents && `${VERSUS} `}
    <b>{opponents || NONE}</b>
  </span>
);

/** The columns past the player, each head a key that sorts by it. */
const COLUMNS: { sort: ListSort; head: string }[] = [
  { sort: "price", head: WORDS.price },
  { sort: "points", head: WORDS.points },
  { sort: "form", head: WORDS.form },
  { sort: "owned", head: WORDS.owned },
];

/** A figure in its column, with the word a phone's row puts after it. */
const Figure = ({ value, unit, className }: { value: string; unit?: string; className?: string }) => (
  <span className={className}>
    <b>{value}</b>
    {unit && value !== NONE && <span className="transfers__unit"> {unit}</span>}
  </span>
);

/**
 * The player list, the right column (approved/transfers/, What binds 8 to 10 and 21): its title, `Replacing` and the
 * sold player or `Players`; what the last `+` did, where it was pressed; the search and Team; the role filter in words;
 * then a table, a ruled row a player: shirt, team bar, code and name, price, points, form, owned, both of the week's
 * opponents, and `+` on a quiet key. A column's head sorts by it. On a phone Sort is a menu beside Team, an icon stands
 * over each role, and a row is two lines. Under All roles the rows stand by role, each role's icon and name over its
 * own, kept under the heads. On a desk the rows scroll beside the squad. None greyed, your own left out, no price arrows. A row shows his card.
 */
export function PlayerList({
  week,
  squad,
  players,
  fixtures,
  teams,
  plan,
  filters,
  note,
  tapped,
  onFilters,
  onShow,
  onBuy,
}: {
  /** `Week 4`: the head of the week's opponents. */
  week: string;
  squad: SquadPlayer[];
  players: ListPlayer[];
  fixtures: Record<string, Fixture[]>;
  teams: string[];
  plan: Plan;
  filters: ListFilters;
  /** What the last step did: `Kingen added`, or why a buy or a ↺ was refused, with the warning triangle. */
  note: Note | null;
  /** The tapped player, whose row is marked. */
  tapped: string | null;
  onFilters: (filters: ListFilters) => void;
  onShow: (player: ListPlayer) => void;
  onBuy: (player: ListPlayer) => void;
}) {
  const rows = listRows(squad, plan, players, filters);
  const out = plan.replacing ? outOf(squad, plan.replacing) : undefined;
  const groups = PERSON_ROLES.map((role) => ({ role, rows: rows.filter((p) => p.role === role) })).filter((g) => g.rows.length > 0);
  return (
    <section className="transfers__players" aria-labelledby="transfers-players">
      <SectionHead band id="transfers-players" className="transfers__players-title">
        {out ? (
          <>
            {REPLACING}{" "}
            <span className="transfers__replaced">
              <PlayerName team={out.team} name={out.name} />
            </span>
          </>
        ) : (
          WORDS.players
        )}
      </SectionHead>
      <div className="transfers__pin">
        <p className="transfers__note" role="status">
          {note?.refused && <WarnMark />}
          {note?.toast}
        </p>
        <input
          className="transfers__search"
          type="search"
          placeholder={WORDS.search}
          aria-label={WORDS.search}
          value={filters.search}
          onChange={(e) => onFilters({ ...filters, search: e.target.value })}
        />
        <div className="transfers__roles">
          {ROLE_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              className={cx("transfers__role", filters.role === tab.value && "transfers__role--on")}
              aria-pressed={filters.role === tab.value}
              onClick={() => onFilters({ ...filters, role: tab.value })}
            >
              {tab.value !== ALL && <RoleIcon role={tab.value} solid unread />}
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      <div className="transfers__tools">
        <Tool
          name={WORDS.sort}
          chosen={COLUMNS.find((column) => column.sort === filters.sort)!.head}
          items={(Object.keys(SORT_WORDS) as SortKey[]).map((sort) => ({ label: SORT_WORDS[sort], onChoose: () => onFilters({ ...filters, sort }) }))}
        />
        <Tool
          name={WORDS.team}
          chosen={filters.team === ALL ? WORDS.all : filters.team}
          items={[ALL, ...teams].map((team) => ({ label: team === ALL ? WORDS.all : team, onChoose: () => onFilters({ ...filters, team }) }))}
        />
      </div>
      <div className="transfers__heads">
        <span className="transfers__head-player">{WORDS.player}</span>
        {COLUMNS.map(({ sort, head }) => (
          <button key={sort} type="button" className={cx("transfers__head key-bare", filters.sort === sort && "transfers__head--on")} aria-pressed={filters.sort === sort} onClick={() => onFilters({ ...filters, sort })}>
            {head}
          </button>
        ))}
        <span className="transfers__head-week">{week}</span>
      </div>
      <div className="transfers__rows">
        {groups.length === 0 ? (
          <Empty title={WORDS.noPlayers} />
        ) : (
          groups.map(({ role, rows }) => (
            <div key={role} className="transfers__group">
              {filters.role === ALL && (
                <h3 className="transfers__group-role">
                  <RoleIcon role={role} solid unread />
                  {ROLE_NAME[role]}
                </h3>
              )}
              <ul className="transfers__list">
                {rows.map((p) => (
                  <li key={p.id} className={cx("transfers__row", tapped === p.id && "transfers__row--shown")}>
                    <button type="button" className="transfers__who key-bare" aria-pressed={tapped === p.id} onClick={() => onShow(p)}>
                      <ShirtTile team={p.team} size="row" className="transfers__row-shirt" />
                      <PlayerName team={p.team} name={p.name} className="transfers__name" classes={{ bar: "transfers__name-bar" }} />
                      <b className="transfers__row-price num">{formatWon(p.priceWon)}</b>
                      <span className="transfers__sub num">
                        <Figure value={pointsOrNone(p.stats?.points)} unit={WORDS.pts} />
                        <Figure value={orNone(p.stats?.form ?? null, oneDecimal)} className="transfers__form" />
                        <Figure value={orNone(p.stats?.ownedPct ?? null, pct)} unit={WORDS.ownedBy} />
                        <Against opponents={weekAgainst(fixtures, p.team)} />
                      </span>
                    </button>
                    <QuietKey mark="plus" label={keyFor(WORDS.buy, p.name)} onClick={firstClick(() => onBuy(p))} />
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
