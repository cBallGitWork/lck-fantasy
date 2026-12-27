import { useId, useState, type ChangeEvent, type ReactNode } from "react";
import {
  Backdrop,
  Cake,
  type Column,
  Crest,
  cx,
  type DeadlineAt,
  Empty,
  GoLink,
  ArrowLink,
  money,
  NONE,
  oneDecimal,
  PageFrame,
  pct,
  perGame,
  pointsOf,
  PriceMove,
  score,
  Table,
  TabPanel,
  Tabs,
  TeamBar,
  Time,
  useDeadline,
  ViewToggle,
  Yours,
} from "../../parts";
import { cardGo, PATHS } from "../../paths";
import { ROLE_KEYS, ROLE_NAME, RoleIcon, type RoleKey } from "../../rift";
import type { MeasureKey } from "../../theme/tokens";
import {
  ALL,
  CAPTAINS,
  COACHES,
  FIGURES,
  linesFor,
  listRows,
  pageCount,
  pageLabel,
  pageRows,
  PER_GAME,
  PLAYERS,
  priceChoices,
  SERIES_SORT,
  sortChoices,
  TABS,
  teamChoices,
  type Figures,
  type Line,
  type SortKey,
  type StatsRow,
  type StatsView,
  type Tab,
} from "./rules";
import { CaptainsTab, type Captains } from "./CaptainsTab";
import { findA, FORM_BEFORE, noneFound, OWNED_AFTER, pageName, rowKey, TAB_NAMES, WORDS } from "./words";
import "./stats.css";
import "./filters.css";
import "./list.css";
import "./rows.css";

type Ranked = StatsRow & { rank: number };

/** Who a tab lists, as its words name him. */
const who = (tab: Tab) => (tab === PLAYERS ? "player" : "coach");

/** The deadline the head counts down to: the next one, the one after it, and the clock; with no clock it stands as given. */
export interface StatsDeadline {
  deadline: DeadlineAt & { countdown: string };
  next: DeadlineAt | null;
  now?: () => number;
}

interface StatsPageProps {
  /** The account menu's team name; null for a visitor. */
  account: string | null;
  view: StatsView;
  /** Every player or coach on the chosen tab, over the chosen span, before the filters. */
  rows: readonly StatsRow[];
  spans: readonly { value: string; label: string }[];
  /** The head's deadline; without one the head is the page's name alone. */
  due?: StatsDeadline;
  /** The Captains tab's week and rows; null before the first count, undefined while it loads. */
  captains?: Captains | null;
  /** A control changed: the new values. */
  onChange: (change: Partial<StatsView>) => void;
}

/**
 * Stats: every player's or coach's stats in one sortable list (docs/design/approved/stats/). The head, its right side
 * the deadline on the region's backdrop; the tabs with Price changes at the row's end; the filters; the list; its pages.
 * On a phone the list is rows, each opening in place to the figures it leaves out.
 */
export function StatsPage({ account, view, rows, spans, due, captains, onChange }: StatsPageProps) {
  const listed = listRows(rows, view);
  const pages = pageCount(listed.length);
  const page = Math.min(view.page, pages);
  const tabsId = useId();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <PageFrame screen="stats" active="stats" account={account}>
      <div className="stats">
        <header className="stats__head">
          <h1 className="stats__title">{WORDS.title}</h1>
          {due && <Due due={due} />}
        </header>
        <div className="stats__bar">
          <Tabs id={tabsId} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={view.tab} onChoose={(tab) => onChange({ tab })} label={WORDS.tabsLabel} display />
          <span className="stats__changes">
            <ArrowLink go={{ to: PATHS.priceChanges }}>{WORDS.priceChanges}</ArrowLink>
          </span>
        </div>
        <TabPanel id={tabsId}>
          {view.tab !== CAPTAINS && <Controls view={view} rows={rows} spans={spans} onChange={onChange} />}
          {view.tab === CAPTAINS ? (
            <CaptainsTab captains={captains} />
          ) : listed.length === 0 ? (
            <Empty title={noneFound(who(view.tab))} />
          ) : (
            <>
              <StatsList view={view} rows={pageRows(listed, page)} open={open} onOpen={(id) => setOpen(toggled(open, id))} onChange={onChange} />
              <div className="stats__foot">
                <span className="stats__of num">{pageLabel(listed.length, page)}</span>
                <Pages page={page} pages={pages} onPage={(p) => onChange({ page: p })} />
              </div>
            </>
          )}
        </TabPanel>
      </div>
    </PageFrame>
  );
}

/** The row open after a press on `id`'s: that one, or none when it was the open one. */
export const toggled = (open: string | null, id: string) => (open === id ? null : id);

/** A countdown's figures with their units, from its words: `9h 45m` is 9 `h`, 45 `m`. */
const figuresOf = (countdown: string) => countdown.split(" ").map((part) => ({ n: part.slice(0, -1), unit: part.slice(-1) }));

