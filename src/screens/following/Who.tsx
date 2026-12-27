import { GoLink } from "../../parts";
import { profileGo } from "../../paths";
import type { Manager } from "./rules";

/** A manager is their team's name alone, never their own (spec/08, Leagues); it opens their profile. */
export function Who({ manager }: { manager: Manager }) {
  return (
    <span className="following__who">
      <GoLink className="following__name hover-line hit-target" go={profileGo(manager.id)}>
        <b>{manager.teamName}</b>
      </GoLink>
    </span>
  );
}
