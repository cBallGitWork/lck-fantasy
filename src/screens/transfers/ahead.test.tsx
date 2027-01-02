// @vitest-environment node
// `Fixtures`: this week's opponents, or the next three weeks' with how hard each is, on both sides of the page at once (approved/transfers/1440-ahead.png).
import { expect, test } from "vitest";
import { AHEAD } from "../../fixtures/ahead";
import { expectInOrder, hovers, html, plain, text } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import { TRANSFERS_PICTURE } from "./fixtures";
import { PlayerList } from "./PlayerList";
import { TransfersPage } from "./TransfersPage";

const page = (more: Partial<Parameters<typeof TransfersPage>[0]> = {}) => <TransfersPage {...TRANSFERS_PICTURE} ahead={AHEAD} {...more} />;

test("the page opens on this week; with the next three open, both the squad and the list have a column a week, each opponent rated", () => {
  expect(html(page())).not.toMatch(/squad-table--ahead|player-table--ahead|rated-week/);
  const open = html(page({ aheadOpen: true }));
  expect(open).toContain("squad-table--ahead");
  expect(open).toContain("player-table--ahead");
  const out = plain(open);
  expectInOrder(out, ["Week 4Week 5Week 6Sells forSeason", "T1 Faker", "KT3GEN5", "Players", "FixturesNext 3 weeks", "PlayerWeek 4Week 5Week 6PriceSeasonOwned"]);
  expect(hovers(open).filter(([, line]) => line === "Difficulty: 1 easy, 5 hard").map(([week]) => week)).toEqual(["Week 4", "Week 5", "Week 6", "Week 4", "Week 5", "Week 6"]);
});

test("the choice in the list's own picker is the page's: chosen there, the squad follows", () => {
  const open: Step = (drawn) => (given(drawn, PlayerList).tool as { props: { onOpen: (open: boolean) => void } }).props.onOpen(true);
  expect(html(<Stepped draw={() => TransfersPage({ ...TRANSFERS_PICTURE, ahead: AHEAD })} steps={[open]} />)).toContain("squad-table--ahead");
});

test("a week or two from the split's end only the weeks left show; at its end, or before the weeks are read, there is no choice at all", () => {
  const one = html(page({ aheadOpen: true, ahead: { ...AHEAD, weeks: AHEAD.weeks.slice(0, 1) } }));
  expect(plain(one)).toContain("FixturesNext 2 weeks");
  expect(one).toContain("player-table--two");
  const none = page({ ahead: undefined });
  expect(text(none)).not.toContain("Fixtures");
  expect(html(none)).not.toContain("player-table--tooled");
});
