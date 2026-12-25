import { useReducer, useState } from "react";
import { LeaveGuard, SAVED_NEWS, useAnnounce, useDeadline, useToast, type SaveOutcome } from "../../parts";
import type { PickTeamData } from "./fixtures";
import { canSave, pickNews, pickReducer, sameTeam, type PickAction, type PickState, type PickTeam, type PickView } from "./model";
import { PickTeamView, type WithSeries } from "./PickTeamView";

/**
 * The page with its state: it starts from `initial`, and hands a saved team to `onSave` and a chosen view to `onView`. With a clock, `now`, its deadline counts down and, when it passes, turns to the next
 * gameweek's and Save goes off for the locked week, without a reload (spec/12, Craig, 8 Dec 2026).
 * On the server, `team` is the team it holds, shown as soon as it changes, and `onSave` answers: a save
 * refused says why and the draft stays.
 */
export function PickTeamPage({
  data,
  initial,
  team,
  now,
  onSave,
  onView,
  withSeries,
}: {
  data: PickTeamData;
  initial: PickState;
  /** The server's team now; none on made-up data. */
  team?: PickTeam;
  /** The clock, in ms. */
  now?: () => number;
  onSave?: (team: PickTeam) => Promise<SaveOutcome>;
  /** The chosen view, for the browser to remember (spec/12). */
  onView?: (view: PickView) => void;
  withSeries?: WithSeries;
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
  const [seen, setSeen] = useState(team);
  if (team && !(seen && sameTeam(team, seen))) {
    setSeen(team);
    dispatch({ type: "server", team });
  }
  const { toast, say } = useToast();
  const { passed, local, countdown, left } = useDeadline(data.deadline, data.nextDeadline, now);
  const announce = useAnnounce();
  /** A save on its way: Saved once it is stored, or why not, the draft kept. */
  const store = async (saving: Promise<SaveOutcome>) => {
    dispatch({ type: "sending" });
    const outcome = await saving;
    if ("refused" in outcome) {
      dispatch({ type: "refused" });
      say(outcome.refused);
      return;
    }
    dispatch({ type: "save" });
    announce(SAVED_NEWS);
  };
  const send = (action: PickAction) => {
    if (action.type === "save" && (passed || state.saving)) return;
    if (action.type === "save" && canSave(state) && onSave) return void store(onSave(state.draft));
    if (action.type === "view") onView?.(action.view);
    const news = pickNews(action, state, reduce(state, action), (id) => playerOf(id).name);
    if (news) announce(news);
    dispatch(action);
  };
  return (
    <>
      <PickTeamView data={{ ...data, deadline: { ...data.deadline, local, countdown, left } }} state={state} dispatch={send} locked={passed} withSeries={withSeries} />
      {toast}
      <LeaveGuard unsaved={canSave(state)} />
    </>
  );
}
