import { Fragment, type CSSProperties, type ReactNode } from "react";
import { cx, GoLink, Hint, pct, PlayerName, ShirtTile, signed, Yours } from "../../parts";
import { cardGo } from "../../paths";
import { RoleIcon, ROLE_KEYS, ROLE_NAME, type RoleKey, type SlotKey } from "../../rift";
import "./board.css";
import type { Person, Roster } from "./types";
import { WORDS } from "./words";

// The Series board's shared pieces (approved/series/, What binds 6, 8 and 9): one table for both teams about a
// centre spine, each side starting at the centre and running outwards. Events and Player stats draw on it, and the rosters before a
// series starts.

/** Home is drawn left of the spine, away right of it. */
export type End = "home" | "away";

/** The name's pieces, named so the board can lay them out itself on a narrow window. */
const NAME_PIECES = { bar: "series__nm-bar", team: "series__nm-team", name: "series__nm-name", cake: "series__nm-cake" };

/**
 * A name (What binds 9): his team's bar and code, then his name, the link that opens his card, with no role icon; plain,
 * no link, while he has no card (#1280). Yours is said to a reader; the lift is his place's (`Mine`, and Events' own).
 * `children` stand beside the link, never in it: what a narrow window sets with his name (Player stats).
 */
export function Name({ person, team, coach = false, children }: { person: Person; team: string; coach?: boolean; children?: ReactNode }) {
  const name = (
    <>
      <PlayerName team={team} id={person.id} name={person.name} className="series__nm" classes={NAME_PIECES} />
      {person.mine && <Yours />}
    </>
  );
  return (
    <span className={cx("series__pl", person.mine && "series__pl--mine")}>
      {person.noCard ? (
        <span className="series__chip">{name}</span>
      ) : (
        <GoLink go={cardGo(person.id, coach)} className="hit-target series__chip">
          {name}
        </GoLink>
      )}
      {children}
    </span>
  );
}

/** Who to root for: your stake in him minus his effective ownership, in hundredths so the sum is
 *  exact (spec/12, Series page; Craig, 9 Dec 2026). Example: you start Chovy at 40%, so +0.6; you
 *  don't have Faker at 40%, so −0.4. */
export const rootFor = (stake: number, eoPct: number) => (Math.round(stake * 100) - eoPct) / 100;

/** His effective ownership for the week, quiet (`46%`), named by its hover and for a reader (What binds 15). */
export function Ownership({ person }: { person: Person }) {
  if (person.eoPct === undefined) return null;
  return (
    <span className="series__eo num" title={WORDS.eo}>
      <span className="unseen">{WORDS.eo} </span>
      {pct(person.eoPct)}
    </span>
  );
}

/** Who to root for, before and during the series and with a team: a signed figure on the flat chip, green for him and red
 *  against, explained by its hover (Craig, 9 Dec 2026). */
export function RootFor({ person }: { person: Person }) {
  if (person.eoPct === undefined || person.stake === undefined) return null;
  const figure = rootFor(person.stake, person.eoPct);
  return (
    <Hint line={WORDS.rootForHint} className={cx("series__root num", figure > 0 && "series__root--for", figure < 0 && "series__root--against")}>
      {signed(figure)}
    </Hint>
  );
}

/** A role's icon over its word, in the spine, as tall as the role's lines. */
export function Spine({ icon, rows = 1 }: { icon: SlotKey; rows?: number }) {
  return (
    <div className="series__spine" style={{ gridRow: `1 / span ${rows}` }}>
      <RoleIcon role={icon} solid unread className="series__spine-icon" />
      <span className="series__label caps-label">{ROLE_NAME[icon]}</span>
    </div>
  );
}

/** Whether his root-for figure can be worked: it is known, and you have a team. */
const hasRoot = ({ eoPct, stake }: Person) => eoPct !== undefined && stake !== undefined;

/** A name's place on a side, with `Sub` under it. A narrow window has no columns beside it, so his ownership stands with
 *  his name there, and who to root for under it, named. */
