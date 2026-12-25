import { type ReactNode } from "react";
import { cx, DeadlineHead, MainAction, PageFrame, SaveBar, SeriesMirror, ViewToggle, weekName, weekSeries } from "../../parts";
import { DoubleCaptainOn } from "../../rift";
import { RiftBench, RiftBoard } from "./Boards";
import { Buffs } from "./Buffs";
import type { PickPlayer, PickStats } from "./fixtures";
import type { ViewProps } from "./format";
import { changeCount, DOUBLE_CAPTAIN, type PickView } from "./model";
import { PickCard, PickFoot } from "./PickCard";
import { Bench, Starters } from "./Slots";
import { VIEWS } from "./views";
import { changes as changesWord, WORDS } from "./words";
import "./pick-team.css";

/** Draws the tapped player's card with his last 3 series, where they are read as he is tapped. */
export type WithSeries = (player: PickPlayer, draw: (last3: PickStats["last3"]) => ReactNode) => ReactNode;

/**
 * Pick Team, drawn from its state (docs/design/approved/pick-team/): the page's name with the week, the two views,
 * the deadline and its countdown on the region's backdrop; under a heavy rule the squad, in Rift view the seven
 * starters on the Rift with the bench beside it, in Slots view the seven in one row with the bench as two thin
 * rows; under either the week's series a column a day; at the right the tapped player's short card and the two
 * buffs; and the save bar pinned to the window's foot. On a phone the slots are short rows and the tapped player
 * has one row in the foot. Once the week's deadline has passed, `locked`, Save is off.
 */
export function PickTeamView({ data, state, dispatch, locked = false, withSeries = (_, draw) => draw(undefined) }: ViewProps & { locked?: boolean; withSeries?: WithSeries }) {
  const selected = state.selected ? data.players[state.selected] : undefined;
  const props = { data, state, dispatch };
  const rift = state.view === "rift";
  return (
    <PageFrame screen="pick-team" active="pickTeam" account={data.account}>
      <DeadlineHead
        title={WORDS.title}
        week={weekName(data.weekNumber)}
        local={data.deadline.local}
        countdown={data.deadline.countdown}
        views={<ViewToggle filled label={WORDS.view} options={VIEWS} chosen={state.view} onChoose={(view: PickView) => dispatch({ type: "view", view })} />}
      />
      <div className="pick-team__work">
        <div className="pick-team__stage">
          {rift ? (
            <div className="pick-team__squad">
              <DoubleCaptainOn on={state.draft.buff === DOUBLE_CAPTAIN}>
                <RiftBoard {...props} />
                <RiftBench {...props} />
              </DoubleCaptainOn>
            </div>
          ) : (
            <>
              <Starters {...props} />
              <Bench {...props} />
            </>
          )}
          {data.series.length > 0 && (
            <section className="pick-team__series" aria-labelledby="pick-team-series">
              <h2 className="pick-team__label" id="pick-team-series">
                {weekSeries(data.weekNumber)}
              </h2>
              <SeriesMirror columns series={data.series.map(({ id, day, local, home, away }) => ({ id, day, local, home, away }))} />
            </section>
          )}
        </div>
        <div className="pick-team__side">
          {selected && withSeries(selected, (last3) => <PickCard state={state} dispatch={dispatch} player={selected} last3={last3} />)}
          <Buffs {...props} />
        </div>
      </div>
      <SaveRow {...props} locked={locked} />
    </PageFrame>
  );
}

/**
 * The save bar (What binds 12 and 19): the changes not saved yet (a buff's row says it is on), Save team, then Reset
 * set apart (spec/12: nothing counts until Save). Just after a save it says Saved, as the live region does. On a
 * phone the foot is one row: the tapped player's, and the save row once there is a change to save.
 */
function SaveRow({ data, state, dispatch, locked }: ViewProps & { locked: boolean }) {
  const changes = changeCount(state.saved, state.draft, state.landed);
  const selected = state.selected ? data.players[state.selected] : undefined;
  return (
    <SaveBar
      aside="pickCard"
      label={WORDS.saveLabel}
      count={changes > 0 ? changesWord(changes) : state.justSaved ? WORDS.saved : WORDS.noChanges}
      over={selected && changes === 0 ? <PickFoot state={state} dispatch={dispatch} player={selected} /> : undefined}
      apart={
        // With nothing to clear Reset stands grey, as the picture, and does nothing.
        <button type="button" className={cx("pick-team__reset key-bare hover-line", changes === 0 && "pick-team__reset--idle")} onClick={() => dispatch({ type: "reset" })}>
          {WORDS.reset}
        </button>
      }
    >
      {/* `No changes` already leads the bar, so the disabled key's own reason stays empty. */}
      <MainAction wide tall saves disabledReason={locked ? WORDS.locked : changes === 0 || state.saving ? "" : undefined} onClick={() => dispatch({ type: "save" })}>
        {WORDS.save}
      </MainAction>
    </SaveBar>
  );
}
