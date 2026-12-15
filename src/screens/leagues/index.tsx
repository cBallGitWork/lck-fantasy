import { useParams } from "@tanstack/react-router";
import { SIGNED_IN } from "../../fixtures/week3";
import { Empty, Toast, useDevState } from "../../parts";
import { BAD_CODE, JOINABLE, LEAGUE_NAME_MAX, MY_LEAGUES_NOW, NEW_LEAGUE, NEW_TABLE, PICTURE_LEAGUE_ID, REMOVE_PICK, SCORING_WEEKS } from "./fixtures";
import { joinBoxCode, makeLeague, withoutLeague, type OpenForm } from "./rules";
import { LeagueList } from "./LeagueList";
import { LeaguesPage } from "./LeaguesPage";
import { LeagueTable } from "./LeagueTable";
import { OverallTable } from "./OverallTable";
import { ServerLeagues } from "./ServerLeagues";
import { CreatedSheet, CreateSheet, DeleteSheet, JoinSheet, LeaveSheet, RemoveSheet } from "./Sheets";
import { AT_CAP, BEFORE_DEADLINE, NO_PRIVATE, SOON, SOON_ID, UNRANKED } from "./stateFixtures";
import { newLeagueOpens, useLeagues, type DevLeagues } from "./useLeagues";
import { WORDS } from "./words";

/** The Remove pictures' picked row, as the confirm opens on it. */
const removePicked: OpenForm = REMOVE_PICK ? { kind: "remove", id: PICTURE_LEAGUE_ID, managerId: REMOVE_PICK.managerId, teamName: REMOVE_PICK.teamName } : null;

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
  const linkedCode = params.code;
  const { mine, league, noSuchLeague, group, setGroup, table, actions, summary, privates, form, open, close, create, join, joinError, closeJoin, drop, remove, copyCode, copyLink, toast, toastDone } =
    useLeagues({ leagueId: params.leagueId, linkedCode, dev });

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
        <OverallTable league={league} group={group ?? league.openGroup} onGroup={setGroup} {...table} />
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
        <CreatedSheet league={form.league} onCopyCode={() => copyCode(form.league.code)} onCopyLink={() => copyLink(form.league.code)} onClose={close} />
      )}
      {form?.kind === "join" && (
        <JoinSheet privates={privates} initialCode={joinBoxCode(linkedCode, dev?.joinCode)} error={joinError} onJoin={join} onClose={closeJoin} />
      )}
      {form?.kind === "leave" && summary && <LeaveSheet name={summary.name} rank={summary.rank} size={summary.size} onLeave={() => drop(form.id)} onClose={close} />}
      {form?.kind === "delete" && summary && league.kind === "private" && (
        <DeleteSheet name={league.name} size={summary.size} scoringFrom={league.scoringFrom} onDelete={() => drop(form.id)} onClose={close} />
      )}
      {form?.kind === "remove" && <RemoveSheet teamName={form.teamName} onRemove={() => remove(form.id, form.managerId)} onClose={close} />}
      {toast && <Toast message={toast} n={1} onDone={toastDone} />}
    </LeaguesPage>
  );
}
