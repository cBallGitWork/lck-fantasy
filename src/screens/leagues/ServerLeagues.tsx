import { useNavigate, useParams } from "@tanstack/react-router";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { REGION_SEASON } from "../../../shared/region";
import { Empty, Loading, ownOf, Redirect, Toast, useAddressTab, usePageLocation, useSignIn, useZone } from "../../parts";
import { JOINING_SEARCH, leagueGo, PATHS, TAB_SEARCH } from "../../paths";
import { leagueName, myRow, useLeagueRanks, useSplitStanding } from "../../server/leagues";
import { forgetLeagueCode, keepLeagueCode, withStorage } from "../pick-team-signed-out/guestSquad";
import { useNote } from "./arrival";
import { copyCode, copyLink } from "./CopyKey";
import { LEAGUE_NAME_MAX } from "./fixtures";
import { codeOf, joinBoxCode, joinLine } from "./forms";
import { LeagueList } from "./LeagueList";
import { LeaguesPage } from "./LeaguesPage";
import { LeagueTable, type LeagueActions, type TableProps } from "./LeagueTable";
import { OverallTable } from "./OverallTable";
import { OFF_TABLE_PAGE } from "../../../convex/leagues/tables";
import { earlyMembersOf, groupArg, offTableListOf, pageOf, pagesOf, pageWithMe, refusalLine, rowsOf, scoringWeekOf, SERVER_TABS, splitOf, splitRowOf, summaryOf, viewOf, withCaptains } from "./server";
import { CreatedSheet, CreateSheet, DeleteSheet, JoinSheet, LeaveSheet, RemoveSheet } from "./Sheets";
import type { OverallGroup, ScoringWeeks, TableTab } from "./types";
import { useFinding } from "./useFindMe";
import { useSheet } from "./useSheet";
import { useTablePages } from "./useTablePages";
import { WORDS } from "./words";

/** Reads a paged list to its end, a page at a time, so no call asks for more reads than Convex allows (#1169). */
function useEveryPage({ status, loadMore }: { status: string; loadMore: (items: number) => void }) {
  useEffect(() => {
    if (status === "CanLoadMore") loadMore(OFF_TABLE_PAGE);
  }, [status, loadMore]);
}

const standingsQuery = api.leagues.tablePage.leagueTablePage;

/**
 * The Leagues page on the server (spec/08): your leagues from `myLeagues`, each with your rank and its
 * move from its season table; the open league's table on its tab from `leagueTablePage`, a page at a time, 50 rows a page
 * as the season's data says, with that page's Captains; and Create, Join, Rename, Remove, Delete and Leave as the server's calls.
 * Anyone may read a league's table by its address; signed out, or with no team, it shows with no list.
 * A bare `/leagues` or a league's link with no team to act for goes to the front door, as Home does.
 */
