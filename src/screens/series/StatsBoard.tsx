import type { CSSProperties, ReactNode } from "react";
import { cx, LiveTag, NONE, outcome, pointsOf, signed } from "../../parts";
import { ROLE_KEYS, type RoleKey } from "../../rift";
import { Board, Name, Ownership, Spine, statColumns, toSpine, type End } from "./Board";
import { eventOf } from "./events";
import { LineMark } from "./LineMark";
import type { CoachCell, CoachLine, Game, GameCell, Person, PlayedSeries, PlayerLine, TeamSheet } from "./types";
import { gameName, WORDS } from "./words";

export const gameWon = (game: Game, code: string) => "winner" in game && game.winner === code;

/** The coach's series result as the picture draws it: `W +3`, `L −1`. */
const resultLabel = (points: number) => `${outcome(points > 0)} ${signed(points)}`;

/** A game's points: filled when one of the best 2 (red for a minus), bare and grey when dropped. */
const Points = ({ points, counts }: { points: number; counts: boolean }) => (
  <span className={cx("num", counts ? "series__box" : "series__bare", counts && points < 0 && "series__box--minus")}>{pointsOf(points)}</span>
);

/** A game he sat out, or a coach's game his team didn't play: a dash. */
const Dash = () => (
  <div className="series__cell">
    <span className="quiet">{NONE}</span>
  </div>
);

/** A player's game: the champion and the points on one line; under it each K/D/A figure behind its mark. No Player of the Game, as no data holds it (Craig, 8 Dec 2026). */
function PlayerCell({ game }: { game: GameCell | null }) {
  if (!game) return <Dash />;
  const [kills, deaths, assists] = game.kda;
  return (
    <div className={cx("series__cell", !game.counts && "series__cell--dropped")}>
      <div className="series__cell-top">
        <span className="series__champ">{game.champion}</span>
        <span className="series__pts">
          <Points points={game.points} counts={game.counts} />
        </span>
      </div>
      <div className="series__kda num">
        <span>
          <LineMark kind="kills" label={WORDS.kills} />
          {kills}
        </span>
        <span>
          <LineMark kind="deaths" label={WORDS.deaths} />
          {deaths}
        </span>
        <span>
          <LineMark kind="assists" label={WORDS.assists} />
          {assists}
        </span>
      </div>
    </div>
  );
}

/** A coach's game: the marks of the lines he scored, bare, and his points. */
function CoachGame({ game }: { game: CoachCell | undefined }) {
  if (!game) return <Dash />;
  return (
    <div className={cx("series__cell", !game.counts && "series__cell--dropped")}>
      <div className="series__cell-top">
        <span className="series__lines">
          {game.lines.map((line) => {
            const kind = eventOf(line);
            return <LineMark key={line} kind={kind.mark} label={kind.word} />;
          })}
        </span>
        <Points points={game.points} counts={game.counts} />
      </div>
    </div>
  );
}

/** One side of a row: a cell a game, the name with his effective ownership (and who to root for while `root`), then the series total at the spine (mirrored for away). */
function Half(props: { end: End; person: Person; coach?: boolean; sub?: boolean; total?: number; result?: number; cells: ReactNode[]; place: CSSProperties; root: boolean }) {
  const { end, person, total, result } = props;
  const name = (
    <div key="name" className="series__name">
      <Name person={person} coach={props.coach} />
      {props.sub && <small className="quiet">{WORDS.sub}</small>}
      <Ownership person={person} root={props.root} />
    </div>
  );
  const tot = (
    <div key="tot" className={cx("series__tot num", total !== undefined && total < 0 && "series__tot--minus")}>
      {total !== undefined && pointsOf(total)}
      {result !== undefined && <small>{resultLabel(result)}</small>}
    </div>
  );
  return (
    <div className={cx("series__half", `series__half--${end}`, person.mine && "series__half--mine")} style={props.place}>
      {toSpine(end, [props.cells, name, tot])}
    </div>
  );
}

