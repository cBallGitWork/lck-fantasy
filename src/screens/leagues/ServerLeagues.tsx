import { Navigate, useNavigate, useParams } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { REGION_SEASON } from "../../../shared/region";
import { browserZone, Empty, Loading, ownOf, Toast, useSignIn } from "../../parts";
import { leagueGo, PATHS } from "../../paths";
import { leagueName, useSeasonTables, useSplitStanding } from "../../server/leagues";
import { forgetLeagueCode, keepLeagueCode, withStorage } from "../pick-team-signed-out/guestSquad";
import { useNote } from "./arrival";
import { copyCode, copyLink } from "./CopyKey";
import { LEAGUE_NAME_MAX } from "./fixtures";
import { codeOf, joinBoxCode, joinLine } from "./forms";
import { LeagueList } from "./LeagueList";
import { LeaguesPage } from "./LeaguesPage";
import { LeagueTable, type LeagueActions, type TableProps } from "./LeagueTable";
import { OverallTable } from "./OverallTable";
import { groupArg, PAGE_CUT, pageOf, pageWithMe, refusalLine, rowsOf, scoringWeekOf, SERVER_TABS, splitOf, splitRowOf, summaryOf, tierPicksRows, viewOf, withCaptains } from "./server";
import { CreatedSheet, CreateSheet, DeleteSheet, JoinSheet, LeaveSheet, RemoveSheet } from "./Sheets";
import { FIRST_PAGE, type OverallGroup, type ScoringWeeks, type TableTab } from "./types";
import { useSheet } from "./useSheet";
import { WORDS } from "./words";

const standingsQuery = api.leagues.standings.leagueStandings;

/**
 * The Leagues page on the server (spec/08): your leagues from `myLeagues`, each with your rank and its
 * move from its season table; the open league's table on its tab from `leagueStandings`, 50 rows a page
 * as the season's data says, with that page's Captains and Overall's Captains and buffs by tier; and Create, Join, Rename, Remove, Delete and Leave as the server's calls.
 * Anyone may read a league's table by its address; signed out, or with no team, it shows with no list.
 * A bare `/leagues` or a league's link with no team to act for goes to the front door, as Home does.
 */
