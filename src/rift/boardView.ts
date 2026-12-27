// The two ways a week's squad is drawn, and the one choice Pick Team and Points share (spec/12; Craig, 24 and 25 Dec 2026).

import { rememberedView, rememberView, VIEW_KEYS } from "../parts";
import { SLOTS_VIEW, VIEWS } from "./words";

/** Rift view: the seven on the Rift. Slots view: the seven in one row. */
export type BoardView = "rift" | "slots";

/**
 * The views, Rift view first, each with the name it is kept under:
 * the slots took Card view's place, so whoever last chose Card view lands on them.
 */
export const BOARD_VIEWS = [
  { value: "rift", label: VIEWS[0], kept: VIEWS[0] },
  { value: "slots", label: SLOTS_VIEW, kept: VIEWS[1] },
] as const;

type Storage = Parameters<typeof rememberedView>[2];

/** The view to open on: the one last chosen; Rift view on a first visit. */
export const keptView = (storage?: Storage): BoardView => {
  const board = rememberedView(VIEW_KEYS.board, VIEWS, storage);
  return BOARD_VIEWS.find((v) => v.kept === board)?.value ?? BOARD_VIEWS[0].value;
};

/** Keeps a chosen view for the next visit. */
export const keepView = (view: BoardView, storage?: Storage) => {
  const chosen = BOARD_VIEWS.find((v) => v.value === view);
  if (chosen) rememberView(VIEW_KEYS.board, chosen.kept, storage);
};
