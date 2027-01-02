import type { ReactNode } from "react";
import { Backdrop, Cake, Crest, cx, Modal, money, orNone, OutlinedKey, placeOf, PlayerName, pointsOf, pointsOrNone, PriceMove, ShirtTile, TeamBar, TeamLine, VERSUS } from "../../parts";
import { ROLE_NAME, RoleIcon } from "../../rift";
import { Figure } from "./Figure";
import type { ComparePlayer } from "./fixtures";
import { useNamesFit } from "./useNamesFit";
import { compareOne, rankedAmong, teamAndName, versus, WORDS } from "./words";
import "./compare.css";

/** A Season this many characters long (`104`) steps both head figures down, so the names keep their room. */
const LONG_SEASON = 3;

/** Reopens the search: under the second player's price, and in a phone's pinned top row. `back` takes focus as it is drawn. */
function Change({ onChange, back }: { onChange: () => void; back?: boolean }) {
  return (
    <OutlinedKey low autoFocus={back} onClick={onChange}>
      {WORDS.change}
    </OutlinedKey>
  );
}

/** One player's side of the head: his shirt on its tile; his team's bar, crest and code, his role, his name; his price and its last move. */
function Side({ player, right, children }: { player: ComparePlayer; right?: boolean; children?: ReactNode }) {
  return (
    <div className={cx("compare__side", right && "compare__side--right")}>
      <ShirtTile team={player.team} size="face" />
      <div className="compare__facts">
        <div className="compare__who">
          <TeamBar team={player.team} wide className="compare__bar" />
          <div>
            <p className="compare__team">
              <span className="compare__code">
                <Crest team={player.team} size="compareCrest" /> <b>{player.team}</b>
              </span>{" "}
              <span className="compare__role">
                <RoleIcon role={player.role} solid unread className="compare__role-icon" /> {ROLE_NAME[player.role]}
              </span>
            </p>
            <h2 className="compare__name display-face">
              {player.name}
              <Cake id={player.id} name={player.name} />
            </h2>
          </div>
        </div>
        <p className="compare__price">
          <b className="num">{orNone(player.priceM, money)}</b> {player.moveM !== undefined && <PriceMove asMoney money={player.moveM} className="compare__move" />}
        </p>
        {children}
      </div>
    </div>
  );
}

/** The head figure: each player's Season either side of a `v`, on the region's backdrop, his rank under his own; a small quiet dash before his first series. */
function Seasons({ left, right }: { left: ComparePlayer; right: ComparePlayer }) {
  const long = [left, right].some((p) => pointsOrNone(p.season.points).length >= LONG_SEASON);
  const rank = (p: ComparePlayer) => (p.season.rank === null ? null : placeOf(p.season.rank, rankedAmong(p.season.among, p.role)));
  const pair = [left.season.points, right.season.points] as const;
  return (
    <div className={cx("compare__score", long && "compare__score--long")}>
      <Backdrop centred className="compare__backdrop" />
      <p className="compare__season">{WORDS.season}</p>
      <b className={cx("compare__total display-face compare__total--left", pair[0] === null && "compare__total--none")}>
        <Figure of="left" pair={pair} write={pointsOf} head />
      </b>
      <span className="compare__rank compare__rank--left">{rank(left)}</span>
      <span className="compare__v">{VERSUS}</span>
      <b className={cx("compare__total display-face compare__total--right", pair[1] === null && "compare__total--none")}>
        <Figure of="right" pair={pair} write={pointsOf} head />
      </b>
      <span className="compare__rank compare__rank--right">{rank(right)}</span>
    </div>
  );
}

/**
 * The head (docs/design/approved/compare/, What binds 2 and 3): the two players facing each other across their Seasons,
 * Change under the second's price; their two colours close it. Until he is picked, the first alone, the `v`, and in his
 * place `children`, the search.
 */
export function CompareHead({ left, right, onChange, backOnChange, children }: { left: ComparePlayer; right: ComparePlayer | null; onChange?: () => void; backOnChange?: boolean; children?: ReactNode }) {
  const head = useNamesFit(right ? versus(left, right) : teamAndName(left));
  return (
    <header ref={head} className={cx("compare__head", !right && "compare__head--one")}>
      <Side player={left} />
      {right ? <Seasons left={left} right={right} /> : <span className="compare__v">{VERSUS}</span>}
      {right && (
        <Side player={right} right>
          {onChange && (
            <span className="compare__change">
              <Change onChange={onChange} back={backOnChange} />
            </span>
          )}
        </Side>
      )}
      {children}
      <TeamLine home={left.team} away={right?.team} className="compare__line" />
    </header>
  );
}

/** The two names in a phone's pinned top row, a line each: `T1 Faker v`, `GEN Chovy`. */
function PinnedNames({ left, right }: { left: ComparePlayer; right: ComparePlayer | null }) {
  const name = (p: ComparePlayer) => (
    <PlayerName team={p.team} id={p.id} name={p.name} className="compare__pinned-name" classes={{ bar: "compare__pinned-bar", team: "compare__pinned-team", name: "compare__pinned-handle" }} />
  );
  return (
    <span className="compare__pinned">
      <span className="compare__pinned-line">
        {name(left)} {VERSUS}
      </span>
      {right && <span className="compare__pinned-line">{name(right)}</span>}
    </span>
  );
}

/** Compare, as a sheet over the card it opened from, the whole screen on a phone: what it holds is the head, then the board or the search. Close goes back to the card. */
export function CompareSheet({
  left,
  right,
  onChange,
  backOnChange,
  onClose,
  children,
}: {
  left: ComparePlayer;
  right: ComparePlayer | null;
  onChange: () => void;
  /** A player was just picked: focus goes back to Change, the key that opened the search. */
  backOnChange?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal
      kind="full"
      wide
      title={right ? versus(left, right) : compareOne(teamAndName(left))}
      name={<PinnedNames left={left} right={right} />}
      act={right && <Change onChange={onChange} back={backOnChange} />}
      onClose={onClose}
    >
      <div className="compare">
        {right && <CompareHead left={left} right={right} onChange={onChange} backOnChange={backOnChange} />}
        {children}
      </div>
    </Modal>
  );
}
