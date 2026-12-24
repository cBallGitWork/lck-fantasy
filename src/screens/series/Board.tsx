import type { CSSProperties, ReactNode } from "react";
import { Cake, Crest, cx, eoOf, GoLink, Hint, Yours, pct, signed, teamColour, TeamBar } from "../../parts";
import { cardGo } from "../../paths";
import { RoleIcon, ROLE_KEYS, ROLE_NAME, type RoleKey, type SlotKey } from "../../rift";
import { measureVar } from "../../theme/tokens";
import "./board.css";
import "./ownership.css";
import type { Person, Roster, Side } from "./types";
import { WORDS } from "./words";

// The Series board's shared pieces (approved/series/, Layout): one panel for both teams, mirrored
// about a centre spine as the broadcast's lineups strip. Events and Player stats draw on it, and the
// rosters before a series starts.

/** Home is drawn left of the spine, its cells leading to it; away mirrors it. */
export type End = "home" | "away";

/** A side's parts in order from the outer edge in: home's run to the spine, away's back out of it. A
 *  part may be a run of cells, kept in its own order: Game 1 before Game 2 on both sides (1440-stats.png). */
export const toSpine = <T,>(end: End, parts: T[]) => (end === "home" ? parts : [...parts].reverse());

/** A side's column on the board: home left of the spine, away right. */
export const sideColumn = (end: End): CSSProperties => ({ gridColumn: end === "home" ? 1 : 3 });

/** A Player stats side's columns, from the outer edge in: a column a game, the name (narrower with three games), the series total. */
export const statColumns = (end: End, games: number): CSSProperties => ({
  ...sideColumn(end),
  gridTemplateColumns: toSpine(end, [`repeat(${games}, minmax(0, 1fr))`, measureVar(games > 2 ? "seriesNameThree" : "seriesName"), measureVar("seriesTotal")]).join(" "),
});

/** The board's head: each team's crest, bar, code and name at its own end, a rule of its colour under it. */
function Head({ home, away }: { home: Side; away: Side }) {
  const team = (s: Side, end: End) => (
    <div className={cx("series__band", end === "away" && "series__band--away")} style={{ borderBottomColor: teamColour(s.code) }}>
      {toSpine(end, [<Crest key="crest" team={s.code} size="crestBand" />, <TeamBar key="bar" team={s.code} wide />, <b key="code">{s.code}</b>, s.name !== s.code && <span key="name">{s.name}</span>])}
    </div>
  );
  return (
    <div className="series__head">
      {team(home, "home")}
      {team(away, "away")}
    </div>
  );
}

/** The panel: its head, then its rows. */
export function Board({ home, away, children }: { home: Side; away: Side; children: ReactNode }) {
  return (
    <div className="series__board">
      <Head home={home} away={away} />
      {children}
    </div>
  );
}

/** A name that opens its card, a cake after it in his birthday's week (spec/13), then `after` (an event's count), then your dot. */
export function Name({ person, coach = false, after }: { person: Person; coach?: boolean; after?: string }) {
  return (
    <>
      <GoLink go={cardGo(person.id, coach)} className={cx("hit-target", person.mine && "yours")}>
        <b>{person.name}</b>
      </GoLink>
      <Cake name={person.name} />
      {after}
      {person.mine && <Yours />}
    </>
  );
}

/** Who to root for: your stake in him minus his effective ownership, in hundredths so the sum is
 *  exact (spec/12, Series page; Craig, 9 Dec 2026). Example: you start Chovy at 40%, so +0.6; you
 *  don't have Faker at 40%, so −0.4. */
export const rootFor = (stake: number, eoPct: number) => (Math.round(stake * 100) - eoPct) / 100;

/** Under a name: his effective ownership for the week, then, before and during the series and with
 *  a team, who to root for, green for and red against, explained by its hover (Craig, 9 Dec 2026). */
export function Ownership({ person, root }: { person: Person; root: boolean }) {
  if (person.eoPct === undefined) return null;
  const figure = person.stake === undefined ? undefined : rootFor(person.stake, person.eoPct);
  return (
    <small className="series__eo quiet num">
      {eoOf(pct(person.eoPct))}
      {root && figure !== undefined && (
        <Hint line={WORDS.rootForHint} className={cx("series__root", figure > 0 && "series__root--for", figure < 0 && "series__root--against")}>
          {signed(figure)}
        </Hint>
      )}
    </small>
  );
}

/** A role's icon over its word, in the spine, as tall as the role's lines. */
export function Spine({ icon, rows = 1 }: { icon: SlotKey; rows?: number }) {
  return (
    <div className="series__spine" style={{ gridColumn: 2, gridRow: `1 / span ${rows}` }}>
      <RoleIcon role={icon} className="series__spine-icon" />
      <span aria-hidden="true">{ROLE_NAME[icon]}</span>
    </div>
  );
}

/** Before it starts: both rosters facing each other across the spine, two of a team in one role one under the other, coach last (1440-next.png). */
export function RosterBoard({ home, away }: { home: Roster; away: Roster }) {
  const half = (people: readonly Person[], end: End, coach?: boolean) =>
    people.length > 0 && (
      <div className={cx("series__half", "series__half--roster", `series__half--${end}`, people.some(({ mine }) => mine) && "series__half--mine")} style={sideColumn(end)}>
        {people.map((person) => (
          <div key={person.id} className="series__name">
            <Name person={person} coach={coach} />
            <Ownership person={person} root />
          </div>
        ))}
      </div>
    );
  const inRole = (side: Roster, role: RoleKey) => side.players.filter((player) => player.role === role);
  return (
    <Board home={home} away={away}>
      {ROLE_KEYS.map((role) => (
        <div key={role} className="series__row series__row--roster">
          {half(inRole(home, role), "home")}
          <Spine icon={role} />
          {half(inRole(away, role), "away")}
        </div>
      ))}
      <div className="series__row series__row--roster series__row--coach">
        {half([home.coach], "home", true)}
        <Spine icon="coach" />
        {half([away.coach], "away", true)}
      </div>
    </Board>
  );
}
