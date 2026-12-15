import { useNavigate, useSearch } from "@tanstack/react-router";
import { SIGNED_IN } from "../../fixtures/week3";
import { useDevState } from "../../parts";
import { PATHS } from "../../paths";
import { LCK_HUB } from "./fixtures";
import { hubFromSearch, hubSearch } from "./rules";
import { LckHubPage } from "./LckHubPage";
import type { HubTab } from "./types";

/**
 * The LCK hub's route, on its made-up data until the backend feeds it (#36, #116). Its view is kept in
 * the address (`HUB_SEARCH`), so closing a card it opened comes back to the same tab with focus on the link.
 * `?state=results`, `standings` or `teams` opens that tab, in dev.
 */
export function LckHubScreen() {
  const tab = useDevState<HubTab>({ results: "Results", standings: "Standings", teams: "Teams" });
  const search: Record<string, unknown> = useSearch({ strict: false });
  const navigate = useNavigate();
  return (
    <LckHubPage
      data={LCK_HUB}
      account={SIGNED_IN}
      start={hubFromSearch(LCK_HUB, search, tab)}
      onState={(state) => void navigate({ to: PATHS.hub, search: hubSearch(state), replace: true })}
    />
  );
}
