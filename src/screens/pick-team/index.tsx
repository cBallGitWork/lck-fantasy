import { useSearch } from "@tanstack/react-router";
import { SWAP_SEARCH } from "../../paths";
import { NeedsTeam, useDevState } from "../../parts";
import { previewNow } from "../../fixtures/weeks";
import { PICK_TEAM_DATA, PICK_TEAM_STATES } from "./fixtures";
import { slotOf } from "./model";
import { PickTeamPage } from "./PickTeam";
import { ServerPickTeam } from "./ServerPickTeam";

/**
 * Pick Team (docs/design/approved/pick-team/): the manager's own team from the server, for anyone with one, and
 * the made-up one without Convex. `?swap=faker` opens with that player tapped and those he can swap with framed,
 * as the player card's Swap with bench does.
 */
export function PickTeamScreen() {
  const search: Record<string, unknown> = useSearch({ strict: false });
  const asked = search[SWAP_SEARCH];
  const swapping = typeof asked === "string" ? asked : undefined;
  if (!import.meta.env.VITE_CONVEX_URL) return <MadeUpPickTeam swapping={swapping} />;
  return (
    <NeedsTeam page="pickTeam">
      <ServerPickTeam swapping={swapping} />
    </NeedsTeam>
  );
}

/** Without Convex: the made-up team, a save lasting until a reload, its clock the preview's, running on. `?state=swap` opens mid-swap, in dev. */
function MadeUpPickTeam({ swapping }: { swapping?: string }) {
  const { pick, swap } = PICK_TEAM_STATES;
  const dev = useDevState({ swap });
  const initial = dev ?? { ...pick, ...(swapping && slotOf(pick.draft, swapping) && { selected: swapping }) };
  return <PickTeamPage data={PICK_TEAM_DATA} initial={initial} now={previewNow} />;
}
