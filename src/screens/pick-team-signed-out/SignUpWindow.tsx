import { useId, type ReactNode } from "react";
import { cx, inkOnTeam, Modal, ShirtTile, TeamHead, TeamNameBox } from "../../parts";
import { SQUAD_SIZE } from "../../rift";
import "./sign-up.css";
import { stepOf, WORDS } from "./words";

/** One of the nine just picked: `Mid`, `T1`, `Faker`. */
export interface NinePick {
  place: string;
  team: string;
  name: string;
}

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
  return (
    <Modal kind="poster" title={title} onClose={onClose} closeInk={team && inkOnTeam(team)}>
      <div className={cx("pick-team-signed-out__sign-up", name && "pick-team-signed-out__sign-up--naming")}>
        <TeamHead team={team} crest="signUpCrest" className="pick-team-signed-out__sign-up-head">
          <div className={cx("pick-team-signed-out__sign-up-words", team && "pick-team-signed-out__sign-up-words--team")}>
            <h2 className={name ? "pick-team-signed-out__sign-up-title" : "pick-team-signed-out__sign-up-big"}>{title}</h2>
            {step && <span className="pick-team-signed-out__sign-up-step num">{stepOf(step)}</span>}
            {name && (
              <>
                <div className="pick-team-signed-out__sign-up-name">
                  <TeamNameBox id={id} value={name.value} onChange={name.onChange} />
                </div>
                <p className="pick-team-signed-out__sign-up-under">
                  <label htmlFor={id}>{WORDS.teamName}</label>
                  <span className="num">{name.count}</span>
                </p>
              </>
            )}
          </div>
        </TeamHead>
        {nine.length === SQUAD_SIZE && <Nine nine={nine} />}
        <div className="pick-team-signed-out__sign-up-body">{children}</div>
        {foot}
      </div>
    </Modal>
  );
}
