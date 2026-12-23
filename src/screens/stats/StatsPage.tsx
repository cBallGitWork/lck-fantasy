import { useId, useState, type ChangeEvent, type ReactNode } from "react";
import { TEAMS, type TeamCode as Code } from "../../fixtures/week3";
import { Cake, type Column, cx, Empty, GoLink, MeDot, money, oneDecimal, PageFrame, PageHead, pct, perGame, pointsOf, PriceMove, score, Table, TabPanel, Tabs, TeamCode, ViewToggle } from "../../parts";
import { cardGo, PATHS } from "../../paths";
import { ROLE_KEYS, ROLE_NAME, RoleIcon, type RoleKey } from "../../rift";
import {
  ALL,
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
  TABS,
  type Figures,
  type Line,
  type SortKey,
  type StatsRow,
  type StatsView,
  type Tab,
} from "./stats";
import { findA, noneFound, pageName, TAB_NAMES, WORDS } from "./words";
import "./stats.css";

type Ranked = StatsRow & { rank: number };

/** Who a tab lists, as its words name him. */
const who = (tab: Tab) => (tab === PLAYERS ? "player" : "coach");

interface StatsPageProps {
  /** The account menu's team name; null for a visitor. */
  account: string | null;
  view: StatsView;
  /** Every player or coach on the chosen tab, over the chosen span, before the filters. */
  rows: readonly StatsRow[];
  spans: readonly { value: string; label: string }[];
  /** A control changed: the new values. */
  onChange: (change: Partial<StatsView>) => void;
}

/** Stats: every player's or coach's stats in one sortable list (docs/design/approved/stats/). */
export function StatsPage({ account, view, rows, spans, onChange }: StatsPageProps) {
  const listed = listRows(rows, view);
  const pages = pageCount(listed.length);
  const page = Math.min(view.page, pages);
  const tabsId = useId();
  return (
    <PageFrame screen="stats" active="stats" account={account}>
      <div className="stats">
        <PageHead title={WORDS.title} hangul={WORDS.hangul} link={{ label: WORDS.priceChanges, go: { to: PATHS.priceChanges } }} />
        <Tabs id={tabsId} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={view.tab} onChoose={(tab) => onChange({ tab })} label={WORDS.tabsLabel} />
        <TabPanel id={tabsId}>
          <Controls view={view} rows={rows} spans={spans} onChange={onChange} />
          {listed.length === 0 ? (
            <Empty title={noneFound(who(view.tab))} />
          ) : (
            <>
              <Table<Ranked>
                columns={columns(view, onChange)}
                rows={pageRows(listed, page)}
                rowKey={(r) => r.id}
                stickyHead
                stickyFirst
                label={TAB_NAMES[view.tab]}
              />
              <div className="stats__foot">
                <span>{pageLabel(listed.length, page)}</span>
                <Pages page={page} pages={pages} onPage={(p) => onChange({ page: p })} />
              </div>
            </>
          )}
        </TabPanel>
      </div>
    </PageFrame>
  );
}

