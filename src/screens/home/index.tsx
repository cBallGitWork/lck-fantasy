import { NeedsTeam, useDevState } from "../../parts";
import { HOME_LIVE, HOME_STATES } from "./fixtures";
import { HomePage, HomeWithKeys } from "./HomePage";
import { ServerHome } from "./ServerHome";
import { keepStream, keptStream } from "./stream";

/** The route, for a manager with a team; a manager with none goes to the pick-a-team page (spec/12), and a visitor sees the landing page in its place (src/app/router.tsx). */
export function HomeScreen() {
  return (
    <NeedsTeam page="home">
      {import.meta.env.VITE_CONVEX_URL ? <ServerHome>{(data, cheering) => <HomeWithKeys data={data} onPickStream={keepStream} cheering={cheering} />}</ServerHome> : <MadeUpHome />}
    </NeedsTeam>
  );
}

/** Made-up data where there is no server, with the manager's kept stream pick.
 *  `?state=idle`, `buff` or `buff-live` opens the pictures' other states, in dev. */
function MadeUpHome() {
  const data = useDevState(HOME_STATES) ?? HOME_LIVE;
  const withPick = data.state === "live" ? { ...data, pickedStream: keptStream(data.streams) } : data;
  return <HomePage data={withPick} onPickStream={keepStream} />;
}
