// @vitest-environment node
import { describe, expect, test } from "vitest";
import { PATHS } from "../../paths";
import { htmlAt } from "../../testing/render";
import { SPANS } from "./fixtures";
import { nextView, START_VIEW, statsFromSearch, statsSearch, type StatsView } from "./stats";

describe("the view in the address (spec/12, The pages; UI-218)", () => {
  const spanValues = SPANS.map((s) => s.value);

  test("Mid, T1, Per game survive a reload: the address holds them and reads them back", () => {
    const view = nextView(START_VIEW, { role: "mid", team: "T1", figures: "Per game" });
    expect(statsSearch(view)).toEqual({ role: "mid", team: "T1", figures: "Per game" });
    expect(statsFromSearch(statsSearch(view), spanValues)).toEqual(view);
  });

  test("a pasted link opens Stats on its view", async () => {
    const out = await htmlAt(`${PATHS.stats}?${new URLSearchParams({ role: "mid", team: "T1" })}`);
    const names = [...out.matchAll(/class="stats__name hover-line hit-target"[^>]*>([^<]+)</g)].map((m) => m[1]);
    // T1's mids: Faker, then Guwon from the academy.
    expect(names).toEqual(["Faker", "Guwon"]);
  });

  test("every part round-trips, numbers read back as the router parses them", () => {
    const view: StatsView = { tab: "Coaches", figures: "Per game", role: "top", team: "GEN", maxPrice: 7.5, span: "week-2", search: "123", sort: "drakes", page: 2 };
    expect(statsFromSearch(statsSearch(view), spanValues)).toEqual(view);
    expect(statsFromSearch({ max: 7.5, page: 2, find: 123, tab: "Coaches", sort: "drakes" }, spanValues)).toMatchObject({ maxPrice: 7.5, page: 2, search: "123", sort: "drakes" });
  });

  test("the page as it opens has a bare address", () => {
    expect(statsSearch(START_VIEW)).toEqual({});
    expect(statsFromSearch({}, spanValues)).toEqual(START_VIEW);
  });

  test("a stale or hand-typed part opens that part's default", () => {
    const typed = { tab: "Nope", figures: "Odd", role: "adc", team: "XYZ", max: "cheap", span: "week-99", sort: "drakes", page: 0 };
    expect(statsFromSearch(typed, spanValues)).toEqual(START_VIEW);
    expect(statsFromSearch({ max: -1, page: 1.5 }, spanValues)).toEqual(START_VIEW);
  });
});
