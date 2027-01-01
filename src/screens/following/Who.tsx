import { Crest, GoLink } from "../../parts";
import { profileGo } from "../../paths";
import type { Manager } from "./feed";

/** How much of a name's end its crest is held to: less than a narrow phone's line, so a longer word can still break. */
const HELD = 8;

/** A name split before the end its crest is held to, inside its last word. */
function heldAt(name: string): [string, string] {
  const letters = [...name];
  const from = Math.max(letters.lastIndexOf(" ") + 1, letters.length - HELD);
  return [letters.slice(0, from).join(""), letters.slice(from).join("")];
}

/** A manager is their team's name alone, never their own (spec/08, Leagues); it opens their profile. `fan` stands the crest of the team they support after it, which stays by its last word; none where there is none. */
export function Who({ manager, fan = false }: { manager: Manager; fan?: boolean }) {
  const [start, end] = heldAt(manager.team);
  return (
    <span className="following__who">
      <GoLink className="following__name hover-line hit-target" go={profileGo(manager.id)}>
        {fan && manager.supports ? (
          <b className="following__fan">
            {start}
            <span className="following__fan-end">
              {end}
              <span className="following__fan-crest">
                <Crest team={manager.supports} size="followingCrest" />
              </span>
            </span>
          </b>
        ) : (
          <b>{manager.team}</b>
        )}
      </GoLink>
    </span>
  );
}
