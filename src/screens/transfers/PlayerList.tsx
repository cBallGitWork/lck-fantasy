import { cx, Empty, firstClick, formatWon, Menu, NONE, orNone, OutlinedKey, pct, PlayerName, pointsOrNone, QuietKey, QuietMark, SectionHead, VERSUS, Warning } from "../../parts";
import { keyFor, PERSON_ROLES, ROLE_NAME, RoleIcon, SORT_WORDS, type SortKey, type SquadSlot } from "../../rift";
import { ALL, listRows, type ListFilters, type RoleFilter } from "./list";
import { inSlot, outOf, type ListPlayer, type Plan, type SquadPlayer } from "./plan";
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
  <span>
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

/** His figures under his name: `27 pts`, `3% owned`, `v T1, DK`. */
const Figures = ({ player: p, fixtures }: { player: ListPlayer; fixtures: Record<string, Fixture[]> }) => (
  <span className="transfers__sub num">
    <span>
      <b>{pointsOrNone(p.stats?.points)}</b>
      {p.stats && p.stats.points !== null && <> {WORDS.pts}</>}
    </span>
    <span>
      <b>{orNone(p.stats?.ownedPct ?? null, pct)}</b>
      {p.stats && p.stats.ownedPct !== null && <> {WORDS.ownedBy}</>}
    </span>
    <Against opponents={weekAgainst(fixtures, p.team)} />
  </span>
);

/**
 * The player list, the right column (approved/transfers/, What binds 9 to 11 and 24): its title, `Replacing` or
 * `Players`; while someone is sold, him and his figures, so the two can be weighed, and his way back; what the next buy
 * costs where it takes a hit; the search; the role filter in words, an icon over each on a phone; Sort and Team on one
 * line; then a ruled row a player. Under All roles the rows stand by role. None greyed, your own left out, no price
 * arrows: one who can't be bought says why on his row. A row shows his card.
 */
export function PlayerList({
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
  onFilters,
  onShow,
  onBuy,
}: {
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
  /** The tapped player, whose row is marked. */
  tapped: string | null;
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
          chosen={SORT_WORDS[filters.sort]}
          items={(Object.keys(SORT_WORDS) as SortKey[]).map((sort) => ({ label: SORT_WORDS[sort], onChoose: () => onFilters({ ...filters, sort }) }))}
        />
        <Tool
          name={WORDS.team}
          chosen={filters.team === ALL ? WORDS.all : filters.team}
          items={[ALL, ...teams].map((team) => ({ label: team === ALL ? WORDS.all : team, onChoose: () => onFilters({ ...filters, team }) }))}
        />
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
                      <PlayerName team={p.team} name={p.name} />
                      <b className="transfers__row-price num">
                        {slot && bank !== null && p.priceWon > bank ? <Warning kind="figure">{formatWon(p.priceWon)}</Warning> : formatWon(p.priceWon)}
                      </b>
                      <Figures player={p} fixtures={fixtures} />
                    </button>
                    <QuietKey mark="plus" label={keyFor(WORDS.buy, p.name)} onClick={firstClick(() => onBuy(p))} />
                    <RowWarning tried={warned?.id === p.id ? warned.text : undefined} known={refusedWhy(p)} />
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
