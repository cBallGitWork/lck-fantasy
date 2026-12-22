import { Navigate, useNavigate, useParams } from "@tanstack/react-router";
import { useMutation, useQueries, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import type { Standings as StandingsRead } from "../../../convex/leagues/standings";
import { REGION_SEASON } from "../../../shared/region";
import { SIGNED_IN } from "../../fixtures/week3";
import { browserZone, Empty, Loading, ownOf, Toast, useSignIn } from "../../parts";
import { leagueGo, PATHS } from "../../paths";
import { forgetLeagueCode, keepLeagueCode, withStorage } from "../pick-team-signed-out/guestSquad";
import { noteOnArrival, takeNote } from "./arrival";
import { copy } from "./CopyKey";
import { LEAGUE_NAME_MAX } from "./fixtures";
import { codeOf, joinBoxCode, joinLine, type OpenForm } from "./forms";
import { LeagueList } from "./LeagueList";
import { LeaguesPage } from "./LeaguesPage";
import { LeagueTable, type LeagueActions, type TableProps } from "./LeagueTable";
import { OverallTable } from "./OverallTable";
import { joinLink, PAGE_CUT, pageOf, pageWithMe, refusalLine, rowsOf, scoringWeekOf, SERVER_TABS, splitOf, summaryOf, viewOf } from "./server";
import { CreatedSheet, CreateSheet, DeleteSheet, JoinSheet, LeaveSheet, RemoveSheet } from "./Sheets";
import { FIRST_PAGE, type ScoringWeeks, type TableTab } from "./types";
import { WORDS } from "./words";

const standingsQuery = api.leagues.standings.leagueStandings;

/** A read `useQueries` gave back: the table, none, still on its way, or the error it threw, logged and
 *  read as still to come so the list shows no rank rather than a wrong one. */
function readOf(read: unknown, league: string): StandingsRead | null | undefined {
  if (!(read instanceof Error)) return read as StandingsRead | null | undefined;
  console.error(`League ${league}'s table didn't load:`, read);
  return undefined;
}

/**
 * The Leagues page on the server (spec/08): your leagues from `myLeagues`, each with your rank and its
 * move from its season table; the open league's table on its tab from `leagueStandings`, 50 rows a page
 * as the season's data says; and Create, Join, Rename, Remove, Delete and Leave as the server's calls.
 * Anyone may read a league's table by its address; signed out, or with no team, it shows with no list.
 * A bare `/leagues` or a league's link with no team to act for goes to the front door, as Home does.
 */
export function ServerLeagues() {
  const params = useParams({ strict: false });
  const navigate = useNavigate();
  const { signedIn, signedOut } = useSignIn();
  const zone = browserZone();
  const read = useQuery(api.leagues.page.myLeagues, signedIn ? REGION_SEASON : "skip");
  const mine = read?.leagues ?? [];
  const leagueId: string | undefined = params.leagueId ?? mine.find((league) => league.kind === "overall")?.id;
  const linkedCode = params.code;

  const [tabs, setTabs] = useState<Record<string, TableTab>>({});
  const tab = (leagueId === undefined ? undefined : ownOf(tabs, leagueId)) ?? SERVER_TABS.seasonTab;
  const [pages, setPages] = useState<Record<string, number>>({});
  const seasonTables = useQueries(Object.fromEntries(mine.map((league) => [league.id, { query: standingsQuery, args: { ...REGION_SEASON, league: league.id } }])));
  const open = useQuery(standingsQuery, leagueId === undefined ? "skip" : { ...REGION_SEASON, league: leagueId, split: splitOf(tab) });

  // A league that was in your list and now reads as none was deleted, even as you view it: it says so
  // and gives way to your leagues (spec/08; Craig, 8 Dec 2026).
  const [listed, setListed] = useState<ReadonlySet<string>>(() => new Set());
  const unseen = mine.filter((league) => !listed.has(league.id));
  if (unseen.length > 0) setListed(new Set([...listed, ...unseen.map((league) => league.id)]));
  const deleted = open === null && leagueId !== undefined && listed.has(leagueId) && !mine.some((league) => league.id === leagueId);
  useEffect(() => {
    if (!deleted) return;
    noteOnArrival(WORDS.leagueDeleted);
    void navigate({ to: PATHS.leagues, replace: true });
  }, [deleted, navigate]);
  const [note, setNote] = useState(takeNote);

  const [sheet, setSheet] = useState<{ on: string | undefined; form: OpenForm }>({ on: leagueId, form: linkedCode ? { kind: "join" } : null });
  const form = sheet.on === leagueId ? sheet.form : null;
  const openForm = (next: OpenForm) => setSheet({ on: leagueId, form: next });
  const close = () => openForm(null);
  const [joinError, setJoinError] = useState<string>();

  const createLeague = useMutation(api.leagues.page.createLeague);
  const joinLeague = useMutation(api.leagues.page.joinLeague);
  const renameLeague = useMutation(api.leagues.page.renameLeague);
  const removeFromLeague = useMutation(api.leagues.page.removeFromLeague);
  const deleteLeague = useMutation(api.leagues.page.deleteLeague);
  const leaveLeague = useMutation(api.leagues.page.leaveLeague);

  // With no team to act for, a bare /leagues or a league's link starts at the front door (spec/09, spec/08).
  // A link's code is kept, so Join a league opens with it once the visitor has a team; opened, it is forgotten.
  if ((read === null || signedOut) && params.leagueId === undefined) {
    if (linkedCode) withStorage((storage) => keepLeagueCode(storage, linkedCode), undefined);
    return <Navigate to={PATHS.createTeam} replace />;
  }
  if (linkedCode && read) withStorage(forgetLeagueCode, undefined);

  /** Runs a call; a refusal is said in a toast. True when it went through. */
  const act = async (call: () => Promise<unknown>) => {
    try {
      await call();
      return true;
    } catch (error) {
      setNote(refusalLine(error, zone));
      return false;
    }
  };
  const asLeague = (id: string) => id as Id<"leagues">;
  const drop = async (id: string, call: (args: typeof REGION_SEASON & { league: Id<"leagues"> }) => Promise<null>) => {
    close();
    if (await act(() => call({ ...REGION_SEASON, league: asLeague(id) }))) void navigate({ to: PATHS.leagues });
  };
  const create = (name: string, startGameweek: number) =>
    act(async () => {
      const made = await createLeague({ ...REGION_SEASON, name, startGameweek });
      const league = { kind: "private", id: made.league, name, code: made.code, scoringFrom: startGameweek, role: "maker", week: 0, deadlinePassed: false, openTab: SERVER_TABS.seasonTab, tables: {} } as const;
      openForm({ kind: "created", league });
    });
  /** Joins by a code; why not is said under the box. True when it went through. */
  const join = async (codeOrLink: string) => {
    try {
      const outcome = await joinLeague({ ...REGION_SEASON, code: codeOf(codeOrLink) });
      if ("wrong" in outcome) {
        setJoinError(joinLine(outcome.wrong, zone));
        return false;
      }
      setJoinError(undefined);
      close();
      void navigate(leagueGo(outcome.joined));
      return true;
    } catch (error) {
      setJoinError(refusalLine(error, zone));
      return false;
    }
  };

  const summaries = mine.map((league) => summaryOf(league, readOf(seasonTables[league.id], league.id)));
  const privates = read?.privates ?? { count: 0, cap: 0 };
  const starts = (read?.startChoices ?? []).map((choice) => scoringWeekOf(choice, zone));
  const list = read && (
    <LeagueList leagues={summaries} openId={open ? leagueId : undefined} privates={privates} weeksLeft={starts.length > 0} onCreate={() => openForm({ kind: "create" })} onJoin={() => openForm({ kind: "join" })} />
  );
  const summary = summaries.find((league) => league.id === leagueId);

  const body = () => {
    if (leagueId === undefined || open === undefined || deleted) return <Loading label={WORDS.tableLoading} />;
    if (open === null) return <Empty centre title={WORDS.noSuchLeague} />;
    const tiered = open.league.kind === "overall" && tab === SERVER_TABS.seasonTab;
    const rows = open.week === null ? [] : rowsOf(open, tiered);
    const page = Math.min(ownOf(pages, leagueId) ?? FIRST_PAGE, pageOf(rows, FIRST_PAGE, PAGE_CUT).pages);
    const setPage = (next: number) => setPages({ ...pages, [leagueId]: next });
    const league = viewOf(leagueId, open, tab, open.week === null ? undefined : pageOf(rows, page, PAGE_CUT), starts);
    const table: TableProps = {
      competition: SERVER_TABS,
      tab,
      onTab: (next) => {
        setTabs({ ...tabs, [leagueId]: next });
        setPage(FIRST_PAGE);
      },
      table: league.tables[tab],
      // The read is live: there is nothing to retry, as a table that throws reaches the page's error report.
      onRetry: () => {},
      page,
      onPage: setPage,
      onFindMe: () => setPage(pageWithMe(rows, PAGE_CUT.pageSize)),
    };
    if (league.kind === "overall") return <OverallTable league={league} group={league.openGroup} onGroup={() => {}} {...table} />;
    const actions: LeagueActions = {
      onCopyLink: () => (league.kind === "private" ? copy(WORDS.copyLink, joinLink(league.code)) : Promise.resolve(false)),
      onRename: (name) => void act(() => renameLeague({ ...REGION_SEASON, league: asLeague(leagueId), name })),
      onRemove: (row) => openForm({ kind: "remove", id: leagueId, managerId: row.managerId, team: row.team }),
      onDelete: () => openForm({ kind: "delete", id: leagueId }),
      onLeave: () => openForm({ kind: "leave", id: leagueId }),
    };
    return (
      <>
        <LeagueTable key={leagueId} league={league} nameMax={LEAGUE_NAME_MAX} actions={actions} picked={form?.kind === "remove" ? form.managerId : undefined} {...table} />
        {form?.kind === "delete" && summary && league.kind === "private" && (
          <DeleteSheet name={league.name} size={summary.size} scoringFrom={league.scoringFrom} onDelete={() => void drop(form.id, deleteLeague)} onClose={close} />
        )}
      </>
    );
  };

  return (
    <LeaguesPage account={signedIn ? SIGNED_IN : null} list={list}>
      {body()}
      {form?.kind === "create" && starts.length > 0 && (
        <CreateSheet weeks={starts as ScoringWeeks} nameMax={LEAGUE_NAME_MAX} privates={privates} initialName="" onCreate={create} onClose={close} />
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
          initialCode={joinBoxCode(linkedCode)}
          error={joinError}
          onJoin={join}
          onClose={() => {
            setJoinError(undefined);
            close();
          }}
        />
      )}
      {form?.kind === "leave" && summary && <LeaveSheet name={summary.name} rank={summary.rank} size={summary.size} onLeave={() => void drop(form.id, leaveLeague)} onClose={close} />}
      {form?.kind === "remove" && (
        <RemoveSheet
          team={form.team}
          onRemove={() => {
            close();
            void act(() => removeFromLeague({ ...REGION_SEASON, league: asLeague(form.id), member: form.managerId as Id<"entries"> }));
          }}
          onClose={close}
        />
      )}
      {(deleted || note) && <Toast message={deleted ? WORDS.leagueDeleted : note!} n={1} onDone={() => setNote(undefined)} />}
    </LeaguesPage>
  );
}
