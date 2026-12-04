import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { leagueGo, leagueJoinGo, PATHS, pathTo } from "../../paths";
import { copy } from "./CopyKey";
import { COMPETITION, JOINABLE, LEAGUES, MY_LEAGUES_NOW, NEW_LEAGUE, NEW_LEAGUE_TABLES, NEW_TABLE, OPEN_LEAGUE_ID, PRIVATE_LEAGUE_CAP, REMOVED_FROM, SCORING_WEEKS } from "./fixtures";
import type { LeagueActions, MakerMode, TableStatus } from "./LeagueTable";
import {
  capReason,
  freeCode,
  joinOutcome,
  makeLeague,
  privateCount,
  removeManager,
  renameLeague,
  withLeague,
  withoutLeague,
  type MyLeagues,
  type NewLeagueOpens,
  type OpenForm,
} from "./rules";
import { tableKey, type OverallGroup, type PrivateEntry, type TableTab } from "./types";
import { WORDS } from "./words";

/** The page the made-up tables are: the top rows and the rows round yours. */
const FIRST_PAGE = 1;

/**
 * The made-up leagues, kept here so a league made or left survives the move between `/leagues` and
 * `/leagues/$leagueId`, two routes that each mount this screen. The backend holds them once wired (#38).
 */
let kept: MyLeagues = MY_LEAGUES_NOW;

/** A private league's link, as Copy link gives it: it opens Join a league with the code in (spec/08). */
const joinLink = (code: string) => new URL(pathTo(leagueJoinGo(code)), location.origin).href;

/** A picture's state (docs/design/approved/leagues/README.md): a sheet, the maker's mode, the leagues as they stand, the table's state, the league open. */
export interface DevLeagues {
  form?: OpenForm;
  mode?: MakerMode;
  mine?: MyLeagues;
  status?: TableStatus;
  joinCode?: string;
  /** The code in the Join box found nothing (join-bad). */
  joinBad?: boolean;
  open?: string;
}

/** How a league made here opens: with its maker's tables from this week, or no table till a later first week starts (spec/08). */
export const newLeagueOpens = (scoringFrom: number): NewLeagueOpens => {
  const startsOn = SCORING_WEEKS.find((w) => w.week === scoringFrom && w.week > NEW_TABLE.week);
  return startsOn ? { startsOn } : { tables: NEW_LEAGUE_TABLES };
};

/**
 * Leagues' state and what its keys do: your leagues, the league open and its table's tab, group and page, the sheet open
 * over it, and making, joining, leaving, deleting, renaming and removing. `leagueId` and `linkedCode` come from the address.
 */
export function useLeagues({ leagueId: named, linkedCode, dev }: { leagueId?: string; linkedCode?: string; dev?: DevLeagues }) {
  const navigate = useNavigate();
  const leagueId = named ?? dev?.open ?? OPEN_LEAGUE_ID;
  const [mine, setMineState] = useState(dev?.mine ?? kept);
  const setMine = (next: MyLeagues) => {
    kept = next;
    setMineState(next);
  };
  // An address naming no league of yours shows that, never another league's table under it (plate.md, States: Empty).
  const noSuchLeague = mine.views[leagueId] === undefined && named !== undefined;
  const league = mine.views[leagueId] ?? mine.views[OPEN_LEAGUE_ID] ?? LEAGUES.overall!;
  const [tabs, setTabs] = useState<Record<string, TableTab>>({});
  const [chosenGroup, setChosenGroup] = useState<OverallGroup | null>(null);
  const group = league.kind === "overall" ? (chosenGroup ?? league.openGroup) : undefined;
  const [pages, setPages] = useState<Record<string, number>>({});
  const page = pages[league.id] ?? FIRST_PAGE;
  const setPage = (next: number) => setPages({ ...pages, [league.id]: next });
  const [status, setStatus] = useState(dev?.status);
  // A sheet belongs to the league it opened over, so Open league, moving to another, closes it.
  const [sheet, setSheet] = useState<{ on: string; form: OpenForm }>({ on: leagueId, form: dev?.form ?? (linkedCode ? { kind: "join" } : null) });
  const form = sheet.on === leagueId ? sheet.form : null;
  const open = (next: OpenForm) => setSheet({ on: leagueId, form: next });
  const close = () => open(null);
  const [joinError, setJoinError] = useState<string | undefined>(dev?.joinBad ? WORDS.noSuchCode : undefined);
  const privates = { count: privateCount(mine), cap: PRIVATE_LEAGUE_CAP };

  const add = (entry: PrivateEntry) => setMine(withLeague(mine, entry));
  // A league left or deleted gives way to Overall, the address with it.
  const drop = (id: string) => {
    setMine(withoutLeague(mine, id));
    close();
    void navigate({ to: PATHS.leagues });
  };
  const create = (name: string, scoringFrom: number) => {
    if (capReason(privates.count, privates.cap)) return;
    const made = makeLeague(name, scoringFrom, freeCode(NEW_LEAGUE.code, mine), NEW_TABLE, newLeagueOpens(scoringFrom));
    add(made);
    open({ kind: "created", league: made.view });
  };
  const join = (codeOrLink: string) => {
    const outcome = joinOutcome(mine, JOINABLE, REMOVED_FROM, codeOrLink);
    if (outcome.kind === "none") return setJoinError(WORDS.noSuchCode);
    setJoinError(undefined);
    close();
    if (outcome.kind === "open") return void navigate(leagueGo(outcome.id));
    if (capReason(privates.count, privates.cap)) return;
    add(outcome.entry);
  };
  const closeJoin = () => {
    setJoinError(undefined);
    close();
  };
  const remove = (id: string, managerId: string) => {
    setMine(removeManager(mine, id, managerId));
    close();
  };
  const setGroup = (next: OverallGroup) => {
    setChosenGroup(next);
    setPage(FIRST_PAGE);
  };

  const tab = tabs[league.id] ?? league.openTab;
  const table = {
    competition: COMPETITION,
    tab,
    onTab: (next: TableTab) => {
      setTabs({ ...tabs, [league.id]: next });
      setPage(FIRST_PAGE);
    },
    table: page === FIRST_PAGE ? league.tables[tableKey(COMPETITION, tab, group)] : undefined,
    status,
    onRetry: () => setStatus(undefined),
    page,
    onPage: setPage,
    onFindMe: () => setPage(FIRST_PAGE),
  };
  const actions: LeagueActions = {
    onCopyLink: () => (league.kind === "private" ? copy("Copy link", joinLink(league.code)) : Promise.resolve(false)),
    onRename: (name) => setMine(renameLeague(mine, league.id, name)),
    onRemove: (row) => open({ kind: "remove", id: league.id, managerId: row.managerId, teamName: row.teamName }),
    onDelete: () => open({ kind: "delete", id: league.id }),
    onLeave: () => open({ kind: "leave", id: league.id }),
  };
  const copyCode = (code: string) => copy("Copy code", code);
  const copyLink = (code: string) => copy("Copy link", joinLink(code));
  const summary = mine.list.find((l) => l.id === league.id);

  return { mine, league, noSuchLeague, group, setGroup, table, actions, summary, privates, form, open, close, create, join, joinError, closeJoin, drop, remove, copyCode, copyLink };
}
