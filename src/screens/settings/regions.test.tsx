// @vitest-environment node
// spec/12, Settings (Craig, 8 Dec 2026): a manager with a team in more than one region can delete one region's
// team or the whole account. Example: delete the LEC team and keep the LCK one, or delete both and the account (AC-168).
import { describe, expect, test } from "vitest";
import { expectInOrder, noop, text } from "../../testing/render";
import { DeleteSheet } from "./DeleteSheet";
import { BROWSER_ZONE, DELETE_ROWS, OTHER_TEAM_NAME, SAVED } from "./fixtures";
import { SettingsPage } from "./SettingsPage";
import type { Deleting } from "./settings";

const sheet = (deleting: Deleting, otherTeamName?: string) =>
  text(
    <DeleteSheet
      deleting={deleting}
      teamName={SAVED.teamName}
      {...(otherTeamName !== undefined ? { otherTeamName } : {})}
      region="LCK"
      rows={DELETE_ROWS}
      onBack={noop}
      onDelete={noop}
      onDownload={noop}
    />,
  );

const account = (props: { otherTeamName?: string; deleting?: Deleting } = {}) =>
  text(<SettingsPage firstTab="Account" browserZone={BROWSER_ZONE} {...props} />);

describe("a manager with a team in both regions", () => {
  test("Account offers Delete LCK team, then Delete account; a manager in one region sees Delete account alone", () => {
    expectInOrder(account({ otherTeamName: OTHER_TEAM_NAME }), ["Download my data", "Delete LCK team", "Delete account", "Privacy"]);
    expect(account()).not.toContain("Delete LCK team");
  });

  test("deleting this region's team names it alone, keeps the other team, the account and its follows", () => {
    const out = sheet("team", OTHER_TEAM_NAME);
    expectInOrder(out, [
      "Delete LCK team?",
      "Baron Steal FC is deleted at once. You can't undo this. Baron Steal EU and your account stay.",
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

  test("deleting the account names both teams and keeps every line", () => {
    const out = sheet("account", OTHER_TEAM_NAME);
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
    expect(account({ otherTeamName: OTHER_TEAM_NAME, deleting: "team" })).toContain("Delete LCK team?");
    expect(account({ otherTeamName: OTHER_TEAM_NAME, deleting: "account" })).toContain("Baron Steal FC and Baron Steal EU are deleted at once.");
  });
});
