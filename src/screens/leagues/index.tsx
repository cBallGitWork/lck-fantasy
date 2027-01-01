import { useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { SIGNED_IN } from "../../fixtures/week3";
import { Empty, Toast, useAddressTab, useDevState, useZone } from "../../parts";
import { leagueGo, PATHS } from "../../paths";
import {
  BAD_CODE,
  COMPETITION,
  EARLY_SELF,
  JOINABLE,
  LEAGUE_NAME_MAX,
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
  tablePageOf,
} from "./fixtures";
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
} from "./forms";
import { LeagueList } from "./LeagueList";
import { LeaguesPage } from "./LeaguesPage";
import { LeagueTable, type LeagueActions, type MakerMode, type TableStatus } from "./LeagueTable";
import { DELETED, ELSEWHERE, READABLE } from "./otherLeagues";
import { OverallTable } from "./OverallTable";
import { useNote } from "./arrival";
import { copyCode, copyLink } from "./CopyKey";
import { pageWithMe } from "./server";
import { ServerLeagues } from "./ServerLeagues";
import { CreatedSheet, CreateSheet, DeleteSheet, JoinSheet, LeaveSheet, RemoveSheet } from "./Sheets";
import { AT_CAP, BEFORE_DEADLINE, IN_LEGEND, NO_PRIVATE, SOON, SOON_ID, UNRANKED } from "./stateFixtures";
import { FIRST_PAGE, tableKey, type OverallGroup, type PrivateEntry, type TableTab } from "./types";
import { useFinding } from "./useFindMe";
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
  return startsOn ? { startsOn, members: [EARLY_SELF] } : { tables: NEW_LEAGUE_TABLES };
};

/** The Remove pictures' picked row, as the confirm opens on it. */
const removePicked: OpenForm = REMOVE_PICK ? { kind: "remove", id: PICTURE_LEAGUE_ID, managerId: REMOVE_PICK.managerId, team: REMOVE_PICK.team } : null;

/**
 * Leagues and one league's table (`/leagues/$leagueId`), on the shared Week 3 of Split 1, with the league forms as sheets over it.
 * A league's link (`/leagues/join/$code`) opens Join a league with its code in; the manager still presses Join (spec/08).
 * In dev, `?state=` opens a picture's state: a sheet over the league, the maker's Admin menu, Rename or Remove, the cap, no private
 * league, a league yet to start, a table loading or failed, Overall before the deadline, or everyone Unranked.
 * On a deployment it reads the server instead (`ServerLeagues`).
 */
export function LeaguesScreen() {
  if (!import.meta.env.VITE_CONVEX_URL) return <MadeUpLeagues />;
  return <ServerLeagues />;
}

/** Without Convex (dev with no deployment, tests): the made-up Week 3. */
function MadeUpLeagues() {
  const params = useParams({ strict: false });
  const navigate = useNavigate();
  const zone = useZone();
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
    legend: { mine: IN_LEGEND, open: "overall" },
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
  // The tab is the address's, and a league's address is its own, so each league opens on its own tab.
  const [tab, chooseTab] = useAddressTab(COMPETITION.tabs, league.openTab);
  const [chosenGroup, setGroup] = useState<OverallGroup | null>(null);
  const group = league.kind === "overall" ? (chosenGroup ?? league.openGroup) : undefined;
  const [pages, setPages] = useState<Record<string, number>>({});
  const page = pages[league.id] ?? FIRST_PAGE;
  const setPage = (next: number) => setPages({ ...pages, [league.id]: next });
  const { finding, find, onFound } = useFinding();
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
      setJoinError(joinLine(outcome.refused, zone));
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

  const summary = mine.list.find((l) => l.id === league.id);
  const table = {
    competition: COMPETITION,
    tab,
    onTab: (next: TableTab) => {
      chooseTab(next);
      setPage(FIRST_PAGE);
    },
    table: tablePageOf(league, tableKey(COMPETITION, tab, group), page),
    status,
    onRetry: () => setStatus(undefined),
    page,
    onPage: setPage,
    onFindMe: () => {
      setPage(pageWithMe(summary?.rank));
      find();
    },
    finding,
    onFound,
  };
  const actions: LeagueActions = {
    onCopyLink: () => copyLink(league),
    onRename: (name) => setMine(renameLeague(mine, league.id, name)),
    onRemove: (row) => open({ kind: "remove", id: league.id, managerId: row.managerId, team: row.team }),
    onDelete: () => open({ kind: "delete", id: league.id }),
    onLeave: () => open({ kind: "leave", id: league.id }),
  };

  return (
    <LeaguesPage
      account={SIGNED_IN}
      open={noSuchLeague ? undefined : { name: league.name, rank: summary?.rank ?? null }}
      list={
        <LeagueList
          leagues={mine.list}
          openId={noSuchLeague ? undefined : league.id}
          privates={privates}
          onCreate={() => open({ kind: "create" })}
          onJoin={() => open({ kind: "join" })}
        />
      }
    >
      {noSuchLeague ? (
        <Empty centre title={WORDS.noSuchLeague} />
      ) : league.kind === "overall" ? (
        <OverallTable
          league={league}
          group={group ?? league.openGroup}
          onGroup={(next) => {
            setGroup(next);
            setPage(FIRST_PAGE);
          }}
          {...table}
        />
      ) : (
        <LeagueTable
          key={league.id}
          league={league}
          nameMax={LEAGUE_NAME_MAX}
          actions={actions}
          startMode={dev?.mode}
          picked={form?.kind === "remove" ? form.managerId : undefined}
          {...table}
        />
      )}

      {form?.kind === "create" && (
        <CreateSheet weeks={SCORING_WEEKS} nameMax={LEAGUE_NAME_MAX} privates={privates} initialName={NEW_LEAGUE.name} onCreate={create} onClose={close} />
      )}
      {form?.kind === "created" && (
        <CreatedSheet
          league={form.league}
          onCopyCode={() => copyCode(form.league)}
          onCopyLink={() => copyLink(form.league)}
          onClose={close}
        />
      )}
      {form?.kind === "join" && (
        <JoinSheet
          privates={privates}
          initialCode={joinBoxCode(linkedCode, dev?.joinCode)}
          error={joinError}
          onJoin={join}
          onClose={() => {
            setJoinError(undefined);
            close();
          }}
        />
      )}
      {form?.kind === "leave" && summary && <LeaveSheet name={summary.name} rank={summary.rank} size={summary.size} onLeave={() => drop(form.id)} onClose={close} />}
      {form?.kind === "delete" && summary && league.kind === "private" && (
        <DeleteSheet name={league.name} size={summary.size} scoringFrom={league.scoringFrom} onDelete={() => drop(form.id)} onClose={close} />
      )}
      {form?.kind === "remove" && (
        <RemoveSheet
          team={form.team}
          onRemove={() => {
            setMine(removeManager(mine, form.id, form.managerId));
            close();
          }}
          onClose={close}
        />
      )}
      {note && <Toast message={note} n={1} onDone={() => setNote(undefined)} />}
    </LeaguesPage>
  );
}