export function ServerLeagues() {
  const params = useParams({ strict: false });
  const navigate = useNavigate();
  const { signedIn, signedOut, teamName } = useSignIn();
  const zone = browserZone();
  const read = useQuery(api.leagues.page.myLeagues, signedIn ? REGION_SEASON : "skip");
  const mine = read?.leagues ?? [];
  const leagueId: string | undefined = params.leagueId ?? mine.find((league) => league.kind === "overall")?.id;
  const linkedCode = params.code;

  const [tabs, setTabs] = useState<Record<string, TableTab>>({});
  const tab = (leagueId === undefined ? undefined : ownOf(tabs, leagueId)) ?? SERVER_TABS.seasonTab;
  const [pages, setPages] = useState<Record<string, number>>({});
  const [groups, setGroups] = useState<Record<string, OverallGroup>>({});
  const chosenGroup = leagueId === undefined ? undefined : ownOf(groups, leagueId);
  const seasonTable = useSeasonTables(read?.leagues);
  const splitStanding = useSplitStanding(read?.leagues, seasonTable);
  const open = useQuery(standingsQuery, leagueId === undefined ? "skip" : { ...REGION_SEASON, league: leagueId, split: splitOf(tab), group: groupArg(tab, chosenGroup) });
  const tiered = open?.league.kind === "overall" && tab === SERVER_TABS.seasonTab;
  const rows = open ? rowsOf(open, tiered) : [];
  const page = Math.min((leagueId === undefined ? undefined : ownOf(pages, leagueId)) ?? FIRST_PAGE, pageOf(rows, FIRST_PAGE, PAGE_CUT).pages);
  const shown = pageOf(rows, page, PAGE_CUT, tab);
  const week = open?.week ?? null;
  // In one order, so a table that only re-sorts asks for the same Captains and keeps them on screen.
  const shownEntries = shown.runs.flat().map((row) => row.managerId as Id<"entries">).sort();
  const captains = useQuery(api.leagues.standings.weekCaptains, week === null ? "skip" : { ...REGION_SEASON, gameweek: week, entries: shownEntries });
  const tierPicks = useQuery(api.leagues.tierPicksStore.tierPicksOf, week === null || open?.league.kind !== "overall" ? "skip" : { ...REGION_SEASON, gameweek: week });

  // A league that was in your list and now reads as none was deleted, even as you view it (`useNote`).
  const [listed, setListed] = useState<ReadonlySet<string>>(() => new Set());
  const unseen = mine.filter((league) => !listed.has(league.id));
  if (unseen.length > 0) setListed(new Set([...listed, ...unseen.map((league) => league.id)]));
  const deleted = open === null && leagueId !== undefined && listed.has(leagueId) && !mine.some((league) => league.id === leagueId);
  const [note, setNote] = useNote(deleted);

  const { form, open: openForm, close } = useSheet(leagueId, linkedCode ? { kind: "join" } : null);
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

  const summaries = mine.map((league) => summaryOf(league, seasonTable(league.id)));
  const privates = read?.privates ?? { count: 0, cap: 0 };
  const starts = (read?.startChoices ?? []).map((choice) => scoringWeekOf(choice, zone));
  const openTab = (id: string, next: TableTab) => {
    setTabs({ ...tabs, [id]: next });
    setPages({ ...pages, [id]: FIRST_PAGE });
  };
  const split = splitRowOf(mine, splitStanding, { leagueId, tab }, {
    openTab,
    showAll: (id) => setGroups({ ...groups, [id]: WORDS.groups.all }),
    goTo: (id) => void navigate(leagueGo(id)),
  });
  const list = read && (
    <LeagueList leagues={summaries} openId={open ? leagueId : undefined} split={split} privates={privates} weeksLeft={starts.length > 0} onCreate={() => openForm({ kind: "create" })} onJoin={() => openForm({ kind: "join" })} />
  );
  const summary = summaries.find((league) => league.id === leagueId);
  // The head names the open league: yours with your rank in it, anyone else's by the name its table came with.
  const headLeague = summary ? { name: summary.name, rank: summary.rank } : open ? { name: leagueName(open.league), rank: null } : undefined;

  const body = () => {
    if (leagueId === undefined || open === undefined || deleted) return <Loading label={WORDS.tableLoading} />;
    if (open === null) return <Empty centre title={WORDS.noSuchLeague} />;
    const setPage = (next: number) => setPages({ ...pages, [leagueId]: next });
    const league = viewOf(leagueId, open, tab, week === null ? undefined : withCaptains(shown, captains), starts, tierPicksRows(tierPicks));
    const table: TableProps = {
      competition: SERVER_TABS,
      tab,
      onTab: (next) => openTab(leagueId, next),
      table: league.tables[tab],
      // The read is live: there is nothing to retry, as a table that throws reaches the page's error report.
      onRetry: () => {},
      page,
      onPage: setPage,
      onFindMe: () => setPage(pageWithMe(rows, PAGE_CUT.pageSize)),
    };
    if (league.kind === "overall") {
      const onGroup = (next: OverallGroup) => {
        setGroups({ ...groups, [leagueId]: next });
        setPage(FIRST_PAGE);
      };
      return <OverallTable league={league} group={chosenGroup ?? league.openGroup} onGroup={onGroup} {...table} />;
    }
    const actions: LeagueActions = {
      onCopyLink: () => copyLink(league),
      onRename: (name) => void act(() => renameLeague({ ...REGION_SEASON, league: asLeague(leagueId), name })),
      onRemove: (row) => openForm({ kind: "remove", id: leagueId, managerId: row.managerId, teamName: row.teamName }),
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
    <LeaguesPage account={teamName ?? null} list={list} open={headLeague}>
      {body()}
      {form?.kind === "create" && starts.length > 0 && (
        <CreateSheet weeks={starts as ScoringWeeks} nameMax={LEAGUE_NAME_MAX} privates={privates} initialName="" onCreate={create} onClose={close} />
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
          teamName={form.teamName}
          onRemove={() => {
            close();
            void act(() => removeFromLeague({ ...REGION_SEASON, league: asLeague(form.id), member: form.managerId as Id<"entries"> }));
          }}
          onClose={close}
        />
      )}
      {note && <Toast message={note} n={1} onDone={() => setNote(undefined)} />}
    </LeaguesPage>
  );
}
