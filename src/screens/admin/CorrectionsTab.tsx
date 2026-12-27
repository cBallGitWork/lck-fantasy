import { useState, type ReactNode } from "react";
import type { ForfeitableSeries } from "../../../convex/admin/forfeits";
import type { MovablePlayer } from "../../../convex/admin/playerMoves";
import type { NamesFound } from "../../../convex/admin/teamNames";
import { DOT, Empty, ErrorState, faceOff, Field, Loading, plainOptions, seriesSaid, Select, Table, type Column } from "../../parts";
import { REGION } from "../../../shared/region";
import { AskSheet, Outcome, useAsk } from "./ask";
import { simMoment, type Read } from "./AdminPage";
import type { Jobs } from "./jobs";
import { JOBS, WORDS } from "./words";

/** The Corrections tab (#1015): what an admin puts right by hand, a job a section, each asked once before it is done. */
export function CorrectionsTab({ jobs, zone }: { jobs: Jobs; zone: string }) {
  const { forfeits } = jobs;
  return (
    <>
      {/* The region and season every job here acts on. */}
      <h2>{forfeits instanceof Error ? REGION.name : (forfeits?.season ?? REGION.name)}</h2>
      <ForfeitJob forfeits={forfeits} onForfeit={jobs.onForfeit} zone={zone} />
      <MoveJob moves={jobs.moves} onMove={jobs.onMove} />
      <TeamNameJob onFindTeams={jobs.onFindTeams} onResetTeam={jobs.onResetTeam} zone={zone} />
      <LeagueNameJob onFindLeagues={jobs.onFindLeagues} onRenameLeague={jobs.onRenameLeague} />
    </>
  );
}

/** What stands in a job's place until its read is in, or where it failed; undefined once the job can be drawn. */
function waitingFor(read: Read<{ season: unknown }>) {
  if (read === undefined) return <Loading rows={2} />;
  if (read instanceof Error) return <ErrorState title={WORDS.failed} line={read.message} />;
  return read.season === null ? <Empty title={WORDS.noSeason} /> : undefined;
}

/** The games a forfeit gives its winner in the longest series, a Bo5. */
const MOST_WINS = 3;
const WINS = Array.from({ length: MOST_WINS }, (_, i) => String(i + 1));

/** The games that win a series: 2 of a Bo3. */
const winsOf = (bestOf: number | undefined): string | null => (bestOf === undefined ? null : String(Math.ceil(bestOf / 2)));

/** A forfeited series (spec/05, The coach): picked by its teams and date, then its winner and score. */
export function ForfeitJob({ forfeits, onForfeit, zone }: Pick<Jobs, "forfeits" | "onForfeit"> & { zone: string }) {
  const { asked, result, running, ask, run } = useAsk();
  const [matchId, setMatchId] = useState<string | null>(null);
  const [winner, setWinner] = useState<string | null>(null);
  const [wins, setWins] = useState<string | null>(null);
  const waiting = waitingFor(forfeits);
  if (waiting !== undefined || forfeits === undefined || forfeits instanceof Error) return <JobSection title={JOBS.forfeit}>{waiting}</JobSection>;
  const saidOf = ({ teams: [one, other], startsAt }: ForfeitableSeries) => seriesSaid(one, other, simMoment(startsAt, zone));
  const picked = forfeits.series.find((one) => one.matchId === matchId);
  const loser = picked?.teams.find((team) => team !== winner);
  const pick = (id: string) => {
    setMatchId(id);
    setWinner(null);
    setWins(winsOf(forfeits.series.find((one) => one.matchId === id)?.bestOf));
  };
  const askForfeit = () => {
    if (picked === undefined || winner === null || loser === undefined || wins === null) return;
    ask({
      title: JOBS.forfeitTitle(faceOff(...picked.teams)),
      line: JOBS.forfeitLine(winner, wins, simMoment(picked.startsAt, zone)),
      act: JOBS.enterForfeit,
      run: async () => {
        await onForfeit({ winner, loser, winnerGames: Number(wins), at: picked.startsAt });
        setMatchId(null);
        return JOBS.forfeited(winner, loser, wins);
      },
    });
  };
  return (
    <JobSection title={JOBS.forfeit}>
      {forfeits.series.length === 0 ? (
        <p className="quiet">{JOBS.noSeries}</p>
      ) : (
        <div className="admin__presses admin__presses--job">
          <Select
            label={JOBS.series}
            empty={JOBS.pickSeries}
            value={picked?.matchId ?? null}
            options={forfeits.series.map((one) => ({ value: one.matchId, label: saidOf(one) }))}
            onChange={pick}
          />
          {picked && (
            <>
              <Select label={JOBS.winner} empty={JOBS.pickWinner} value={winner} options={plainOptions(picked.teams)} onChange={setWinner} />
              <Select label={JOBS.score} empty={JOBS.pickScore} value={wins} options={WINS.map((value) => ({ value, label: JOBS.sweep(value) }))} onChange={setWins} />
            </>
          )}
          <button type="button" className="admin__press key-off" disabled={running || picked === undefined || winner === null || wins === null} onClick={askForfeit}>
            {JOBS.enterForfeit}
          </button>
        </div>
      )}
      {forfeits.more && <p className="quiet">{JOBS.moreSeries}</p>}
      <Outcome result={result} />
      {asked && <AskSheet asked={asked} onClose={() => ask(undefined)} onYes={() => run(asked.run)} />}
    </JobSection>
  );
}

