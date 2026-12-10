import { describe, expect, test } from "vitest";
import { FOLLOW_CAP, following, NO_FOLLOWS } from "./following.fixture";
import { acceptFollow, block, followedBy, removeFollower, requestFollow, requestProblems, unblock, unfollow } from "./follows";
import { refusal } from "../refusal.setup";

/** Jun follows Minji, and she accepted. */
const junFollowsMinji = () => following(NO_FOLLOWS, "jun", "minji");

describe("following (spec/14, Following)", () => {
  test("a request shows nothing until accepted, and is one-way", () => {
    const asked = requestFollow(NO_FOLLOWS, "jun", "minji", FOLLOW_CAP);
    expect(followedBy(asked, "jun")).toEqual([]);
    const accepted = acceptFollow(asked, "minji", "jun");
    expect(followedBy(accepted, "jun")).toEqual(["minji"]);
    expect(followedBy(accepted, "minji")).toEqual([]);
  });

  test("she sees his only if she asks too", () => {
    const both = following(junFollowsMinji(), "minji", "jun");
    expect(followedBy(both, "minji")).toEqual(["jun"]);
  });

  test("no following yourself, no asking twice, no accepting a request never made", async () => {
    expect(requestProblems(NO_FOLLOWS, "jun", "jun", FOLLOW_CAP)).toEqual([{ rule: "followSelf" }]);
    expect(requestProblems(junFollowsMinji(), "jun", "minji", FOLLOW_CAP)).toEqual([{ rule: "alreadyAsked", accepted: true }]);
    expect(await refusal(() => acceptFollow(NO_FOLLOWS, "minji", "jun"))).toEqual({ rule: "noRequest" });
  });

  // spec/14-following.md:26: "A manager can follow up to a cap … Requests still waiting count towards it".
  test("up to the cap, requests waiting included; one more is refused (AC-077, AC-078, AC-833)", async () => {
    const asked = requestFollow(following(NO_FOLLOWS, "jun", "m0"), "jun", "m1", 3);
    expect(requestProblems(asked, "jun", "m2", 3)).toEqual([]);
    const full = requestFollow(asked, "jun", "m2", 3);
    expect(await refusal(() => requestFollow(full, "jun", "minji", 3))).toEqual({ rule: "followCap", cap: 3 });
    expect(requestProblems(unfollow(full, "jun", "m1"), "jun", "minji", 3)).toEqual([]);
  });
});

describe("ending a follow (spec/14, Following)", () => {
  test("a manager can unfollow", async () => {
    expect(followedBy(unfollow(junFollowsMinji(), "jun", "minji"), "jun")).toEqual([]);
    expect(await refusal(() => unfollow(NO_FOLLOWS, "jun", "minji"))).toEqual({ rule: "notFollowing" });
  });

  test("a manager can remove a follower, who can ask again", () => {
    const removed = removeFollower(junFollowsMinji(), "minji", "jun");
    expect(followedBy(removed, "jun")).toEqual([]);
    expect(requestProblems(removed, "jun", "minji", FOLLOW_CAP)).toEqual([]);
  });

  // spec/14-following.md:18: "A block is one way: it stops the blocked manager following, not the one who blocked."
  test("a block is one way: the blocked can't follow or ask again; the blocker keeps following (AC-070)", () => {
    const mutual = following(junFollowsMinji(), "minji", "jun");
    const blocked = block(mutual, "minji", "jun");
    expect(followedBy(blocked, "jun")).toEqual([]);
    expect(followedBy(blocked, "minji")).toEqual(["jun"]);
    expect(requestProblems(blocked, "jun", "minji", FOLLOW_CAP)).toEqual([{ rule: "blocked" }]);
    const unfollowed = unfollow(blocked, "minji", "jun");
    expect(requestProblems(unfollowed, "minji", "jun", FOLLOW_CAP)).toEqual([]);
  });

  test("a block ends a request still waiting", () => {
    const asked = requestFollow(NO_FOLLOWS, "jun", "minji", FOLLOW_CAP);
    expect(block(asked, "minji", "jun").follows).toEqual([]);
  });

  test("a block can be undone, and the blocked manager may ask again", async () => {
    const blocked = block(junFollowsMinji(), "minji", "jun");
    const undone = unblock(blocked, "minji", "jun");
    expect(requestProblems(undone, "jun", "minji", FOLLOW_CAP)).toEqual([]);
    expect(followedBy(undone, "jun")).toEqual([]);
    expect(await refusal(() => unblock(undone, "minji", "jun"))).toEqual({ rule: "notBlocked" });
    expect(await refusal(() => unblock(blocked, "jun", "minji"))).toEqual({ rule: "notBlocked" });
  });
});
