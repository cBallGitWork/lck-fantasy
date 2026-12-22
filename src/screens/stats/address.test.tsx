// @vitest-environment node
import { describe, expect, test } from "vitest";
import { PATHS } from "../../paths";
import { htmlAt, plain } from "../../testing/render";
import { SPANS, statsRows } from "./fixtures";
import { nextView, START_VIEW, statsFromSearch, statsSearch } from "./stats";
import { WORDS } from "./words";

const SPAN_VALUES = SPANS.map((s) => s.value);

describe("Stats keeps its view in the address (spec/12-pages.md:234-236)", () => {
  test("Mid, T1, Per game survive a reload (UI-218)", async () => {
    const view = nextView(START_VIEW, { role: "mid", team: "T1", figures: "Per game", sort: "kills", page: 2 });
    const search = statsSearch(view);
    expect(statsFromSearch(search, SPAN_VALUES, statsRows)).toEqual(view);
    const out = await htmlAt(`${PATHS.stats}?${new URLSearchParams(Object.entries(search).map(([k, v]) => [k, String(v)]))}`);
    expect(out).toMatch(/aria-pressed="true"[^>]*>Per game</);
    expect(out).toContain('<option value="T1" selected="">');
    expect(plain(out)).not.toContain("Chovy");
  });

  test("the page as it opens has a bare address", () => {
    expect(statsSearch(START_VIEW)).toEqual({});
  });

  test("a value Stats doesn't have opens that control as the page opens, and a typed find keeps its digits", () => {
    expect(statsFromSearch({ tab: "Nope", role: "adc", team: "XYZ", max: -1, span: "week-99", sort: "nope", page: 0 }, SPAN_VALUES, statsRows)).toEqual(START_VIEW);
    expect(statsFromSearch({ find: 12, max: "9.5", page: "3" }, SPAN_VALUES, statsRows)).toEqual({ ...START_VIEW, search: "12", maxPrice: 9.5, page: 3 });
  });

  test("a ?max= the tab doesn't offer opens on Any, its box and its list alike; one it offers is kept", async () => {
    for (const search of ["max=9.7", "max=99", "tab=Coaches&max=18.5"]) {
      const out = await htmlAt(`${PATHS.stats}?${search}`);
      expect(out, search).toMatch(new RegExp(`${WORDS.maxPrice}</span><select[^>]*><option value="all" selected="">`));
      expect(plain(out), search).toContain(plain(await htmlAt(`${PATHS.stats}?${search.replace(/&?max=.*/, "")}`)).match(/1–\d+ of \d+/)![0]);
    }
    expect(await htmlAt(`${PATHS.stats}?max=9.5`)).toContain('<option value="9.5" selected="">');
  });
});
