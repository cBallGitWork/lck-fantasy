import type { ReactNode } from "react";
import { cx, GoLink, Hint, pct, PlayerName, signed, Yours } from "../../parts";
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
const NAME_PIECES = { bar: "series__nm-bar", team: "series__nm-team", name: "series__nm-name" };

/**
 * A name (What binds 9): his team's bar and code, then his name, the link that opens his card, with no role icon; plain,
 * no link, while he has no card (#1280). Yours stands on the yours fill; there is no dot. `children` stand beside the
 * link, never in it: what a narrow window sets with his name (Player stats).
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

/** Who to root for, before and during the series and with a team: a signed figure, green for and red against,
 *  explained by its hover (Craig, 9 Dec 2026). */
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

/** A name's place on a side, with what stands under it: his ownership, then `Sub` and who to root for. */
export function Who({ person, team, coach, root, sub, children }: { person: Person; team: string; coach?: boolean; root: boolean; sub?: boolean; children?: ReactNode }) {
  return (
    <div className="series__who">
      <Name person={person} team={team} coach={coach}>
        <Ownership person={person} />
        {children}
      </Name>
      {(sub || root) && (
        <span className="series__under">
          {sub && <small className="series__sub-word">{WORDS.sub}</small>}
          {root && <RootFor person={person} />}
        </span>
      )}
    </div>
  );
}

/** Before it starts: both rosters facing each other across the spine, two of a team in one role one under the other, coach last (1440-next.png). */
export function RosterBoard({ home, away }: { home: Roster; away: Roster }) {
  const half = (side: Roster, people: readonly Person[], end: End, role: SlotKey) => (
    <div className={cx("series__half", `series__half--${end}`, "series__half--roster")}>
      {people.map((person) => (
        <Who key={person.id} person={person} team={side.code} coach={role === "coach"} root />
      ))}
    </div>
  );
  const inRole = (side: Roster, role: RoleKey) => side.players.filter((player) => player.role === role);
  return (
    <div className="series__board series__board--roster">
      {ROLE_KEYS.map((role) => (
        <div key={role} className="series__st series__st--roster">
          {half(home, inRole(home, role), "home", role)}
          <Spine icon={role} />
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
