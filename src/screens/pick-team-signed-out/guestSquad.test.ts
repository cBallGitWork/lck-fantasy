import { describe, expect, test, vi } from "vitest";
import { chovy, validSquad, zeus } from "../../../convex/squads/squads.fixture";
import { REGION } from "../../../shared/region";
import { leagueJoinGo, PATHS } from "../../paths";
import { denyStorage } from "../../testing/storage";
import { forgetGuestSquad, forgetGuestTeam, forgetInviteCode, forgetLeagueCode, GUEST_SQUAD_KEY, keepGuestSquad, keepGuestTeam, keepInviteCode, keepLeagueCode, keysOf, onwardGo, readGuestSquad, readGuestTeam, readInviteCode, readLinkedLeague, readSignUpAnswers, keepSignUpAnswers, withStorage } from "./guestSquad";

const THIS_COMPETITION = "lck-2027-split-1";
const OTHER_COMPETITION = "lck-2027-split-2";

/** The browser's storage, in memory: what is left after the tab closes and comes back. */
function browserStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() { return items.size; },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => { items.delete(key); },
    setItem: (key, value) => { items.set(key, value); },
  };
}

describe("a guest's squad kept in the browser (spec/09, Picking as a guest)", () => {
  test("close the tab, come back tomorrow, and the squad is still there", () => {
    const storage = browserStorage();
    keepGuestSquad(storage, THIS_COMPETITION, validSquad());
    expect(readGuestSquad(storage, THIS_COMPETITION)).toEqual({ kept: "squad", squad: validSquad() });
  });

  test("a squad picked part-way is kept as it is", () => {
    const storage = browserStorage();
    const partial = { starters: [{ slot: "top" as const, pick: zeus }], bench: [chovy] };
    keepGuestSquad(storage, THIS_COMPETITION, partial);
    expect(readGuestSquad(storage, THIS_COMPETITION)).toEqual({ kept: "squad", squad: partial });
  });

  test("a first visit has nothing kept", () => {
    expect(readGuestSquad(browserStorage(), THIS_COMPETITION)).toEqual({ kept: "none" });
  });

  test("a squad kept for another competition isn't used in this one", () => {
    const storage = browserStorage();
    keepGuestSquad(storage, THIS_COMPETITION, validSquad());
    expect(readGuestSquad(storage, OTHER_COMPETITION)).toEqual({ kept: "none" });
  });

  test("once forgotten, as after sign-up makes it an entry, nothing is kept", () => {
    const storage = browserStorage();
    keepGuestSquad(storage, THIS_COMPETITION, validSquad());
    forgetGuestSquad(storage);
    expect(readGuestSquad(storage, THIS_COMPETITION)).toEqual({ kept: "none" });
  });

  test("something kept that isn't a squad is reported, not read as one", () => {
    const storage = browserStorage();
    storage.setItem(GUEST_SQUAD_KEY, "{not json");
    expect(readGuestSquad(storage, THIS_COMPETITION)).toMatchObject({ kept: "unreadable" });
    storage.setItem(GUEST_SQUAD_KEY, JSON.stringify({ competitionId: THIS_COMPETITION, squad: { starters: [{ slot: "wing", pick: zeus }], bench: [] } }));
    expect(readGuestSquad(storage, THIS_COMPETITION)).toEqual({ kept: "unreadable", reason: "not a kept squad" });
  });
});

test("the favourite team is kept until it is forgotten, a newer one in its place (spec/09, Signing up)", () => {
  const storage = browserStorage();
  expect(readGuestTeam(storage)).toBeNull();
  keepGuestTeam(storage, "teams:1");
  keepGuestTeam(storage, "teams:2");
  expect(readGuestTeam(storage)).toBe("teams:2");
  forgetGuestTeam(storage);
  expect(readGuestTeam(storage)).toBeNull();
});

describe("a league's link kept through sign-up (spec/08, Private leagues)", () => {
  test("with no link kept, a new team goes to Pick Team", () => {
    expect(onwardGo(browserStorage())).toEqual({ to: PATHS.pickTeam });
  });

  test("LG-080: a kept link's code sends the new team to Join a league with the code in, until it is forgotten", () => {
    const storage = browserStorage();
    keepLeagueCode(storage, "GANK-4TQ1");
    expect(onwardGo(storage)).toEqual(leagueJoinGo("GANK-4TQ1"));
    forgetLeagueCode(storage);
    expect(onwardGo(storage)).toEqual({ to: PATHS.pickTeam });
  });

  test("the league a link names is kept with its code; a later link that names none leaves no old league behind", () => {
    const storage = browserStorage();
    keepLeagueCode(storage, "GANK-4TQ1", "k57abc");
    expect(readLinkedLeague(storage)).toBe("k57abc");
    keepLeagueCode(storage, "OFF-9R3D");
    expect(readLinkedLeague(storage)).toBeUndefined();
  });
});

test("an invite link's code is kept until it is forgotten, a newer link's in its place (spec/10, The road to launch)", () => {
  const storage = browserStorage();
  expect(readInviteCode(storage)).toBeUndefined();
  keepInviteCode(storage, "AAAA-4TQ1");
  keepInviteCode(storage, "AAAA-7K2Q");
  expect(readInviteCode(storage)).toBe("AAAA-7K2Q");
  forgetInviteCode(storage);
  expect(readInviteCode(storage)).toBeUndefined();
});

test("where merely reading the browser's storage throws, nothing is kept and the page goes on", () => {
  denyStorage();
  expect(withStorage(onwardGo, { to: PATHS.pickTeam })).toEqual({ to: PATHS.pickTeam });
});

describe("the sign-up's answers, kept in the tab", () => {
  const ANSWERS = { teamName: "Baron Steal FC", country: "United Kingdom", ticked: true };

  test("a reload brings back the team name, the country and the tick", () => {
    const tab = browserStorage();
    expect(readSignUpAnswers(tab)).toBeUndefined();
    keepSignUpAnswers(tab, ANSWERS);
    expect(readSignUpAnswers(tab)).toEqual(ANSWERS);
  });

  test("something kept that isn't answers is logged, not used", () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const tab = browserStorage();
    for (const kept of ["{", '{"teamName":1}']) {
      tab.setItem(keysOf(REGION.name).answers, kept);
      expect(readSignUpAnswers(tab)).toBeUndefined();
    }
    expect(logged).toHaveBeenCalledTimes(2);
    logged.mockRestore();
  });
});
