import { SIGNED_IN } from "../../fixtures/week3";
import { useDevState } from "../../parts";
import { LCK_HUB } from "./fixtures";
import { LckHubPage } from "./LckHubPage";
import { ServerHub } from "./ServerHub";
import type { HubTab } from "./types";
import { useHubView } from "./useHubView";

/** The LCK hub's route, off the server, or the made-up data where there is none. `?state=results`, `standings` or
 *  `teams` opens that tab of the picture's, in dev. */
export function LckHubScreen() {
  const tab = useDevState<HubTab>({ results: "Results", standings: "Standings", teams: "Teams" });
  const view = useHubView(LCK_HUB, tab);
  if (tab === undefined && import.meta.env.VITE_CONVEX_URL) return <ServerHub />;
  return <LckHubPage data={LCK_HUB} account={SIGNED_IN} {...view} />;
}
