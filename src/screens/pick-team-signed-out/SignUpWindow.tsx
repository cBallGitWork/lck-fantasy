import { useId, type ReactNode } from "react";
import { Backdrop, Crest, cx, inkOnTeam, Modal, ShirtTile, teamColour } from "../../parts";
import { SQUAD_SIZE } from "../../rift";
import "./sign-up.css";
import { stepOf, WORDS } from "./words";

/** One of the nine just picked: `Mid`, `T1`, `Faker`. */
export interface NinePick {
  place: string;
  team: string;
  name: string;
}

/** A name longer than this drops a size, so the longest still stands on the head's one line. */
const LONG_NAME = 14;
/** The name's size: a step down where it is too wide for the head, so all of it shows. */
const fits = (name: string) => ({ fontSize: `max(var(--size-small), min(var(--size-title), calc((100cqi - 2 * var(--s-3)) / (${Math.max(name.length, 1)} * var(--share-display-letter)))))` });

/** The nine just picked, the bench apart: each one's shirt on his team's colour, then his team, place and name. */
function Nine({ nine }: { nine: readonly NinePick[] }) {
  return (
    <ul className="pick-team-signed-out__sign-up-nine">
      {nine.map(({ place, team, name }) => (
        <li key={`${team} ${name}`} className="pick-team-signed-out__sign-up-pick">
          <ShirtTile team={team} size="nine" />
          <span className="pick-team-signed-out__sign-up-plate on-plate">
            <span>
              <b>{team}</b> <span className="pick-team-signed-out__sign-up-place">{place}</span>
            </span>
            <span className="pick-team-signed-out__sign-up-player">{name}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The frame every sign-up window draws in (docs/design/approved/sign-up/): a head in the favourite team's colour with its
 * crest on a slanted block, or on the region's backdrop with none chosen; the nine just picked; what it asks, which scrolls
 * where the window is short; and its foot, always on screen. With `name` the head is the team's name being typed.
 */
export function SignUpWindow({
  title,
  step,
  team,
  name,
  nine = [],
  foot,
  onClose,
  children,
}: {
  title: string;
  step?: 1 | 2;
  /** The favourite team's code. */
  team?: string;
  name?: { value: string; count: string; onChange: (name: string) => void };
  nine?: readonly NinePick[];
  foot?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const ink = team && inkOnTeam(team);
  return (
    <Modal kind="poster" title={title} onClose={onClose} closeInk={ink}>
      <div className={cx("pick-team-signed-out__sign-up", name && "pick-team-signed-out__sign-up--naming")}>
        <header className="pick-team-signed-out__sign-up-head" style={team ? { background: teamColour(team), color: ink } : undefined}>
          {team ? (
            <span className="pick-team-signed-out__sign-up-slat" aria-hidden="true">
              <Crest team={team} size="signUpCrest" onDark />
            </span>
          ) : (
            <Backdrop />
          )}
          <div className="pick-team-signed-out__sign-up-words">
            <h2 className={name ? "pick-team-signed-out__sign-up-title" : "pick-team-signed-out__sign-up-big"}>{title}</h2>
            {step && <span className="pick-team-signed-out__sign-up-step num">{stepOf(step)}</span>}
            {name && (
              <>
                <input id={id} className={cx("pick-team-signed-out__sign-up-big pick-team-signed-out__sign-up-name", name.value.length > LONG_NAME && "pick-team-signed-out__sign-up-name--long")} style={fits(name.value)} value={name.value} onChange={(e) => name.onChange(e.target.value)} autoComplete="off" />
                <p className="pick-team-signed-out__sign-up-under">
                  <label htmlFor={id}>{WORDS.teamName}</label>
                  <span className="num">{name.count}</span>
                </p>
              </>
            )}
          </div>
        </header>
        {nine.length === SQUAD_SIZE && <Nine nine={nine} />}
        <div className="pick-team-signed-out__sign-up-body">{children}</div>
        {foot}
      </div>
    </Modal>
  );
}
