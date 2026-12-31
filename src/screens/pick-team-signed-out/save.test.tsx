// @vitest-environment node
// The front door on the server (Craig, 10 Dec 2026): its list from the server's picks, Log in, and
// what Save team says when the server refuses it.
import { ConvexError } from "convex/values";
import { describe, expect, test, vi } from "vitest";
import { COUNTRIES } from "../../../shared/countries";
import { expectInOrder, html, noop, text } from "../../testing/render";
import { SignInProvider, NO_SIGN_IN } from "../../parts";
import { PLAYERS, PART_SQUAD, RULES } from "./fixtures";
import { bdd, faker, STATS } from "../../testing/serverWeek";
import { autoFilled, bankOf, EMPTY_SQUAD, fittedOnLanding, guestPlayerOf, guestPlayersOf, pickOf, possible } from "./pick";
import { FrontDoor, type FrontDoorProps } from "./FrontDoor";
import { MADE_UP } from "./index";
import { listed } from "../../rift";
import { factsOf } from "./PlayerList";
import { newTeamRefusedLine, refusedLine, savedOrRefused } from "./save";
import { firstSignUpStep, teamOption } from "./SignUp";
import { CHECK_SQUAD, DISCORD_UNFINISHED, NEW_TEAM_REFUSED, stepOf } from "./words";

const props: FrontDoorProps = { ...MADE_UP, countries: COUNTRIES, country: "United Kingdom", initialSquad: EMPTY_SQUAD };

/** Picks as the server's `frontDoor` lists them. */
const SERVER_PLAYERS = [
  { id: "Chovy", teamId: "GEN", role: "mid" as const, won: 17_000_000, name: "Chovy" },
  { id: "Faker", teamId: "T1", role: "mid" as const, won: 18_500_000, name: "Faker" },
  { id: "KT", teamId: "KT", role: "coach" as const, won: 5_500_000, name: "KT" },
].map(guestPlayerOf);

// spec/09, Picking as a guest: "A kept squad that can't be a squad, such as one with 12 starters, is dropped" (Craig, 8 Dec 2026).
describe("a kept squad that can't be a squad", () => {
  const [first] = PART_SQUAD.starters;
  test.each([
    ["more starters than there are places", { ...PART_SQUAD, starters: [...PART_SQUAD.starters, { ...first!, pick: { ...first!.pick, id: "Twelfth" } }] }],
    ["a pick twice", { ...PART_SQUAD, bench: [first!.pick] }],
    ["a pick in a place his role can't fill", { ...EMPTY_SQUAD, starters: [{ slot: "coach" as const, pick: first!.pick }] }],
  ])("%s: dropped, and logged", (_, kept) => {
    const error = vi.spyOn(console, "error").mockImplementation(noop);
    const everyone = [...PLAYERS, { ...PLAYERS.find(({ id }) => id === first!.pick.id)!, id: "Twelfth" }];
    expect(possible(kept, everyone, RULES.squad)).toBe(EMPTY_SQUAD);
    expect(error).toHaveBeenCalledOnce();
    error.mockRestore();
  });

  test("a squad still being picked is kept as it is", () => {
    expect(possible(PART_SQUAD, PLAYERS, RULES.squad)).toBe(PART_SQUAD);
    expect(possible(EMPTY_SQUAD, PLAYERS, RULES.squad)).toBe(EMPTY_SQUAD);
  });
});

// spec/09, Signing in again: "A Discord account with no verified email can't sign up: it is told to verify its email on
// Discord or use Google" (Craig, 8 Dec 2026).
describe("back from Discord with no sign-in", () => {
  const back = (unfinished: string | null, squad = EMPTY_SQUAD) => {
    const signIn = { ...NO_SIGN_IN, unfinished };
    return text(<SignInProvider value={signIn}><FrontDoor {...props} signIn={signIn} players={PLAYERS} rules={RULES} initialSquad={squad} /></SignInProvider>);
  };

  test("the Log in sheet opens by itself and says what to do", () => {
    expectInOrder(back("discord"), ["Log in", DISCORD_UNFINISHED, "Continue with Google"]);
  });

  test("with a whole squad picked, it is Save team's sheet that says so", () => {
    expectInOrder(back("discord", autoFilled(PART_SQUAD, PLAYERS, RULES, () => 0.5)), ["Save your team", DISCORD_UNFINISHED, "Continue with Google"]);
  });

  test("nothing opens after Google, or on an ordinary visit", () => {
    for (const unfinished of ["google", null]) {
      expect(back(unfinished)).not.toContain(DISCORD_UNFINISHED);
      expect(back(unfinished)).not.toContain("Continue with Google");
    }
  });
});

