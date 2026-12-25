import { useSearch } from "@tanstack/react-router";
import { SWAP_SEARCH } from "../../paths";
import { NeedsTeam, useDevState } from "../../parts";
import { BREAK, BREAK_NO_DATES } from "../../fixtures/break";
import { previewNow } from "../../fixtures/weeks";
import { BreakPage, type BreakPageData } from "../../rift";
import { PICK_TEAM_DATA, PICK_TEAM_STATES } from "./fixtures";
import { slotOf } from "./model";
import { PickTeamPage } from "./PickTeam";
import { ServerPickTeam } from "./ServerPickTeam";
import { keepView, keptView } from "./views";

/**
 * Pick Team (docs/design/approved/pick-team/): the manager's own team from the server, for anyone with one, and
 * the made-up one without Convex. It opens on the view shared with Points and Perfect game (spec/12). `?swap=faker` opens with that player tapped and those he can swap with framed,
 * as the player card's Swap with bench does.
 */
export function PickTeamScreen() {
  const search: Record<string, unknown> = useSearch({ strict: false });
  const asked = search[SWAP_SEARCH];
  const swapping = typeof asked === "string" ? asked : undefined;
  if (!import.meta.env.VITE_CONVEX_URL) return <MadeUpPickTeam swapping={swapping} />;
  return (
    <NeedsTeam page="pickTeam">
      <ServerPickTeam view={keptView()} swapping={swapping} onView={keepView} />
    </NeedsTeam>
  );
}

/** Without Convex: the made-up team, a save lasting until a reload, its clock the preview's, running on. `?state=slots` opens Slots view and `swap` mid-swap, `break` and `break-no-dates` between the splits, in dev. */
function MadeUpPickTeam({ swapping }: { swapping?: string }) {
  const { pick, slots, swap } = PICK_TEAM_STATES;
  const dev = useDevState<typeof slots | typeof swap | BreakPageData>({ slots, swap, break: BREAK, "break-no-dates": BREAK_NO_DATES });
  if (dev && "over" in dev) return <BreakPage page="pickTeam" data={dev} />;
  const initial = dev ?? { ...pick, view: keptView(), ...(swapping && slotOf(pick.draft, swapping) && { selected: swapping }) };
  return <PickTeamPage data={PICK_TEAM_DATA} initial={initial} now={previewNow} onView={keepView} />;
}
