// @vitest-environment node
// Highest on a profile opens the top manager's team for the week on show (Craig, 8 Dec 2026).
import type { ReactElement } from "react";
import { expect, test, vi } from "vitest";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { TOP_MANAGER } from "../../fixtures/managers";
import { html } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import { PROFILE, type ProfileData } from "./fixtures";
import { ProfilePage } from "./ProfilePage";
import { Profile, ProfileScreen } from ".";

const address = vi.hoisted(() => ({ week: undefined as number | undefined }));
vi.mock("@tanstack/react-router", async (actual) => ({
  ...(await actual<typeof import("@tanstack/react-router")>()),
  useParams: () => ({ managerId: "minji" }),
  useSearch: () => ({ week: address.week }),
}));

test("Highest ›, in the head, opens the top manager's team on the week the head shows", () => {
  const weeks = PROFILE.weeks.map((week) => (week.week === 1 ? { ...week, average: 61, highest: 112, highestBy: TOP_MANAGER.id } : week));
  const data: ProfileData = { ...PROFILE, weeks };
  expect(html(<Profile data={data} account={SAMPLE_MANAGER.team} weekNo={1} />)).toContain(`href="/manager/${TOP_MANAGER.id}?week=1"`);
});

test("the open page follows its address from one week to another of the same manager", () => {
  const shown: (number | undefined)[] = [];
  const see: Step = (page) => shown.push(given(page, ProfilePage).weekNo);
  // The route's own page, drawn in one component so what it keeps is kept from step to step.
  const draw = () => {
    const { type, props } = ProfileScreen() as ReactElement<object, (props: object) => ReactElement>;
    return Profile(given(type(props), Profile));
  };
  address.week = 1;
  html(<Stepped draw={draw} steps={[see, () => void (address.week = 2), see]} />);
  expect(shown).toEqual([1, 2]);
});
