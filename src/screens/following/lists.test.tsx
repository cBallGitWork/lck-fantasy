// Following's opened lists and its controls: each key a step from one FollowingData to the next.
import { describe, expect, test } from "vitest";
import { expectInOrder, html, noop, text } from "../../testing/render";
import { SIGNED_IN } from "../../fixtures/week3";
import { accept, block, cancelRequest, decline, removeFollower, sendCheer, unblock, unfollow } from "./feed";
import { FOLLOWING } from "./fixtures";
import { FollowingPage } from ".";
import { FollowingView } from "./FollowingView";

const view = (data = FOLLOWING) => <FollowingView data={data} account={SIGNED_IN} onCheer={noop} onAccept={noop} onDecline={noop} onCancel={noop} onList={noop} />;

/** The page's text from `from` on: past the feed, where an opened list sits. */
const after = (out: string, from: string) => out.slice(out.indexOf(from));

describe("the opened lists (approved/following/, Not drawn)", () => {
  test("Following's count opens who you follow, each with Unfollow, and how many you may", () => {
    const out = text(<FollowingPage data={FOLLOWING} initialList="following" />);
    expectInOrder(after(out, "GEN Chovy 21"), ["Following", "3 of 50", "Chovy Was Right There", "Unfollow", "Peanut Butter Gank", "Unfollow", "Deft Tomorrow", "Unfollow"]);
    expect(html(<FollowingPage data={FOLLOWING} initialList="following" />)).toContain('aria-label="Unfollow Chovy Was Right There"');
  });

  test("Followers' count opens who follows you, each with Remove, then Block last and apart", () => {
    const page = <FollowingPage data={FOLLOWING} initialList="followers" />;
    expectInOrder(after(text(page), "GEN Chovy 21"), ["Followers", "5", "Chovy Was Right There", "Remove", "Block", "Kiin Bean", "Guma Gang", "Zeus Juice", "Remove", "Block"]);
    expect(html(page)).toMatch(/aria-label="Remove Chovy Was Right There">Remove<\/button><span class="following__apart"><button[^>]*aria-label="Block Chovy Was Right There">Block</);
    expect(text(page)).not.toContain("Blocked");
  });

  test("under the followers, who you've blocked, each with Unblock (spec/14: a block can be undone)", () => {
    const page = <FollowingPage data={block(FOLLOWING, "tom")} initialList="followers" />;
    expectInOrder(after(text(page), "GEN Chovy 21"), ["Followers", "4", "Zeus Juice", "Remove", "Block", "Blocked", "Kiin Bean", "Unblock"]);
    expect(html(page)).toContain('aria-label="Unblock Kiin Bean"');
  });

  test("no list is open until a count is pressed", () => {
    expect(html(<FollowingPage data={FOLLOWING} />)).not.toContain('role="dialog"');
  });
});

describe("the controls", () => {
  test("Accept makes the asker a follower; Decline drops the request", () => {
    const accepted = accept(FOLLOWING, "ella");
    expect(accepted.requests.map((m) => m.id)).toEqual(["joe"]);
    expect(accepted.followers.map((m) => m.id)).toContain("ella");
    expect(decline(FOLLOWING, "joe").requests.map((m) => m.id)).toEqual(["ella"]);
    expect(text(view(accepted))).toContain("Followers 6 ›");
  });

  test("Unfollow takes the manager out of Following and the feed", () => {
    const after = unfollow(FOLLOWING, "jae");
    expect(after.following.map((m) => m.id)).toEqual(["minji", "dan"]);
    expect(after.feed.flatMap((w) => w.items).some((i) => i.manager.id === "jae")).toBe(false);
    expect(text(view(after))).toContain("Following 2 of 50 ›");
  });

  test("Cancel takes a waiting request off the Following list's Requested", () => {
    const asked = { ...FOLLOWING, waiting: [{ id: "ella", team: "Ella's Elders" }] };
    expect(after(text(<FollowingPage data={asked} initialList="following" />), "3 of 50")).toContain("RequestedElla's EldersCancel");
    expect(cancelRequest(asked, "ella").waiting).toEqual([]);
  });

  test("Remove takes a follower off the list; Block moves them to the blocked, and Unblock takes them off it", () => {
    expect(removeFollower(FOLLOWING, "tom").followers.map((m) => m.id)).toEqual(["minji", "dan", "sam", "priya"]);
    const blocked = block(FOLLOWING, "tom");
    expect(blocked.followers.map((m) => m.id)).toEqual(["minji", "dan", "sam", "priya"]);
    expect(blocked.blocked.map((m) => m.id)).toEqual(["tom"]);
    expect(unblock(blocked, "tom").blocked).toEqual([]);
  });

  test("a sent jeer marks every row of that manager, and a second is refused", () => {
    const sent = sendCheer(FOLLOWING, "jae", "jeer");
    const out = text(view(sent));
    expect(out.match(/Jeer sent/g)).toHaveLength(1);
    expect(out.match(/Cheer \/ Jeer ›/g)).toHaveLength(2);
    expect(() => sendCheer(sent, "jae", "cheer")).toThrow("already");
  });
});
