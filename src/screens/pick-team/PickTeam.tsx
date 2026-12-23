import { useCallback, useReducer, useState } from "react";
import { cx, Deadline, LeaveGuard, MainAction, PageFrame, PageHead, Panel, SAVED_NEWS, SeriesList, SideSponsor, Toast, useAnnounce, useDeadline, ViewToggle, type SaveOutcome } from "../../parts";
import { DoubleCaptainOn, VIEWS as BOARD_VIEWS } from "../../rift";
import { Bench, CardBoard, RiftBoard } from "./boards";
import { Buffs } from "./Buffs";
import type { PickTeamData } from "./fixtures";
import type { ViewProps } from "./format";
import { canSave, changeCount, DOUBLE_CAPTAIN, pickNews, pickReducer, sameTeam, type PickAction, type PickState, type PickTeam, type PickView } from "./model";
import { PlayerCard } from "./PlayerCard";
import { changes as changesWord, WORDS } from "./words";
import "./pick-team.css";

/** Pick Team's views, each with the shared board view it is kept as (spec/12). */
export const VIEWS = [
  { value: "rift", label: BOARD_VIEWS[0] },
  { value: "cards", label: BOARD_VIEWS[1] },
] as const;

/**
 * Pick Team, drawn from its state (docs/design/approved/pick-team/): the title line with the week, the
 * deadline and the views; in Rift view the Rift at the left with the buffs, bench and Save in a column
 * beside it; in Card view (1440-cards.png) the seven cards in a row, the bench's two cards with the buffs
 * beside them under it, then Save as one bar.
 * The side column holds the tapped player's card and the week's series, both panels. Once the week's
 * deadline has passed, `locked`, Save is off.
 */
export function PickTeamView({ data, state, dispatch, locked = false }: ViewProps & { locked?: boolean }) {
  const selected = state.selected ? data.players[state.selected] : undefined;
  const props = { data, state, dispatch };
  const rift = state.view === "rift";
  return (
    <PageFrame
      screen="pick-team"
      active="pickTeam"
      account={data.account}
      stackNarrow
      sponsorNoted
      side={
        <>
          {selected && <PlayerCard state={state} dispatch={dispatch} player={selected} />}
          {data.series.length > 0 && (
            <Panel title={WORDS.seriesTitle} className="pick-team__series">
              <SeriesList series={data.series} />
            </Panel>
          )}
          <SideSponsor />
        </>
      }
    >
      <PageHead
        title={WORDS.title}
        hangul={WORDS.hangul}
        line={
          <>
            <span className="page-head__line-week quiet">{data.week}</span>
            <span className="page-head__deadline">
              <Deadline {...data.deadline} />
            </span>
            <span className="page-head__views">
              <ViewToggle label={WORDS.view} options={VIEWS} chosen={state.view} onChoose={(view: PickView) => dispatch({ type: "view", view })} />
            </span>
          </>
        }
      />
      <div className={cx("pick-team__object", `pick-team__object--${state.view}`)}>
        <DoubleCaptainOn on={state.draft.buff === DOUBLE_CAPTAIN}>
          {rift ? (
            <>
              <Buffs {...props} />
              <RiftBoard {...props} />
              <Bench {...props} />
            </>
          ) : (
            <>
              <CardBoard {...props} />
              <Bench {...props} />
              <Buffs {...props} />
            </>
          )}
        </DoubleCaptainOn>
        <SavePanel {...props} locked={locked} />
      </div>
    </PageFrame>
  );
}

/** The changes not saved yet (a buff's card says it is on), Reset, then Save team (spec/12: nothing counts until Save). Just after a save it says Saved, as the live region does. */
function SavePanel({ state, dispatch, locked }: ViewProps & { locked: boolean }) {
  const changes = changeCount(state.saved, state.draft, state.landed);
  return (
    <Panel label={WORDS.saveLabel} className="pick-team__save">
      <div className="pick-team__changes">
        {changes > 0 ? <b>{changesWord(changes)}</b> : <span>{state.justSaved ? WORDS.saved : WORDS.noChanges}</span>}
        {/* With nothing to clear Reset stands in --mid, as the picture, and does nothing. */}
        <button type="button" className={cx("pick-team__reset key-bare hover-line", changes === 0 && "pick-team__reset--idle")} onClick={() => dispatch({ type: "reset" })}>
          {WORDS.reset}
        </button>
      </div>
      {/* `No changes` already leads the panel, so the disabled key's own reason stays empty. */}
      <div className="pick-team__save-key">
        <MainAction wide saves disabledReason={locked ? WORDS.locked : changes === 0 || state.saving ? "" : undefined} onClick={() => dispatch({ type: "save" })}>
          {WORDS.save}
        </MainAction>
      </div>
    </Panel>
  );
}

/**
 * The page with its state: it starts from `initial`, and hands a saved team to `onSave` and a chosen view
 * to `onView`. With a clock, `now`, its deadline counts down and, when it passes, turns to the next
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
  const [refusal, setRefusal] = useState<{ message: string; n: number }>();
  const { passed, local, countdown } = useDeadline(data.deadline, data.nextDeadline, now);
  const announce = useAnnounce();
  const endRefusal = useCallback(() => setRefusal(undefined), []);
  /** A save on its way: Saved once it is stored, or why not, the draft kept. */
  const store = async (saving: Promise<SaveOutcome>) => {
    dispatch({ type: "sending" });
    const outcome = await saving;
    if ("refused" in outcome) {
      dispatch({ type: "refused" });
      setRefusal((last) => ({ message: outcome.refused, n: (last?.n ?? 0) + 1 }));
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
      <PickTeamView data={{ ...data, deadline: { ...data.deadline, local, countdown } }} state={state} dispatch={send} locked={passed} />
      {refusal && <Toast message={refusal.message} n={refusal.n} onDone={endRefusal} />}
      <LeaveGuard unsaved={canSave(state)} />
    </>
  );
}
