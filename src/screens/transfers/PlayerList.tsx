import type { ReactNode } from "react";
import { cx, Empty, firstClick, formatWon, Menu, NONE, oneDecimal, orNone, OutlinedKey, pct, PlayerName, pointsOrNone, QuietKey, QuietMark, SectionHead, ShirtTile, VERSUS, Warning } from "../../parts";
import { keyFor, PERSON_ROLES, ROLE_NAME, RoleIcon, SORT_WORDS, type SortKey, type SquadSlot } from "../../rift";
import { ALL, listRows, type ListFilters, type ListSort, type RoleFilter } from "./list";
import { inSlot, outOf, type ListPlayer, type Plan, type SquadPlayer } from "./rules";
import { Bank } from "./Money";
import { weekAgainst, type Fixture } from "./weekAgainst";
import { REPLACING, WORDS } from "./words";

/** The search field's id, so the page can lead to it. */
export const SEARCH_ID = "transfers-search";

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

/** Why he can't be bought: small on his row from the start, in full once his `+` is tried. */
function RowWarning({ tried, known }: { tried?: string; known?: string }) {
  if (tried !== undefined) return <Warning className="transfers__row-warned">{tried}</Warning>;
  return known === undefined ? null : (
    <Warning kind="small" className="transfers__row-warned">
      {known}
    </Warning>
  );
}

/** The columns past the player, each head a key that sorts by it. */
const COLUMNS: { sort: ListSort; head: string }[] = [
  { sort: "price", head: WORDS.price },
  { sort: "points", head: WORDS.points },
  { sort: "form", head: WORDS.form },
  { sort: "owned", head: WORDS.owned },
];

/** A figure in its column, with the word it has where no head says what it is. */
const Figure = ({ value, unit, className }: { value: string; unit?: string; className?: string }) => (
  <span className={className}>
    <b>{value}</b>
    {unit && value !== NONE && <span className="transfers__unit"> {unit}</span>}
  </span>
);

/** His figures past his price: points, form where a head names it, owned and the week's opponents. */
const Figures = ({ player: p, fixtures, form }: { player: ListPlayer; fixtures: Record<string, Fixture[]>; form?: boolean }) => (
  <span className="transfers__sub num">
    <Figure value={pointsOrNone(p.stats?.points)} unit={WORDS.pts} />
    {form && <Figure value={orNone(p.stats?.form ?? null, oneDecimal)} className="transfers__form" />}
    <Figure value={orNone(p.stats?.ownedPct ?? null, pct)} unit={WORDS.ownedBy} />
    <Against opponents={weekAgainst(fixtures, p.team)} />
  </span>
);

/**
 * The player list, the right column (approved/transfers/, What binds 9 to 11 and 24): its title, `Replacing` or
 * `Players`; while someone is sold, him and his figures, so the two can be weighed, and his way back; what the next buy
 * costs where it takes a hit; the search and Team; the role filter in words; then a table, a ruled row a player, whose
 * heads sort it. On a phone Sort is a menu beside Team, an icon stands over each role, and a row is two lines. Under All
 * roles the rows stand by role. None greyed, your own left out, no price arrows: one who can't be bought says why on his
 * row. A row opens his card under it.
 */
export function PlayerList({
  week,
  squad,
  players,
  fixtures,
  teams,
  plan,
  filters,
  warned,
  bank,
  free,
  cost,
  refusedWhy,
  costs,
  over,
  onClose,
  onBack,
  tapped,
  cardOf,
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
  /** Why a `+` was refused, on the row it was pressed on. */
  warned: { id: string; text: string } | null;
  bank: number | null;
  free: string | number;
  cost: string | number;
  /** Why each player can't be bought into the open slot, where he can't: said on his row before he is tried. */
  refusedWhy: (player: ListPlayer) => string | undefined;
  /** What the next buy costs, where it takes a hit. */
  costs?: string;
  /** Over the budget, by how much. */
  over?: string;
  /** Back to the squad, where the list stands over the page. */
  onClose: () => void;
  onBack: (slot: SquadSlot) => void;
  /** The tapped player: his row is framed and his card open under it. */
  tapped: string | null;
  cardOf: (player: ListPlayer) => ReactNode;
  onFilters: (filters: ListFilters) => void;
  onShow: (player: ListPlayer) => void;
  onBuy: (player: ListPlayer) => void;
}) {
  const rows = listRows(squad, plan, players, filters);
  const slot = plan.replacing && inSlot(squad, plan, plan.replacing) === null ? plan.replacing : null;
  const out = slot ? outOf(squad, slot) : undefined;
  const groups = PERSON_ROLES.map((role) => ({ role, rows: rows.filter((p) => p.role === role) })).filter((g) => g.rows.length > 0);
  return (
    <section className="transfers__players" aria-labelledby="transfers-players">
      <SectionHead band id="transfers-players" className="transfers__players-title">
        {out ? REPLACING : WORDS.players}
        <button type="button" className="transfers__band-key key-bare" onClick={onClose}>
          {WORDS.close} <span aria-hidden="true">✕</span>
        </button>
      </SectionHead>
      <div className="transfers__pin">
        <div className="transfers__said">
          {slot && out && (
            <div className="transfers__leaving">
              <span className="transfers__leaving-who">
                <PlayerName team={out.team} name={out.name} />
                <b className="transfers__row-price num">{formatWon(out.priceWon)}</b>
                <Figures player={out} fixtures={fixtures} />
              </span>
              <OutlinedKey quiet className="transfers__put-back" onClick={firstClick(() => onBack(slot))}>
                <QuietMark mark="back" /> {WORDS.putBack}
              </OutlinedKey>
              {warned?.id === out.id && <Warning className="transfers__row-warned">{warned.text}</Warning>}
            </div>
          )}
          <p className="transfers__can-spend">
            <span>
              {WORDS.bank} <Bank bank={bank} />
            </span>
            <span>
              {WORDS.freeShort} <b className="num">{free}</b>
            </span>
            <span>
              {WORDS.cost} <b className="num">{cost}</b>
            </span>
          </p>
          {costs && (
            <Warning>
              {WORDS.noneFree} {costs}
            </Warning>
          )}
          {over && <Warning>{over}</Warning>}
        </div>
        <input
          id={SEARCH_ID}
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
                    <button type="button" className="transfers__who key-bare" aria-expanded={tapped === p.id} onClick={() => onShow(p)}>
                      <ShirtTile team={p.team} size="row" className="transfers__row-shirt" />
                      <PlayerName team={p.team} name={p.name} className="transfers__name" classes={{ bar: "transfers__name-bar" }} />
                      <b className="transfers__row-price num">
                        {slot && bank !== null && p.priceWon > bank ? <Warning kind="figure">{formatWon(p.priceWon)}</Warning> : formatWon(p.priceWon)}
                      </b>
                      <Figures form player={p} fixtures={fixtures} />
                    </button>
                    <QuietKey mark="plus" label={keyFor(WORDS.buy, p.name)} onClick={firstClick(() => onBuy(p))} />
                    <RowWarning tried={warned?.id === p.id ? warned.text : undefined} known={refusedWhy(p)} />
                    {tapped === p.id && cardOf(p)}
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
