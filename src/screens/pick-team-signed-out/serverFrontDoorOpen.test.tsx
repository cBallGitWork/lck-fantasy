// @vitest-environment node
// Opening the front door on a deployment, with a squad kept in this browser: between the splits (spec/09,
// The front door), the favourite team kept (spec/09, Signing up) and on log-in (spec/09, Signing in again).
import { afterRender, browser, door, effects, FULL, open, reads, server } from "./serverFrontDoor";
import { beforeEach, describe, expect, test } from "vitest";
import { PATHS } from "../../paths";
import { browserZone, momentIn } from "../../parts";
import { MS_PER_DAY, MS_PER_MINUTE } from "../../../shared/time";
import { expectInOrder, plain } from "../../testing/render";
import { WEEK } from "../../testing/serverWeek";
import { COMPETITION_ID, PLAYERS } from "./fixtures";
import { forgetInviteCode, GUEST_SQUAD_KEY, GUEST_TEAM_KEY, keepGuestSquad, keepGuestTeam, keepInviteCode, keepLeagueCode, readGuestSquad } from "./guestSquad";
import { EMPTY_SQUAD } from "./pick";
import { SHUT_LINE, WORDS } from "./words";

test("a league's link opened with no team names the league once the server has found it, by the address the link carries (spec/08)", () => {
  server.joining = { name: "Office Rift", size: 8 };
  expect(plain(open().markup)).not.toContain("Joining");
  keepLeagueCode(browser, "OFF-9R3D", "k57abc");
  expectInOrder(plain(open().markup), ["Pick your squad", "Joining", "Office Rift", "8 managers"]);
  server.joining = null;
  expect(plain(open().markup)).not.toContain("Joining");
});

// Spec/09: between the splits nobody can pick a team or make an account (approved/between-splits/, The front door).
describe("between the splits", () => {
  const OPENS = Date.UTC(2027, 6, 7, 7, 45);
  const BETWEEN = { simNow: OPENS - 9 * MS_PER_DAY, split: 1, name: "Split 1", gameweek: 11, next: { split: 2, name: "Split 2", opensAt: OPENS, deadline: OPENS + 14 * MS_PER_DAY }, teams: [{ id: "t1", code: "T1" }, { id: "gen", code: "GEN" }] };

  test("it says when picking opens, and offers nothing to pick or save", () => {
    server.between = BETWEEN;
    const { markup } = open();
    expectInOrder(plain(markup), ["Split 1 is over", "Picking opens", momentIn(OPENS, browserZone()), "9d", "Your team", "T1", "GEN", "LCK 2027 Split 2", "First deadline", "Squad", "Bench"]);
    expect(plain(markup)).not.toMatch(/Pick your squad|Auto-fill|Save team|Transfers open/);
    expect(markup.match(/squad-table__row--shut/g)).toHaveLength(9);
  });

  // Craig, 29 Dec 2026 (#1061): in a split's last days the next split's first week is the one open, but its picking isn't.
  test("before the break, in a split's last days, sign-up is shut till the next split's picking opens", () => {
    server.frontDoor = { ...reads(PLAYERS), opensAt: OPENS };
    const out = plain(open().markup);
    expectInOrder(out, ["Sign-up is shut", `Picking opens ${momentIn(OPENS, browserZone())}`]);
    expect(out).not.toMatch(/Auto-fill|Save team|before the next season/);
  });

  // #1224: a three-split season with only split 1 stored, its last deadline passed and that week not final, so no break yet.
  test("with every stored deadline passed and more weeks to come, sign-up is shut till they are out, not till next season", () => {
    server.frontDoor = null;
    server.shut = "weeks";
    const out = plain(open().markup);
    expectInOrder(out, ["Sign-up is shut", SHUT_LINE.weeks]);
    expect(out).not.toMatch(/next season|Auto-fill|Save team/);
    server.shut = "season";
    expectInOrder(plain(open().markup), ["Sign-up is shut", SHUT_LINE.season]);
    server.shut = undefined;
    expect(open().markup).toContain(`aria-label="${WORDS.loading}"`);
  });

  // #1212: the page left open as picking opens, its reads all from before then, turns by its own clock, not on a reload.
  const openAt = (now: number, signedIn: boolean) => {
    server.between = { ...BETWEEN, simNow: now };
    server.frontDoor = { ...reads(PLAYERS), simNow: now, opensAt: OPENS };
    effects.length = 0;
    const opened = open(signedIn);
    afterRender();
    return { out: plain(opened.markup), navigate: opened.navigate };
  };

  test("a newcomer signed in with no team gets the pitch and Save team as picking opens; a minute earlier, still shut", () => {
    server.hasTeam = false;
    expect(openAt(OPENS, true).out).toContain("Save team");
    expect(openAt(OPENS, true).out).not.toContain("Sign-up is shut");
    expect(openAt(OPENS - MS_PER_MINUTE, true).out).not.toContain("Save team");
  });

  test("a manager whose team the split wiped is kept here to pick its new one as transfers open; a minute earlier, sent to Pick Team's break", () => {
    server.hasTeam = true;
    server.week = { ...WEEK, gameweek: 12, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, opensAt: OPENS, opensSplit: true } };
    const opened = openAt(OPENS, true);
    expect(opened.navigate).not.toHaveBeenCalled();
    expectInOrder(opened.out, ["Pick your squad", "Auto-fill"]);
    const before = openAt(OPENS - MS_PER_MINUTE, true);
    expect(before.navigate).toHaveBeenCalledWith({ to: PATHS.pickTeam });
    expect(before.out).not.toContain("Auto-fill");
  });

  test("it works with no dates out, when there is nobody on sale to read", () => {
    server.between = { ...BETWEEN, next: null };
    server.frontDoor = null;
    const out = plain(open().markup);
    expectInOrder(out, ["Split 1 is over", "LCK 2027", "Your team", "T1"]);
    expect(out).not.toMatch(/Picking opens|First deadline/);
  });

  test("the team chosen is kept in the browser for sign-up, and marked when the page opens again", () => {
    server.between = BETWEEN;
    keepGuestTeam(browser, "gen");
    expect(open().markup).toMatch(/aria-pressed="true"[^>]*>(?:(?!<button).)*GEN/);
  });
});

