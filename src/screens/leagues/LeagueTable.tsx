import { useState, type ReactNode } from "react";
import { ArrowLink, BACK, COPY, Empty, ErrorState, MainAction, Menu, OutlinedKey, Table, ViewToggle, type Column, type MenuItem, useOnline, usePhone, weekName } from "../../parts";
import { helpGo, TIES_RULE } from "../../paths";
import { CopyKey } from "./CopyKey";
import { nameReason } from "./forms";
import "./LeagueHead.css";
import { CalendarMark } from "./LeagueMark";
import { Members } from "./Members";
import { Pager } from "./Pager";
import { QuietKey } from "./QuietKey";
import { COLUMN, OffTable, Standings, TABLE, type Removing } from "./Standings";
import type { CompetitionTabs, LeagueView, OffTableMember, Removable, Standings as StandingsData, TableTab } from "./types";
import { nameCount, seasonLine, weekStartsOn, WORDS } from "./words";

/** A table on its way, or one that didn't come (plate.md, States). */
export type TableStatus = "loading" | "error";

/** The table shown, and turning its tabs and pages. */
export interface TableProps {
  /** The competition's tabs and Overall's groups. */
  competition: CompetitionTabs;
  tab: TableTab;
  onTab: (tab: TableTab) => void;
  /** The table on this tab and page; absent when there is none yet. */
  table?: StandingsData;
  /** Set while the table loads, or when it didn't. */
  status?: TableStatus;
  onRetry: () => void;
  page: number;
  onPage: (page: number) => void;
  onFindMe: () => void;
  /** Find me was pressed: the table shows your row once it is drawn, then says so by `onFound`. */
  finding?: boolean;
  onFound?: () => void;
}

/** What a member, or the maker, can do to a private league. */
export interface LeagueActions {
  /** Copies the league's link; says whether the clipboard took it. */
  onCopyLink: () => Promise<boolean>;
  onRename: (name: string) => void;
  /** A manager picked to remove: the confirm opens. */
  onRemove: (manager: Removable) => void;
  onDelete: () => void;
  onLeave: () => void;
}

/** What the maker is doing in the league's head: nothing, the Admin menu open, renaming, or picking a manager to remove. */
export type MakerMode = "idle" | "admin" | "renaming" | "removing";

/**
 * The open league (approved/leagues/, What binds 3 and 4): its header on one line, the name, what stands beside it and
 * the league's own keys at the right; then which table, a filled segment, with what else chooses the table beside it;
 * then the table. No box round it.
 */
export function LeaguePanel({
  title,
  sub,
  label,
  tabs,
  keys,
  beside,
  children,
}: {
  title: ReactNode;
  sub?: string;
  label: string;
  /** None where the league has one table to show: before its first. */
  tabs?: ReactNode;
  /** The league's own keys, at the header's right: a private league's code, Copy link and Admin. */
  keys?: ReactNode;
  /** What else chooses the table, at the segment's right: Overall's groups. */
  beside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="leagues__league" aria-label={label}>
      <div className="leagues__lhead">
        <h2 className="leagues__league-name display-face">{title}</h2>
        {sub !== undefined && <span className="leagues__league-sub">{sub}</span>}
        {keys && <span className="leagues__keys">{keys}</span>}
      </div>
      {tabs && (
        <div className="leagues__filter">
          <span className="leagues__which">{tabs}</span>
          {beside && <span className="leagues__beside">{beside}</span>}
        </div>
      )}
      <div className="leagues__body">{children}</div>
    </section>
  );
}

/** Which table: the competition's tabs as the look's filled filter, the one shown underlined (What binds 4 and 19). */
export function WhichTable({ competition, tab, onTab }: Pick<TableProps, "competition" | "tab" | "onTab">) {
  return <ViewToggle filled options={competition.tabs} chosen={tab} onChoose={onTab} label={WORDS.table} />;
}

/** Whether two teams one after the other are on the same total. */
const hasTie = (rows: StandingsData["rows"]) => rows.some((row, i) => i > 0 && row.total === rows[i - 1]?.total);

