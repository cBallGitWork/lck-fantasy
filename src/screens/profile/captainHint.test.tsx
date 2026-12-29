// @vitest-environment node
// The C on another manager's Captain (#1056): the same hover as Points' (spec/12-pages.md:529).
import { expect, test } from "vitest";
import { CAPTAIN_MULTIPLIER, DOUBLE_CAPTAIN_MULTIPLIER, SAMPLE_MANAGER } from "../../fixtures/week3";
import { captainHint } from "../../parts";
import { hovers, html } from "../../testing/render";
import { PROFILE, type PointsWeek, type ProfileData } from "./fixtures";
import { Profile } from ".";

const withWeek3 = (change: (week: PointsWeek) => PointsWeek): ProfileData => ({ ...PROFILE, weeks: PROFILE.weeks.map((week) => (week.week === 3 ? change(week) : week)) });
/** The Cs' hovers alone: the head's tier has one too. */
const hoverOf = (data: ProfileData = PROFILE) => hovers(html(<Profile data={data} account={SAMPLE_MANAGER.team} initialTab="Points" />)).filter(([word]) => word === "C");
const both = (by: number) => [["C", captainHint(by)], ["C", captainHint(by)]];

test("the C on a Captain's tile hovers what he scores times this week: ×2 under Double Captain, else ×1.5", () => {
  expect(hoverOf()).toEqual(both(DOUBLE_CAPTAIN_MULTIPLIER));
  expect(hoverOf(withWeek3((week) => ({ ...week, buff: undefined })))).toEqual(both(CAPTAIN_MULTIPLIER));
});

test("the week's own multiplier, where it is known, is the one the C hovers", () => {
  const known = withWeek3((week) => ({ ...week, team: week.team?.map((pick) => (pick.mark ? { ...pick, by: CAPTAIN_MULTIPLIER } : pick)) }));
  expect(hoverOf(known)).toEqual(both(CAPTAIN_MULTIPLIER));
});
