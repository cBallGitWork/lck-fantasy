// Pick Team's two views and the one choice it keeps (spec/12; Craig, 24 Dec 2026).

import { rememberedView, rememberView, VIEW_KEYS } from "../../parts";
import { VIEWS as BOARD_VIEWS } from "../../rift";
import type { PickView } from "./model";
import { WORDS } from "./words";

/**
 * The views, Rift view first, each with the board view it is kept as, the one choice Points and Perfect game share:
 * the slots took Card view's place, so whoever last chose Card view lands on them.
 */
export const VIEWS = [
  { value: "rift", label: BOARD_VIEWS[0], kept: BOARD_VIEWS[0] },
  { value: "slots", label: WORDS.slotsView, kept: BOARD_VIEWS[1] },
] as const;

type Storage = Parameters<typeof rememberedView>[2];

/** The view to open on: the one last chosen here, on Points or on Perfect game; Rift view on a first visit. */
export const keptView = (storage?: Storage): PickView => {
  const board = rememberedView(VIEW_KEYS.board, BOARD_VIEWS, storage);
  return VIEWS.find((v) => v.kept === board)?.value ?? VIEWS[0].value;
};

/** Keeps a chosen view for the next visit, here and on Points and Perfect game. */
export const keepView = (view: PickView, storage?: Storage) => {
  const chosen = VIEWS.find((v) => v.value === view);
  if (chosen) rememberView(VIEW_KEYS.board, chosen.kept, storage);
};