/** A countdown under a day has two figures; one with days steps down on a phone, so it stays on the band. */
const HOURS_AND_MINUTES = 2;

/** The head's right side (What binds 1 and 15): on the region's backdrop, `Deadline` over its day and time, then the countdown, the page's head figure. */
function Due({ due }: { due: StatsDeadline }) {
  const { local, countdown } = useDeadline(due.deadline, due.next, due.now);
  const figures = figuresOf(countdown);
  return (
    <div className="stats__scene">
      <Backdrop className="stats__backdrop" />
      <p className="stats__due">
        <span className="stats__label">{WORDS.deadline}</span>{" "}
        <b>
          <Time local={local} sans />
        </b>
      </p>
      {countdown && (
        <p className={cx("stats__count num", figures.length > HOURS_AND_MINUTES && "stats__count--long")}>
          <span className="unseen">{countdown}</span>
          {figures.map(({ n, unit }) => (
            <span key={unit} aria-hidden="true">
              {n}
              <small>{unit}</small>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

/** The filters (What binds 3 and 17): the role strip, Team, Max price and Span, the phone's Sort, Totals or Per game, the search. */
function Controls({ view, rows, spans, onChange }: Pick<StatsPageProps, "view" | "rows" | "spans" | "onChange">) {
  const players = view.tab === PLAYERS;
  return (
    <div className="stats__controls">
      {players && (
        <div className="stats__roles">
          <ViewToggle<RoleKey | typeof ALL>
            options={[
              { value: ALL, label: <span className="stats__role-cell stats__role-cell--all">{WORDS.all}</span> },
              ...ROLE_KEYS.map((role) => ({
                value: role,
                label: (
                  <span className="stats__role-cell">
                    <RoleIcon role={role} className="stats__role-icon" solid unread />
                    {ROLE_NAME[role]}
                  </span>
                ),
              })),
            ]}
            chosen={view.role}
            onChoose={(role) => onChange({ role })}
            label={WORDS.role}
            filled
          />
        </div>
      )}
      <Key
        label={WORDS.team}
        value={view.team}
        options={[{ value: ALL, label: WORDS.all }, ...teamChoices(rows).map((code) => ({ value: code, label: code }))]}
        onChange={(team) => onChange({ team })}
      />
      <Key
        label={WORDS.maxPrice}
        value={view.maxPrice === null ? ALL : String(view.maxPrice)}
        options={[{ value: ALL, label: WORDS.anyPrice }, ...priceChoices(rows).map((p) => ({ value: String(p), label: money(p) }))]}
        onChange={(price) => onChange({ maxPrice: price === ALL ? null : Number(price) })}
      />
      <Key label={WORDS.span} value={view.span} options={spans} onChange={(span) => onChange({ span })} />
      <Key label={WORDS.sort} value={view.sort} options={sortChoices(view.tab)} onChange={(sort) => onChange({ sort })} phone />
      <div className="stats__figures">
        <ViewToggle<Figures> options={FIGURES} chosen={view.figures} onChoose={(figures) => onChange({ figures })} label={WORDS.figuresLabel} filled />
      </div>
      <Find label={findA(who(view.tab))} search={view.search} onSearch={(search) => onChange({ search })} />
    </div>
  );
}

/** A quiet key: its label, then the value it holds, opening the list of its choices. `phone` is drawn on a phone only. */
function Key({
  label,
  value,
  options,
  onChange,
  phone = false,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
  phone?: boolean;
}) {
  return (
    <label className={cx("stats__key", phone && "stats__key--phone")}>
      <span className="stats__label">{label}</span>
      <select className="stats__key-input" value={value} onChange={(e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * The name search. The address holds it, a moment after each letter, so the box shows what was typed until the address
 * has caught up: shown from the address alone, a letter typed mid-word would throw the cursor to the end.
 */
export function Find({ label, search, onSearch }: { label: string; search: string; onSearch: (search: string) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  if (typed === search) setTyped(null);
  return (
    <input
      className="stats__find"
      type="search"
      placeholder={label}
      aria-label={label}
      value={typed ?? search}
      onChange={(e) => {
        setTyped(e.target.value);
        onSearch(e.target.value);
      }}
    />
  );
}

/** The pages (What binds 11 and 20): ‹, a cell for each page, ›, the open one underlined; ‹ and › off at the ends. */
function Pages({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  const key = (to: number, body: ReactNode, label: string, on = false) => {
    const off = to < 1 || to > pages;
    return (
      <button
        key={label}
        type="button"
        className={cx("stats__page num", on && "stats__page--on", off && "key-off")}
        aria-label={label}
        aria-current={on ? "page" : undefined}
        disabled={off}
        onClick={() => onPage(to)}
      >
        {body}
      </button>
    );
  };
  return (
    <nav className="stats__pages" aria-label={WORDS.pages}>
      {key(page - 1, "‹", WORDS.pageBefore)}
      {Array.from({ length: pages }, (_, i) => key(i + 1, i + 1, pageName(i + 1), i + 1 === page))}
      {key(page + 1, "›", WORDS.pageAfter)}
    </nav>
  );
}

/** The widths a line's count takes at 1440 (approved/stats/): K, D and A narrow, a two-word head wide; the rest share what is left. */
const LINE_WIDTH: Readonly<Record<string, MeasureKey>> = {
  kills: "statsColCount",
  deaths: "statsColCount",
  assists: "statsColCount",
  gd15: "statsColCountWide",
  deathless: "statsColCountWide",
  quadra: "statsColCountMid",
};

/** K, D and A, which a phone's opened row writes as one figure (`75/15/66`). */
const KDA = ["kills", "deaths", "assists"];

/** A count as the toggle shows it: as it is, or over games to one decimal. */
const countOf = (n: number, games: number, figures: Figures) => (figures === PER_GAME ? perGame(n, games) : pointsOf(n));

/** A line's count; a zero in quiet ink (What binds 10). */
function Count({ n, games, figures }: { n: number; games: number; figures: Figures }) {
  return <span className={cx(n === 0 && "stats__zero")}>{countOf(n, games, figures)}</span>;
}

/**
 * The list (What binds 4 to 13 and 18 to 19): rank, role icon, the player, price and its move, Form, Owned, Pts, then
 * after a rule Games and the lines; a coach has no role icon and Series before his lines. On a phone each is a row, the
 * sorted figure large at its end, and `open` is the one row opened to the figures it leaves out.
 */
export function StatsList({
  view,
  rows,
  open,
  onOpen,
  onChange,
}: {
  view: StatsView;
  /** One page of the list, each row with its rank. */
  rows: Ranked[];
  /** The id of the row a phone has opened; null for none. */
  open: string | null;
  onOpen: (id: string) => void;
  onChange: (change: Partial<StatsView>) => void;
}) {
  return (
    <Table<Ranked>
      own={cx("stats__table", view.tab === COACHES && "stats__table--coaches")}
      columns={columns(view, open, onOpen, onChange)}
      rows={rows}
      rowKey={(r) => r.id}
      selected={(r) => r.mine}
      rowClass={(r) => cx(r.mine && "stats__row--mine", r.id === open && "stats__row--open")}
      rowBelow={(r) => (r.id === open ? { className: "stats__more", cell: <More row={r} view={view} /> } : undefined)}
      label={TAB_NAMES[view.tab]}
    />
  );
}

/** A column's head with no word on the page, said to a reader. */
const unseenHead = (word: string) => <span className="unseen">{word}</span>;

function columns(view: StatsView, open: string | null, onOpen: (id: string) => void, onChange: (change: Partial<StatsView>) => void): Column<Ranked>[] {
  const sortable = (key: SortKey, head: string, cell: Column<Ranked>["cell"], more: Partial<Column<Ranked>> = {}): Column<Ranked> => {
    const sorted = view.sort === key;
    return {
      key,
      head: (
        <button type="button" className="stats__sort key-bare hit-target" onClick={() => onChange({ sort: key })}>
          {head}
        </button>
      ),
      cell,
      figure: true,
      sorted,
      ...more,
      className: cx(more.className, sorted && "stats__sorted"),
      headClass: cx(sorted && "stats__sorted"),
    };
  };
  /**
   * A figure on the phone's line under the name (What binds 18), with the words a phone's row puts beside it. Sorted by,
   * it keeps its place on that line and stands again, large, in the bar.
   */
  const sub = (key: SortKey, head: string, own: string, width: MeasureKey, figure: (row: Ranked) => string, words: { before?: string; after?: string } = {}) =>
    sortable(
      key,
      head,
      (r) => {
        const shown = figure(r);
        return (
          <>
            {shown === NONE ? shown : <Worded {...words}>{shown}</Worded>}
            {view.sort === key && (
              <span className="stats__big num" aria-hidden="true">
                {shown}
              </span>
            )}
          </>
        );
      },
      { className: cx(own, "stats__sub"), width },
    );
  const line = ({ key, head }: Line) =>
    sortable(key, head, (r) => <Count n={r.lines[key] ?? 0} games={r.games} figures={view.figures} />, { className: "stats__line", width: LINE_WIDTH[key] });
  const coaches = view.tab === COACHES;
  return [
    { key: "rank", head: unseenHead(WORDS.rank), cell: (r) => r.rank, className: "stats__rank num", width: "statsColRank" },
    ...(coaches ? [] : [{ key: "role", head: unseenHead(WORDS.role), cell: (r: Ranked) => <RoleIcon role={r.role} className="stats__icon" solid />, className: "stats__role", width: "statsColRole" as const }]),
    {
      key: "name",
      head: coaches ? WORDS.coach : WORDS.player,
      cell: (r) => <Who row={r} open={r.id === open} onOpen={() => onOpen(r.id)} />,
      className: "stats__who",
      headClass: "stats__who",
      width: "statsColName",
    },
    sub("priceM", WORDS.price, "stats__price", "statsColPrice", (r) => money(r.priceM)),
    { key: "move", head: unseenHead(WORDS.lastMove), cell: (r) => <PriceMove money={r.moveM} className="stats__move" />, className: "stats__move-cell", width: "statsColMove" },
    sub("form", WORDS.form, "stats__form", "statsColForm", (r) => oneDecimal(r.form), { before: FORM_BEFORE }),
    sub("ownedPct", WORDS.owned, "stats__owned", "statsColOwned", (r) => (r.ownedPct === null ? NONE : pct(r.ownedPct)), { after: OWNED_AFTER }),
    sortable("points", WORDS.pts, (r) => countOf(r.points, r.games, view.figures), { className: "stats__pts", width: "statsColPts" }),
    sortable("games", WORDS.games, (r) => r.games, { className: "stats__line", group: true, width: "statsColGames" }),
    ...(coaches ? [sortable(SERIES_SORT, WORDS.series, (r) => (r.series ? score(r.series) : ""), { className: "stats__line" })] : []),
    ...linesFor(view.tab).map(line),
  ];
}

/** A figure a phone's row words (`Form 8.7`, `33% owned`): on a desk its column's head says it, so the words are the
 *  phone's alone. The figure is its own box, so the word can drop on the narrowest phone and leave it standing. */
function Worded({ before, after, children }: { before?: string; after?: string; children: ReactNode }) {
  return (
    <>
      {before && <span className="stats__phone">{before}</span>}
      {before || after ? <span className="stats__worded">{children}</span> : children}
      {after && <span className="stats__phone">{after}</span>}
    </>
  );
}

/**
 * A player or coach (What binds 5 and 18): his team's bar, its crest, the code, then his name in the display face,
 * as the shared name in a line with the crest this list alone has between them; all of it opens his card, read as
 * `T1 Faker`, the crest unread beside its code. He is said yours to a reader. Then the phone's key, which opens the
 * row in place.
 */
function Who({ row, open, onOpen }: { row: Ranked; open: boolean; onOpen: () => void }) {
  return (
    <>
      <GoLink go={cardGo(row.id, row.role === "coach")} className="stats__name hover-line hit-target">
        <span className="stats__team-bar">
          <TeamBar team={row.team} wide />
        </span>
        <span className="stats__crest" aria-hidden="true">
          <Crest team={row.team} size="statsCrest" />
        </span>
        <span className="stats__code">{row.team}</span>
        <span className="stats__handle">{row.name}</span>
        <Cake name={row.name} />
      </GoLink>
      {row.mine && <Yours />}
      <button type="button" className="stats__open key-bare" aria-expanded={open} aria-label={rowKey(row.name, open)} onClick={onOpen}>
        <span aria-hidden="true">›</span>
      </button>
    </>
  );
}

/**
 * A phone's opened row (What binds 19): the figures its row leaves out, as label and figure pairs two across. Games,
 * a player's `K / D / A` as one figure, then each other line; a coach's Series before his lines. Pts leads them when
 * the row's large figure is another column's.
 */
function More({ row, view }: { row: Ranked; view: StatsView }) {
  const count = (n: number) => countOf(n, row.games, view.figures);
  const lines = linesFor(view.tab);
  const kda = lines.filter(({ key }) => KDA.includes(key));
  const pairs: { label: string; figure: string; zero?: boolean }[] = [
    ...(view.sort === "points" ? [] : [{ label: WORDS.pts, figure: count(row.points) }]),
    { label: WORDS.games, figure: String(row.games) },
    ...(kda.length === KDA.length ? [{ label: WORDS.kda, figure: kda.map(({ key }) => count(row.lines[key] ?? 0)).join("/") }] : []),
    ...(row.series ? [{ label: WORDS.series, figure: score(row.series) }] : []),
    ...lines.filter((l) => kda.length !== KDA.length || !kda.includes(l)).map(({ key, head }) => ({ label: head, figure: count(row.lines[key] ?? 0), zero: (row.lines[key] ?? 0) === 0 })),
  ];
  return (
    <dl className="stats__pairs">
      {pairs.map(({ label, figure, zero }) => (
        <div key={label} className="stats__pair">
          <dt>{label}</dt>
          <dd className={cx("num", zero && "stats__zero")}>{figure}</dd>
        </div>
      ))}
    </dl>
  );
}
