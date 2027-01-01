// @vitest-environment node
// A coach's series result and the Captain's C on Live's panel (#1056): the win or the loss is in his series' points
// (spec/05), and the C hovers what he scores times this week (spec/12-pages.md:529).
import { describe, expect, test } from "vitest";
import { IDLE_STREAMS, LIVE_IDLE } from "./fixtures";
import { CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { DEFAULT_STREAM } from "../../fixtures/streams";
import { captainHint } from "../../parts";
import { shownWeek } from "../../server/liveWeek";
import { FIGURES, GAMES, MY_WEEK } from "../../testing/playedWeek";
import { hovers, html } from "../../testing/render";
import { LiveIdle } from "./Live";
import { panelOf } from "./server";
import type { Panel } from "./types";

const picker = { streams: IDLE_STREAMS, picked: DEFAULT_STREAM, onPick: () => {} };
const ZONE = "Europe/London";
const COACH = "T1";
const idle = (panel: Panel) => <LiveIdle {...LIVE_IDLE} panel={panel} picker={picker} />;

test("a coach's series points have the result in: a win's +3, and a loss's −1 takes one off", () => {
  const games = shownWeek(GAMES, [], [], MY_WEEK.rules.bestGames);
  const coachOf = (week: typeof games) => panelOf(MY_WEEK, week, FIGURES, ZONE).rest.find(({ name }) => name === COACH)!.series[0]!;
  expect(coachOf(games)).toMatchObject({ score: [2, 1], points: 4 });
  const [last] = games.series;
  const lost = { ...games, series: [{ ...last!, score: [1, 2] as [number, number], picks: last!.picks.map((pick) => (pick.coachResult === undefined ? pick : { ...pick, coachResult: -1, points: pick.points - 4 })) }] };
  expect(coachOf(lost).points).toBe(0);
});

describe("the Captain's C", () => {
  test("hovers the competition's multiplier", () => {
    expect(hovers(html(idle(LIVE_IDLE.panel)))).toEqual([["C", captainHint(CAPTAIN_MULTIPLIER)]]);
  });

  test("hovers ×2 under Double Captain, read from the week's buff", () => {
    const week = { ...MY_WEEK, buff: { effect: "doubleCaptain" as const, multiplier: 2 }, armband: { captain: "Faker", secondCaptain: "Zeus" } };
    const panel = panelOf(week, shownWeek(GAMES, [], [], week.rules.bestGames), FIGURES, ZONE);
    const captains = [...panel.players, ...panel.rest].filter(({ mark }) => mark === "C");
    expect(captains.map(({ name, by }) => [name, by])).toEqual([["Zeus", 2], ["Faker", 2]]);
    expect(hovers(html(idle(panel)))).toEqual([["C", captainHint(2)], ["C", captainHint(2)]]);
  });
});
