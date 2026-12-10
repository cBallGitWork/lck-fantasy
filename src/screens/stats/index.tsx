import { useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { SIGNED_IN } from "../../fixtures/week3";
import { useDevState } from "../../parts";
import { PATHS } from "../../paths";
import { SPANS, STATS_BY_SPAN } from "./fixtures";
import { COACHES, nextView, PER_GAME, PLAYERS, START_VIEW, statsFromSearch, statsSearch } from "./stats";
import { StatsPage } from "./StatsPage";

/**
 * Stats on the made-up Split 1 Week 3 list, until the backend feeds it. Its view is kept in the address (`STATS_SEARCH`),
 * so a reload, Back or a pasted link opens it again (spec/12, The pages). `?state=pergame` or `coaches` opens those pictures, in dev.
 */
export function StatsScreen() {
  const devView = useDevState({ pergame: nextView(START_VIEW, { figures: PER_GAME }), coaches: nextView(START_VIEW, { tab: COACHES }) });
  const search: Record<string, unknown> = useSearch({ strict: false });
  const navigate = useNavigate();
  const [view, setView] = useState(
    () =>
      devView ??
      statsFromSearch(
        search,
        SPANS.map((s) => s.value),
      ),
  );
  const data = STATS_BY_SPAN[view.span];
  if (!data) throw new Error(`Stats has no data for the span "${view.span}".`);
  return (
    <StatsPage
      account={SIGNED_IN}
      view={view}
      rows={view.tab === PLAYERS ? data.players : data.coaches}
      spans={SPANS}
      onChange={(change) => {
        const next = nextView(view, change);
        setView(next);
        void navigate({ to: PATHS.stats, search: statsSearch(next), replace: true });
      }}
    />
  );
}
