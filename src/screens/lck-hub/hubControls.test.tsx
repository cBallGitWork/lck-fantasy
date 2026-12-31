// @vitest-environment node
// The hub's controls: a tab, a stage, a team, and ‹ › through a stage's weeks.
import { describe, expect, test } from "vitest";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { html, text } from "../../testing/render";
import { LCK_HUB } from "./fixtures";
import { nextHub, startHub, type HubAction } from "./hubState";
import { LckHub } from "./LckHub";
import type { HubTab, LckHubData } from "./types";
import { WORDS } from "./words";

const page = (tab: HubTab, data: LckHubData = LCK_HUB) => <LckHub data={data} account={SAMPLE_MANAGER.team} tab={tab} />;

describe("controls", () => {
  const run = (actions: HubAction[], data: LckHubData = LCK_HUB) => actions.reduce((s, a) => nextHub(data, s, a), startHub(data));

  const groups = LCK_HUB.stages[0];
  if (!groups) throw new Error("The fixture has a Groups stage");
  const twoWeeks: LckHubData = {
    ...LCK_HUB,
    stages: [{ ...groups, results: [{ week: 2, label: "Week 2", dates: "6–10 Jan", series: [] }, ...groups.results], openResults: 1 }, ...LCK_HUB.stages.slice(1)],
  };

  test("a tab and a stage switch the view; a stage opens on its own weeks", () => {
    expect(run([{ type: "tab", tab: "Standings" }]).tab).toBe("Standings");
    expect(run([{ type: "stage", stage: 1 }]).stage).toBe(1);
    const back = run([{ type: "week", tab: "Results", step: -1 }, { type: "stage", stage: 1 }, { type: "stage", stage: 0 }], twoWeeks);
    expect(back.resultsWeek).toBe(1);
  });

  test("a team in the picker becomes the chosen team", () => {
    const state = run([{ type: "tab", tab: "Teams" }, { type: "team", team: "GEN" }]);
    expect(state.team).toBe("GEN");
  });

  test("‹ and › step through the stage's weeks and stop at its ends", () => {
    expect(run([{ type: "week", tab: "Results", step: -1 }], twoWeeks).resultsWeek).toBe(0);
    expect(run([{ type: "week", tab: "Results", step: -1 }, { type: "week", tab: "Results", step: -1 }], twoWeeks).resultsWeek).toBe(0);
    expect(run([{ type: "week", tab: "Results", step: 1 }], twoWeeks).resultsWeek).toBe(1);
    expect(run([{ type: "week", tab: "Fixtures", step: 1 }], twoWeeks).fixturesWeek).toBe(1);
    expect(run([{ type: "week", tab: "Fixtures", step: 1 }, { type: "week", tab: "Fixtures", step: 1 }], twoWeeks).fixturesWeek).toBe(1);
  });

  test("an arrow is a key only where there is a week that way", () => {
    const out = html(page("Results", twoWeeks));
    expect(out).toMatch(/<button[^>]*aria-label="Previous week"(?![^>]*disabled)/);
    expect(out).toMatch(/<button[^>]*aria-label="Next week"[^>]*disabled/);
    expect(html(page("Fixtures"))).toMatch(/<button[^>]*aria-label="Previous week"[^>]*disabled/);
  });

  test("a stage with no series yet says when it starts, from the competition's data", () => {
    const noGroups: LckHubData = { ...LCK_HUB, stages: LCK_HUB.stages.slice(1) };
    for (const tab of ["Fixtures", "Results", "Standings"] as const) expect(text(page(tab, noGroups))).toContain("Starts Wed 10 Mar");
  });

  test("with its rounds out, that stage's Fixtures list each match by round under its start", () => {
    const rounds = { bestOf: 5, matches: [{ round: "WB Round 1", day: "Wed 10 Mar", local: "8:00am" }, { round: "Final" }] };
    const withRounds: LckHubData = { ...LCK_HUB, stages: [{ ...LCK_HUB.stages[1]!, rounds }] };
    const shown = text(page("Fixtures", withRounds));
    for (const words of ["Starts Wed 10 Mar", "Best of 5", "WB Round 1", "8:00am", "Final", WORDS.noDay]) expect(shown).toContain(words);
    expect(text(page("Results", withRounds))).not.toContain("WB Round 1");
  });

  test("Fixtures opens on this week, and its ‹ is off: past weeks are on Results", () => {
    const week = (n: number) => ({ week: n, label: `Week ${n}`, dates: "", series: [] });
    const midSplit: LckHubData = {
      ...LCK_HUB,
      stages: [{ ...groups, fixtures: [week(2), week(3), week(4), week(5)], thisWeek: 2 }, ...LCK_HUB.stages.slice(1)],
    };
    const out = html(page("Fixtures", midSplit));
    expect(text(page("Fixtures", midSplit))).toContain("‹Week 4›");
    expect(out).toMatch(/<button[^>]*aria-label="Previous week"[^>]*disabled/);
    expect(out).toMatch(/<button[^>]*aria-label="Next week"(?![^>]*disabled)/);
    expect(run([{ type: "week", tab: "Fixtures", step: -1 }], midSplit).fixturesWeek).toBe(0);
    expect(run([{ type: "week", tab: "Fixtures", step: 1 }, { type: "week", tab: "Fixtures", step: 1 }], midSplit).fixturesWeek).toBe(1);
  });
});