/** Rows a loading table draws, bars where its figures go. */
const LOADING_ROWS = 12;

/** The table, and its pager where it holds more than one page; or its state: on its way, didn't load, or none yet, a private league's members in its place. `tiered`: Overall's season table, with its Tier column. */
export function TableBody({
  league,
  table,
  status,
  onRetry,
  page,
  onPage,
  onFindMe,
  finding,
  onFound,
  tiered = false,
  removing,
  offTable = [],
}: { league: LeagueView; tiered?: boolean; removing?: Removing; offTable?: readonly OffTableMember[] } & Omit<TableProps, "competition" | "tab" | "onTab">) {
  if (status === "loading") return <LoadingTable week={league.week} deadlinePassed={league.deadlinePassed} />;
  if (status === "error") return <ErrorState title={WORDS.tableFailed} line={WORDS.checkConnection} onRetry={onRetry} centre />;
  // While the maker removes, a member with no row yet is listed under the table, or in its place before there is one (#1055).
  const off = removing && offTable.length > 0 && <OffTable members={offTable} removing={removing} />;
  if (!table) {
    if (off) return off;
    const starts = league.startsOn;
    if (league.kind === "private" && league.members) return <Members members={league.members} starts={starts} page={page} onPage={onPage} onFindMe={onFindMe} finding={finding} onFound={onFound} />;
    return starts ? <Empty title={WORDS.noTable} line={weekStartsOn(starts.week, starts.starts)} mark={<CalendarMark />} centre /> : <Empty title={WORDS.noTable} centre />;
  }
  return (
    <>
      <Standings table={table} week={league.week} deadlinePassed={league.deadlinePassed} tiered={tiered} removing={removing} finding={finding} onFound={onFound} />
      {league.kind === "private" && hasTie(table.rows) && <p className="leagues__ties"><ArrowLink go={helpGo(TIES_RULE)}>{WORDS.ties}</ArrowLink></p>}
      {off}
      {table.pages > 1 && <Pager pages={table.pages} page={page} onPage={onPage} onFindMe={onFindMe} />}
    </>
  );
}

/** A table on its way: its heads, and `--bar` bars where each row's figures go (plate.md, States). */
function LoadingTable({ week, deadlinePassed }: { week: number; deadlinePassed: boolean }) {
  const bar = () => <span className="leagues__skel" />;
  const column = (key: keyof typeof COLUMN, head: string): Column<number> => ({ key, head, cell: bar, className: COLUMN[key], headClass: COLUMN[key] });
  const columns: Column<number>[] = [
    column("rank", WORDS.rank),
    column("move", ""),
    column("name", WORDS.team),
    ...(deadlinePassed ? [column("captain", WORDS.captain), column("week", weekName(week))] : []),
    column("total", WORDS.total),
  ];
  return (
    <div role="status" aria-label={WORDS.tableLoading}>
      <Table columns={columns} rows={Array.from({ length: LOADING_ROWS }, (_, i) => i)} rowKey={String} own={`${TABLE} ${TABLE}--lines ${TABLE}--loading`} />
    </div>
  );
}

/**
 * A league that isn't Overall: its name in the header with its season, the split on a split's tab and a private league's first week; for a private
 * league its code, Copy link, and Admin ▾ for the maker or Leave for a member; the competition's tabs; the table. The maker renames in place in the
 * header, and removes a manager by a Remove key on each row, Done in Admin's place.
 */
