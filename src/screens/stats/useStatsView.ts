import { useNavigate, useSearch } from "@tanstack/react-router";
import { PATHS } from "../../paths";
import { nextView, statsFromSearch, statsSearch, type StatsRow, type StatsView } from "./stats";

/** Stats' view as its address holds it (`STATS_SEARCH`), so a reload, Back or a pasted link opens it again (spec/12,
 *  The pages), and a control's change, which the address takes: only another page of the list goes back to its top. `rowsOn` is the list a view's tab and span hold. */
export function useStatsView(spans: readonly { value: string }[], rowsOn: (view: StatsView) => readonly StatsRow[], devView?: StatsView): { view: StatsView; onChange: (change: Partial<StatsView>) => void } {
  const search: Record<string, unknown> = useSearch({ strict: false, shouldThrow: false }) ?? {};
  const navigate = useNavigate();
  const view = devView ?? statsFromSearch(search, spans.map((s) => s.value), rowsOn);
  return { view, onChange: (change) => void navigate({ to: PATHS.stats, search: statsSearch(nextView(view, change)), replace: true, resetScroll: change.page !== undefined }) };
}
