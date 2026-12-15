// How the profile writes its figures and moves its follow key, in one home.
import { count, NONE } from "../../parts";
import type { FollowState } from "./fixtures";
import type { TABS } from "./words";

export type ProfileTab = (typeof TABS)[number];

/** Following unfollows; Follow sends a request; Requested cancels it, with no confirm (spec/14). */
export function nextFollow(state: FollowState): FollowState {
  if (state === "follow") return "requested";
  if (state === "following" || state === "requested") return "follow";
  return state;
}

/** A count or rank with thousands marked: `21,804`; `—` when absent. */
export const countOrNone = (n: number | undefined) => (n === undefined ? NONE : count(n));
