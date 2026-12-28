// @vitest-environment node
// A coach's series result and the Captain's C on Live's panel (#1056): a loss reads lost −1, as Points' Series loss
// does (spec/12-pages.md:72-73), and the C hovers what he scores times this week (spec/12-pages.md:529).
import { describe, expect, test } from "vitest";
import { IDLE_STREAMS, LIVE_IDLE } from "./fixtures";
import { CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { DEFAULT_STREAM } from "../../fixtures/streams";
import { captainHint, MINUS } from "../../parts";
import { shownWeek } from "../../server/liveWeek";
import { FIGURES, GAMES, MY_WEEK } from "../../testing/playedWeek";
import { hovers, html, text } from "../../testing/render";
import { LiveIdle } from "./Live";
import { panelOf } from "./server";
import type { Panel } from "./types";

const picker = { streams: IDLE_STREAMS, picked: DEFAULT_STREAM, onPick: () => {} };
const ZONE = "Europe/London";
const COACH = "T1";
const idle = (panel: Panel) => <LiveIdle {...LIVE_IDLE} panel={panel} picker={picker} />;
const coachOn = (result: number): Panel => ({ ...LIVE_IDLE.panel, players: LIVE_IDLE.panel.players.map((p) => (p.role === "coach" ? { ...p, result } : p)) });

describe("a coach's series result", () => {
  test("a win reads won +3", () => {
    expect(text(idle(coachOn(3)))).toContain("won +3");
  });

  test("a loss reads lost −1, never won or a plus", () => {
    const out = text(idle(coachOn(-1)));
    expect(out).toContain(`lost ${MINUS}1`);
    expect(out).not.toContain("won");
    expect(out).not.toContain("+-");
  });

  test("with nothing live, a stored loss reaches the coach's row as −1", () => {
    const games = shownWeek(GAMES, [], [], MY_WEEK.rules.bestGames);
    const [last] = games.series;
    const lost = { ...games, series: [{ ...last!, picks: last!.picks.map((pick) => (pick.coachResult === undefined ? pick : { ...pick, coachResult: -1 })) }] };
    expect(panelOf(MY_WEEK, lost, FIGURES, ZONE).players.find(({ name }) => name === COACH)).toMatchObject({ result: -1 });
  });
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
