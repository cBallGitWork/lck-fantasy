import type { CSSProperties, ReactNode } from "react";
import { Crest, cx, GoLink, LineMark, LiveTag, MeDot, MINUS, NONE, outcome, signed, teamColour, TeamBar } from "../../parts";
import { cardGo } from "../../paths";
import { RoleIcon, ROLE_KEYS, ROLE_NAME, type IconKey } from "../../rift";
import { measureVar } from "../../theme/tokens";
import "./board.css";
import type { CoachCell, CoachLine, Game, GameCell, Person, PlayedSeries, PlayerLine, Roster, Side, TeamSheet } from "./types";
import { EVENT_WORD, gameName, WORDS } from "./words";

// The board (docs/design/approved/series/): one panel for both teams, mirrored about a centre spine,
// as the broadcast's lineups strip. Events and Player stats are its two tabs; before the series starts
// it holds both rosters.

export const gameWon = (game: Game, code: string) => "winner" in game && game.winner === code;

/** A figure as the board writes it: `3`, `0`, `−1`. */
const figure = (n: number) => (n < 0 ? `${MINUS}${-n}` : String(n));

/** The coach's series result as the picture draws it: `W +3`, `L −1`. */
const resultLabel = (points: number) => `${outcome(points > 0)} ${signed(points)}`;

type Half = "home" | "away";

/** The head: each team's crest, colour bar, code and name at its own end, a rule of its colour under it. */
function Band({ home, away }: { home: Side; away: Side }) {
  const team = (side: Side, at: Half) => {
    const parts = [
      <Crest key="crest" team={side.code} size="crestBand" />,
      <TeamBar key="bar" team={side.code} wide />,
      <b key="code">{side.code}</b>,
      side.name !== side.code && <span key="name">{side.name}</span>,
    ];
    return (
      <div className={cx("series__band-team", `series__band-team--${at}`)} style={{ borderBottomColor: teamColour(side.code) }}>
        {at === "home" ? parts : parts.reverse()}
      </div>
    );
  };
  return (
    <div className="series__band">
      {team(home, "home")}
      {team(away, "away")}
    </div>
  );
}

/** A player's or coach's name, opening his card; your own carry the dot. */
export function NameLink({ person, coach }: { person: Person; coach: boolean }) {
  return (
    <>
      <GoLink go={cardGo(person.id, coach)}>
        <b>{person.name}</b>
      </GoLink>
      {person.mine && <MeDot />}
    </>
  );
}

export const dash = <span className="quiet">{NONE}</span>;

/** A game's points: the best 2 on a filled square (red for a minus), a dropped game's bare; a crown before the Player of the Game's. */
function Points({ points, counts, pog }: { points: number; counts: boolean; pog?: boolean }) {
  return (
    <span className="series__points num">
      {pog && <LineMark kind="pog" label={WORDS.pog} />}
      <span className={counts ? cx("series__box", points < 0 && "series__box--minus") : "series__bare"}>{figure(points)}</span>
    </span>
  );
}

function PlayerCell({ game }: { game: GameCell | null }) {
  if (!game) return <div className="series__cell">{dash}</div>;
  const [kills, deaths, assists] = game.kda;
  return (
    <div className={cx("series__cell", !game.counts && "series__cell--dropped")}>
      <div className="series__cell-top">
        <span className="series__champ">{game.champion}</span>
        <Points points={game.points} counts={game.counts} pog={game.pog} />
      </div>
      <div className="series__kda num">
        <span>
          <LineMark kind="kills" label={WORDS.kills} />
          {kills}
        </span>
        <span className="series__deaths">
          <LineMark kind="deaths" label={WORDS.deaths} />
          {deaths}
        </span>
        <span className="series__assists">
          <LineMark kind="assists" label={WORDS.assists} />
          {assists}
        </span>
      </div>
    </div>
  );
}

function CoachGameCell({ game }: { game: CoachCell }) {
  return (
    <div className={cx("series__cell", !game.counts && "series__cell--dropped")}>
      <div className="series__cell-top">
        <span className="series__lines">
          {game.lines.map((line) => (
            <LineMark key={line} kind={line} label={EVENT_WORD[line]} className="series__coach-mark" />
          ))}
        </span>
        <Points points={game.points} counts={game.counts} />
      </div>
    </div>
  );
}

/** A side's columns: its games outwards from the spine, its name, then its series total at the spine; the away side mirrored. */
function columns(games: number, at: Half): string {
  const cols = [`repeat(${games}, minmax(0, 1fr))`, measureVar(games > 2 ? "seriesNameThree" : "seriesName"), measureVar("seriesTotal")];
  return (at === "home" ? cols : cols.reverse()).join(" ");
}

function HalfRow({ at, games, mine, cells, name, total, style }: { at: Half; games: number; mine?: boolean; cells: ReactNode[]; name: ReactNode; total: ReactNode; style?: CSSProperties }) {
  return (
    <div className={cx("series__half", `series__half--${at}`, mine && "series__half--mine")} style={{ ...style, gridTemplateColumns: columns(games, at) }}>
      {at === "home" ? [...cells, name, total] : [total, name, ...cells]}
    </div>
  );
}