export function ServerLeagues() {
  const params = useParams({ strict: false });
  const navigate = useNavigate();
  const { signedIn, signedOut, teamName } = useSignIn();
  const zone = useZone();
  const read = useQuery(api.leagues.page.myLeagues, signedIn ? REGION_SEASON : "skip");
  const mine = read?.leagues ?? [];
  const leagueId: string | undefined = params.leagueId ?? mine.find((league) => league.kind === "overall")?.id;
  const linkedCode = params.code;
  const linkedLeague = usePageLocation((at) => at.search[JOINING_SEARCH]);

  // The tab is the address's, and a league's address is its own, so each league opens on its own tab.
  const [tab, chooseTab] = useAddressTab(SERVER_TABS.tabs, SERVER_TABS.seasonTab);
  const [removingIn, setRemovingIn] = useState<string>();
  if (removingIn !== undefined && removingIn !== leagueId) setRemovingIn(undefined);
  const pages = useTablePages(leagueId);
  const { finding, find, onFound } = useFinding();
  const [groups, setGroups] = useState<Record<string, OverallGroup>>({});
  const chosenGroup = leagueId === undefined ? undefined : ownOf(groups, leagueId);
  const seasonTable = useLeagueRanks(read?.leagues);
  const splitStanding = useSplitStanding(read?.leagues, seasonTable);
  const { page } = pages;
  const open = useQuery(standingsQuery, leagueId === undefined ? "skip" : { ...REGION_SEASON, league: leagueId, split: splitOf(tab), group: groupArg(tab, chosenGroup), page });
  const tiered = open?.league.kind === "overall" && tab === SERVER_TABS.seasonTab;
  const shown = pageOf(open ? rowsOf(open, tiered) : [], open?.size ?? 0, tab);
  const week = open?.week ?? null;
  // In one order, so a table that only re-sorts asks for the same Captains and keeps them on screen.
  const shownEntries = shown.rows.map((row) => row.managerId as Id<"entries">).sort();
  const captains = useQuery(api.leagues.standings.weekCaptains, week === null ? "skip" : { ...REGION_SEASON, gameweek: week, entries: shownEntries });
  // The maker's members with no row on this table yet, so Remove a manager reaches them too (#1055): read only while
  // it is open, a page at a time till every page is in, so the league page never waits on it (#1169).
  const making = mine.some((league) => league.id === leagueId && league.kind === "private" && league.maker);
  const offTable = usePaginatedQuery(
    api.leagues.page.membersOffTable,
    making && removingIn === leagueId ? { ...REGION_SEASON, league: leagueId as Id<"leagues">, split: splitOf(tab) } : "skip",
    { initialNumItems: OFF_TABLE_PAGE },
  );
  useEveryPage(offTable);
  // A private league with no table yet shows who is in it, every page of them read the same way (Craig, 1 Jan 2027).
  const early = open?.league.kind === "private" && open.week === null && tab === SERVER_TABS.seasonTab;
  const members = usePaginatedQuery(api.leagues.page.leagueMembers, early ? { ...REGION_SEASON, league: leagueId! } : "skip", { initialNumItems: OFF_TABLE_PAGE });
  useEveryPage(members);
  if (open) pages.fit(pagesOf(early ? members.results.length : open.size));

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
    if (linkedCode) withStorage((storage) => keepLeagueCode(storage, linkedCode, typeof linkedLeague === "string" ? linkedLeague : undefined), undefined);
    return <Redirect to="createTeam" />;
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
  // Another league's tab goes to its address on that tab.
  const openTab = (id: string, next: TableTab) => {
    pages.reset(id);
    if (id === leagueId) chooseTab(next);
    else void navigate({ ...leagueGo(id), search: { [TAB_SEARCH]: next } });
  };
  const split = splitRowOf(mine, splitStanding, { leagueId, tab }, {
    openTab,
    showAll: (id) => setGroups({ ...groups, [id]: WORDS.groups.all }),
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
    if (early && members.status !== "Exhausted") return <Loading label={WORDS.tableLoading} />;
    const league = viewOf(leagueId, open, tab, week === null ? undefined : withCaptains(shown, captains), zone, early ? earlyMembersOf(members.results) : undefined);
    const table: TableProps = {
      competition: SERVER_TABS,
      tab,
      onTab: (next) => openTab(leagueId, next),
      table: league.tables[tab],
      // The read is live: there is nothing to retry, as a table that throws reaches the page's error report.
      onRetry: () => {},
      page,
      onPage: pages.turn,
      onFindMe: () => {
        pages.turn(pageWithMe(myRow(open)?.rank));
        find();
      },
      finding,
      onFound,
    };
    if (league.kind === "overall") {
      const onGroup = (next: OverallGroup) => {
        setGroups({ ...groups, [leagueId]: next });
        pages.reset(leagueId);
      };
      return <OverallTable league={league} group={chosenGroup ?? league.openGroup} onGroup={onGroup} {...table} />;
    }
    const actions: LeagueActions = {
      onCopyLink: () => copyLink(league),
      onRename: (name) => void act(() => renameLeague({ ...REGION_SEASON, league: asLeague(leagueId), name })),
      onRemove: ({ managerId, team }) => openForm({ kind: "remove", id: leagueId, managerId, team }),
      onDelete: () => openForm({ kind: "delete", id: leagueId }),
      onLeave: () => openForm({ kind: "leave", id: leagueId }),
    };
    return (
      <>
        {/* A page turned to goes to Loading and back: while the maker removes a manager, the league opens again still removing (#1240). */}
        <LeagueTable key={leagueId} startMode={removingIn === leagueId ? "removing" : undefined} league={league} nameMax={LEAGUE_NAME_MAX} actions={actions} picked={form?.kind === "remove" ? form.managerId : undefined} offTable={offTableListOf(offTable.results)} onRemoving={(on) => setRemovingIn(on ? leagueId : undefined)} {...table} />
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
          team={form.team}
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
