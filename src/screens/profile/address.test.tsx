// @vitest-environment node
// The week on show lives in the profile's address, so a reload, or Back from a player's card, shows it again (spec/12-pages.md:259-261; #1067).
import type { ReactNode } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { html, htmlAt, noop, plain } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import { PROFILE } from "./fixtures";
import { ProfileHead } from "./head";
import { ProfileHistory } from "./ProfileHistory";
import { ProfilePage, type ProfileTab } from "./ProfilePage";

type Move = { search: (now: Record<string, unknown>) => Record<string, unknown>; replace?: boolean; resetScroll?: boolean };
const went = vi.hoisted((): Move[] => []);
vi.mock("@tanstack/react-router", async (actual) => ({
  ...(await actual<typeof import("@tanstack/react-router")>()),
  useNavigate: () => (go: Move) => went.push(go),
}));
beforeEach(() => void (went.length = 0));

/** Takes `step` on the profile open on `tab`, Week 3 on show, and gives back the one move it makes. */
function moveOf(tab: ProfileTab, step: (page: ReactNode) => void): Move {
  const steps: Step[] = [step];
  html(<Stepped draw={() => ProfilePage({ data: PROFILE, account: null, initialTab: tab, weekNo: 3, onFollow: noop })} steps={steps} />);
  expect(went).toHaveLength(1);
  return went[0]!;
}

test.each<[string, ProfileTab, (page: ReactNode) => void]>([
  ["the week's keys step to it", "Points", (page) => given(page, ProfileHead).onWeek(2)],
  ["its row in History is pressed", "History", (page) => given(page, ProfileHistory).onOpenWeek(2)],
])("Week 2 goes in the address in place of the last step when %s, and opens again from it on Points", async (_, tab, step) => {
  const move = moveOf(tab, step);
  expect(move).toMatchObject({ replace: true, resetScroll: false });
  const search = move.search({ tab });
  expect(search).toEqual({ week: 2, tab: "Points" });
  const reloaded = plain(await htmlAt(`/manager/${PROFILE.manager.id}?${new URLSearchParams(Object.entries(search).map(([key, value]) => [key, String(value)]))}`));
  expect(reloaded).toContain("‹Week 2›");
});
