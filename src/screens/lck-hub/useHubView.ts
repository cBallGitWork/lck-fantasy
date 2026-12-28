import { useNavigate, useSearch } from "@tanstack/react-router";
import { PATHS } from "../../paths";
import { hubFromSearch, hubSearch, nextHub, type HubAction, type HubState } from "./hubState";
import type { HubTab, LckHubData } from "./types";

/** The hub's view as its address holds it (`HUB_SEARCH`), so Back, a link or closing a card it opened shows the tab the
 *  address names; and a move on the page, which the address takes. `tab` opens the page on that tab. */
export function useHubView(data: LckHubData, tab?: HubTab): { state: HubState; onAct: (action: HubAction) => void } {
  const search: Record<string, unknown> = useSearch({ strict: false });
  const navigate = useNavigate();
  return {
    state: hubFromSearch(data, search, tab),
    onAct: (action) =>
      void navigate({
        to: PATHS.hub,
        // From the address as it is now, so two quick presses of › move two weeks.
        search: (now: Record<string, unknown>) => hubSearch(data, nextHub(data, hubFromSearch(data, now, tab), action)),
        replace: true,
        // Else the router scrolls to the top on each press.
        resetScroll: false,
      }),
  };
}
