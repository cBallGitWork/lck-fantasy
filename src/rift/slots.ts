import type { SlotKey } from "./roles";

/** A point on the Rift, in the map's own 720 square (`PLAN`, riftPlan.ts). A tile's centre stands at the same share of the Rift at any width. */
export type RiftPoint = readonly [x: number, y: number];

/** A tile's centre on a desk's Rift and on a phone's, where a tile is a bigger share of the map and is pulled in so none hangs off it. */
export type RiftPlace = { readonly desk: RiftPoint; readonly phone: RiftPoint };

/**
 * Where each starter stands on Pick Team and the front door, as the approved picture
 * (docs/design/approved/pick-team/render.js): Top level with Flex, Jungle in the middle of his jungle,
 * Mid in mid lane, Coach under Top, Bot beside Support under Flex, Coach and Flex beside each nexus,
 * leaving it showing (Craig, 19 Nov 2026).
 */
export const RIFT_SLOTS: Record<SlotKey, RiftPlace> = {
  top: { desk: [132, 124], phone: [150, 150] },
  jng: { desk: [196, 340], phone: [196, 362] },
  mid: { desk: [372, 372], phone: [372, 366] },
  bot: { desk: [470, 600], phone: [396, 572] },
  sup: { desk: [592, 600], phone: [563, 572] },
  coach: { desk: [132, 600], phone: [150, 572] },
  flex: { desk: [592, 124], phone: [563, 150] },
};

/** A phone's Rift in the pictures of a week (approved/points/390.png, approved/landing/390.png): as wide as the window. */
const PHONE_RIFT = 390;
const onPhone = (x: number, y: number) => ({ left: `${(x / PHONE_RIFT) * 100}%`, top: `${(y / PHONE_RIFT) * 100}%` });

/** Where each starter of a played week stands on a phone's Rift cut to its playfield; on a desk's he stands where `RIFT_SLOTS` has him. */
export const WEEK_PHONE_SLOTS: Record<SlotKey, { left: string; top: string }> = {
  top: onPhone(48, 56),
  flex: onPhone(342, 56),
  jng: onPhone(90, 180),
  mid: onPhone(195, 180),
  coach: onPhone(48, 334),
  bot: onPhone(248, 334),
  sup: onPhone(342, 334),
};
