import { SIGNED_IN } from "../../fixtures/week3";
import { useDevState } from "../../parts";
import { CAPTAINS_WEEK3, SPANS, STATS_DUE, statsRows } from "./fixtures";
import { ServerStats } from "./ServerStats";
import { CAPTAINS, COACHES, nextView, PER_GAME, START_VIEW } from "./stats";
import { StatsPage } from "./StatsPage";
import { useStatsView } from "./useStatsView";

/** Stats' route, off the server, or the made-up list where there is none. `?state=pergame` or `coaches` opens those
 *  pictures, in dev. */
export function StatsScreen() {
  const devView = useDevState({ pergame: nextView(START_VIEW, { figures: PER_GAME }), coaches: nextView(START_VIEW, { tab: COACHES }), captains: nextView(START_VIEW, { tab: CAPTAINS }) });
  const { view, onChange } = useStatsView(SPANS, statsRows, devView);
  if (devView === undefined && import.meta.env.VITE_CONVEX_URL) return <ServerStats />;
  return <StatsPage account={SIGNED_IN} view={view} rows={statsRows(view)} spans={SPANS} due={STATS_DUE} captains={CAPTAINS_WEEK3} onChange={onChange} />;
}
