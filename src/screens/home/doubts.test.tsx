// Home's warnings from the server's news (spec/12, Home; Craig, 28 Dec 2026): each starter flagged Not starting for
// a series of the week being picked for, the coach too, never the bench.
import { expect, test } from "vitest";
import type { WeekSeries } from "../../../convex/gameweeks/liveWeek";
import type { StoredNews } from "../../../convex/world/news";
import { MS_PER_DAY } from "../../../shared/time";
import { html, plain } from "../../testing/render";
import { bdd, canyon, coach, DEADLINE, faker, ON_SALE, WEEK, zeus } from "../../testing/serverWeek";
import { FOLLOWING } from "../following/fixtures";
import { Home } from "./index";
import { homeOf, type HomeReads } from "./server";

/** KT v T1, the day after the deadline: a Thursday. */
const THURSDAY: WeekSeries = { id: "n1", teams: ["KT", "T1"], startsAt: DEADLINE + MS_PER_DAY, over: false, games: [] };
const FLAG = { teams: ["T1", "KT"], startsAt: THURSDAY.startsAt };
const NEWS: StoredNews[] = [
  { key: "player:Faker", pick: faker, line: "Benched for the Thursday series", flag: FLAG },
  { key: "coach:T1", pick: coach, line: "Out for Thursday", flag: FLAG },
  { key: "player:Bdd", pick: bdd, line: "Benched", flag: FLAG },
  { key: "player:Zeus", pick: zeus, line: "Out next week", flag: { teams: ["HLE", "GEN"], startsAt: THURSDAY.startsAt + 7 * MS_PER_DAY } },
  { key: "player:Canyon", pick: canyon, line: "Back in the side" },
];

const home = (more: Partial<HomeReads> = {}) =>
  homeOf({
    facts: { teamName: "Sam's Nine", simNow: null, deadlines: [], starFlop: null, managers: [] }, played: null, open: { week: WEEK, schedule: [THURSDAY] }, onSale: ON_SALE,
    leagues: [], tableOf: () => null, following: { ...FOLLOWING, feed: [], following: [] }, streams: [], news: NEWS, pickedStream: "x", now: DEADLINE - MS_PER_DAY, zone: "Europe/London", ...more,
  });

test("a warning for each starter flagged for one of the week's series, the coach too; never the bench, nor a flag for a later week", () => {
  expect(home().deadline!.doubts).toEqual([
    { name: "Faker", team: "T1", role: "mid", flag: "Not starting", note: "Thu" },
    { name: "T1", team: "T1", role: "coach", flag: "Not starting", note: "Thu" },
  ]);
  expect(home({ news: [] }).deadline!.doubts).toEqual([]);
});

test("none before a new split's team is saved: the wiped team is nobody's", () => {
  expect(home({ open: { week: { ...WEEK, startsAnew: true }, schedule: [THURSDAY] } }).deadline!.doubts).toEqual([]);
});

test("the deadline panel warns for him, opening Pick Team", () => {
  const bars = html(<Home data={home()} />).match(/<a class="warning-bar" href="\/pick-team">.*?<\/a>/g)!.map((bar) => plain(bar));
  expect(bars).toEqual(["T1 Faker Not starting Thu›", "T1 T1 Not starting Thu›"]);
});
