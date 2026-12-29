// @vitest-environment node
// The hub's view in its address (spec/12-pages.md:259-261): what goes into the search, what comes back, and a reload.
import { describe, expect, test } from "vitest";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { PATHS } from "../../paths";
import { htmlAt, text } from "../../testing/render";
import { LCK_HUB } from "./fixtures";
import { hubFromSearch, hubSearch, nextHub, startHub, type HubAction } from "./hubState";
import { LckHub } from "./LckHub";
import type { LckHubData } from "./types";

describe("the address keeps the view, so closing a card comes back to its link (plate.md:191; UI-028)", () => {
  test("the view goes into the search and back unchanged", () => {
    const moved = nextHub(LCK_HUB, { ...startHub(LCK_HUB), tab: "Teams" }, { type: "team", team: "GEN" });
    expect(hubFromSearch(LCK_HUB, hubSearch(LCK_HUB, moved))).toEqual(moved);
    // As the router parses it, numbers come back as numbers or strings.
    expect(hubFromSearch(LCK_HUB, { ...hubSearch(LCK_HUB, moved), stage: "0" })).toEqual(moved);
  });

  test("a week is kept by its own number, so a link to Week 4 is still Week 4 once the week turns, and a past week opens this one (spec/12-pages.md:259-261)", () => {
    const week4 = nextHub(LCK_HUB, startHub(LCK_HUB), { type: "week", tab: "Fixtures", step: 1 });
    expect(hubSearch(LCK_HUB, week4)).toMatchObject({ fixtures: 4, results: 3 });
    const groups = LCK_HUB.stages[0]!;
    const turned: LckHubData = { ...LCK_HUB, stages: [{ ...groups, fixtures: groups.fixtures.slice(1) }, ...LCK_HUB.stages.slice(1)] };
    const opened = (fixtures: unknown) => text(<LckHub data={turned} account={SAMPLE_MANAGER.team} state={hubFromSearch(turned, { fixtures })} />);
    expect(opened(4)).toContain("‹Week 4›");
    expect(opened("4")).toContain("‹Week 4›");
    expect(hubFromSearch(turned, { fixtures: 3 }).fixturesWeek).toBe(0);
  });

  test("a value the page doesn't have opens it as it opens", () => {
    expect(hubFromSearch(LCK_HUB, { tab: "Nope", stage: 9, team: "XYZ", fixtures: -1, results: 1.5 })).toEqual(startHub(LCK_HUB));
    expect(hubFromSearch(LCK_HUB, {}, "Standings")).toEqual(startHub(LCK_HUB, "Standings"));
  });

  test("a reload or a pasted link opens the same tab and week: Results, and Fixtures on Week 4 (spec/12-pages.md:259-261; UI-153)", async () => {
    const address = (action: HubAction) =>
      `${PATHS.hub}?${new URLSearchParams(Object.entries(hubSearch(LCK_HUB, nextHub(LCK_HUB, startHub(LCK_HUB), action))).map(([k, v]) => [k, String(v)]))}`;
    expect(await htmlAt(address({ type: "tab", tab: "Results" }))).toMatch(/aria-selected="true"[^>]*>Results</);
    const week4Out = await htmlAt(address({ type: "week", tab: "Fixtures", step: 1 }));
    expect(week4Out).toMatch(/aria-selected="true"[^>]*>Fixtures</);
    expect(week4Out).toMatch(/Previous week">‹<\/button>Week 4</);
  });

  test("/schedule?tab=Teams&team=T1 opens on T1's team, Faker's link there for focus to come back to", async () => {
    const out = await htmlAt(`${PATHS.hub}?tab=Teams&team=T1`);
    expect(out).toMatch(/aria-selected="true"[^>]*>Teams</);
    expect(out).toContain('href="/player/faker"');
  });
});
