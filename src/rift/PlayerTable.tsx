import { useEffect, useRef, type ReactNode } from "react";
import { cx, Empty, firstClick, Flag, formatWon, HEADS, Hint, HINTS, NewsStrip, NONE, Opponents, orNone, pct, PickerKey, PlayerName, pointsOrNone, QuietKey, RatedWeek, SectionHead, ShirtTile, Warning } from "../parts";
import type { ListFacts, ListFilters, ListSort } from "./playerList";
import { RoleIcon } from "./RoleIcon";
import { RoleStrip } from "./RoleStrip";
import { PERSON_ROLES } from "./roles";
import { keyFor, LIST_WORDS, ROLE_NAME, SORT_CHOICES, SORT_WORDS } from "./words";
import "./PlayerTable.css";

/** Each team's series this week, in the order played. */
export type ListSeries = Record<string, readonly { opponent: string; day?: string }[]>;

/** The weeks past this one, each with its short head and every team's series, and how hard each opponent is, 1 to 5 (spec/12, Fixture difficulty). */
export interface WeeksAhead {
  weeks: readonly { head: string; series: ListSeries }[];
  ratings: Readonly<Record<string, number>>;
}

/** The next three weeks of a team, a cell a week: both tables' columns while they show. */
export const RatedWeeks = ({ team, series, ahead }: { team: string; series: ListSeries; ahead: WeeksAhead }) =>
  [series, ...ahead.weeks.map((w) => w.series)].map((week, i) => <RatedWeek key={i} series={week[team] ?? []} ratings={ahead.ratings} />);

/** The columns past the player, each head a key that sorts by it. */
const COLUMNS: { sort: ListSort; head: string }[] = [
  { sort: "price", head: SORT_WORDS.price },
  { sort: "points", head: SORT_WORDS.points },
  { sort: "owned", head: SORT_WORDS.owned },
];

/** A figure in its column, with the word it has before or after it where no head says what it is. */
const Figure = ({ value, name, unit, className }: { value: string; name?: string; unit?: string; className?: string }) => (
  <span className={className}>
    {name && value !== NONE && <span className="player-table__unit">{name} </span>}
    <b>{value}</b>
    {unit && value !== NONE && <span className="player-table__unit"> {unit}</span>}
  </span>
);

/** His figures past his price: points, owned and the week's opponents. `alone`: no heads stand over them, so each carries its word. */
export const PlayerFigures = ({ facts, series, ahead, alone = false }: { facts: ListFacts; series: ListSeries; ahead?: WeeksAhead; alone?: boolean }) => (
  <span className={cx("player-table__figures num", alone && "player-table__figures--alone")}>
    <Figure value={pointsOrNone(facts.points)} name={SORT_WORDS.points} />{" "}
    <Figure value={orNone(facts.ownedPct, pct)} unit={LIST_WORDS.ownedBy} />{" "}
    {ahead === undefined ? (
      <Opponents series={series[facts.team] ?? []} className="player-table__against" />
    ) : (
      <RatedWeeks team={facts.team} series={series} ahead={ahead} />
    )}
  </span>
);

/** Why he can't be picked: small on his row from the start, in full once his `+` is tried. */
export interface RowWarnings {
  tried?: string;
  known?: string;
}

/** Yours: the players already in the squad, their rows greyed with a `×` in the `+`'s place. */
export interface ListYours<P> {
  has: (player: P) => boolean;
  /** `Sell`, `Remove`: the row's `×`, for a reader. */
  word: string;
  onRemove: (player: P) => void;
}

/** A list newly filtered starts at its first row. A desk's rows scroll in their own box, so nothing else moves; on a phone the
 *  page or the sheet scrolls, and a short list would be left behind the search and roles pinned over it. */
function toFirstRow(table: HTMLElement) {
  const part = (name: string) => table.querySelector<HTMLElement>(`.player-table__${name}`)!;
  part("rows").scrollTop = 0;
  const pin = part("pin");
  if (getComputedStyle(pin).position !== "sticky") return;
  const behind = pin.getBoundingClientRect().bottom - part("tools").getBoundingClientRect().top;
  if (behind > 0) (table.closest(".side-over--open") ?? window).scrollBy(0, -behind);
}

/**
 * The list a squad is picked from, Transfers' and the front door's (approved/transfers/, What binds 9 to 11 and 24;
 * approved/front-door/, 10 and 11): its title on the band; the search and Team; the role filter in words; then a table, a
 * ruled row a player, whose heads sort it. On a phone Sort is a menu beside Team, an icon stands over each role, and a row
 * is two lines. Under All roles the rows stand by role. Yours stay in their place, greyed, with `×` to take them out, as
 * FPL's (Craig, 31 Dec 2026); no other row is greyed: one who can't be picked says why on it.
 */
