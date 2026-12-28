// @vitest-environment node
// A page's tab lives in its address, so a reload or a pasted link opens the same tab (spec/12-pages.md:259-261).
import { describe, expect, test, vi } from "vitest";
import { PROFILE } from "../screens/profile/fixtures";
import { SERIES_VIEWS } from "../screens/series/fixtures";
import { useStatsView } from "../screens/stats/useStatsView";
import { NO_SIGN_IN } from "./util/signIn";
import { tabFromSearch, useAddressTab } from "./util/addressTab";
import { html, htmlAt } from "../testing/render";

const went = vi.hoisted((): unknown[] => []);
vi.mock("@tanstack/react-router", async (actual) => ({
  ...(await actual<typeof import("@tanstack/react-router")>()),
  useNavigate: () => (go: unknown) => went.push(go),
}));

/** GEN v HLE, over, the series a link opens with both tabs. */
const finalId = SERIES_VIEWS.final21.series.id;

/** The chosen tab's name on the page at `path`: a tab, or Leagues' toggle. */
const chosenAt = async (path: string) => /aria-(?:selected|pressed)="true"[^>]*>(?:<[^>]+>)*([^<]+)</.exec(await htmlAt(path, { ...NO_SIGN_IN, signedIn: true }))?.[1];

describe("reloaded on its second tab, each page opens on it, not its first", () => {
  test.each([
    ["Series", `/series/${finalId}?tab=Events`, "Events"],
    ["a profile", `/manager/${PROFILE.manager.id}?tab=History`, "History"],
    ["Leagues", "/leagues?tab=Split%201", "Split 1"],
    ["Settings", "/settings?tab=Emails", "Emails"],
    ["the player card", "/player/faker?tab=Champions", "Champions"],
    ["the coach card", "/coach/kkoma?tab=Roster", "Roster"],
  ])("%s", async (_, path, tab) => {
    expect(await chosenAt(path)).toBe(tab);
  });

  test("with no tab, or one the page doesn't have, it opens as it opens", async () => {
    expect(await chosenAt(`/series/${finalId}?tab=Nope`)).toBe("Player stats");
    expect(await chosenAt(`/manager/${PROFILE.manager.id}`)).toBe("Points");
  });
});

test("a tab is read only where it is one of the page's", () => {
  const tabs = ["Points", "History"] as const;
  expect(tabFromSearch({ tab: "History" }, tabs, "Points")).toBe("History");
  expect(tabFromSearch({ tab: "history" }, tabs, "Points")).toBe("Points");
  expect(tabFromSearch({ tab: 3 }, tabs, "Points")).toBe("Points");
  expect(tabFromSearch({}, tabs, "Points")).toBe("Points");
});

test("a tab chosen takes the last one's place in the history, and the page stays where it is scrolled to (#1096)", () => {
  function Choosing() {
    useAddressTab(["Season", "Split 1"], "Season")[1]("Split 1");
    return null;
  }
  html(<Choosing />);
  expect(went).toEqual([expect.objectContaining({ to: ".", replace: true, resetScroll: false })]);
});

test("a filter on Stats leaves the page where it is scrolled to; the next page of the list opens at its top", () => {
  function Changing({ change }: { change: Parameters<ReturnType<typeof useStatsView>["onChange"]>[0] }) {
    useStatsView([], () => []).onChange(change);
    return null;
  }
  went.length = 0;
  html(<Changing change={{ role: "mid" }} />);
  html(<Changing change={{ page: 2 }} />);
  expect(went).toEqual([expect.objectContaining({ replace: true, resetScroll: false }), expect.objectContaining({ replace: true, resetScroll: true })]);
});
