// @vitest-environment node
// Save team on the front door on a deployment: a new split's team (spec/03), back from the sign-in
// (spec/09, Signing up), a second region's (spec/16) and a closed test's invite (spec/10, The road to launch).
import { afterRender, ANEW, browser, door, effects, FULL, open, reads, SAVE_OFF, saveSignUp, server } from "./serverFrontDoor";
import { ConvexError } from "convex/values";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { PATHS } from "../../paths";
import { REGION, REGION_SEASON } from "../../../shared/region";
import { expectInOrder, htmlAt, noop, plain, routerAt } from "../../testing/render";
import { denyStorage, keptStorage } from "../../testing/storage";
import { COMPETITION_ID, PLAYERS, RULES } from "./fixtures";
import { GUEST_SQUAD_KEY, INVITE_KEY, isSigningUp, readGuestSquad } from "./guestSquad";
import { overAtToday, SAVE_REFUSED, WORDS } from "./words";

// Spec/03 (Craig, 24 and 25 Dec 2026): a new split wipes every team, and its manager picks the next one here, as at sign-up.
describe("a new split's team", () => {
  beforeEach(() => {
    server.hasTeam = true;
    server.week = ANEW;
  });

  test("a manager with none is kept here, under his own team name, and not asked to sign up or in again", () => {
    const { markup, navigate } = open(true);
    afterRender();
    expect(navigate).not.toHaveBeenCalled();
    const out = plain(markup);
    expectInOrder(out, ["Sam's Nine", "Pick your squad", "Picked", "Auto-fill"]);
    expect(out).not.toMatch(/Your team|Log in/);
  });

  test("Save team sends his nine for that week, and forgets the kept squad", async () => {
    open(true);
    expect(await door.props!.newTeam!.onSave(FULL)).toEqual({ saved: true });
    expect(server.saveSplit).toHaveBeenCalledWith(expect.objectContaining({ gameweek: 12, squad: FULL }));
    expect(server.save).not.toHaveBeenCalled();
    expect(browser.getItem(GUEST_SQUAD_KEY)).toBeNull();
  });

  test("a refusal says why, and the squad stays kept", async () => {
    server.saveSplit.mockRejectedValue(new ConvexError({ rule: "overBudget", bank: -300_000 }));
    open(true);
    expect(await door.props!.newTeam!.onSave(FULL)).toEqual({ refused: overAtToday("₩0.3m") });
    expect(browser.getItem(GUEST_SQUAD_KEY)).not.toBeNull();
  });

  test("still his to pick in the hour after a missed deadline, but not while the break's transfers are shut", () => {
    const opensAt = Date.UTC(2027, 6, 7);
    server.week = { ...ANEW, transfers: { ...ANEW.transfers, opensAt, opensSplit: false } };
    expect(plain(open(true).markup)).toContain("Auto-fill");
    server.week = { ...ANEW, transfers: { ...ANEW.transfers, opensAt } };
    effects.length = 0;
    const { navigate } = open(true);
    afterRender();
    expect(navigate).toHaveBeenCalledWith({ to: PATHS.pickTeam });
  });

  test("the budget is the front door's, its stage's raise already in it, never added twice; none with the budget off", () => {
    server.week = { ...ANEW, rules: { ...ANEW.rules, raise: 2_000_000 } };
    open(true);
    expect(door.props!.rules.budget).toBe(RULES.budget);
    server.week = { ...ANEW, rules: { ...ANEW.rules, raise: null } };
    open(true);
    expect(door.props!.rules.budget).toBeNull();
  });
});

// Craig, 28 Dec 2026: back from Google he had to press Save team again to name his team (spec/09, Signing up).
describe("AC-915: back from the sign-in Save team asked for", () => {
  const back = (signedIn = true) => open(signedIn, undefined, true);
  const STEP_TWO = [WORDS.yourTeam, "2 of 2", WORDS.teamName];
  let tab: Storage;
  beforeEach(() => {
    tab = keptStorage() as Storage;
    vi.stubGlobal("sessionStorage", tab);
    server.hasTeam = false;
    open();
    door.props!.onSigningUp!(true);
  });

  test("the page opens on naming the team, with the nine still picked", () => {
    const out = plain(back().markup);
    expect(out).toContain("Picked 9 / 9");
    expectInOrder(out, STEP_TWO);
  });

  test("closed, it stays closed when the page is opened again", () => {
    back();
    door.props!.onSigningUp!(false);
    expect(isSigningUp(tab)).toBe(false);
    expect(plain(back().markup)).not.toContain("2 of 2");
  });

  test("after Log in it doesn't open, nor back without signing in, nor on a later visit", () => {
    expect(plain(back(false).markup)).not.toContain("2 of 2");
    expect(plain(open(true).markup)).not.toContain("2 of 2");
    door.props!.onSigningUp!(false);
    expect(plain(back().markup)).not.toContain("2 of 2");
  });

  test("not until the account is known to have no team, and never for one that has", () => {
    server.hasTeam = undefined;
    expect(plain(back().markup)).not.toContain("2 of 2");
    server.hasTeam = true;
    expect(plain(back().markup)).not.toContain("2 of 2");
  });

  test("once the team is saved it is forgotten, and a refused save keeps it", async () => {
    back();
    server.save.mockRejectedValueOnce(new ConvexError({ rule: "seasonOver" }));
    expect(await saveSignUp()).toHaveProperty("refused");
    expect(isSigningUp(tab)).toBe(true);
    expect(await saveSignUp()).toEqual({ saved: true });
    expect(isSigningUp(tab)).toBe(false);
  });

  test("a squad that no longer fits says why instead", () => {
    server.frontDoor = reads(PLAYERS.map((p) => ({ ...p, priceWon: p.priceWon * 2 })));
    const { markup } = back();
    expect(plain(markup)).not.toContain("2 of 2");
    expect(markup).toMatch(SAVE_OFF);
  });
});

