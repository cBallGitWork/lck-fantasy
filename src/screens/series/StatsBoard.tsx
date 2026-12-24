import { Fragment, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { cx, DOT, gameNo, LiveTag, NONE, outcome, pointsOf, signed } from "../../parts";
import { ROLE_KEYS, ROLE_NAME, type RoleKey, type SlotKey } from "../../rift";
import { Spine, Who, type End } from "./Board";
import { eventOf } from "./events";
import { gameWon } from "./games";
import { LineMark } from "./LineMark";
import type { CoachCell, CoachLine, Game, GameCell, Person, PlayedSeries, PlayerLine, TeamSheet } from "./types";
import { gameName, gamesOf, WORDS } from "./words";

/** The coach's series result as the picture draws it: `W +3`, `L −1`. */
const resultLabel = (points: number) => `${outcome(points > 0)} ${signed(points)}`;

/** A game's points on the quiet square; a minus red on the chip (What binds 12). */
const Points = ({ points }: { points: number }) => <span className={cx("series__p num", points < 0 && "series__p--minus")}>{pointsOf(points)}</span>;

/** A game he sat out, or a coach's game his team didn't play. */
const Dash = () => <span className="series__none">{NONE}</span>;

/** A game's cell, a player's or a coach's. */
type Cell = GameCell | CoachCell;

/** What a cell holds before its points: a player's champion and his kills, deaths and assists written `5/1/9`; a coach's
 *  marks of the lines he scored, none when he scored none (What binds 12 and 14). No Player of the Game (Craig, 8 Dec 2026). */
function What({ cell }: { cell: Cell }) {
  if ("champion" in cell) {
    return (
      <>
        <span className="series__ch">{cell.champion}</span>
        <span className="series__kda num">{cell.kda.join("/")}</span>
      </>
    );
  }
  return (
    <span className="series__lines">
      {cell.lines.map((line) => {
        const kind = eventOf(line);
        return <LineMark key={line} kind={kind.mark} label={kind.word} />;
      })}
    </span>
  );
}

/** A game's cell on a desk, one line: what it holds, then its points. A dropped game is greyed and bare; a dash where there is none. */
function GameBox({ cell }: { cell: Cell | null | undefined }) {
  if (!cell) {
    return (
      <div className="series__gc">
        <Dash />
      </div>
    );
  }
  return (
    <div className={cx("series__gc", !cell.counts && "series__gc--drop")}>
      <What cell={cell} />
      <Points points={cell.points} />
    </div>
  );
}

/** One line of a role's row on a side: who he is, his games, and his series total where the row is his listed role's. */
interface Line {
  person: Person;
  coach?: boolean;
  sub?: boolean;
  total?: number;
  /** The coach's series result once final. */
  result?: number;
  /** One per game of the series; none where he sat out or his team didn't play. */
  games: (Cell | null | undefined)[];
}

/** Where a side's k-th line of a role sits: its last stands as tall as the other side's lines left (spec/12: a sub's opposite number). */
const rowOf = (k: number, count: number, rows: number): CSSProperties => ({ gridRow: `${k + 1} / span ${k === count - 1 ? rows - k : 1}` });

/** His games in order with their points, the closed row's line on a narrow window: `G1 4 · G2 6` (What binds 19). */
function Summary({ games }: { games: Line["games"] }) {
  const played = games.flatMap((cell, i) => (cell ? [{ n: i + 1, cell }] : []));
  if (played.length === 0) return null;
  return (
    <span className="series__sum num">
      {played.map(({ n, cell }, at) => (
        <Fragment key={n}>
          {at > 0 && DOT}
          <span className={cx(!cell.counts && "series__sum-drop")}>
            {gameNo(n)} {pointsOf(cell.points)}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

/** A line's two pieces on its side: his name with his games, and his series total by the spine (What binds 11 and 13). */
function Side({ end, team, icon, line, place, root }: { end: End; team: string; icon: SlotKey; line: Line; place: CSSProperties; root: boolean }) {
  const { total, result } = line;
  return (
    <>
      <div className={cx("series__half", `series__half--${end}`)} style={place}>
        <Who person={line.person} team={team} role={icon} coach={line.coach} sub={line.sub} root={root}>
          <Summary games={line.games} />
        </Who>
        {line.games.map((cell, i) => (
          <GameBox key={i} cell={cell} />
        ))}
      </div>
      <div className={cx("series__tt", `series__tt--${end}`)} style={place}>
        {total !== undefined && <span className={cx("series__tot num", total < 0 && "series__tot--minus")}>{pointsOf(total)}</span>}
        {result !== undefined && <small>{resultLabel(result)}</small>}
      </div>
    </>
  );
}

/** One side of a game's line in an opened row: what the cell holds and its points, the points by the game's name on both sides. */
function MoreSide({ end, cell }: { end: End; cell: Cell | null | undefined }) {
  return (
    <span className={cx("series__ml-side", `series__ml-side--${end}`, cell && !cell.counts && "series__ml-side--drop")}>
      {cell ? (
        <>
          <What cell={cell} />
          <Points points={cell.points} />
        </>
      ) : (
        <span className="series__lines">
          <Dash />
        </span>
      )}
    </span>
  );
}

/** A side's game in a role's row: whichever of its lines played it. */
const cellAt = (lines: readonly Line[], game: number) => lines.map((line) => line.games[game]).find(Boolean);

/** The opened row on a narrow window (What binds 19): a line a game, each team's champion, K/D/A and points either side of `G1`, under the heads `K D A`. */
function More({ home, away, games, coach }: { home: readonly Line[]; away: readonly Line[]; games: number; coach: boolean }) {
  return (
    <div className="series__more">
      {!coach && (
        <div className="series__ml series__ml--head" aria-hidden="true">
          <span className="series__ml-side series__ml-side--home">
            <span className="series__label series__kda">{WORDS.kda}</span>
          </span>
          <span />
          <span className="series__ml-side series__ml-side--away">
            <span className="series__label series__kda">{WORDS.kda}</span>
          </span>
        </div>
      )}
      {Array.from({ length: games }, (_, i) => (
        <div key={i} className="series__ml">
          <MoreSide end="home" cell={cellAt(home, i)} />
          <span className="series__label">{gameNo(i + 1)}</span>
          <MoreSide end="away" cell={cellAt(away, i)} />
        </div>
      ))}
    </div>
  );
}

/**
 * A role's row (What binds 11 and 19): the left team's player, a cell a game, his series total; the spine; the right
 * team's total, player, a cell a game. A sub hangs under the player he replaced, the player facing them as tall as both.
 * On a narrow window the cells give way to each side's games in order, and the row opens on a tap to a line a game.
 */
function Row(props: { icon: SlotKey; home: readonly Line[]; away: readonly Line[]; teams: readonly [string, string]; games: number; ruled?: boolean; root: boolean; startOpen: boolean }) {
  const { icon, home, away, games, root } = props;
  const [open, setOpen] = useState(props.startOpen);
  const rows = Math.max(home.length, away.length, 1);
  const arrow = useRef<HTMLButtonElement>(null);
  // A tap anywhere on the row but a name, which opens his card, or a hover's word; only where the stylesheet shows the
  // row's arrow, so a desk's row, which has nothing to open, holds no hidden state.
  const onRow = (event: MouseEvent<HTMLElement>) => {
    if (arrow.current && getComputedStyle(arrow.current).display === "none") return;
    if (!(event.target as HTMLElement).closest("a, button, .hint")) setOpen(!open);
  };
  return (
    <>
      {/* The row's key is its arrow, which a keyboard and a reader reach: the row's own tap is the pointer's wider target. */}
      <div className={cx("series__st", props.ruled && "series__st--ruled", open && "series__st--open")} onClick={onRow}>
        {home.map((line, k) => (
          <Side key={line.person.id} end="home" team={props.teams[0]} icon={icon} line={line} place={rowOf(k, home.length, rows)} root={root} />
        ))}
        <Spine icon={icon} rows={rows} />
        {away.map((line, k) => (
          <Side key={line.person.id} end="away" team={props.teams[1]} icon={icon} line={line} place={rowOf(k, away.length, rows)} root={root} />
        ))}
        <button ref={arrow} type="button" className="series__arrow key-bare" style={{ gridRow: `1 / span ${rows}` }} aria-expanded={open} aria-label={gamesOf(ROLE_NAME[icon])} onClick={() => setOpen(!open)}>
          <span aria-hidden="true">›</span>
        </button>
      </div>
      {open && <More home={home} away={away} games={games} coach={icon === "coach"} />}
    </>
  );
}

/** A player's line in a role's row: his series total in his listed role's row alone. */
type RowLine = Omit<PlayerLine, "total"> & { total?: number };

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

const playerLine = (p: RowLine): Line => ({ person: p, sub: p.sub, total: p.total, games: p.games });

/** The coach's line: a cell a game of the series, none where his team didn't play it. */
const coachLine = (coach: CoachLine, games: readonly Game[]): Line => ({ person: coach, coach: true, total: coach.total, result: coach.result, games: games.map((_, i) => coach.games[i]) });

/** The head over a side: `Game 1`, `K D A` and this side's W or L (or the Live tag) a game. */
function HeadHalf({ games, team, end }: { games: Game[]; team: TeamSheet; end: End }) {
  return (
    <div className={cx("series__half", `series__half--${end}`)}>
      <div className="series__who" />
      {games.map((game, i) => {
        const won = gameWon(game, team.code);
        return (
          <div key={i} className="series__gh">
            <span className="series__label">{gameName(i + 1)}</span>
            <span className="series__label">{WORDS.kda}</span>
            {"clock" in game ? (
              <span className="series__gh-live">
                <LiveTag />
              </span>
            ) : (
              game.winner !== null && <span className={cx("series__w", !won && "series__w--lost")}>{outcome(won)}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Player stats, the second tab (What binds 11 to 15, 19): a head row naming each game, then a row a role, each game in
 * the row of the role played, the coach last under a rule. Who to root for shows while the series is `live`, as before
 * it; once final, effective ownership alone (Craig, 9 Dec 2026). `open` is the role whose row arrives opened, as the
 * phone's pictures draw Mid's; the page arrives with every row closed.
 */
export function StatsBoard({ series, live, open }: { series: PlayedSeries; live: boolean; open?: SlotKey }) {
  const { home, away, games } = series;
  const teams = [home.code, away.code] as const;
  const head = (end: End) => (
    <div className={cx("series__tt", `series__tt--${end}`)}>
      <span className="series__label">{WORDS.series}</span>
    </div>
  );
  return (
    <div className={cx("series__board series__board--stats", games.length > 2 && "series__board--three")}>
      <div className="series__st series__st--head">
        <HeadHalf games={games} team={home} end="home" />
        {head("home")}
        <div className="series__spine" />
        {head("away")}
        <HeadHalf games={games} team={away} end="away" />
      </div>
      {ROLE_KEYS.map((role) => (
        <Row key={role} icon={role} home={rowLines(home.players, role).map(playerLine)} away={rowLines(away.players, role).map(playerLine)} teams={teams} games={games.length} root={live} startOpen={open === role} />
      ))}
      <Row icon="coach" home={[coachLine(home.coach, games)]} away={[coachLine(away.coach, games)]} teams={teams} games={games.length} ruled root={live} startOpen={open === "coach"} />
    </div>
  );
}