/** Where a side's k-th line of a role sits: its last stands as tall as the other side's lines left (spec/12: a sub's opposite number). */
const placeOf = (end: End, games: number, k: number, count: number, rows: number): CSSProperties => ({
  ...statColumns(end, games),
  gridRow: `${k + 1} / span ${k === count - 1 ? rows - k : 1}`,
});

/** A player's line in a role's row: his series total in his listed role's row alone. */
type RowLine = Omit<PlayerLine, "total"> & { total?: number };

const playerHalf = (end: End, p: RowLine, place: CSSProperties, root: boolean) => (
  <Half key={p.id} end={end} person={p} sub={p.sub} total={p.total} place={place} root={root} cells={p.games.map((game, i) => <PlayerCell key={i} game={game} />)} />
);

const roleOf = (p: PlayerLine, game: GameCell) => game.played ?? p.role;

/** A role's row on one side: each player listed in it with the games he played in it, then any who played a game in it from
 *  another role, that game alone and no total (Craig, 8 Dec 2026). Example: a mid who jungles game 2 has game 2 in the jungle's row. */
export function rowLines(players: readonly PlayerLine[], role: RoleKey): RowLine[] {
  const inRole = (p: PlayerLine) => p.games.map((game) => (game && roleOf(p, game) === role ? game : null));
  const listed = players.filter((p) => p.role === role).map((p) => ({ ...p, games: inRole(p) }));
  const visiting = players
    .filter((p) => p.role !== role && p.games.some((game) => game && roleOf(p, game) === role))
    .map((p): RowLine => ({ ...p, games: inRole(p), total: undefined }));
  return [...listed, ...visiting];
}

const coachHalf = (games: Game[], end: End, coach: CoachLine, root: boolean) => (
  <Half end={end} person={coach} coach total={coach.total} result={coach.result} place={statColumns(end, games.length)} root={root} cells={games.map((_, i) => <CoachGame key={i} game={coach.games[i]} />)} />
);

/** The head over a side: `Game 1` and this side's W or L (or the Live tag) a game, and Series over the totals. */
function HeadHalf({ games, team, end }: { games: Game[]; team: TeamSheet; end: End }) {
  const heads = games.map((game, i) => (
    <div key={i} className="series__gh">
      {gameName(i + 1)}
      {"clock" in game ? <LiveTag /> : <span className={cx("series__chip", gameWon(game, team.code) ? "series__chip--won" : "series__chip--lost")}>{outcome(gameWon(game, team.code))}</span>}
    </div>
  ));
  return (
    <div className={cx("series__half", `series__half--${end}`, "series__half--head")} style={statColumns(end, games.length)}>
      {toSpine(end, [heads, <div key="name" />, <div key="tot" className="series__gh series__gh--tot">{WORDS.series}</div>])}
    </div>
  );
}

/** Player stats, the second tab: a row a role, each game in the row of the role played, the teams mirrored about the spine, each name beside its series total; a sub hangs under the player he replaced, the player facing them as tall as both (1440-stats.png, 1440-21.png).
 *  Who to root for shows while the series is `live`, as before it; once final, EO alone (Craig, 9 Dec 2026). */
export function StatsBoard({ series, live }: { series: PlayedSeries; live: boolean }) {
  const { home, away, games } = series;
  return (
    <Board home={home} away={away}>
      <div className="series__row series__row--head">
        <HeadHalf games={games} team={home} end="home" />
        <div className="series__spine" style={{ gridColumn: 2 }} />
        <HeadHalf games={games} team={away} end="away" />
      </div>
      {ROLE_KEYS.map((role) => {
        const [a, b] = [rowLines(home.players, role), rowLines(away.players, role)];
        const rows = Math.max(a.length, b.length);
        return (
          <div key={role} className="series__row">
            {a.map((p, k) => playerHalf("home", p, placeOf("home", games.length, k, a.length, rows), live))}
            <Spine icon={role} rows={rows} />
            {b.map((p, k) => playerHalf("away", p, placeOf("away", games.length, k, b.length, rows), live))}
          </div>
        );
      })}
      <div className="series__row series__row--coach">
        {coachHalf(games, "home", home.coach, live)}
        <Spine icon="coach" />
        {coachHalf(games, "away", away.coach, live)}
      </div>
    </Board>
  );
}
