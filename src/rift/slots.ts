import type { SlotKey } from "./roles";

/** A point on the Rift, in the map's own 720 square (`PLAN`, riftPlan.ts). A tile's centre stands at the same share of the Rift at any width. */
export type RiftPoint = readonly [x: number, y: number];

/**
 * Where each starter stands on a desk's Rift, as Craig placed them (19 Nov 2026): Top level with Flex, Jungle in the
 * middle of his jungle, Mid in mid lane, Coach under Top, Bot beside Support under Flex, Coach and Flex beside each
 * nexus. Moved in a little so the wider tiles stand clear of each other and inside the map (26 Dec 2026).
 */
export const RIFT_SLOTS: Record<SlotKey, RiftPoint> = {
  top: [130, 137],
  jng: [196, 340],
  mid: [372, 372],
  bot: [428, 583],
  sup: [596, 583],
  coach: [130, 583],
  flex: [596, 137],
};

/** A phone's Rift in the pictures (approved/points/390.png, approved/landing/390.png): as wide as the window. */
const PHONE_RIFT = 390;
const onPhone = (x: number, y: number) => ({ left: `${(x / PHONE_RIFT) * 100}%`, top: `${(y / PHONE_RIFT) * 100}%` });

/** Where each starter stands on a phone's Rift, cut to its playfield; on a desk's he stands where `RIFT_SLOTS` has him. */
export const WEEK_PHONE_SLOTS: Record<SlotKey, { left: string; top: string }> = {
  top: onPhone(59, 58),
  flex: onPhone(331, 58),
  jng: onPhone(76, 180),
  mid: onPhone(195, 180),
  coach: onPhone(59, 332),
  bot: onPhone(215, 332),
  sup: onPhone(331, 332),
};
