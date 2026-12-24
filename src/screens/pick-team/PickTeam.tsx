import { useReducer, useState } from "react";
import { Backdrop, cx, DEADLINE, LeaveGuard, MainAction, PageFrame, SAVED_NEWS, SaveBar, SeriesMirror, Time, useAnnounce, useDeadline, useToast, weekName, weekSeries, type SaveOutcome } from "../../parts";
import { Buffs } from "./Buffs";
import type { PickTeamData } from "./fixtures";
import type { ViewProps } from "./format";
import { canSave, changeCount, pickNews, pickReducer, sameTeam, type PickAction, type PickState, type PickTeam } from "./model";
import { PlayerCard, PlayerFoot } from "./PlayerCard";
import { Bench, Starters } from "./slots";
import { changes as changesWord, WORDS } from "./words";
import "./pick-team.css";

/**
 * Pick Team, drawn from its state (docs/design/approved/pick-team/): the page's name with the week, the deadline and
 * its countdown on the region's backdrop; under a heavy rule the seven starters in one row, the bench as two thin
 * rows and the week's series a column a day; at the right the tapped player's short card and the two buffs; and the
 * save bar pinned to the window's foot. On a phone the slots are short rows and the tapped player has one row in
 * the foot. Once the week's deadline has passed, `locked`, Save is off.
 */
export function PickTeamView({ data, state, dispatch, locked = false }: ViewProps & { locked?: boolean }) {
  const selected = state.selected ? data.players[state.selected] : undefined;
  const props = { data, state, dispatch };
  return (
    <PageFrame screen="pick-team" active="pickTeam" account={data.account}>
      <Head data={data} />
      <div className="pick-team__work">
        <div className="pick-team__stage">
          <Starters {...props} />
          <Bench {...props} />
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
          {selected && <PlayerCard state={state} dispatch={dispatch} player={selected} />}
          <Buffs {...props} />
        </div>
      </div>
      <SaveRow {...props} locked={locked} />
    </PageFrame>
  );
}

/** A countdown's figures from its words: `9h 45m` is 9 `h`, 45 `m`. */
const figuresOf = (countdown: string) => countdown.split(" ").flatMap((part) => (part ? [{ n: part.slice(0, -1), unit: part.slice(-1) }] : []));

/** The head (What binds 1 and 14): `Pick Team` and the week at the left; `Deadline` over its time and the countdown at the right, on the backdrop. */
function Head({ data }: { data: PickTeamData }) {
  const { local, countdown } = data.deadline;
  const figures = figuresOf(countdown);
  return (
    <header className="pick-team__head">
      <h1 className="pick-team__title">{WORDS.title}</h1>
      <span className="pick-team__week">{weekName(data.weekNumber)}</span>
      <div className="pick-team__due">
        <Backdrop className="pick-team__backdrop" />
        <p className="pick-team__deadline">
          <span className="pick-team__deadline-label">{DEADLINE}</span>{" "}
          <b>
            <Time local={local} sans />
          </b>
        </p>
        {countdown && (
          <p className={cx("pick-team__count num", figures.length > 2 && "pick-team__count--long")}>
            <span className="unseen">{countdown}</span>
            {figures.map(({ n, unit }) => (
              <span key={unit} aria-hidden="true">
                {n}
                <small>{unit}</small>
              </span>
            ))}
          </p>
        )}
      </div>
    </header>
  );
}

/**
 * The save bar (What binds 12 and 19): the changes not saved yet (a buff's row says it is on), Save team, then Reset
 * set apart (spec/12: nothing counts until Save). Just after a save it says Saved, as the live region does. On a
 * phone the tapped player's row stands in the foot; the bar's own row comes back under it once there is a change to save.
 */
function SaveRow({ data, state, dispatch, locked }: ViewProps & { locked: boolean }) {
  const changes = changeCount(state.saved, state.draft, state.landed);
  const selected = state.selected ? data.players[state.selected] : undefined;
  return (
    <SaveBar
      aside
      label={WORDS.saveLabel}
      count={changes > 0 ? changesWord(changes) : state.justSaved ? WORDS.saved : WORDS.noChanges}
      over={selected && <PlayerFoot state={state} dispatch={dispatch} player={selected} />}
      yields={selected !== undefined && changes === 0}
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

/**
 * The page with its state: it starts from `initial`, and hands a saved team to `onSave`. With a clock, `now`, its deadline counts down and, when it passes, turns to the next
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
}: {
  data: PickTeamData;
  initial: PickState;
  /** The server's team now; none on made-up data. */
  team?: PickTeam;
  /** The clock, in ms. */
  now?: () => number;
  onSave?: (team: PickTeam) => Promise<SaveOutcome>;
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
  const { passed, local, countdown } = useDeadline(data.deadline, data.nextDeadline, now);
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
    const news = pickNews(action, state, reduce(state, action), (id) => playerOf(id).name);
    if (news) announce(news);
    dispatch(action);
  };
  return (
    <>
      <PickTeamView data={{ ...data, deadline: { ...data.deadline, local, countdown } }} state={state} dispatch={send} locked={passed} />
      {toast}
      <LeaveGuard unsaved={canSave(state)} />
    </>
  );
}
