// @vitest-environment node
// The hub follows its address while it is open: Back, Forward or the top bar's own link (spec/12-pages.md, The pages: "a reload, Back or a pasted link opens the same view").
import { expect, test, vi } from "vitest";
import { html } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import { LckHubScreen } from ".";
import { LckHubPage } from "./LckHubPage";

const address = vi.hoisted((): { search: Record<string, unknown> } => ({ search: {} }));

vi.mock("@tanstack/react-router", async (actual) => ({
  ...(await actual<typeof import("@tanstack/react-router")>()),
  useSearch: () => address.search,
}));

const goTo = (search: Record<string, unknown>): Step => () => void (address.search = search);

/** The tab and the team chosen once the open page's address has changed as `steps` say. */
function shown(first: Record<string, unknown>, ...steps: Step[]) {
  address.search = first;
  const out = html(<Stepped draw={() => LckHubPage(given(LckHubScreen(), LckHubPage))} steps={steps} />);
  return { tab: /aria-selected="true"[^>]*>([^<]+)</.exec(out)?.[1], team: /aria-pressed="true"[^>]*>(?:<[^>]+>)*([A-Z0-9]+)</.exec(out)?.[1] };
}

test("the top bar's Schedule on an open tab goes to the page as it opens, and Back comes back to the tab", () => {
  const teams = { tab: "Teams", team: "GEN" };
  expect(shown(teams).tab).toBe("Teams");
  expect(shown(teams, goTo({})).tab).toBe("Fixtures");
  expect(shown(teams, goTo({}), goTo(teams))).toEqual({ tab: "Teams", team: "GEN" });
});
