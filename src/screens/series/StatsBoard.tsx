import { useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { cx, gameNo, LiveTag, NONE, outcome, pointsOf, ShirtTile, signed } from "../../parts";
import { ROLE_KEYS, ROLE_NAME, type RoleKey, type SlotKey } from "../../rift";
import { measureVar } from "../../theme/tokens";
import { Col, colsOf, type Cols, EoHead, Mine, Ownership, RootFor, Spine, Who, type End } from "./Board";
import { eventOf } from "./events";
import { LineMark } from "./LineMark";
import "./stats.css";
import type { CoachCell, CoachLine, Game, GameCell, Person, PlayedSeries, PlayerLine } from "./types";
import { gameName, gamesOf, WORDS } from "./words";

/** The coach's series result as the picture draws it: `W +3`, `L −1`. */
const resultLabel = (points: number) => `${outcome(points > 0)} ${signed(points)}`;

/** A game's points on the quiet square, a minus with its sign; a dropped game's greyed, with no square (What binds 12). */
function Points({ cell }: { cell: Cell }) {
  const { points, counts } = cell;
  return <span className={cx("series__p num", !counts && "series__p--drop")}>{pointsOf(points)}</span>;
}

/** A game he sat out, or a coach's game his team didn't play. */
const Dash = () => <span className="series__none">{NONE}</span>;

/** A game's cell, a player's or a coach's. */
type Cell = GameCell | CoachCell;

/** What an opened row says of a game before its points: a player's champion and his kills, deaths and assists written `5/1/9`; a coach's
 *  marks of the lines he scored, none when he scored none (What binds 14). No Player of the Game (Craig, 8 Dec 2026). */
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

/** A game's column on a desk: its points alone, a dash where there are none (What binds 11). */
const GameBox = ({ cell }: { cell: Cell | null | undefined }) => <div className="series__gc">{cell ? <Points cell={cell} /> : <Dash />}</div>;

/** The most games a side's columns hold at their full width, his shirt beside them (What binds 11). */
const FULL_COLUMNS = 3;

/** A side's games, a column each, as wide in every row as in the head. */
const Columns = ({ games, children }: { games: number; children: ReactNode }) => (
  <div className="series__gcs" style={{ flexBasis: `calc(${games} * ${measureVar(games > FULL_COLUMNS ? "seriesStatsGameLong" : "seriesStatsGame")})` }}>
    {children}
  </div>
);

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

/** His games in order as small squares, the closed row's line on a narrow window (What binds 19): a dropped one is greyed, with no square. */
function Summary({ games }: { games: Line["games"] }) {
  const played = games.flatMap((cell, i) => (cell ? [{ n: i + 1, cell }] : []));
  if (played.length === 0) return null;
  return (
    <span className="series__sum num">
      {played.map(({ n, cell }) => (
        <span key={n} className={cx("series__mini", !cell.counts && "series__mini--drop")}>
          <span className="unseen">{gameNo(n)} </span>
          {pointsOf(cell.points)}
        </span>
      ))}
    </span>
  );
}

/** A line's pieces on its side: his shirt and name, his ownership, his games, and his series total by the spine (What binds 11 and 13). */
function Side({ end, team, line, place, cols }: { end: End; team: string; line: Line; place: CSSProperties; cols: Cols }) {
  const { total, result } = line;
  return (
    <>
      <Mine person={line.person} end={end} place={place} />
      <div className={cx("series__half", `series__half--${end}`)} style={place}>
        <Who person={line.person} team={team} coach={line.coach} sub={line.sub} root={cols.root}>
          <Summary games={line.games} />
        </Who>
        <ShirtTile team={team} size="row" className="series__shirt" />
        {cols.eo && (
          <Col>
            <Ownership person={line.person} />
            {cols.root && <RootFor person={line.person} />}
          </Col>
        )}
        <Columns games={line.games.length}>
          {line.games.map((cell, i) => (
            <GameBox key={i} cell={cell} />
          ))}
        </Columns>
      </div>
      <div className={cx("series__tt", `series__tt--${end}`)} style={place}>
        {total !== undefined && <span className="series__tot display-face num">{pointsOf(total)}</span>}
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
          <Points cell={cell} />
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

/** The opened row, at every width (What binds 14): a line a game, each team's champion, K/D/A and points either side of `G1`, under the heads `K D A`. */
function More({ home, away, games, coach }: { home: readonly Line[]; away: readonly Line[]; games: number; coach: boolean }) {
  return (
    <div className="series__more">
      {!coach && (
        <div className="series__ml series__ml--head" aria-hidden="true">
          <span className="series__ml-side series__ml-side--home">
            <span className="series__label series__kda caps-label">{WORDS.kda}</span>
          </span>
          <span />
          <span className="series__ml-side series__ml-side--away">
            <span className="series__label series__kda caps-label">{WORDS.kda}</span>
          </span>
        </div>
      )}
      {Array.from({ length: games }, (_, i) => (
        <div key={i} className="series__ml">
          <MoreSide end="home" cell={cellAt(home, i)} />
          <span className="series__label caps-label">{gameNo(i + 1)}</span>
          <MoreSide end="away" cell={cellAt(away, i)} />
        </div>
      ))}
    </div>
  );
}

/**
 * A role's row (What binds 11, 14 and 19): from the spine outwards on both sides, the series total, the player and his
 * points in each game. A sub hangs under the player he replaced, the player facing them as tall as both. A tap opens it
 * to a line a game.
 */
function Row(props: { icon: SlotKey; home: readonly Line[]; away: readonly Line[]; teams: readonly [string, string]; games: number; cols: Cols; startOpen: boolean }) {
  const { icon, home, away, games, cols } = props;
  const [open, setOpen] = useState(props.startOpen);
  const rows = Math.max(home.length, away.length, 1);
  // A tap anywhere on the row but a name, which opens his card, or a hover's word.
  const onRow = (event: MouseEvent<HTMLElement>) => {
    if (!(event.target as HTMLElement).closest("a, button, .hint")) setOpen(!open);
  };
  return (
    <>
      {/* The row's key is its arrow, which a keyboard and a reader reach: the row's own tap is the pointer's wider target. */}
      <div className={cx("series__st", icon === "coach" && "series__st--coach", open && "series__st--open")} onClick={onRow}>
        {home.map((line, k) => (
          <Side key={line.person.id} end="home" team={props.teams[0]} line={line} place={rowOf(k, home.length, rows)} cols={cols} />
        ))}
        <Spine icon={icon} rows={rows} />
        {away.map((line, k) => (
          <Side key={line.person.id} end="away" team={props.teams[1]} line={line} place={rowOf(k, away.length, rows)} cols={cols} />
        ))}
        <button type="button" className="series__arrow key-bare" style={{ gridRow: `1 / span ${rows}` }} aria-expanded={open} aria-label={gamesOf(ROLE_NAME[icon])} onClick={() => setOpen(!open)}>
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

/** The head over a side: his ownership's, with who to root for's under it while that shows, then each game's name, `Live` with the one being played. */
function HeadHalf({ games, end, cols }: { games: Game[]; end: End; cols: Cols }) {
  const name = games.length > FULL_COLUMNS ? gameNo : gameName;
  return (
    <div className={cx("series__half", `series__half--${end}`)}>
      <div className="series__who" />
      {cols.eo && (
        <Col>
          <EoHead />
          {cols.root && <span className="series__label caps-label">{WORDS.rootFor}</span>}
        </Col>
      )}
      <Columns games={games.length}>
        {games.map((game, i) => (
          <div key={i} className="series__gc">
            <span className="series__label caps-label">{name(i + 1)}</span>
            {"clock" in game && <LiveTag />}
          </div>
        ))}
      </Columns>
    </div>
  );
}

/** The head over a side's totals. */
const HeadTotal = ({ end }: { end: End }) => (
  <div className={cx("series__tt", `series__tt--${end}`)}>
    <span className="series__label caps-label">{WORDS.best}</span>
  </div>
);

/**
 * Player stats, the first tab (What binds 11 to 15, 19): a head row naming each game and the totals, then a row a role,
 * each game in the row of the role played, the coach last. Who to root for shows while the series is
 * `live`, as before it; once final, effective ownership alone (Craig, 9 Dec 2026). `open` is the role whose row arrives
 * opened, as the pictures draw Mid's; the page arrives with every row closed. Past three games a side, as in a best of
 * five, the columns stand closer and the shirts give them their room.
 */
export function StatsBoard({ series, live, open }: { series: PlayedSeries; live: boolean; open?: SlotKey }) {
  const { home, away, games } = series;
  const known = colsOf(home, away);
  const cols = { ...known, root: live && known.root };
  const row = (icon: SlotKey, ours: readonly Line[], theirs: readonly Line[]) => (
    <Row key={icon} icon={icon} home={ours} away={theirs} teams={[home.code, away.code]} games={games.length} cols={cols} startOpen={open === icon} />
  );
  return (
    <div className={cx("series__board", games.length > FULL_COLUMNS && "series__board--long")}>
      <div className="series__st series__st--head">
        <HeadHalf games={games} end="home" cols={cols} />
        <HeadTotal end="home" />
        <HeadTotal end="away" />
        <HeadHalf games={games} end="away" cols={cols} />
      </div>
      {ROLE_KEYS.map((role) => row(role, rowLines(home.players, role).map(playerLine), rowLines(away.players, role).map(playerLine)))}
      {row("coach", [coachLine(home.coach, games)], [coachLine(away.coach, games)])}
    </div>
  );
}