/** A player who has changed team (spec/01): picked by name, then his new team. */
export function MoveJob({ moves, onMove }: Pick<Jobs, "moves" | "onMove">) {
  const { asked, result, running, ask, run } = useAsk();
  const [handle, setHandle] = useState<string | null>(null);
  const [team, setTeam] = useState<string | null>(null);
  const waiting = waitingFor(moves);
  if (waiting !== undefined || moves === undefined || moves instanceof Error || moves.season === null) return <JobSection title={JOBS.move}>{waiting}</JobSection>;
  const { gameweek, players, teams, season: { year } } = moves;
  const saidOf = (one: MovablePlayer) => `${one.team} ${one.name}`;
  const picked = players.find((one) => one.handle === handle);
  const askMove = () => {
    if (picked === undefined || team === null || gameweek === null) return;
    ask({
      title: JOBS.moveTitle(picked.name, team),
      line: JOBS.moveLine(picked.name, picked.team, team, gameweek),
      act: JOBS.movePlayer,
      run: async () => {
        const moved = await onMove({ year, handle: picked.handle, team });
        setHandle(null);
        setTeam(null);
        return JOBS.moved(picked.name, team, moved.gameweek);
      },
    });
  };
  return (
    <JobSection title={JOBS.move}>
      {gameweek === null ? (
        <p className="quiet">{WORDS.noDeadlineLeft}</p>
      ) : (
        <div className="admin__presses admin__presses--job">
          <Select
            label={JOBS.player}
            empty={JOBS.pickPlayer}
            value={picked?.handle ?? null}
            options={players.map((one) => ({ value: one.handle, label: saidOf(one) }))}
            onChange={(value) => {
              setHandle(value);
              setTeam(null);
            }}
          />
          {picked && <Select label={JOBS.newTeam} empty={JOBS.pickTeam} value={team} options={plainOptions(teams.filter((code) => code !== picked.team))} onChange={setTeam} />}
          <button type="button" className="admin__press key-off" disabled={running || picked === undefined || team === null} onClick={askMove}>
            {JOBS.movePlayer}
          </button>
        </div>
      )}
      <Outcome result={result} />
      {asked && <AskSheet asked={asked} onClose={() => ask(undefined)} onYes={() => run(asked.run)} />}
    </JobSection>
  );
}

/** An offensive team name (spec/09): found by its name, its team told from others of that name, then reset to a stand-in. */
export function TeamNameJob({ onFindTeams, onResetTeam, zone, found: first }: Pick<Jobs, "onFindTeams" | "onResetTeam"> & { zone: string; found?: Awaited<ReturnType<Jobs["onFindTeams"]>> }) {
  const { asked, result, running, ask, run } = useAsk();
  const [name, setName] = useState("");
  const [found, setFound] = useState(first);
  const find = () =>
    run(async () => {
      setFound(await onFindTeams(name));
      return undefined;
    });
  return (
    <JobSection title={JOBS.teamName}>
      <Search label={JOBS.teamName} name={name} onName={setName} onFind={find} running={running} />
      <Found
        found={found}
        rowKey={(team) => team.entry}
        columns={[
          { key: "name", cell: (team) => team.teamName },
          { key: "who", className: "quiet", cell: (team) => [team.country, team.favouriteTeam, JOBS.joined(simMoment(team.joinedAt, zone))].filter(Boolean).join(DOT) },
        ]}
        act={JOBS.reset}
        nameOf={(team) => team.teamName}
        onAct={(team) =>
          ask({
            title: JOBS.resetTitle(team.teamName),
            line: JOBS.resetLine,
            act: JOBS.reset,
            run: async () => {
              const standIn = await onResetTeam(team.entry);
              setFound(undefined);
              return JOBS.wasReset(team.teamName, standIn);
            },
          })
        }
      />
      <Outcome result={result} />
      {asked && <AskSheet asked={asked} onClose={() => ask(undefined)} onYes={() => run(asked.run)} />}
    </JobSection>
  );
}

