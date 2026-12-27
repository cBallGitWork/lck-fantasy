import { useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { browserZone, useDevState } from "../../parts";
import { leagueGo, PATHS } from "../../paths";
import {
  BAD_CODE,
  COMPETITION,
  JOINABLE,
  LEAGUES,
  MY_LEAGUES_NOW,
  NEW_LEAGUE,
  NEW_LEAGUE_TABLES,
  NEW_TABLE,
  OPEN_LEAGUE_ID,
  PICTURE_LEAGUE_ID,
  PRIVATE_LEAGUE_CAP,
  REMOVE_PICK,
  REMOVED_FROM,
  SCORING_WEEKS,
} from "./fixtures";
import { useNote } from "./arrival";
import { copyLink } from "./CopyKey";
import type { LeagueActions, MakerMode, TableStatus } from "./LeagueTable";
import { DELETED, ELSEWHERE, READABLE } from "./otherLeagues";
import {
  capReason,
  freeCode,
  joinBoxCode,
  joinLine,
  joinOutcome,
  makeLeague,
  openedAt,
  privateCount,
  removeManager,
  renameLeague,
  withLeague,
  withoutLeague,
  type MyLeagues,
  type NewLeagueOpens,
  type OpenForm,
} from "./rules";
import { AT_CAP, BEFORE_DEADLINE, NO_PRIVATE, SOON, SOON_ID, UNRANKED } from "./stateFixtures";
import { FIRST_PAGE, tableKey, type OverallGroup, type PrivateEntry, type TableTab } from "./types";
import { useSheet } from "./useSheet";
import { WORDS } from "./words";

/**
 * The made-up leagues, kept here so a league made or left survives the move between `/leagues` and
 * `/leagues/$leagueId`, two routes that each mount this screen. The backend holds them once wired (#38).
 */
let kept: MyLeagues = MY_LEAGUES_NOW;

/** A picture's state (docs/design/approved/leagues/README.md): a sheet, the maker's mode, the leagues as they stand, the table's state, the league open. */
interface DevLeagues {
  form?: OpenForm;
  mode?: MakerMode;
  mine?: MyLeagues;
  status?: TableStatus;
  joinCode?: string;
  /** The code in the Join box found nothing (join-bad). */
  joinBad?: boolean;
  open?: string;
  /** The open league's maker deleted it as you view it (deleted). */
  deleted?: ReadonlySet<string>;
}

/** How a league made here opens: with its maker's tables from this week, or no table till a later first week starts (spec/08). */
const newLeagueOpens = (scoringFrom: number): NewLeagueOpens => {
  const startsOn = SCORING_WEEKS.find((w) => w.week === scoringFrom && w.week > NEW_TABLE.week);
  return startsOn ? { startsOn } : { tables: NEW_LEAGUE_TABLES };
};

/** The Remove pictures' picked row, as the confirm opens on it. */
const removePicked: OpenForm = REMOVE_PICK ? { kind: "remove", id: PICTURE_LEAGUE_ID, managerId: REMOVE_PICK.managerId, teamName: REMOVE_PICK.teamName } : null;

/**
 * The made-up Week 3's leagues as the page draws them, and what each key does: the league the address opens, its
 * table's tab, group and page, the sheet open over it, and making, joining, leaving, deleting and removing.
 * In dev, `?state=` opens a picture's state (`LeaguesScreen`).
 */
export function useLeagues() {
  const params = useParams({ strict: false });
  const navigate = useNavigate();
  const dev = useDevState<DevLeagues>({
    admin: { mode: "admin" },
    rename: { mode: "renaming" },
    "remove-pick": { mode: "removing" },
    remove: { mode: "removing", form: removePicked },
    create: { form: { kind: "create" } },
    created: { form: { kind: "created", league: makeLeague(NEW_LEAGUE.name, SCORING_WEEKS[0].week, NEW_LEAGUE.code, NEW_TABLE, newLeagueOpens(SCORING_WEEKS[0].week)).view } },
    join: { form: { kind: "join" }, joinCode: JOINABLE[0]?.view.code },
    "join-bad": { form: { kind: "join" }, joinCode: BAD_CODE, joinBad: true },
    delete: { form: { kind: "delete", id: params.leagueId ?? PICTURE_LEAGUE_ID } },
    leave: { form: { kind: "leave", id: params.leagueId ?? PICTURE_LEAGUE_ID } },
    cap: { mine: AT_CAP },
    none: { mine: NO_PRIVATE, open: "overall" },
    soon: { mine: SOON, open: SOON_ID },
    loading: { status: "loading" },
    error: { status: "error" },
    before: { mine: BEFORE_DEADLINE, open: "overall" },
    unranked: { mine: UNRANKED, open: "overall" },
    deleted: { mine: withoutLeague(MY_LEAGUES_NOW, PICTURE_LEAGUE_ID), open: PICTURE_LEAGUE_ID, deleted: new Set([PICTURE_LEAGUE_ID]) },
  });
  const leagueId = params.leagueId ?? dev?.open ?? OPEN_LEAGUE_ID;
  const linkedCode = params.code;
  const [mine, setMineState] = useState(dev?.mine ?? kept);
  const setMine = (next: MyLeagues) => {
    kept = next;
    setMineState(next);
  };
  const opened = openedAt(mine, READABLE, dev?.deleted ?? DELETED, leagueId);
  // An address naming no league shows that, never another league's table under it (plate.md, States: Empty).
  const noSuchLeague = opened.kind === "none" && params.leagueId !== undefined;
  const league = "view" in opened ? opened.view : (mine.views[OPEN_LEAGUE_ID] ?? LEAGUES.overall!);
  const [note, setNote] = useNote(opened.kind === "deleted");
  const [tabs, setTabs] = useState<Record<string, TableTab>>({});
  const [chosenGroup, setGroup] = useState<OverallGroup | null>(null);
  const group = league.kind === "overall" ? (chosenGroup ?? league.openGroup) : undefined;
  const [pages, setPages] = useState<Record<string, number>>({});
  const page = pages[league.id] ?? FIRST_PAGE;
  const setPage = (next: number) => setPages({ ...pages, [league.id]: next });
  const [status, setStatus] = useState(dev?.status);
  const { form, open, close } = useSheet(leagueId, dev?.form ?? (linkedCode ? { kind: "join" } : null));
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
    if (capReason(privates.count, privates.cap)) return false;
    const made = makeLeague(name, scoringFrom, freeCode(NEW_LEAGUE.code, mine), NEW_TABLE, newLeagueOpens(scoringFrom));
    add(made);
    open({ kind: "created", league: made.view });
    return true;
  };
  const join = (codeOrLink: string) => {
    const outcome = joinOutcome(mine, JOINABLE, REMOVED_FROM, ELSEWHERE, codeOrLink);
    if (outcome.kind === "refused") {
      setJoinError(joinLine(outcome.refused, browserZone()));
      return false;
    }
    setJoinError(undefined);
    close();
    if (outcome.kind === "open") {
      void navigate(leagueGo(outcome.id));
      return true;
    }
    if (capReason(privates.count, privates.cap)) return false;
    add(outcome.entry);
    return true;
  };
  const closeJoin = () => {
    setJoinError(undefined);
    close();
  };
  const remove = (id: string, managerId: string) => {
    setMine(removeManager(mine, id, managerId));
    close();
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
  const onGroup = (next: OverallGroup) => {
    setGroup(next);
    setPage(FIRST_PAGE);
  };
  const actions: LeagueActions = {
    onCopyLink: () => copyLink(league),
    onRename: (name) => setMine(renameLeague(mine, league.id, name)),
    onRemove: (row) => open({ kind: "remove", id: league.id, managerId: row.managerId, teamName: row.teamName }),
    onDelete: () => open({ kind: "delete", id: league.id }),
    onLeave: () => open({ kind: "leave", id: league.id }),
  };
  const summary = mine.list.find((l) => l.id === league.id);

  return {
    mine,
    league,
    noSuchLeague,
    summary,
    privates,
    group,
    onGroup,
    table,
    actions,
    startMode: dev?.mode,
    form,
    open,
    close,
    joinCode: joinBoxCode(linkedCode, dev?.joinCode),
    joinError,
    create,
    join,
    closeJoin,
    drop,
    remove,
    note,
    clearNote: () => setNote(undefined),
  };
}
