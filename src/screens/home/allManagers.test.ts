// Home's All managers from the server's kept counts (spec/12, Home; approved/home/, What binds 7): the most captained as a
// share of managers, the most bought and sold for the coming week as counts.
import { expect, test } from "vitest";
import type { WeekManagers } from "../../../convex/gameweeks/allManagers";
import { cardGo } from "../../paths";
import { shownWeek } from "../../server/liveWeek";
import { FIGURES, GAMES, MY_WEEK } from "../../testing/playedWeek";
import { DEADLINE, ON_SALE, WEEK } from "../../testing/serverWeek";
import { FOLLOWING } from "../following/fixtures";
import { homeOf, type HomeReads } from "./server";

const counted = (key: string, count: number) => ({ key, name: key.split(":")[1]!, team: "T1", count });
/** Week 3, being played: 400 managers, 152 of them captaining Chovy. Week 4, being picked for so far. */
const WEEK3: WeekManagers = { gameweek: 3, managers: 400, captained: counted("player:Chovy", 152), bought: counted("player:Oner", 9), sold: null };
const WEEK4: WeekManagers = { gameweek: 4, managers: 402, captained: counted("player:Ruler", 101), bought: counted("player:Kiin", 36_750), sold: counted("player:Zeka", 28_930) };
const FACTS: HomeReads["facts"] = { teamName: "Sam's Nine", simNow: null, deadlines: [], starFlop: null, managers: [WEEK3, WEEK4] };

const home = (more: Partial<HomeReads> = {}, final = false) =>
  homeOf({
    facts: FACTS, played: { week: MY_WEEK, games: shownWeek({ ...GAMES, final }, [], [], 2), figures: FIGURES }, open: { week: WEEK, schedule: [] }, onSale: ON_SALE,
    leagues: [], tableOf: () => null, following: { ...FOLLOWING, feed: [], following: [] }, streams: [], news: [], pickedStream: "x", now: DEADLINE, zone: "Europe/London", ...more,
  }).managers;

test("while the week being played is Home's: its most captained under it, then the coming week's most bought and sold so far", () => {
  expect(home()).toEqual([
    { week: 3, soFar: false, facts: [{ kind: "captained", id: "Chovy", name: "Chovy", team: "T1", go: cardGo("chovy", false), value: 38 }] },
    { week: 4, soFar: true, facts: [{ kind: "bought", id: "Kiin", name: "Kiin", team: "T1", go: cardGo("kiin", false), value: 36_750 }, { kind: "sold", id: "Zeka", name: "Zeka", team: "T1", go: cardGo("zeka", false), value: 28_930 }] },
  ]);
});

test("once it is final, all three for the coming week so far; yours carry the dot", () => {
  expect(home({}, true)).toEqual([
    { week: 4, soFar: true, facts: [
      { kind: "captained", id: "Ruler", name: "Ruler", team: "T1", go: cardGo("ruler", false), value: 25, mine: true },
      { kind: "bought", id: "Kiin", name: "Kiin", team: "T1", go: cardGo("kiin", false), value: 36_750 },
      { kind: "sold", id: "Zeka", name: "Zeka", team: "T1", go: cardGo("zeka", false), value: 28_930 },
    ] },
  ]);
});

test("a week with nothing counted shows no group, and the season's last week its most captained alone", () => {
  const chovy = [{ week: 3, soFar: false, facts: [{ kind: "captained", id: "Chovy", name: "Chovy", team: "T1", go: cardGo("chovy", false), value: 38 }] }];
  expect(home({ facts: { ...FACTS, managers: [WEEK3, { ...WEEK4, captained: null, bought: null, sold: null }] } })).toEqual(chovy);
  expect(home({ open: null }, true)).toEqual(chovy);
});
