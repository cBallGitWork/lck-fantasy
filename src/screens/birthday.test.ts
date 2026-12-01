// @vitest-environment node
// The birthday week across the screens: a cake by his name everywhere that week, a banner on his card,
// looks only (spec/13-korean-touches.md:53-54; UI-348).
import { createElement } from "react";
import { describe, expect, test } from "vitest";
import { html, htmlAt } from "../testing/render";
import { birthdayIn, NEXT_WEEK, NOW_WEEK } from "../fixtures/weeks";
import { MANAGER } from "../fixtures/week3";
import { CAKE } from "../rift";
import { PATHS, pathTo, seriesGo } from "../paths";
import { Who } from "./home/who";
import { CARD_FROM_PICK_TEAM } from "./player-card/fixtures";
import { PlayerCard } from "./player-card/PlayerCard";
import { WORDS as CARD } from "./player-card/words";
import { SEASON_PLAYERS, SPANS } from "./stats/fixtures";
import { START_VIEW } from "./stats/stats";
import { StatsPage } from "./stats/StatsPage";

const NAME = "Delight";
/** His name, then the cake before his cell, tile or heading ends. */
const CAKE_BY = new RegExp(`>${NAME}(?:(?!</td>|</div>|</h1>).)*? ${CAKE}`);
const card = (name: string) => html(createElement(PlayerCard, { card: { ...CARD_FROM_PICK_TEAM, name }, compare: { to: PATHS.stats }, initialTab: "History" }));

describe("Delight's birthday falls in Week 3, the preview's week", () => {
  test("the data says Week 3, not Week 4", () => {
    expect([birthdayIn(NAME, NOW_WEEK), birthdayIn(NAME, NEXT_WEEK), birthdayIn("Faker", NOW_WEEK)]).toEqual([true, false, false]);
  });

  test.each([
    ["Points", PATHS.points],
    ["the Series page", pathTo(seriesGo("w3-sat-1"))],
  ])("a cake by his name on %s", async (_, path) => {
    expect(await htmlAt(path)).toMatch(CAKE_BY);
  });

  test("a cake by his name on Stats, Home's rows and his card, with the banner on the card", () => {
    const stats = html(createElement(StatsPage, { account: MANAGER.team, view: { ...START_VIEW, role: "sup" }, rows: SEASON_PLAYERS, spans: SPANS, onChange: () => {} }));
    expect(stats).toMatch(CAKE_BY);
    expect(html(createElement(Who, { who: { name: NAME, team: "HLE" } }))).toMatch(CAKE_BY);
    expect(card(NAME)).toMatch(CAKE_BY);
    expect(card(NAME)).toContain(CARD.birthday);
    expect(card("Faker")).not.toContain(CAKE);
  });

  test("Week 2's Points and Week 4's Pick Team and Transfers show him with no cake", async () => {
    for (const path of [pathTo({ to: PATHS.pointsWeek, params: { week: "2" } }), PATHS.pickTeam, PATHS.transfers]) {
      const out = await htmlAt(path);
      expect(out, path).toContain(NAME);
      expect(out, path).not.toContain(CAKE);
    }
  });
});
