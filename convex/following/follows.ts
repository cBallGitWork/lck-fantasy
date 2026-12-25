// Who follows whom (spec/14-following.md, Following): by request and one-way, so a follow shows
// in the follower's feed once the followed manager accepts. Either side can end it. A block is one
// way: it stops the blocked manager following the one who blocked, not the other way round, and it
// can be undone (Craig, 9 Dec 2026).
import { refuse, refuseFirst } from "../refusal";

export interface Follow {
  follower: string;
  followed: string;
  accepted: boolean;
}

export interface Block {
  blocker: string;
  blocked: string;
}

export interface Follows {
  follows: Follow[];
  blocks: Block[];
}

export type FollowProblem =
  | { rule: "followSelf" }
  | { rule: "alreadyAsked"; accepted: boolean }
  | { rule: "blocked" }
  | { rule: "noRequest" }
  | { rule: "notFollowing" }
  | { rule: "notBlocked" }
  | { rule: "followCap"; cap: number };

function findFollow(state: Follows, follower: string, followed: string): Follow | undefined {
  return state.follows.find((follow) => follow.follower === follower && follow.followed === followed);
}

function without(state: Follows, follower: string, followed: string): Follow[] {
  return state.follows.filter((follow) => !(follow.follower === follower && follow.followed === followed));
}

/** Whether `followed` has blocked `follower`, which stops `follower` following them. */
function isBlockedBy(state: Follows, follower: string, followed: string): boolean {
  return state.blocks.some((block) => block.blocker === followed && block.blocked === follower);
}

/** Why `follower` can't ask to follow `followed`; empty when they can. `cap` is the competition's
 *  follow cap (season settings' `followCap`): a request waiting counts toward it, as a follow does. */
export function requestProblems(state: Follows, follower: string, followed: string, cap: number): FollowProblem[] {
  if (follower === followed) return [{ rule: "followSelf" }];
  if (isBlockedBy(state, follower, followed)) return [{ rule: "blocked" }];
  const existing = findFollow(state, follower, followed);
  if (existing) return [{ rule: "alreadyAsked", accepted: existing.accepted }];
  const asked = state.follows.filter((follow) => follow.follower === follower).length;
  return asked >= cap ? [{ rule: "followCap", cap }] : [];
}

/** A manager asks to follow another; nothing shows until it is accepted. */
export function requestFollow(state: Follows, follower: string, followed: string, cap: number): Follows {
  refuseFirst(requestProblems(state, follower, followed, cap));
  return { ...state, follows: [...state.follows, { follower, followed, accepted: false }] };
}

/** The followed manager accepts a request waiting for them. */
export function acceptFollow(state: Follows, manager: string, follower: string): Follows {
  const request = findFollow(state, follower, manager);
  if (!request || request.accepted) throw refuse<FollowProblem>({ rule: "noRequest" });
  return { ...state, follows: [...without(state, follower, manager), { ...request, accepted: true }] };
}

/** The follower stops following, or withdraws a request not yet accepted. */
export function unfollow(state: Follows, follower: string, followed: string): Follows {
  if (!findFollow(state, follower, followed)) throw refuse<FollowProblem>({ rule: "notFollowing" });
  return { ...state, follows: without(state, follower, followed) };
}

/** The followed manager removes a follower, or turns a waiting request down. */
export function removeFollower(state: Follows, manager: string, follower: string): Follows {
  return unfollow(state, follower, manager);
}

/** A block ends the blocked manager's follow or request and stops them asking again. The blocker's
 *  own follow of them stays, and the blocker may still ask (Craig, 9 Dec 2026). */
export function block(state: Follows, blocker: string, blocked: string): Follows {
  if (blocker === blocked) throw refuse<FollowProblem>({ rule: "followSelf" });
  return {
    follows: without(state, blocked, blocker),
    blocks: isBlockedBy(state, blocked, blocker) ? state.blocks : [...state.blocks, { blocker, blocked }],
  };
}

/** The blocker undoes a block, so the blocked manager may ask to follow again (Craig, 9 Dec 2026). */
export function unblock(state: Follows, blocker: string, blocked: string): Follows {
  if (!isBlockedBy(state, blocked, blocker)) throw refuse<FollowProblem>({ rule: "notBlocked" });
  return { ...state, blocks: state.blocks.filter((row) => !(row.blocker === blocker && row.blocked === blocked)) };
}

/** The managers whose weeks show in `manager`'s feed: those who accepted them, and not blocked by them. */
export function followedBy(state: Follows, manager: string): string[] {
  return state.follows
    .filter((follow) => follow.follower === manager && follow.accepted)
    .map((follow) => follow.followed)
    .filter((followed) => !isBlockedBy(state, manager, followed));
}