/** An offensive private league's name (spec/08): found by its name, told from others by its code and maker, then given a new one. */
export function LeagueNameJob({ onFindLeagues, onRenameLeague, found: first }: Pick<Jobs, "onFindLeagues" | "onRenameLeague"> & { found?: Awaited<ReturnType<Jobs["onFindLeagues"]>> }) {
  const { asked, result, running, ask, run } = useAsk();
  const [name, setName] = useState("");
  const [found, setFound] = useState(first);
  const [newName, setNewName] = useState("");
  const find = () =>
    run(async () => {
      setFound(await onFindLeagues(name));
      return undefined;
    });
  return (
    <JobSection title={JOBS.leagueName}>
      <Search label={JOBS.leagueName} name={name} onName={setName} onFind={find} running={running} />
      {found !== undefined && found.found.length > 0 && <Field label={JOBS.newName} value={newName} onChange={(e) => setNewName(e.target.value)} />}
      <Found
        found={found}
        rowKey={(league) => league.league}
        columns={[
          { key: "name", cell: (league) => league.name },
          { key: "who", className: "quiet", cell: (league) => [league.code, league.maker && JOBS.madeBy(league.maker)].filter(Boolean).join(DOT) },
        ]}
        act={JOBS.rename}
        nameOf={(league) => league.name}
        off={newName.trim() === ""}
        onAct={(league) =>
          ask({
            title: JOBS.renameTitle(league.name),
            line: JOBS.renameLine(newName.trim()),
            act: JOBS.rename,
            run: async () => {
              const stored = await onRenameLeague(league.league, newName);
              setFound(undefined);
              setNewName("");
              return JOBS.renamed(league.name, stored);
            },
          })
        }
      />
      <Outcome result={result} />
      {asked && <AskSheet asked={asked} onClose={() => ask(undefined)} onYes={() => run(asked.run)} />}
    </JobSection>
  );
}

/** One job: its name, then what it needs. */
function JobSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="admin__sim" aria-label={title}>
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/** A name to look for, and the key, or Enter, that looks. */
export function Search({ label, name, onName, onFind, running }: { label: string; name: string; onName: (name: string) => void; onFind: () => void; running: boolean }) {
  return (
    <form
      className="admin__presses admin__presses--job"
      onSubmit={(e) => {
        e.preventDefault();
        onFind();
      }}
    >
      <Field label={JOBS.name} aria-label={label} value={name} onChange={(e) => onName(e.target.value)} />
      <button type="submit" className="admin__press key-off" disabled={running || name.trim() === ""}>
        {JOBS.find}
      </button>
    </form>
  );
}

/** What a search found, each row with the key that acts on it; undefined before a search. */
export function Found<R>({
  found,
  rowKey,
  columns,
  act,
  nameOf,
  off = false,
  onAct,
}: {
  found: NamesFound<R> | undefined;
  rowKey: (row: R) => string;
  columns: Column<R>[];
  act: string;
  nameOf: (row: R) => string;
  off?: boolean;
  onAct: (row: R) => void;
}) {
  if (found === undefined) return null;
  if (found.found.length === 0) return <p className="quiet">{JOBS.noneFound}</p>;
  const key: Column<R> = {
    key: "act",
    cell: (row) => (
      <button type="button" className="admin__press key-off" disabled={off} aria-label={`${act} ${nameOf(row)}`} onClick={() => onAct(row)}>
        {act}
      </button>
    ),
  };
  return (
    <>
      <Table own="admin__alerts" rows={found.found} rowKey={rowKey} columns={[...columns, key]} />
      {found.more && <p className="quiet">{JOBS.moreFound}</p>}
    </>
  );
}