// Spec/16, One account, two regions: a manager with a team in the other region starts this one on the short sheet.
describe("a manager with a team in the other region", () => {
  const team = { squad: FULL, teamName: "Baron Steal EU", favouriteTeam: "g2" };
  beforeEach(() => {
    server.hasTeam = false;
    server.plays = true;
  });

  test("Save team offers the short sheet for this region; a new sign-up, or a visitor, gets none", () => {
    open(true);
    expect(door.props!.secondTeam?.region).toBe(REGION.name);
    server.plays = false;
    open(true);
    expect(door.props!.secondTeam).toBeUndefined();
    open(false);
    expect(door.props!.secondTeam).toBeUndefined();
  });

  test("the page waits to know which sheet Save team opens", () => {
    server.plays = undefined;
    expect(open(true).markup).toContain(`aria-label="${WORDS.loading}"`);
  });

  test("its Save team sends this region's season, the squad and the two answers, then forgets the kept squad", async () => {
    open(true);
    expect(await door.props!.secondTeam!.onSave(team)).toEqual({ saved: true });
    expect(server.saveSecond).toHaveBeenCalledWith({ ...REGION_SEASON, ...team });
    expect(server.save).not.toHaveBeenCalled();
    expect(browser.getItem(GUEST_SQUAD_KEY)).toBeNull();
  });

  test("a refusal says why, and the squad stays kept", async () => {
    server.saveSecond.mockRejectedValueOnce(new ConvexError({ rule: "hasTeam" }));
    open(true);
    expect(await door.props!.secondTeam!.onSave(team)).toEqual({ refused: SAVE_REFUSED.hasTeam });
    expect(readGuestSquad(browser, COMPETITION_ID)).toEqual({ kept: "squad", squad: FULL });
  });
});

describe("a closed test's invite link (spec/10, The road to launch, step 2; #759)", () => {
  const CODE = "AAAA-4TQ1";

  /** The page an invite's link opens. */
  const openLink = async () => {
    const router = routerAt(`/invite/${CODE}`);
    await router.load();
    return open(true, router);
  };

  test("it opens the front door, its code kept for a visitor who looks round or comes back another day", async () => {
    expect(await htmlAt(`/invite/${CODE}`)).toContain('data-screen="pick-team-signed-out"');
    effects.length = 0;
    await openLink();
    afterRender();
    expect(browser.getItem(INVITE_KEY)).toBe(CODE);
  });

  test("Save team on the link's own page sends its code, over an older link's and where the browser keeps nothing", async () => {
    browser.setItem(INVITE_KEY, "AAAA-OLD2");
    await openLink();
    await saveSignUp();
    expect(server.save).toHaveBeenLastCalledWith(expect.objectContaining({ invite: CODE }));
    server.save.mockClear();
    denyStorage();
    vi.spyOn(console, "error").mockImplementation(noop);
    await openLink();
    await saveSignUp();
    expect(server.save).toHaveBeenLastCalledWith(expect.objectContaining({ invite: CODE }));
  });

  test("Save team sends the code, then forgets it with the squad", async () => {
    browser.setItem(INVITE_KEY, CODE);
    open(true);
    expect(await saveSignUp()).toEqual({ saved: true });
    expect(server.save).toHaveBeenCalledWith(expect.objectContaining({ invite: CODE, teamName: "Baron Steal FC" }));
    expect(browser.getItem(INVITE_KEY)).toBeNull();
  });

  test("a refused Save keeps the code for the next try", async () => {
    browser.setItem(INVITE_KEY, CODE);
    server.save.mockRejectedValue(new ConvexError({ rule: "seasonOver" }));
    open(true);
    expect(await saveSignUp()).toHaveProperty("refused");
    expect(browser.getItem(INVITE_KEY)).toBe(CODE);
  });

  test("with no link opened, Save team sends no invite", async () => {
    open(true);
    await saveSignUp();
    expect(server.save.mock.calls[0]![0]).not.toHaveProperty("invite");
  });

  test("an account that already has a team drops the code", () => {
    browser.setItem(INVITE_KEY, CODE);
    server.hasTeam = true;
    open(true);
    afterRender();
    expect(browser.getItem(INVITE_KEY)).toBeNull();
  });
});
