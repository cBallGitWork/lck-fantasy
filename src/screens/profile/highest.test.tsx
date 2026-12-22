// @vitest-environment node
// Highest on a profile opens the top manager's team for the week on show (Craig, 8 Dec 2026).
import { expect, test, vi } from "vitest";
import { TOP_MANAGER } from "../../fixtures/managers";
import { html } from "../../testing/render";
import { PROFILE } from "./fixtures";
import { ProfileScreen } from ".";
import { ProfilePoints } from "./ProfilePoints";

const address = vi.hoisted(() => ({ week: undefined as number | undefined }));
vi.mock("@tanstack/react-router", async (actual) => ({
  ...(await actual<typeof import("@tanstack/react-router")>()),
  useParams: () => ({ managerId: "minji" }),
  useSearch: () => ({ week: address.week }),
}));

test("Highest › names the week it is the highest of", () => {
  const week = { ...PROFILE.weeks[0]!, average: 61, highest: 112, highestBy: TOP_MANAGER.id };
  expect(html(<ProfilePoints week={week} hasPrev={false} hasNext />)).toContain(`href="/manager/${TOP_MANAGER.id}?week=%221%22"`);
});

test("from one week's profile to another week's of the same manager, the page opens afresh on that week", () => {
  const keys: (string | null)[] = [];
  function Keyed() {
    keys.push(ProfileScreen().key);
    return null;
  }
  for (const week of [1, 2]) {
    address.week = week;
    html(<Keyed />);
  }
  expect(keys[0]).not.toBe(keys[1]);
});
