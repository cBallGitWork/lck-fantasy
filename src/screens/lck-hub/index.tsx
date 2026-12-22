import { useNavigate, useSearch } from "@tanstack/react-router";
import { SIGNED_IN } from "../../fixtures/week3";
import { useDevState } from "../../parts";
import { PATHS } from "../../paths";
import { LCK_HUB } from "./fixtures";
import { hubFromSearch, hubSearch, nextHub } from "./hubState";
import { LckHub } from "./LckHub";
import type { HubTab } from "./types";

/**
 * The LCK hub's route, on its made-up data until the backend feeds it (#36, #116). Its view is the
 * address's (`HUB_SEARCH`), so Back, a link or closing a card it opened shows the tab the address names.
 * `?state=results`, `standings` or `teams` opens that tab, in dev.
 */
export function LckHubScreen() {
  const tab = useDevState<HubTab>({ results: "Results", standings: "Standings", teams: "Teams" });
  const search: Record<string, unknown> = useSearch({ strict: false });
  const navigate = useNavigate();
  return (
    <LckHub
      data={LCK_HUB}
      account={SIGNED_IN}
      state={hubFromSearch(LCK_HUB, search, tab)}
      onAct={(action) =>
        void navigate({
          to: PATHS.hub,
          // From the address as it is now, so two quick presses of › move two weeks.
          search: (now: Record<string, unknown>) => hubSearch(nextHub(LCK_HUB, hubFromSearch(LCK_HUB, now, tab), action)),
          replace: true,
        })
      }
    />
  );
}
