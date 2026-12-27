// @vitest-environment node
// spec/03-transfers.md, Top-ups: an admin tops every manager's free transfers up to the cap for a gameweek (TR-016).
import { describe, expect, test } from "vitest";
import type { TopUps } from "../../../convex/admin/topUps";
import { expectInOrder, html, noop, text } from "../../testing/render";
import type { Read } from "./AdminPage";
import { TopUpSheet, TopUpsTab } from "./TopUpsTab";
import { WORDS } from "./words";

/** Week 3's deadline, Wed 20 Jan 2027 at 4:45pm KST: 7:45am in London, the admin's own zone. */
const DEADLINE = Date.UTC(2027, 0, 20, 7, 45);
const ZONE = "Europe/London";

const TOP_UPS: TopUps = { season: "LCK 2027", next: { gameweek: 3, deadline: DEADLINE, toppedUp: false }, toppedUp: [] };
const tab = (read: Read<TopUps>) => <TopUpsTab topUps={read} onTopUp={() => Promise.reject(new Error("untopped"))} zone={ZONE} />;

describe("the Top-ups tab", () => {
  test("names the next week and its deadline in the admin's own time, with its key, and the weeks topped up", () => {
    expectInOrder(text(tab(TOP_UPS)), ["LCK 2027", "Next: Week 3, deadline Wed 20 Jan 7:45am", WORDS.topUp(3), `${WORDS.toppedUp}: ${WORDS.none}`]);
    expect(html(tab(TOP_UPS))).toContain(`>${WORDS.topUp(3)}</button>`);
  });

  test("a week already topped up has no key, and says so", () => {
    const done = tab({ ...TOP_UPS, next: { ...TOP_UPS.next!, toppedUp: true }, toppedUp: [1, 3] });
    expect(html(done)).not.toContain(`>${WORDS.topUp(3)}</button>`);
    expectInOrder(text(done), ["Week 3 topped up.", `${WORDS.toppedUp}: Week 1 · Week 3`]);
  });

  test("its confirm says what it does before it does it", () => {
    expectInOrder(text(<TopUpSheet gameweek={3} onClose={noop} onTopUp={noop} />), ["Top up Week 3?", WORDS.topUpLine(3), WORDS.topUp(3)]);
  });

  test("no season, no deadline left and a failed read each say so", () => {
    expect(text(tab({ season: null, next: null, toppedUp: [] }))).toContain(WORDS.noSeason);
    expect(text(tab({ ...TOP_UPS, next: null }))).toContain(WORDS.noDeadlineLeft);
    expect(text(tab(new Error("Server down")))).toContain("Server down");
  });
});