export function Who({ person, team, coach, root, sub, children }: { person: Person; team: string; coach?: boolean; root: boolean; sub?: boolean; children?: ReactNode }) {
  return (
    <div className="series__who">
      <Name person={person} team={team} coach={coach}>
        <Ownership person={person} />
        {children}
      </Name>
      {sub && <small className="series__sub-word">{WORDS.sub}</small>}
      {root && hasRoot(person) && (
        <span className="series__for">
          <small className="series__sub-word">{WORDS.rootFor}</small> <RootFor person={person} />
        </span>
      )}
    </div>
  );
}

/** Yours, on his half alone: the lifted ground, its edge at the half's outer end. It lies under what the half holds. */
export const Mine = ({ person, end, place }: { person: Person; end: End; place?: CSSProperties }) =>
  person.mine ? <span className={cx("series__mine", `series__mine--${end}`)} style={place} /> : null;

/** A column beside the name on a desk: his effective ownership, who to root for, or both. */
export const Col = ({ children, wide = false }: { children?: ReactNode; wide?: boolean }) => <div className={cx("series__col num", wide && "series__col--wide")}>{children}</div>;

/** Which of those columns a board has: his effective ownership once the week's is known, who to root for with a team. Neither stands empty under its head. */
export interface Cols {
  eo: boolean;
  root: boolean;
}

/** The columns both sides' people fill. */
export function colsOf(...sides: readonly { players: readonly Person[]; coach: Person }[]): Cols {
  const people = sides.flatMap(({ players, coach }) => [...players, coach]);
  return { eo: people.some(({ eoPct }) => eoPct !== undefined), root: people.some(hasRoot) };
}

/** The head over a side's effective ownership, its full name on its hover. */
export const EoHead = () => (
  <span className="series__label caps-label" title={WORDS.eo}>
    {WORDS.eoHead}
  </span>
);

/** Before it starts: both rosters facing each other across the spine, two of a team in one role one under the other, coach last (1440-next.png). */
export function RosterBoard({ home, away }: { home: Roster; away: Roster }) {
  const { eo, root } = colsOf(home, away);
  const half = (side: Roster, people: readonly Person[], end: End, role: SlotKey) => (
    <>
      {people.map((person, i) => {
        const place = { gridRow: i + 1 };
        return (
          <Fragment key={person.id}>
            <Mine person={person} end={end} place={place} />
            <div className={cx("series__half", `series__half--${end}`)} style={place}>
              <Who person={person} team={side.code} coach={role === "coach"} root />
              <ShirtTile team={side.code} size="row" className="series__shirt" />
              {eo && (
                <Col wide>
                  <Ownership person={person} />
                </Col>
              )}
              {root && (
                <Col wide>
                  <RootFor person={person} />
                </Col>
              )}
            </div>
          </Fragment>
        );
      })}
    </>
  );
  const head = (end: End) => (
    <div className={cx("series__half", `series__half--${end}`)}>
      <div className="series__who" />
      {eo && (
        <Col wide>
          <EoHead />
        </Col>
      )}
      {root && (
        <Col wide>
          <span className="series__label caps-label">{WORDS.rootFor}</span>
        </Col>
      )}
    </div>
  );
  const inRole = (side: Roster, role: RoleKey) => side.players.filter((player) => player.role === role);
  return (
    <div className="series__board series__board--roster">
      {eo && (
        <div className="series__st series__st--roster series__st--head">
          {head("home")}
          {head("away")}
        </div>
      )}
      {ROLE_KEYS.map((role) => (
        <div key={role} className="series__st series__st--roster">
          {half(home, inRole(home, role), "home", role)}
          <Spine icon={role} rows={Math.max(inRole(home, role).length, inRole(away, role).length, 1)} />
          {half(away, inRole(away, role), "away", role)}
        </div>
      ))}
      <div className="series__st series__st--roster series__st--coach">
        {half(home, [home.coach], "home", "coach")}
        <Spine icon="coach" />
        {half(away, [away.coach], "away", "coach")}
      </div>
    </div>
  );
}
