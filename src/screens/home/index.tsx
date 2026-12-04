import { useDevState } from "../../parts";
import { HOME_LIVE, HOME_STATES } from "./fixtures";
import { HomePage } from "./HomePage";
import { keepStream, keptStream } from "./stream";

/** The route: made-up data until the backend's query feeds it (issue #80), with the manager's kept
 *  stream pick. `?state=idle`, `boost` or `boost-live` opens the pictures' other states, in dev. */
export function HomeScreen() {
  const data = useDevState(HOME_STATES) ?? HOME_LIVE;
  const withPick = data.state === "live" ? { ...data, pickedStream: keptStream(data.streams) } : data;
  return <HomePage data={withPick} onPickStream={keepStream} />;
}
