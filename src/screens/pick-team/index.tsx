import { useSearch } from "@tanstack/react-router";
import { NeedsTeam, useDevState } from "../../parts";
import { BREAK, BREAK_NO_DATES } from "../../fixtures/break";
import { previewNow } from "../../fixtures/weeks";
import { BreakPage, keepView, keptView, type BreakPageData } from "../../rift";
import { PICK_TEAM_DATA, PICK_TEAM_STATES } from "./fixtures";
import { askedOf, openedOn, type Asked } from "./opening";
import { PickTeamPage } from "./PickTeam";
import { ServerPickTeam } from "./ServerPickTeam";

/**
 * Pick Team (docs/design/approved/pick-team/): the manager's own team from the server, for anyone with one, and
 * the made-up one without Convex. It opens on the view last chosen (spec/12). `?swap=faker` opens with that player tapped and those he can swap with framed,
 * as the player card's Swap with bench does; `?captain=faker` with him made Captain, unsaved, as its Make Captain does.
 */
export function PickTeamScreen() {
  const asked = askedOf(useSearch({ strict: false }));
  if (!import.meta.env.VITE_CONVEX_URL) return <MadeUpPickTeam asked={asked} />;
  return (
    <NeedsTeam page="pickTeam">
      <ServerPickTeam view={keptView()} asked={asked} onView={keepView} />
    </NeedsTeam>
  );
}

/** Without Convex: the made-up team, a save lasting until a reload, its clock the preview's, running on. `?state=slots` opens Slots view and `swap` mid-swap, `break` and `break-no-dates` between the splits, in dev. */
function MadeUpPickTeam({ asked }: { asked: Asked }) {
  const { pick, slots, swap } = PICK_TEAM_STATES;
  const dev = useDevState<typeof slots | typeof swap | BreakPageData>({ slots, swap, break: BREAK, "break-no-dates": BREAK_NO_DATES });
  if (dev && "over" in dev) return <BreakPage page="pickTeam" data={dev} />;
  const initial = dev ?? { ...pick, ...openedOn(pick.draft, keptView(), asked) };
  return <PickTeamPage data={PICK_TEAM_DATA} initial={initial} now={previewNow} onView={keepView} />;
}