export function LeagueTable({
  league,
  nameMax,
  actions,
  startMode = "idle",
  picked,
  offTable,
  onRemoving,
  ...table
}: {
  league: Exclude<LeagueView, { kind: "overall" }>;
  /** The longest name Rename takes. */
  nameMax: number;
  actions: LeagueActions;
  /** For the maker: the members with no row on this table yet, whom Remove a manager reaches too. */
  offTable?: readonly OffTableMember[];
  /** Said as Remove a manager opens and closes, so `offTable` is read only while it is open (#1169). */
  onRemoving?: (removing: boolean) => void;
  /** What the maker is doing as it opens (the pictures' admin, rename and remove-pick). */
  startMode?: MakerMode;
  /** The manager picked to remove, filled behind the confirm. */
  picked?: string;
} & TableProps) {
  const [mode, keepMode] = useState<MakerMode>(startMode);
  const setMode = (next: MakerMode) => {
    keepMode(next);
    if ((next === "removing") !== (mode === "removing")) onRemoving?.(next === "removing");
  };
  const renaming = mode === "renaming";
  // On a phone the name being typed has the header to itself.
  const phone = usePhone();
  const title = renaming ? (
    <RenameField
      name={league.name}
      maxLength={nameMax}
      onDone={(next) => {
        setMode("idle");
        if (next) actions.onRename(next);
      }}
    />
  ) : (
    // A name is the manager's own text: isolated, so a right-to-left mark in it never turns the line after it (LG-807).
    <bdi>{league.name}</bdi>
  );
  // A visitor reads the table and nothing more: joining needs the code, which only members are shown (spec/08).
  const keys =
    league.kind === "private" && league.role !== "visitor" && !(renaming && phone) ? (
      <>
        <span className="leagues__code num">{league.code}</span>
        <span className="leagues__key-copy">
          <CopyKey quiet onCopy={actions.onCopyLink}>
            {COPY.link}
          </CopyKey>
        </span>
        <span className="leagues__key-own">
          {league.role === "member" ? (
            <QuietKey onClick={actions.onLeave}>{WORDS.leave}</QuietKey>
          ) : mode === "removing" ? (
            <QuietKey onClick={() => setMode("idle")}>{WORDS.done}</QuietKey>
          ) : (
            <Menu label={WORDS.admin} className="leagues__quiet quiet-box" items={adminItems(actions, setMode)} startOpen={mode === "admin"} />
          )}
        </span>
      </>
    ) : undefined;
  // Before its first table a league shows who is in it, and the strip over them says the week it starts.
  const early = league.kind === "private" && league.members !== undefined;
  return (
    <LeaguePanel
      title={title}
      sub={renaming ? undefined : seasonLine(table.competition, table.tab, league.kind === "private" && !early ? league.scoringFrom : undefined)}
      label={league.name}
      tabs={early ? undefined : <WhichTable {...table} />}
      keys={keys}
    >
      <TableBody league={league} removing={mode === "removing" ? { onPick: actions.onRemove, picked } : undefined} offTable={offTable} {...table} />
    </LeaguePanel>
  );
}

/** The maker's Admin menu: Rename edits the name in place; Remove a manager puts a Remove key on each row; Delete league… opens its sheet. */
export const adminItems = (actions: LeagueActions, setMode: (mode: MakerMode) => void): MenuItem[] => [
  { label: WORDS.rename, onChoose: () => setMode("renaming") },
  { label: WORDS.removeManager, onChoose: () => setMode("removing") },
  { label: WORDS.deleteLeague, onChoose: actions.onDelete, apart: true },
];

/** Rename, in place in the header: the name as a box with its count, then Save and Back. Enter saves, Esc goes back. A blank name is refused, as Create refuses it; an unchanged one keeps the old. */
export function RenameField({ name, maxLength, onDone }: { name: string; maxLength: number; onDone: (name: string | null) => void }) {
  const [value, setValue] = useState(name);
  const refused = nameReason(value);
  const online = useOnline();
  const save = () => {
    // Enter sends nothing while the connection is down, as Save is off (spec/12).
    if (refused || !online) return;
    const next = value.trim();
    onDone(next !== name ? next : null);
  };
  return (
    <span className="leagues__rename">
      <span className="leagues__rename-box">
        <input
          aria-label={WORDS.leagueName}
          value={value}
          maxLength={maxLength}
          autoFocus
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") onDone(null);
          }}
        />
        <small className="num">{nameCount(value.length, maxLength)}</small>
      </span>
      <MainAction sends disabledReason={refused} onClick={save}>
        {WORDS.save}
      </MainAction>
      <OutlinedKey onClick={() => onDone(null)}>{BACK}</OutlinedKey>
    </span>
  );
}
