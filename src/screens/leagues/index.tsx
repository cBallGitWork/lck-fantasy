import { SIGNED_IN } from "../../fixtures/week3";
import { Empty, Toast } from "../../parts";
import { LEAGUE_NAME_MAX, NEW_LEAGUE, SCORING_WEEKS } from "./fixtures";
import { LeagueList } from "./LeagueList";
import { LeaguesPage } from "./LeaguesPage";
import { LeagueTable } from "./LeagueTable";
import { OverallTable } from "./OverallTable";
import { copyCode, copyLink } from "./CopyKey";
import { ServerLeagues } from "./ServerLeagues";
import { CreatedSheet, CreateSheet, DeleteSheet, JoinSheet, LeaveSheet, RemoveSheet } from "./Sheets";
import { useLeagues } from "./useLeagues";
import { WORDS } from "./words";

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

/** Without Convex (dev with no deployment, tests): the made-up Week 3, its state in `useLeagues`. */
function MadeUpLeagues() {
  const { mine, league, noSuchLeague, summary, privates, group, onGroup, table, actions, startMode, form, open, close, joinCode, joinError, create, join, closeJoin, drop, remove, note, clearNote } = useLeagues();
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
        <OverallTable league={league} group={group ?? league.openGroup} onGroup={onGroup} {...table} />
      ) : (
        <LeagueTable
          key={league.id}
          league={league}
          nameMax={LEAGUE_NAME_MAX}
          actions={actions}
          startMode={startMode}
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
      {form?.kind === "join" && <JoinSheet privates={privates} initialCode={joinCode} error={joinError} onJoin={join} onClose={closeJoin} />}
      {form?.kind === "leave" && summary && <LeaveSheet name={summary.name} rank={summary.rank} size={summary.size} onLeave={() => drop(form.id)} onClose={close} />}
      {form?.kind === "delete" && summary && league.kind === "private" && (
        <DeleteSheet name={league.name} size={summary.size} scoringFrom={league.scoringFrom} onDelete={() => drop(form.id)} onClose={close} />
      )}
      {form?.kind === "remove" && <RemoveSheet teamName={form.teamName} onRemove={() => remove(form.id, form.managerId)} onClose={close} />}
      {note && <Toast message={note} n={1} onDone={clearNote} />}
    </LeaguesPage>
  );
}
