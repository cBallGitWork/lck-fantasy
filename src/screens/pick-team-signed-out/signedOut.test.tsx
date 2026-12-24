// @vitest-environment node
// spec/12, Home (Craig, 9 Dec 2026): any signed-out action, such as Follow or opening Points or Leagues, opens one
// small window with Log in and Pick a team; after Log in they land where they clicked. Live and Perfect game too
// (Craig, 23 Dec 2026). A league's own table opened by its address still shows.
import { describe, expect, test } from "vitest";
import { SignedOutPage } from "../../app/router";
import { MEMBERS_ONLY, membersOnly, PATHS, pathTo, seriesGo } from "../../paths";
import { NO_SIGN_IN } from "../../parts";
import { htmlAt, noop, plain, text } from "../../testing/render";
import { ProfilePage } from "../profile/ProfilePage";
import { PROFILE } from "../profile/fixtures";
import { SignedOutWindow } from "./SignedOutWindow";
import { WORDS } from "./words";

/** The app at a path as a known signed-out visitor sees it. */
async function signedOutAt(path: string) {
  // The browser fetches the window's script as it shows; here it is fetched first, as a static render can't wait.
  await SignedOutPage.preload?.();
  return htmlAt(path, { ...NO_SIGN_IN, signedOut: true });
}

test("the window offers Log in, then Pick a team", () => {
  const out = text(<SignedOutWindow onClose={noop} />);
  expect(out).toContain(WORDS.signedOutTitle);
  expect(out.indexOf(WORDS.logIn)).toBeLessThan(out.indexOf(WORDS.pickATeam));
});

describe("a manager's own page opened signed out shows the window, at its own address", () => {
  const bare = MEMBERS_ONLY.map((key) => PATHS[key]).filter((path) => !path.includes("$"));
  test("Live and Perfect game are among them", () => expect(bare).toEqual(expect.arrayContaining([PATHS.live, PATHS.perfectGame])));
  test.each([...bare, "/points/2", "/perfect-game/2"])("%s", async (path) => {
    const out = await signedOutAt(path);
    expect(out).toContain('data-screen="signed-out"');
    expect(plain(out)).toContain(WORDS.pickATeam);
  });
});

test("a league's table by its address, a join link and the open pages still show signed out", async () => {
  const league = pathTo({ to: PATHS.league, params: { leagueId: "pub-league" } });
  const join = pathTo({ to: PATHS.leagueJoin, params: { code: "GANK-4TQ1" } });
  for (const path of [league, join, PATHS.stats, PATHS.hub, PATHS.priceChanges, pathTo(seriesGo("w3-sat-2"))]) {
    expect(await signedOutAt(path), path).not.toContain('data-screen="signed-out"');
  }
  expect(membersOnly(PATHS.league)).toBe(false);
  expect(membersOnly(PATHS.leagueJoin)).toBe(false);
});

test("with the sign-in still loading, or no Convex, a manager's page shows as before", async () => {
  expect(await htmlAt(PATHS.points)).toContain('data-screen="points"');
});

test("a profile seen signed out shows Follow, the window shut until Follow is pressed", () => {
  const out = text(<ProfilePage data={{ ...PROFILE, manager: { ...PROFILE.manager, follow: "follow" } }} account={null} signedOut />);
  expect(out).toContain("Follow");
  expect(out).not.toContain(WORDS.signedOutTitle);
});
