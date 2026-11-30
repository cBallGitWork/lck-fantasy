import { useDevState } from "../../parts";
import { HOME_LIVE, HOME_STATES } from "./fixtures";
import { HomePage } from "./HomePage";

/** The route: made-up data until the backend's query feeds it (issue #80). `?state=idle`, `boost` or `boost-live` opens the pictures' other states, in dev. */
export function HomeScreen() {
  return <HomePage data={useDevState(HOME_STATES) ?? HOME_LIVE} />;
}
