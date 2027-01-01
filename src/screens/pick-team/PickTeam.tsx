import { useReducer, useState, type ReactNode } from "react";
import { cx, DeadlineHead, FoldPanel, LeaveGuard, MainAction, PageFrame, SAVED_NEWS, SaveBar, SeriesMirror, useAnnounce, useDeadline, usePhone, ViewToggle, weekName, weekSeries, type SaveOutcome } from "../../parts";
import { BOARD_VIEWS, SquadSide } from "../../rift";
import { RiftBoard } from "./boards";
import { Buffs } from "./Buffs";
import type { PickPlayer, PickStats, PickTeamData } from "./fixtures";
import type { ViewProps } from "./format";
import { canSave, changeCount, pickNews, pickReducer, sameTeam, type PickAction, type PickState, type PickTeam, type PickView } from "./model";
import { PlayerCard, PlayerFoot } from "./PlayerCard";
import { Bench, Squad, Starters } from "./slots";
import { changes as changesWord, opensOn, WORDS } from "./words";
import "./pick-team.css";

/** Draws the tapped player's card with his last 3 series, where they are read as he is tapped. */
type WithSeries = (player: PickPlayer, draw: (last3: PickStats["last3"]) => ReactNode) => ReactNode;

/**
 * Pick Team, drawn from its state (docs/design/approved/pick-team/): the page's name with the week, the two views,
 * the deadline and its countdown on the region's backdrop; under a heavy rule the squad, in Rift view the seven
 * starters on the Rift with the bench beside it, laid out as Points, in List view the nine a row each, the bench's two under their
 * strip; under either the week's series a column a day; at the right the tapped player's short card and the two
 * buffs; and the save bar pinned to the window's foot. On a phone the slots are short rows and the tapped player
 * has a row in the foot. Once the week's deadline has passed, `locked`, Save is off; till a new split's transfers open, `shutTill`, it says when.
 */
export function PickTeamView({ data, state, dispatch, locked = false, refused, withSeries = (_, draw) => draw(undefined) }: ViewProps & { locked?: boolean; refused?: string; withSeries?: WithSeries }) {
  const selected = state.selected ? data.players[state.selected] : undefined;
  const props = { data, state, dispatch };
  const rift = state.view === "rift";
  const phone = usePhone();
  return (
    <PageFrame screen="pick-team" active="pickTeam" account={data.account}>
      <DeadlineHead
        title={WORDS.title}
        week={weekName(data.weekNumber)}
        local={data.deadline.local}
        countdown={data.deadline.countdown}
        views={<ViewToggle filled label={WORDS.view} options={BOARD_VIEWS} chosen={state.view} onChoose={(view: PickView) => dispatch({ type: "view", view })} />}
      />
      <div className="page-frame__body pick-team__work">
        <div className="pick-team__stage">
          {rift ? (
            <RiftBoard {...props} />
          ) : !phone ? (
            <div className="pick-team__lineup">
              <Squad {...props} />
            </div>
          ) : (
            <div className="pick-team__lineup">
              <Starters {...props} />
              <Bench {...props} />
            </div>
          )}
          {data.series.length > 0 && (
            <FoldPanel title={weekSeries(data.weekNumber)} className="pick-team__series">
              <SeriesMirror columns series={data.series.map(({ id, day, local, home, away }) => ({ id, day, local, home, away }))} />
            </FoldPanel>
          )}
        </div>
        <SquadSide className="pick-team__side">
          {selected && withSeries(selected, (last3) => <PlayerCard state={state} dispatch={dispatch} player={selected} last3={last3} />)}
          <Buffs {...props} />
        </SquadSide>
      </div>
      <SaveRow {...props} locked={locked} refused={refused} />
    </PageFrame>
  );
}

/**
 * The save bar (What binds 12 and 19): the changes not saved yet (a buff's row says it is on), Save team, then Reset
 * set apart (spec/12: nothing counts until Save). A save the server refused says why in yellow over them. Just after a save it says Saved, as the live region does. On a
 * phone the foot is the tapped player's row, with the save row under it once there is a change to save, so his
 * Captain keys stay in reach (Craig, 26 Dec 2026).
 */
function SaveRow({ data, state, dispatch, locked, refused }: ViewProps & { locked: boolean; refused?: string }) {
  const changes = changeCount(state.saved, state.draft, state.landed);
  const selected = state.selected ? data.players[state.selected] : undefined;
  return (
    <SaveBar
      aside="pickCard"
      label={WORDS.saveLabel}
      count={changes > 0 ? changesWord(changes) : state.justSaved ? WORDS.saved : WORDS.noChanges}
      stacked={changes > 0}
      refused={refused}
      over={selected ? <PlayerFoot state={state} dispatch={dispatch} player={selected} /> : undefined}
      apart={
        // With nothing to clear Reset stands grey, as the picture, and does nothing.
        <button type="button" className={cx("pick-team__reset key-bare hover-line", changes === 0 && "pick-team__reset--idle")} onClick={() => dispatch({ type: "reset" })}>
          {WORDS.reset}
        </button>
      }
    >
      {/* `No changes` already leads the bar, so the disabled key's own reason stays empty. */}
      <MainAction wide tall sends disabledReason={data.shutTill !== undefined ? opensOn(data.shutTill) : locked ? WORDS.locked : changes === 0 || state.saving ? "" : undefined} onClick={() => dispatch({ type: "save" })}>
        {WORDS.save}
      </MainAction>
    </SaveBar>
  );
}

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
  keptForLogIn = false,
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
  /** A save is kept for after Log in, so the browser leaves for the provider without asking. */
  keptForLogIn?: boolean;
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
  /** Why the last save was refused, said until the draft it was for changes. */
  const [refused, setRefused] = useState<{ draft: PickTeam; why: string } | null>(null);
  const { passed, local, countdown, left } = useDeadline(data.deadline, data.nextDeadline, now);
  const announce = useAnnounce();
  /** A save on its way: Saved once it is stored, or why not, the draft kept. */
  const store = async (saving: Promise<SaveOutcome>) => {
    setRefused(null);
    dispatch({ type: "sending" });
    const outcome = await saving;
    if ("refused" in outcome) {
      dispatch({ type: "refused" });
      setRefused({ draft: state.draft, why: outcome.refused });
      return;
    }
    dispatch({ type: "save" });
    announce(SAVED_NEWS);
  };
  // Till the next split's transfers open, its wiped team can be looked at but not changed (spec/03, Between the splits).
  const shut = data.shutTill !== undefined;
  const send = (action: PickAction) => {
    if (action.type === "save" && (passed || shut || state.saving)) return;
    if (action.type === "save" && canSave(state) && onSave) return void store(onSave(state.draft));
    const next = reduce(state, action);
    if (shut && (action.type === "askBuff" || next.draft !== state.draft)) return;
    if (action.type === "view") onView?.(action.view);
    const news = pickNews(action, state, next, (id) => playerOf(id).name);
    if (news) announce(news);
    dispatch(action);
  };
  return (
    <>
      <PickTeamView data={{ ...data, deadline: { ...data.deadline, local, countdown, left } }} state={state} dispatch={send} locked={passed || shut} refused={refused?.draft === state.draft ? refused.why : undefined} withSeries={withSeries} />
      <LeaveGuard unsaved={canSave(state) && !keptForLogIn} />
    </>
  );
}
