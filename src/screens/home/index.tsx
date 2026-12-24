import { NeedsTeam, useDevState } from "../../parts";
import { HOME_LIVE, HOME_STATES } from "./fixtures";
import { HomePage } from "./HomePage";
import { ServerHome } from "./ServerHome";
import { keepStream, keptStream } from "./stream";

/** The route, for a manager with a team; a visitor, or a manager with none, goes to the pick-a-team page (spec/09, spec/12). */
export function HomeScreen() {
  return (
    <NeedsTeam page="home">
      {import.meta.env.VITE_CONVEX_URL ? <ServerHome>{(data) => <HomePage data={data} onPickStream={keepStream} />}</ServerHome> : <MadeUpHome />}
    </NeedsTeam>
  );
}

/** Made-up data where there is no server, with the manager's kept stream pick.
 *  `?state=idle`, `boost` or `boost-live` opens the pictures' other states, in dev. */
function MadeUpHome() {
  const data = useDevState(HOME_STATES) ?? HOME_LIVE;
  const withPick = data.state === "live" ? { ...data, pickedStream: keptStream(data.streams) } : data;
  return <HomePage data={withPick} onPickStream={keepStream} />;
}
