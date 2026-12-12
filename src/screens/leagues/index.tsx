import { useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SIGNED_IN } from "../../fixtures/week3";
import { browserZone, Empty, Toast, useDevState } from "../../parts";
import { leagueGo, leagueJoinGo, PATHS, pathTo } from "../../paths";
import {
  BAD_CODE,
  COMPETITION,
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
import { copy } from "./CopyKey";
import { CreatedSheet, CreateSheet, DeleteSheet, JoinSheet, LeaveSheet, RemoveSheet } from "./Sheets";
import { AT_CAP, BEFORE_DEADLINE, NO_PRIVATE, SOON, SOON_ID, UNRANKED } from "./stateFixtures";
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

/** A line the screen shows once it next mounts: a league deleted under you says so after the move to your leagues, a new route. */
let noteOnArrival: string | undefined;

/** How a league made here opens: with its maker's tables from this week, or no table till a later first week starts (spec/08). */
const newLeagueOpens = (scoringFrom: number): NewLeagueOpens => {
  const startsOn = SCORING_WEEKS.find((w) => w.week === scoringFrom && w.week > NEW_TABLE.week);
  return startsOn ? { startsOn } : { tables: NEW_LEAGUE_TABLES };
};

/** The Remove pictures' picked row, as the confirm opens on it. */
const removePicked: OpenForm = REMOVE_PICK ? { kind: "remove", id: PICTURE_LEAGUE_ID, managerId: REMOVE_PICK.managerId, team: REMOVE_PICK.team } : null;

/**
 * Leagues and one league's table (`/leagues/$leagueId`), on the shared Week 3 of Split 1, with the league forms as sheets over it.
 * A league's link (`/leagues/join/$code`) opens Join a league with its code in; the manager still presses Join (spec/08).
 * In dev, `?state=` opens a picture's state: a sheet over the league, the maker's Admin menu, Rename or Remove, the cap, no private
 * league, a league yet to start, a table loading or failed, Overall before the deadline, or everyone Unranked.
 */
export function LeaguesScreen() {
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
  const [note, setNote] = useState(() => {
    const arrived = noteOnArrival;
    noteOnArrival = undefined;
    return arrived;
  });
  // A league deleted, even as you view it, says so and gives way to your leagues (spec/08; Craig, 8 Dec 2026).
  const deleted = opened.kind === "deleted";
  useEffect(() => {
    if (!deleted) return;
    noteOnArrival = WORDS.leagueDeleted;
    void navigate({ to: PATHS.leagues, replace: true });
  }, [deleted, navigate]);
  const [tabs, setTabs] = useState<Record<string, TableTab>>({});
  const [chosenGroup, setGroup] = useState<OverallGroup | null>(null);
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
    const outcome = joinOutcome(mine, JOINABLE, REMOVED_FROM, ELSEWHERE, codeOrLink);
    if (outcome.kind === "refused") return setJoinError(joinLine(outcome.refused, browserZone()));
    setJoinError(undefined);
    close();
    if (outcome.kind === "open") return void navigate(leagueGo(outcome.id));
    if (capReason(privates.count, privates.cap)) return;
    add(outcome.entry);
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
    onCopyLink: () => (league.kind === "private" ? copy(WORDS.copyLink, joinLink(league.code)) : Promise.resolve(false)),
    onRename: (name) => setMine(renameLeague(mine, league.id, name)),
    onRemove: (row) => open({ kind: "remove", id: league.id, managerId: row.managerId, team: row.team }),
    onDelete: () => open({ kind: "delete", id: league.id }),
    onLeave: () => open({ kind: "leave", id: league.id }),
  };
  const summary = mine.list.find((l) => l.id === league.id);

  return (
    <LeaguesPage
      account={SIGNED_IN}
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
          onCopyCode={() => copy(WORDS.copyCode, form.league.code)}
          onCopyLink={() => copy(WORDS.copyLink, joinLink(form.league.code))}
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
      {(deleted || note) && <Toast message={deleted ? WORDS.leagueDeleted : note!} n={1} onDone={() => setNote(undefined)} />}
    </LeaguesPage>
  );
}
