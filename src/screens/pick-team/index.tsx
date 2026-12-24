import { useSearch } from "@tanstack/react-router";
import { SWAP_SEARCH } from "../../paths";
import { NeedsTeam, rememberedView, rememberView, useDevState, VIEW_KEYS } from "../../parts";
import { VIEWS as BOARD_VIEWS } from "../../rift";
import { previewNow } from "../../fixtures/weeks";
import { PICK_TEAM_DATA, PICK_TEAM_STATES } from "./fixtures";
import { slotOf, type PickView } from "./rules";
import { PickTeamPage } from "./PickTeamPage";
import { VIEWS } from "./PickTeamView";
import { ServerPickTeam } from "./ServerPickTeam";

/** The view shared with Points and Perfect game, as Pick Team names it. */
const keptView = (): PickView => {
  const board = rememberedView(VIEW_KEYS.board, BOARD_VIEWS);
  return VIEWS.find((v) => v.label === board)?.value ?? VIEWS[0].value;
};

const keepView = (view: PickView) => {
  const board = VIEWS.find((v) => v.value === view);
  if (board) rememberView(VIEW_KEYS.board, board.label);
};

/**
 * Pick Team (docs/design/approved/pick-team/): the manager's own team from the server, for anyone with one, and
 * the made-up one without Convex. It opens on the view shared with Points and Perfect game (spec/12).
 * `?swap=faker` opens with that player tapped and those he can swap with lit, as the player card's Swap with
 * bench does.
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

/** Without Convex: the made-up team, a save lasting until a reload, its clock the preview's, running on. `?state=cards` or `swap` opens those pictures, in dev. */
function MadeUpPickTeam({ swapping }: { swapping?: string }) {
  const { cards, swap, rift } = PICK_TEAM_STATES;
  const dev = useDevState({ cards, swap });
  const initial = dev ?? { ...rift, view: keptView(), ...(swapping && slotOf(rift.draft, swapping) && { selected: swapping }) };
  return <PickTeamPage data={PICK_TEAM_DATA} initial={initial} now={previewNow} onView={keepView} />;
}
