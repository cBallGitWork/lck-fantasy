// What Pick Team's tests share: the made-up players, the reducer that knows them, and the page drawn at a state.
import { noop } from "../../testing/render";
import { PICK_TEAM_DATA, PICK_TEAM_STATES, type PickPlayer } from "./fixtures";
import { pickReducer, type PickAction, type PickState } from "./rules";
import { PickTeamView } from "./PickTeamView";

export const playerOf = (id: string) => PICK_TEAM_DATA.players[id] as PickPlayer;

export const reduce = pickReducer(
  (id) => playerOf(id).role,
  (id) => playerOf(id).priceM,
);

/** The state after each action in turn. */
export const run = (state: PickState, ...actions: PickAction[]) => actions.reduce(reduce, state);

export const view = (state: PickState) => <PickTeamView data={PICK_TEAM_DATA} state={state} dispatch={noop} />;

/** Rift view with nobody tapped. */
export const NONE_TAPPED: PickState = { ...PICK_TEAM_STATES.rift, selected: undefined };
