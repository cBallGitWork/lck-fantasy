// @vitest-environment node
// A page's tab lives in its address, so a reload or a pasted link opens the same tab (spec/12-pages.md:259-261).
import { describe, expect, test, vi } from "vitest";
import { PROFILE } from "../screens/profile/fixtures";
import { SERIES_VIEWS } from "../screens/series/fixtures";
import { useStatsView } from "../screens/stats/useStatsView";
import { NO_SIGN_IN } from "./util/signIn";
import { tabFromSearch, useAddressTab } from "./util/addressTab";
import { COMPARE_WITH_SEARCH, compareGo } from "../paths";
import { html, htmlAt } from "../testing/render";

const went = vi.hoisted((): unknown[] => []);
vi.mock("@tanstack/react-router", async (actual) => ({
  ...(await actual<typeof import("@tanstack/react-router")>()),
  useNavigate: () => (go: unknown) => went.push(go),
}));
// Compare's page as a second player is picked on it.
vi.mock("../screens/compare/ServerCompare", () => ({
  ServerCompare: ({ onPick }: { onPick: (second: { id: string }) => void }) => {
    onPick({ id: "chovy" });
    return null;
  },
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

test("Compare's second player, picked, goes in the address in place, and the page stays where it is scrolled to", async () => {
  vi.stubEnv("VITE_CONVEX_URL", "https://flol.example");
  went.length = 0;
  await htmlAt("/compare/faker");
  vi.unstubAllEnvs();
  expect(went).toEqual([expect.objectContaining({ ...compareGo("faker"), search: { [COMPARE_WITH_SEARCH]: "chovy" }, replace: true, resetScroll: false })]);
});