describe("the favourite team kept in this browser (spec/09, Signing up)", () => {
  const TEAMS = [{ id: "teams:1", code: "T1" }, { id: "teams:2", code: "GEN" }];

  test("picked at the front door, it is kept, and still chosen when a sign-in comes back", () => {
    server.frontDoor = { ...reads(PLAYERS), teams: TEAMS };
    keepGuestSquad(browser, COMPETITION_ID, EMPTY_SQUAD);
    expect(open().markup).not.toContain("pick-team-signed-out__team--on");
    door.props!.onFavourite!("teams:2");
    expect(browser.getItem(GUEST_TEAM_KEY)).toBe("teams:2");
    expect(open().markup).toMatch(/pick-team-signed-out__team--on" aria-pressed="true">.*?GEN</);
  });

  test("an account that has a team drops it with the guest squad", () => {
    browser.setItem(GUEST_TEAM_KEY, "teams:2");
    server.hasTeam = true;
    open(true);
    afterRender();
    expect(browser.getItem(GUEST_TEAM_KEY)).toBeNull();
  });
});

describe("logging in with a guest squad kept (spec/09, Signing in again)", () => {
  test("AC-053: an account that has a team goes to Pick Team; the guest squad is dropped", () => {
    server.hasTeam = true;
    const { navigate } = open(true);
    afterRender();
    expect(browser.getItem(GUEST_SQUAD_KEY)).toBeNull();
    expect(navigate).toHaveBeenCalledWith(expect.objectContaining({ to: PATHS.pickTeam }));
  });

  test("AC-054: an account with no team stays, keeping the guest squad to save on sign-up", () => {
    server.hasTeam = false;
    const { markup, navigate } = open(true);
    afterRender();
    expect(plain(markup)).toContain("Picked 9 / 9");
    expect(readGuestSquad(browser, COMPETITION_ID)).toEqual({ kept: "squad", squad: FULL });
    expect(navigate).not.toHaveBeenCalled();
  });
});

// Spec/09, Picking as a guest (Craig, 30 Dec 2026): by invite only, nobody builds a squad only to be turned away.
describe("while sign-up is by invite only", () => {
  beforeEach(() => {
    server.frontDoor = { ...reads(PLAYERS), inviteOnly: true };
    server.hasTeam = false;
  });

  test("signed in with no invite, the page says Opens in spring, with nobody to pick", () => {
    const out = plain(open(true).markup);
    expectInOrder(out, ["Pick your squad", "Sign-up is shut", "Opens in spring"]);
    expect(out).not.toContain("Auto-fill");
  });

  test("signed out with no invite, there is nobody to pick either", () => {
    expect(plain(open().markup)).not.toContain("Auto-fill");
  });

  test("an invite kept in this browser opens it, and so does a team in the other region", () => {
    keepInviteCode(browser, "FLOL-1234");
    expect(plain(open(true).markup)).toContain("Auto-fill");
    forgetInviteCode(browser);
    server.plays = true;
    expect(plain(open(true).markup)).toContain("Auto-fill");
  });
});
