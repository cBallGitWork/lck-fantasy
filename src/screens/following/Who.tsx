import { GoLink } from "../../parts";
import { profileGo } from "../../paths";
import type { Manager } from "./feed";

/** A manager (plate.md, Rules 16): the team's name in bold, then the person, quiet; it opens their profile. */
export function Who({ manager }: { manager: Manager }) {
  return (
    <span className="following__who">
      <GoLink className="following__name hover-line hit-target" go={profileGo(manager.id)}>
        <b>{manager.team}</b> <span>{manager.name}</span>
      </GoLink>
    </span>
  );
}
