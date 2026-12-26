import type { SlotKey } from "./roles";

/** A point on the Rift, in the map's own 720 square (`PLAN`, riftPlan.ts). A tile's centre stands at the same share of the Rift at any width. */
export type RiftPoint = readonly [x: number, y: number];

/**
 * Where each starter stands on a desk's Rift, as Craig placed them (19 Nov 2026): Top level with Flex, Jungle in the
 * middle of his jungle, Mid in mid lane, Coach under Top, Bot beside Support under Flex, Coach and Flex beside each
 * nexus, leaving it showing.
 */
export const RIFT_SLOTS: Record<SlotKey, RiftPoint> = {
  top: [132, 124],
  jng: [196, 340],
  mid: [372, 372],
  bot: [470, 600],
  sup: [592, 600],
  coach: [132, 600],
  flex: [592, 124],
};

/** A phone's Rift in the pictures (approved/points/390.png, approved/landing/390.png): as wide as the window. */
const PHONE_RIFT = 390;
const onPhone = (x: number, y: number) => ({ left: `${(x / PHONE_RIFT) * 100}%`, top: `${(y / PHONE_RIFT) * 100}%` });

/** Where each starter stands on a phone's Rift, cut to its playfield; on a desk's he stands where `RIFT_SLOTS` has him. */
export const WEEK_PHONE_SLOTS: Record<SlotKey, { left: string; top: string }> = {
  top: onPhone(48, 56),
  flex: onPhone(342, 56),
  jng: onPhone(90, 180),
  mid: onPhone(195, 180),
  coach: onPhone(48, 334),
  bot: onPhone(248, 334),
  sup: onPhone(342, 334),
};
