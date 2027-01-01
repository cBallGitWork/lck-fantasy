// @vitest-environment node
// Following's 17 Nov 2026 rules (spec/14, Following): Block asks first, and an empty part says so in one line.
import type { ReactElement } from "react";
import { describe, expect, test } from "vitest";
import { expectInOrder, html, noop, text } from "../../testing/render";
import { SIGNED_IN } from "../../fixtures/week3";
import { FOLLOWING, FOLLOWING_EMPTY } from "./fixtures";
import { FollowingPage } from ".";
import { BlockSheet } from "./BlockSheet";
import { FollowingView } from "./FollowingView";

const view = (data = FOLLOWING) => <FollowingView data={data} account={SIGNED_IN} onCheer={noop} onAccept={noop} onDecline={noop} onCancel={noop} onList={noop} />;

describe("Block asks first", () => {
  const minji = FOLLOWING.followers.find((m) => m.id === "minji")!;

  test("Block opens the confirm in the list's place, Chovy Was Right There still a follower: Block Chovy Was Right There?, what it does, Back, Block", () => {
    const out = text(<FollowingPage data={FOLLOWING} initialList="followers" initialBlocking="minji" />);
    expectInOrder(out, ["Followers 5 ›", "Block Chovy Was Right There?", "They can't follow you again.", "Back", "Block"]);
    expect(out).not.toContain("Remove");
    expect(text(<FollowingPage data={FOLLOWING} />)).not.toContain("Block Chovy Was Right There?");
  });

  test("Back closes the confirm; Block blocks", () => {
    const calls: string[] = [];
    const sheet = BlockSheet({ follower: minji, onBlock: () => calls.push("block"), onClose: () => calls.push("back") });
    const keys = (sheet.props.children as ReactElement<{ onBack: () => void; children: ReactElement<{ onClick: () => void }> }>[])[1]!;
    keys.props.onBack();
    keys.props.children.props.onClick();
    expect(calls).toEqual(["back", "block"]);
  });
});

describe("an empty part says so in one line", () => {
  const out = text(view(FOLLOWING_EMPTY));

  test("no follow requests: No requests", () => {
    expectInOrder(out, ["Requests0", "No requests"]);
    expect(text(view())).not.toContain("No requests");
  });

  test("no cheers or jeers this gameweek: No cheers or jeers this week", () => {
    expectInOrder(out, ["Cheers and jeers0", "Week 3", "No cheers or jeers this week"]);
    expect(text(view())).not.toContain("No cheers or jeers this week");
  });

  test("following no one yet, a request you sent shows on the page with Cancel, and never You follow no one", () => {
    const waiting = { ...FOLLOWING, following: [], feed: [], waiting: [{ id: "ella", team: "Ella's Elders", country: "GB" }] } as unknown as typeof FOLLOWING;
    expectInOrder(text(view(waiting)), ["Requested", "Ella's Elders", "Waiting", "Cancel"]);
    expect(text(view(waiting))).not.toContain("You follow no one");
  });

  test("following no one: You follow no one comes first, with the way to Leagues", () => {
    expectInOrder(out, ["Following 0 of 50 ›", "Followers 0 ›", "You follow no one", "Find managers in Leagues ›", "Requests"]);
    expect(html(view(FOLLOWING_EMPTY))).toMatch(/<a[^>]*href="\/leagues"[^>]*>Find managers in Leagues ›<\/a>/);
    expect(text(view())).not.toContain("You follow no one");
  });
});
