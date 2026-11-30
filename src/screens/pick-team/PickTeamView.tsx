import { cx, Deadline, MainAction, PageFrame, PageHead, Panel, Placeholder, SeriesList, SponsorNote, ViewToggle } from "../../parts";
import { DoubleCaptainOn, VIEWS as BOARD_VIEWS } from "../../rift";
import { Bench, CardBoard, RiftBoard } from "./boards";
import { Buffs } from "./Buffs";
import type { ViewProps } from "./format";
import { changeCount, DOUBLE_CAPTAIN, type PickView } from "./model";
import { PickCard } from "./PickCard";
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
 * The side column holds the tapped player's card and the week's series, both panels.
 */
export function PickTeamView({ data, state, dispatch }: ViewProps) {
  const selected = state.selected ? data.players[state.selected] : undefined;
  const props = { data, state, dispatch };
  const rift = state.view === "rift";
  return (
    <PageFrame
      screen="pick-team"
      active="pickTeam"
      account={data.account}
      side={
        <>
          {selected && <PickCard state={state} dispatch={dispatch} player={selected} />}
          <Panel title={WORDS.seriesTitle} className="pick-team__series">
            <SeriesList series={data.series} />
          </Panel>
          <Placeholder word={WORDS.sponsor} height="sponsorH" />
          <SponsorNote />
        </>
      }
    >
      <PageHead
        title={WORDS.title}
        hangul={WORDS.hangul}
        line={
          <>
            <span className="pick-team__week quiet">{data.week}</span>
            <span className="pick-team__deadline">
              <Deadline {...data.deadline} />
            </span>
            <span className="pick-team__views">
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
        <SavePanel {...props} />
      </div>
    </PageFrame>
  );
}

/** The changes not saved yet (a buff's card says it is on), Reset, then Save team (spec/12: nothing counts until Save). Just after a save it says Saved, as the live region does. */
function SavePanel({ state, dispatch }: ViewProps) {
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
        <MainAction wide disabledReason={changes === 0 ? "" : undefined} onClick={() => dispatch({ type: "save" })}>
          {WORDS.save}
        </MainAction>
      </div>
    </Panel>
  );
}
