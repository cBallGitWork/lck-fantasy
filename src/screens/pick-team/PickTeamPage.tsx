import { useReducer } from "react";
import { LeaveGuard, useAnnounce } from "../../parts";
import type { PickTeamData } from "./fixtures";
import { canSave, changeCount, pickNews, pickReducer, type PickAction, type PickState, type PickTeam, type PickView } from "./rules";
import { PickTeamView } from "./PickTeamView";

/** The page with its state: it starts from `initial`, and hands a saved team to `onSave` and a chosen view to `onView`. */
export function PickTeamPage({
  data,
  initial,
  onSave,
  onView,
}: {
  data: PickTeamData;
  initial: PickState;
  onSave?: (team: PickTeam) => void;
  /** The chosen view, for the browser to remember (spec/12). */
  onView?: (view: PickView) => void;
}) {
  const playerOf = (id: string) => {
    const player = data.players[id];
    if (!player) throw new Error(`No player with id ${id}`);
    return player;
  };
  const reduce = pickReducer(
    (id) => playerOf(id).role,
    (id) => playerOf(id).priceM,
  );
  const [state, dispatch] = useReducer(reduce, initial);
  const announce = useAnnounce();
  const send = (action: PickAction) => {
    if (action.type === "save" && canSave(state)) onSave?.(state.draft);
    if (action.type === "view") onView?.(action.view);
    const news = pickNews(action, state, reduce(state, action), (id) => playerOf(id).name);
    if (news) announce(news);
    dispatch(action);
  };
  return (
    <>
      <PickTeamView data={data} state={state} dispatch={send} />
      <LeaveGuard unsaved={changeCount(state.saved, state.draft, state.landed) > 0} />
    </>
  );
}