export function PlayerTable<P>({
  id,
  title,
  titleClass,
  said,
  week,
  ahead,
  tool,
  rows,
  factsOf,
  series,
  teams,
  filters,
  onFilters,
  searchId,
  addWord,
  onAdd,
  yours,
  opener,
  warnings,
  dear,
  shown = null,
  under,
}: {
  /** The title's id. */
  id: string;
  title: ReactNode;
  titleClass?: string;
  /** Under the title, over the search: what the page has to say before a pick. */
  said?: ReactNode;
  /** `Week 4`: the head of the week's opponents. */
  week: string;
  /** The weeks past it, while they show. */
  ahead?: WeeksAhead;
  /** A picker of the page's own, before Team. */
  tool?: ReactNode;
  /** The players the filters show (`listed`). */
  rows: readonly P[];
  factsOf: (player: P) => ListFacts;
  series: ListSeries;
  /** The teams the Team filter offers. */
  teams: readonly string[];
  filters: ListFilters;
  onFilters: (filters: ListFilters) => void;
  /** The search field's id, so a page can lead to it. */
  searchId?: string;
  /** `Buy`, `Pick`: the row's `+`, for a reader. */
  addWord: string;
  onAdd: (player: P) => void;
  yours: ListYours<P>;
  /** The key or link his row is, round what stands in it. */
  opener: (player: P, className: string, inside: ReactNode) => ReactNode;
  /** Never asked of yours. */
  warnings: (player: P) => RowWarnings;
  /** Whether he costs more than is left, so his price is a warning; never asked of yours. */
  dear?: (player: P) => boolean;
  /** The tapped player, by his key: his row is framed and `under` is open below it. */
  shown?: string | null;
  under?: (player: P) => ReactNode;
}) {
  const table = useRef<HTMLElement>(null);
  useEffect(() => {
    if (table.current) toFirstRow(table.current);
  }, [filters.role, filters.team, filters.search]);
  // An LEC list leads each player's row with his flag; a coach has none and keeps the flags' gap (spec/16, Flags).
  const flags = rows.some((player) => factsOf(player).nationality !== undefined);
  const groups = PERSON_ROLES.map((role) => ({ role, rows: rows.filter((player) => factsOf(player).role === role) })).filter((group) => group.rows.length > 0);
  const row = (player: P) => {
    const facts = factsOf(player);
    const { key, id: pick = key, name, team, priceWon, news, nationality } = facts;
    const own = yours.has(player);
    const { tried, known }: RowWarnings = own ? {} : warnings(player);
    return (
      <li key={key} className={cx("player-table__row", own && "player-table__row--yours", shown === key && "player-table__row--shown")}>
        {opener(
          player,
          "player-table__who",
          <>
            <ShirtTile team={team} size="row" lowered={own} className="player-table__shirt" />
            <span className="player-table__named">
              {flags && (nationality === undefined ? <span className="player-table__flag" /> : <Flag country={nationality} className="player-table__flag" />)}
              <PlayerName team={team} id={pick} name={name} className="player-table__name" classes={{ bar: "player-table__bar" }} />
              {news && <NewsStrip news={news} className="player-table__news" />}
            </span>{" "}
            <b className="player-table__price num">{!own && dear?.(player) ? <Warning kind="figure">{formatWon(priceWon)}</Warning> : formatWon(priceWon)}</b>{" "}
            <PlayerFigures facts={facts} series={series} ahead={ahead} />
          </>,
        )}
        <QuietKey mark={own ? "cross" : "plus"} label={keyFor(own ? yours.word : addWord, name)} onClick={firstClick(() => (own ? yours.onRemove : onAdd)(player))} />
        {tried !== undefined ? (
          <Warning className="player-table__warned">{tried}</Warning>
        ) : (
          known !== undefined && (
            <Warning kind="small" className="player-table__warned">
              {known}
            </Warning>
          )
        )}
        {shown === key && under?.(player)}
      </li>
    );
  };
  return (
    <section ref={table} className={cx("player-table", ahead && "player-table--ahead", ahead?.weeks.length === 1 && "player-table--two", tool !== undefined && "player-table--tooled")} aria-labelledby={id}>
      <SectionHead band id={id} className={cx("player-table__title", titleClass)}>
        {title}
      </SectionHead>
      <div className="player-table__pin">
        {said && <div className="player-table__said">{said}</div>}
        <input
          id={searchId}
          className="player-table__search"
          type="search"
          placeholder={LIST_WORDS.search}
          aria-label={LIST_WORDS.search}
          value={filters.search}
          onChange={(e) => onFilters({ ...filters, search: e.target.value })}
        />
        <RoleStrip className="player-table__roles" chosen={filters.role} onChoose={(role) => onFilters({ ...filters, role })} />
      </div>
      <div className="player-table__tools">
        <PickerKey fromLeft name={LIST_WORDS.sort} chosen={COLUMNS.find((column) => column.sort === filters.sort)!.head} choices={SORT_CHOICES} onChoose={(sort) => onFilters({ ...filters, sort })} />
        {tool}
        <PickerKey
          name={LIST_WORDS.team}
          chosen={filters.team ?? LIST_WORDS.all}
          choices={[null, ...teams].map((team) => ({ value: team, label: team ?? LIST_WORDS.all }))}
          onChoose={(team) => onFilters({ ...filters, team })}
        />
      </div>
      <div className="player-table__heads">
        <span className="player-table__head-player">{HEADS.player}</span>
        {[week, ...(ahead?.weeks.map(({ head }) => head) ?? [])].map((head) => (
          <span key={head} className="player-table__head-week">
            {ahead ? <Hint line={HINTS.difficulty}>{head}</Hint> : head}
          </span>
        ))}
        {COLUMNS.map(({ sort, head }) => (
          <button key={sort} type="button" className={cx("player-table__head key-bare", filters.sort === sort && "player-table__head--on")} aria-pressed={filters.sort === sort} onClick={() => onFilters({ ...filters, sort })}>
            {head}
          </button>
        ))}
      </div>
      <div className="player-table__rows">
        {groups.length === 0 ? (
          <Empty title={LIST_WORDS.noPlayers} />
        ) : (
          groups.map((group) => (
            <div key={group.role}>
              {filters.role === null && (
                <h3 className="player-table__role">
                  <RoleIcon role={group.role} solid unread />
                  {ROLE_NAME[group.role]}
                </h3>
              )}
              <ul className="player-table__list">{group.rows.map(row)}</ul>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