/** A name beside its series total, at the spine (Craig, 27 Nov 2026); a sub marked `Sub`. */
function NameCell({ person, coach = false, sub }: { person: Person; coach?: boolean; sub?: boolean }) {
  return (
    <div className="series__name">
      <span>
        <NameLink person={person} coach={coach} />
      </span>
      {sub && <small className="quiet">{WORDS.sub}</small>}
    </div>
  );
}

function Total({ total, result }: { total: number; result?: number }) {
  return (
    <div className={cx("series__total num", total < 0 && "series__total--minus")}>
      {figure(total)}
      {result !== undefined && <small>{resultLabel(result)}</small>}
    </div>
  );
}

function Spine({ icon, rows = 1 }: { icon: IconKey; rows?: number }) {
  return (
    <div className="series__spine" style={{ gridColumn: 2, gridRow: `1 / span ${rows}` }}>
      <RoleIcon role={icon} className="series__spine-icon" />
      <span aria-hidden="true">{ROLE_NAME[icon]}</span>
    </div>
  );
}

function PlayerHalf({ p, at, games, style }: { p: PlayerLine; at: Half; games: number; style?: CSSProperties }) {
  return (
    <HalfRow
      at={at}
      games={games}
      mine={p.mine}
      style={style}
      cells={p.games.map((game, i) => (
        <PlayerCell key={i} game={game} />
      ))}
      name={<NameCell person={p} sub={p.sub} />}
      total={<Total total={p.total} />}
    />
  );
}

function CoachHalf({ coach, at, games }: { coach: CoachLine; at: Half; games: number }) {
  return (
    <HalfRow
      at={at}
      games={games}
      mine={coach.mine}
      style={{ gridColumn: at === "home" ? 1 : 3 }}
      cells={coach.games.map((game, i) => (
        <CoachGameCell key={i} game={game} />
      ))}
      name={<NameCell person={coach} coach />}
      total={<Total total={coach.total} result={coach.result} />}
    />
  );
}

/** Each game's head over its column: `Game 1` and W or L for this side, or the Live tag. */
function GameHeads({ games, code, at }: { games: Game[]; code: string; at: Half }) {
  const heads = games.map((game, i) => (
    <div key={i} className="series__head">
      {gameName(i + 1)}
      {"clock" in game ? (
        <LiveTag />
      ) : (
        <span className={cx("series__chip", gameWon(game, code) ? "series__chip--won" : "series__chip--lost")}>{outcome(gameWon(game, code))}</span>
      )}
    </div>
  ));
  return (
    <HalfRow at={at} games={games.length} cells={heads} name={<div />} total={<div className="series__head series__head--total">{WORDS.series}</div>} style={{ gridColumn: at === "home" ? 1 : 3 }} />
  );
}

/** A role's players on one side: one, or the player and the sub who replaced him. */
const inRole = (team: TeamSheet, role: string) => team.players.filter((p) => p.role === role);

/** Player stats: a row a role, the role in the spine; a sub's row under the player he replaced, the player facing them as tall as both; the coach last, under a rule. */
export function PlayerStats({ series }: { series: PlayedSeries }) {
  const { home, away, games } = series;
  const n = games.length;
  return (
    <div className="series__stats">
      <div className="series__row series__row--head">
        <GameHeads games={games} code={home.code} at="home" />
        <div className="series__spine" style={{ gridColumn: 2 }} />
        <GameHeads games={games} code={away.code} at="away" />
      </div>
      {ROLE_KEYS.map((role) => {
        const sides = [inRole(home, role), inRole(away, role)] as const;
        const tall = Math.max(sides[0].length, sides[1].length);
        return (
          <div key={role} className="series__row">
            {sides.map((players, s) =>
              players.map((p, i) => (
                <PlayerHalf
                  key={p.id}
                  p={p}
                  at={s === 0 ? "home" : "away"}
                  games={n}
                  style={{ gridColumn: s === 0 ? 1 : 3, gridRow: `${i + 1} / span ${i === players.length - 1 ? tall - i : 1}` }}
                />
              )),
            )}
            <Spine icon={role} rows={tall} />
          </div>
        );
      })}
      <div className="series__row series__row--coach">
        <CoachHalf coach={home.coach} at="home" games={n} />
        <Spine icon="coach" />
        <CoachHalf coach={away.coach} at="away" games={n} />
      </div>
    </div>
  );
}

/** Before it starts: both rosters facing each other across the spine, coach last. */
export function Rosters({ home, away }: { home: Roster; away: Roster }) {
  const row = (icon: IconKey, a: Person, b: Person, coach: boolean) => (
    <div key={icon} className={cx("series__row series__row--next", coach && "series__row--coach")}>
      <div className="series__half series__half--home" style={{ gridColumn: 1 }}>
        <NameCell person={a} coach={coach} />
      </div>
      <Spine icon={icon} />
      <div className="series__half series__half--away" style={{ gridColumn: 3 }}>
        <NameCell person={b} coach={coach} />
      </div>
    </div>
  );
  return (
    <div className="series__stats">
      {ROLE_KEYS.map((role, i) => {
        const [a, b] = [home.players[i], away.players[i]];
        return a && b ? row(role, a, b, false) : null;
      })}
      {row("coach", home.coach, away.coach, true)}
    </div>
  );
}

/** The board: its head, then the chosen tab's rows, or the rosters. */
export function Board({ home, away, children }: { home: Side; away: Side; children: ReactNode }) {
  return (
    <section className="series__board">
      <Band home={home} away={away} />
      {children}
    </section>
  );
}
