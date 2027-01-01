// @vitest-environment node
// Help's points tables are the season's own values, so tuning one in its data changes Help too (spec/12, Help, Scoring).
import { expect, test, vi } from "vitest";
import { html, plain } from "../../testing/render";
import { coachRows, playerRows } from "./facts";
import { HelpPage } from "./HelpPage";
import { HELP_DATA } from "./index";

vi.mock("../../../shared/region", async (actual) => {
  const region = await actual<typeof import("../../../shared/region")>();
  const season = structuredClone(region.SEASON_DATA);
  season.settings.scoring.player.soloKill.points = 41;
  season.settings.scoring.coach.firstTower.points = 42;
  season.settings.scoring.series.coachSeriesWin = 43;
  return { ...region, SEASON_DATA: season };
});

test("a value tuned in the season's data is the one Help shows", () => {
  expect(playerRows(HELP_DATA.player)).toContainEqual({ line: "soloKill", points: 41 });
  expect(coachRows(HELP_DATA.coach, HELP_DATA.series).game).toContainEqual(expect.objectContaining({ line: "firstTower", points: 42 }));
  const scoring = plain(html(<HelpPage hash="scoring" data={{ ...HELP_DATA, zone: "UTC", now: 0 }} />));
  for (const points of ["+41", "+42", "+43"]) expect(scoring).toContain(points);
});
