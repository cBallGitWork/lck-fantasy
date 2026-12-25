// @vitest-environment node
// Highest on a profile opens the top manager's team for the week on show (Craig, 8 Dec 2026).
import { expect, test, vi } from "vitest";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { TOP_MANAGER } from "../../fixtures/managers";
import { html } from "../../testing/render";
import { PROFILE, type ProfileData } from "./fixtures";
import { ProfileScreen } from ".";
import { ProfilePage } from "./ProfilePage";

const address = vi.hoisted(() => ({ week: undefined as number | undefined }));
vi.mock("@tanstack/react-router", async (actual) => ({
  ...(await actual<typeof import("@tanstack/react-router")>()),
  useParams: () => ({ managerId: "minji" }),
  useSearch: () => ({ week: address.week }),
}));

test("Highest ›, in the head, opens the top manager's team on the week the head shows", () => {
  const weeks = PROFILE.weeks.map((week) => (week.week === 1 ? { ...week, average: 61, highest: 112, highestBy: TOP_MANAGER.id } : week));
  const data: ProfileData = { ...PROFILE, weeks };
  expect(html(<ProfilePage data={data} account={SAMPLE_MANAGER.teamName} initialWeek={1} />)).toContain(`href="/manager/${TOP_MANAGER.id}?week=1"`);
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
