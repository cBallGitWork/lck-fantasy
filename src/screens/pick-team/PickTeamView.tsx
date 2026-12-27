import type { ReactNode } from "react";
import { cx, DeadlineHead, FoldPanel, MainAction, PageFrame, SaveBar, SeriesMirror, ViewToggle, weekName, weekSeries } from "../../parts";
import { BOARD_VIEWS } from "../../rift";
import { RiftBoard } from "./Boards";
import { Buffs } from "./Buffs";
import type { PickPlayer, PickStats } from "./fixtures";
import type { ViewProps } from "./format";
import { changeCount, type PickView } from "./model";
import { PickCard, PickFoot } from "./PickCard";
import { Bench, Starters } from "./Slots";
import { changes as changesWord, WORDS } from "./words";
import "./pick-team.css";

/** Draws the tapped player's card with his last 3 series, where they are read as he is tapped. */
export type WithSeries = (player: PickPlayer, draw: (last3: PickStats["last3"]) => ReactNode) => ReactNode;

/**
 * Pick Team, drawn from its state (docs/design/approved/pick-team/): the page's name with the week, the two views,
 * the deadline and its countdown on the region's backdrop; under a heavy rule the squad, in Rift view the seven
 * starters on the Rift with the bench beside it, laid out as Points, in Slots view the seven in one row with the bench as two thin
 * rows; under either the week's series a column a day; at the right the tapped player's short card and the two
 * buffs; and the save bar pinned to the window's foot. On a phone the slots are short rows and the tapped player
 * has a row in the foot. Once the week's deadline has passed, `locked`, Save is off.
 */
export function PickTeamView({ data, state, dispatch, locked = false, refused, withSeries = (_, draw) => draw(undefined) }: ViewProps & { locked?: boolean; refused?: string; withSeries?: WithSeries }) {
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
        views={<ViewToggle filled label={WORDS.view} options={BOARD_VIEWS} chosen={state.view} onChoose={(view: PickView) => dispatch({ type: "view", view })} />}
      />
      <div className="pick-team__work">
        <div className="pick-team__stage">
          {rift ? (
            <RiftBoard {...props} />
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
        <div className="pick-team__side">
          {selected && withSeries(selected, (last3) => <PickCard state={state} dispatch={dispatch} player={selected} last3={last3} />)}
          <Buffs {...props} />
        </div>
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
      over={selected ? <PickFoot state={state} dispatch={dispatch} player={selected} /> : undefined}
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