describe("the list from the server (spec/09, Picking as a guest)", () => {
  test("a server pick is the list's player, a coach by his team's code, with no points or Owned % yet", () => {
    expect(SERVER_PLAYERS[1]).toEqual({ name: "Faker", id: "Faker", team: "T1", role: "mid", priceWon: 18_500_000, points: null, ownedPct: null });
    expect(SERVER_PLAYERS[2]).toMatchObject({ name: "KT", team: "KT", role: "coach" });
  });

  test("a renamed player shows his new name, his pick still the one the server keys him by (Craig, 8 Dec 2026, #685)", () => {
    const renamed = guestPlayerOf({ id: "Clozer", teamId: "BRO", role: "mid", won: 9_000_000, name: "ClozerNew" });
    expect(renamed.name).toBe("ClozerNew");
    expect(pickOf(renamed)).toEqual({ id: "Clozer", teamId: "BRO", role: "mid" });
    expect(text(<FrontDoor {...props} players={[renamed]} />)).toContain("ClozerNew");
  });

  test("before anyone's first game, Points and Owned % show –, and the list sorts by price", () => {
    const out = text(<FrontDoor {...props} players={SERVER_PLAYERS} />);
    expectInOrder(out, ["Sort", "Price", "Mid", "T1 Faker ₩18.5m — —", "GEN Chovy ₩17.0m — —", "Coach", "KT KT ₩5.5m — —"]);
  });

  // #678: each one's season points and Owned % as Stats' season holds them, as Transfers shows them.
  test("with the season's stats, each shows his points and Owned %, a dash where he has none, and the list sorts by Points", () => {
    const picks = [
      { ...faker, won: 18_500_000, name: "Faker" },
      { ...bdd, won: 9_000_000, name: "Bidi" },
      { id: "Chovy", teamId: "GEN", role: "mid" as const, won: 17_000_000, name: "Chovy" },
    ];
    const players = guestPlayersOf(picks, STATS);
    // Faker: 12 + 9 over the two weeks, held by 40%; Bidi none yet; Chovy not in the season's stats.
    expect(players.map(({ name, points, ownedPct }) => [name, points, ownedPct])).toEqual([["Faker", 21, 40], ["Bidi", null, null], ["Chovy", null, null]]);
    expect(guestPlayersOf(picks, null).map(({ points, ownedPct }) => [points, ownedPct])).toEqual([[null, null], [null, null], [null, null]]);
    const out = text(<FrontDoor {...props} players={[...players].reverse()} />);
    expectInOrder(out, ["Sort", "Points", "T1 Faker ₩18.5m 21 pts 40% owned", "GEN Chovy ₩17.0m — —"]);
  });

  test("a player with no points yet sorts last by Points", () => {
    const scored = { ...SERVER_PLAYERS[0]!, name: "Zeus", points: 12 };
    expect(listed([...SERVER_PLAYERS, scored], { role: null, search: "", team: null, sort: "points" }, factsOf)[0]?.name).toBe("Zeus");
  });

  test("step 2 offers the server's teams by full name, Save team sending the team's id", () => {
    expect(teamOption("teams:1", "GEN")).toEqual({ value: "teams:1", code: "GEN", label: "Gen.G" });
    expect(teamOption("teams:9", "XYZ")).toEqual({ value: "teams:9", code: "XYZ", label: "XYZ" });
  });
});

// spec/09, Signing in again; Craig, 10 Dec 2026.
describe("Log in", () => {
  test("the top bar's Log in opens the page's sheet, not a link", () => {
    expect(html(<FrontDoor {...props} />)).toContain('<button type="button" class="top-bar__me top-bar__me--key">Log in ›</button>');
  });

  test("step 1's sheet, titled Log in: the two keys and the privacy line, no step count, no kept-squad line", () => {
    const out = text(<FrontDoor {...props} initialStep="logIn" />);
    expectInOrder(out, ["Log in", "GContinue with Google", "DContinue with Discord", "No password is stored.", "Privacy ›", "Terms ›"]);
    expect(out).not.toContain("1 of 2");
    expect(out).not.toContain("is kept while you sign up");
  });
});