function Controls({ view, rows, spans, onChange }: Omit<StatsPageProps, "account">) {
  const players = view.tab === PLAYERS;
  return (
    <div className="stats__controls">
      {players && (
        <ViewToggle<RoleKey | typeof ALL>
          options={[
            { value: ALL, label: WORDS.all },
            ...ROLE_KEYS.map((role) => ({
              value: role,
              label: (
                <span className="stats__role">
                  <RoleIcon role={role} className="stats__role-icon" />
                  {ROLE_NAME[role]}
                </span>
              ),
            })),
          ]}
          chosen={view.role}
          onChoose={(role) => onChange({ role })}
          label={WORDS.role}
        />
      )}
      <Select
        label={WORDS.team}
        value={view.team}
        options={[{ value: ALL, label: WORDS.all }, ...(Object.keys(TEAMS) as Code[]).map((code) => ({ value: code, label: code }))]}
        onChange={(team) => onChange({ team: team as Code | typeof ALL })}
      />
      <Select
        label={WORDS.maxPrice}
        value={view.maxPrice === null ? ALL : String(view.maxPrice)}
        options={[{ value: ALL, label: WORDS.anyPrice }, ...priceChoices(rows).map((p) => ({ value: String(p), label: money(p) }))]}
        onChange={(price) => onChange({ maxPrice: price === ALL ? null : Number(price) })}
      />
      <Select label={WORDS.span} value={view.span} options={spans} onChange={(span) => onChange({ span })} />
      <ViewToggle<Figures>
        options={FIGURES}
        chosen={view.figures}
        onChoose={(figures) => onChange({ figures })}
        label={WORDS.figuresLabel}
      />
      <span className="stats__gap" />
      <Find label={findA(who(view.tab))} search={view.search} onSearch={(search) => onChange({ search })} />
    </div>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="stats__select">
      <span className="stats__select-label quiet">{label}</span>
      <select className="stats__select-input" value={value} onChange={(e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)}>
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

/** A count as the toggle shows it: as it is, or over games to one decimal. Zero in mid grey. */
function Count({ n, games, figures }: { n: number; games: number; figures: Figures }) {
  return <span className={cx(n === 0 && "stats__zero")}>{figures === PER_GAME ? perGame(n, games) : pointsOf(n)}</span>;
}

/** The list's columns: the name, price and move, form, owned, Pts, then Games and the lines. */
function columns(view: StatsView, onChange: StatsPageProps["onChange"]): Column<Ranked>[] {
  const sortable = (key: SortKey, head: string, cell: Column<Ranked>["cell"], group = false): Column<Ranked> => ({
    key,
    head: (
      <button type="button" className="stats__sort key-bare hit-target" onClick={() => onChange({ sort: key })}>
        {head}
      </button>
    ),
    cell: (r) => (view.sort === key ? <span className="stats__sorted">{cell(r)}</span> : cell(r)),
    figure: true,
    sorted: view.sort === key,
    group,
  });
  const line = ({ key, head }: Line) => sortable(key, head, (r) => <Count n={r.lines[key] ?? 0} games={r.games} figures={view.figures} />);
  const coaches = view.tab === COACHES;
  return [
    {
      key: "name",
      head: <span className={cx("stats__lead-head", coaches && "stats__lead-head--coach")}>{coaches ? WORDS.coach : WORDS.player}</span>,
      cell: (r) => <Lead row={r} />,
      fullText: (r) => r.name,
    },
    sortable("priceM", WORDS.price, (r) => money(r.priceM)),
    { key: "move", head: "", cell: (r) => <PriceMove money={r.moveM} className="stats__move" /> },
    sortable("form", WORDS.form, (r) => oneDecimal(r.form)),
    sortable("ownedPct", WORDS.owned, (r) => pct(r.ownedPct)),
    sortable("points", WORDS.pts, (r) => <Count n={r.points} games={r.games} figures={view.figures} />),
    sortable("games", WORDS.games, (r) => r.games, true),
    ...(coaches ? [sortable(SERIES_SORT, WORDS.series, (r) => (r.series ? score(r.series) : ""))] : []),
    ...linesFor(view.tab).map(line),
  ];
}

/** Rank, role icon (none for a coach: the tab says it), then the name (to his card), team and your dot. */
function Lead({ row }: { row: Ranked }) {
  return (
    <span className="stats__lead">
      <span className="stats__rank num">{row.rank}</span>
      {row.role !== "coach" && <RoleIcon role={row.role} className="stats__lead-icon" />}
      <GoLink go={cardGo(row.id, row.role === "coach")} className="stats__name hover-line hit-target">
        {row.name}
        <Cake name={row.name} />
      </GoLink>
      <small className="stats__team quiet num">
        <TeamCode team={row.team} />
      </small>
      {row.mine && <MeDot />}
    </span>
  );
}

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
    <span className="stats__pages">
      {key(page - 1, "‹", WORDS.pageBefore)}
      {Array.from({ length: pages }, (_, i) => key(i + 1, i + 1, pageName(i + 1), i + 1 === page))}
      {key(page + 1, "›", WORDS.pageAfter)}
    </span>
  );
}
