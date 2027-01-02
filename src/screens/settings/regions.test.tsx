// @vitest-environment node
// spec/12, Settings (Craig, 8 Dec 2026): a manager with a team in more than one region can delete one region's
// team or the whole account. Example: delete the LEC team and keep the LCK one, or delete both and the account (AC-168).
import { describe, expect, test } from "vitest";
import { expectInOrder, noop, text } from "../../testing/render";
import { DeleteSheet } from "./DeleteSheet";
import { BROWSER_ZONE, DELETE_ROWS, OTHER_TEAM, SAVED } from "./fixtures";
import { Settings } from "./index";
import type { Deleting } from "./settings";

const sheet = (deleting: Deleting, otherTeam?: string, team: string = SAVED.teamName) =>
  text(
    <DeleteSheet
      deleting={deleting}
      team={team}
      {...(otherTeam !== undefined ? { otherTeam } : {})}
      region="LCK"
      otherRegion="LEC"
      rows={DELETE_ROWS}
      onBack={noop}
      onDelete={noop}
      onDownload={noop}
    />,
  );

const account = (props: { otherTeam?: string; deleting?: Deleting } = {}) =>
  text(<Settings browserZone={BROWSER_ZONE} {...props} />);

describe("a manager with a team in both regions", () => {
  test("the page offers Delete LCK team, then Delete account; a manager in one region sees Delete account alone", () => {
    expectInOrder(account({ otherTeam: OTHER_TEAM }), ["Download my data", "Delete LCK team", "Delete account", "Privacy"]);
    expect(account()).not.toContain("Delete LCK team");
  });

  test("deleting this region's team names it alone, keeps the other team, the account and its follows", () => {
    const out = sheet("team", OTHER_TEAM);
    expectInOrder(out, [
      "Delete LCK team?",
      "Baron Steal FC (LCK) is deleted at once. You can't undo this. Baron Steal EU (LEC) and your account stay.",
      "Team and squad",
      "Points and history",
      "Ranks in 5 leagues",
      "Pub LeagueHaru's Tower Divers becomes admin",
      "Back",
      "Delete LCK team",
    ]);
    expect(out).not.toContain("Following and followers");
    expect(out).not.toContain("Delete account");
  });

  test("two teams of one name are told apart by their region (fireteam, F46)", () => {
    expect(sheet("team", "Rift Rats", "Rift Rats")).toContain("Rift Rats (LCK) is deleted at once. You can't undo this. Rift Rats (LEC) and your account stay.");
  });

  test("deleting the account names both teams and keeps every line", () => {
    const out = sheet("account", OTHER_TEAM);
    expectInOrder(out, [
      "Delete account?",
      "Baron Steal FC and Baron Steal EU are deleted at once. You can't undo this.",
      "Following and followers",
      "Delete account",
    ]);
    expect(out).not.toContain("stay");
  });

  test("with no team in another region, a team delete is the account's", () => {
    expect(sheet("team")).toBe(sheet("account"));
  });

  test("Settings opens either sheet", () => {
    expect(account({ otherTeam: OTHER_TEAM, deleting: "team" })).toContain("Delete LCK team?");
    expect(account({ otherTeam: OTHER_TEAM, deleting: "account" })).toContain("Baron Steal FC and Baron Steal EU are deleted at once.");
  });
});