// spec/09: "Sign-up is asked on Save, once all 9 are picked and the squad is valid"; over the budget, "Save team stays off
// and the bar says by how much ... until a swap" (#1154).
describe("back from Save team's sign-in", () => {
  const full = autoFilled(EMPTY_SQUAD, PLAYERS, RULES, () => 0.5);
  const spent = RULES.budget! - bankOf(full, PLAYERS, RULES.budget)!;
  const back = (rules: FrontDoorProps["rules"]) => text(<FrontDoor {...props} players={PLAYERS} rules={rules} initialSquad={full} signIn={{ ...NO_SIGN_IN, signedIn: true }} signingUp />);

  test("a nine that fits opens step 2 by itself", () => {
    expect(back(RULES)).toContain(stepOf(2));
  });

  test("a nine ₩0.3m over opens nothing", () => {
    expect(back({ ...RULES, budget: spent - 300_000 })).not.toContain(stepOf(2));
  });

  test("over as he lands, the swap that makes it fit still opens nothing: Save team does", () => {
    const landed = fittedOnLanding(null, true, false);
    expect(landed).toBe(false);
    expect(fittedOnLanding(landed, true, true)).toBe(false);
    expect(firstSignUpStep(true)).toBe(2);
  });

  test("fitting as he lands is kept; an ordinary visit settles nothing", () => {
    expect(fittedOnLanding(fittedOnLanding(null, true, true), true, false)).toBe(true);
    expect(fittedOnLanding(null, false, true)).toBeNull();
  });
});

describe("Save team's refusals are said, never silent (spec/09, Signing up)", () => {
  const zone = "Europe/London";

  test("a deadline that moved prices says by how much it is over", () => {
    const problems = [{ rule: "squad" as const, problem: { rule: "overBudget" as const, budget: 100_000_000, cost: 100_300_000 } }];
    expect(refusedLine({ rule: "signUp", problems }, zone)).toBe("Not saved. You're ₩0.3m over at today's prices. Make a swap.");
  });

  test("each rule has its line; the new-team limit says when to try again", () => {
    expect(refusedLine({ rule: "seasonOver" }, zone)).toBe("Not saved. The season's last deadline has passed.");
    // Weeks still to add: shut till they are, as the page says, never the season's last deadline (#1333).
    expect(refusedLine({ rule: "weeksToCome" }, zone)).toBe("Not saved. Sign-up is shut until the next weeks are added.");
    expect(refusedLine({ rule: "weeksToCome" }, zone)).not.toMatch(/season|last deadline/);
    expect(refusedLine({ rule: "closed" }, zone)).toBe("Not saved. Sign-up is by invite only. Got one? Open its link.");
    expect(refusedLine({ rule: "noInvite", code: "NOPE-NOPE" }, zone)).toBe("Not saved. That invite link doesn't work. Ask for a new one.");
    expect(refusedLine({ rule: "inviteUsed" }, zone)).toBe("Not saved. That invite link has been used. Ask for a new one.");
    expect(refusedLine({ rule: "signUp", problems: [{ rule: "teamNameTooLong", maxLength: 20 }] }, zone)).toBe("Not saved. Check your squad and answers, then try again.");
    expect(refusedLine({ rule: "tooManyWrites", kind: "newTeams", retryAt: Date.parse("2027-01-21T09:00:00Z") }, zone)).toBe("Not saved. Too many new teams. Try again Thu 21 Jan 9:00am.");
  });

  test("saved, refused by a rule, or failed: each said", async () => {
    expect(await savedOrRefused(async () => ({}), zone)).toEqual({ saved: true });
    const refused = async () => {
      throw new ConvexError({ rule: "hasTeam" });
    };
    expect(await savedOrRefused(refused, zone)).toEqual({ refused: "Not saved. This account already has a team." });
    const error = vi.spyOn(console, "error").mockImplementation(noop);
    const broken = async () => {
      throw new Error("offline");
    };
    expect(await savedOrRefused(broken, zone)).toEqual({ refused: "Couldn't save. Try again. Your squad is kept in this browser." });
    expect(error).toHaveBeenCalledOnce();
    error.mockRestore();
  });
});

test("a new split's team refused says when transfers open, the week's state, or to check the squad (spec/03)", () => {
  const line = (refusal: Parameters<typeof newTeamRefusedLine>[0]) => newTeamRefusedLine(refusal, "Europe/London");
  expect(line({ rule: "transfersLocked", opensAt: Date.UTC(2027, 6, 7, 7, 45) })).toBe("Not saved. Transfers open Wed 7 Jul 8:45am.");
  expect(line({ rule: "notOpen", gameweek: 13 })).toBe(NEW_TEAM_REFUSED.notOpen);
  expect(line({ rule: "unpriced", pickId: "Faker" })).toBe(CHECK_SQUAD);
});
