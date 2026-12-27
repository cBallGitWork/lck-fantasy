import { describe, expect, test } from "vitest";
import { seeded } from "../../shared/seeded";
import testManagerData from "../../data/testManagers.json";
import { LCK_2027, LEC_2027 } from "../world/season";
import { competitionsOf, rollFavouriteTeam, rollTestManager, testManagerCount, type TestManagerGroup, type TestManagerRegion } from "./testManagerRoll";
import { TEST_MANAGER_STYLES } from "./testManagers";

const PLANS = testManagerData.plans as Record<string, TestManagerGroup[]>;
const { LCK, LEC } = testManagerData.regions as Record<"LCK" | "LEC", TestManagerRegion>;
const teamsOf = (season: typeof LCK_2027) => [...new Set(season.prices[0]!.picks.map((pick) => pick.team))];
const LCK_TEAMS = teamsOf(LCK_2027);
const LEC_TEAMS = teamsOf(LEC_2027);
const rolls = (count: number, region = LCK) => Array.from({ length: count }, (_, n) => rollTestManager(n, region, seeded(n + 1)));

describe("a run's test managers (Craig, 19 Nov 2026 on #400)", () => {
  test("the sim has 1,000 in the LCK; January 400 in both regions, 300 LCK only, 300 LEC only", () => {
    expect(testManagerCount(PLANS.sim!)).toBe(1000);
    expect(competitionsOf(999, PLANS.sim!)).toEqual(["LCK"]);
    const january = PLANS.january!;
    expect(testManagerCount(january)).toBe(1000);
    const played = Array.from({ length: 1000 }, (_, n) => competitionsOf(n, january).join("+"));
    // The LEC first: one who plays both is one of its European fans, as January's test is the LEC alone (#1018).
    expect(played.filter((c) => c === "LEC+LCK")).toHaveLength(400);
    expect(played.filter((c) => c === "LCK")).toHaveLength(300);
    expect(played.filter((c) => c === "LEC")).toHaveLength(300);
    expect(() => competitionsOf(1000, january)).toThrow();
  });

  test("each style is a quarter, and test manager n is the same every run", () => {
    const all = rolls(1000);
    for (const style of TEST_MANAGER_STYLES) expect(all.filter((roll) => roll.style === style)).toHaveLength(250);
    expect(rolls(5)).toEqual(all.slice(0, 5));
  });
});

describe("what a manager sees of a test manager (story 4)", () => {
  const all = rolls(1000);

  test("a made-up team and manager name, never the words test manager", () => {
    for (const roll of all) {
      expect(roll.name).toMatch(/^\S+ [A-Z]\.$/);
      expect(`${roll.name} ${roll.teamName}`.toLowerCase()).not.toContain("test");
    }
    expect(new Set(all.map((roll) => roll.teamName)).size).toBeGreaterThan(100);
  });

  test.each([
    ["LCK", LCK, LCK_2027],
    ["LEC", LEC, LEC_2027],
  ] as const)("every %s team name fits the sign-up's longest", (_, { names: { teamFirst, teamLast } }, season) => {
    for (const first of teamFirst) for (const last of teamLast) expect(`${first} ${last}`.length).toBeLessThanOrEqual(season.settings.teamNameMaxLength);
  });

  test("no name word is a real player's handle, in either region", () => {
    const handles = new Set([LCK_2027, LEC_2027].flatMap((season) => season.prices.flatMap((week) => week.picks.flatMap((pick) => (pick.handle ? [pick.handle.toLowerCase()] : [])))));
    const words = [LCK, LEC].flatMap(({ names: { teamFirst, teamLast, people } }) =>
      [...teamFirst, ...teamLast, ...people.flatMap((p) => p.given)].flatMap((name) => name.toLowerCase().split(" ")),
    );
    expect(words.filter((word) => handles.has(word))).toEqual([]);
  });
});

/** Each team's share of 4,000 favourite-team rolls among `teams`, by `region`'s weights. */
function favourites(teams: readonly string[], region: TestManagerRegion) {
  const random = seeded(7);
  const all = Array.from({ length: 4000 }, () => rollFavouriteTeam(teams, region.favouriteTeams, region.otherTeams, random));
  return (code: string) => all.filter((team) => team === code).length / all.length;
}

describe("favourite team and country, like real fans", () => {
  test("T1 and Gen.G most, every team someone's", () => {
    const share = favourites(LCK_TEAMS, LCK);
    const others = LCK_TEAMS.filter((code) => code !== "T1" && code !== "GEN");
    for (const code of others) expect(share("GEN")).toBeGreaterThan(share(code));
    expect(share("T1")).toBeGreaterThan(share("GEN"));
    for (const code of LCK_TEAMS) expect(share(code)).toBeGreaterThan(0);
  });

  test("mostly Korea, with a spread of others", () => {
    const countries = rolls(1000).map((roll) => roll.country);
    const korea = countries.filter((country) => country === "South Korea").length;
    expect(korea).toBeGreaterThan(500);
    expect(new Set(countries).size).toBeGreaterThan(5);
  });

  test("the LCK's come out as they did before the LEC had fans of its own (#897)", () => {
    expect(rolls(3).map(({ name, teamName, country }) => `${name} · ${teamName} · ${country}`)).toEqual([
      "Tom W. · Grubs Gap · South Korea",
      "Emma B. · Wardless Lads · South Korea",
      "Tom T. · Blue Buff Fan Club · South Korea",
    ]);
  });
});

describe("the LEC's fans are European (Craig, 24 Dec 2026 on #897)", () => {
  test("G2 most, then Fnatic and Karmine Corp, every LEC team someone's", () => {
    const share = favourites(LEC_TEAMS, LEC);
    for (const code of LEC_TEAMS.filter((code) => code !== "G2")) expect(share("G2")).toBeGreaterThan(share(code));
    for (const code of LEC_TEAMS.filter((code) => !["G2", "FNC", "KC"].includes(code))) expect(share("KC")).toBeGreaterThan(share(code));
    for (const code of LEC_TEAMS) expect(share(code)).toBeGreaterThan(0);
  });

  test("a European country, and a name and team name from the LEC's lists, never Korea", () => {
    const people = LEC.names.people.flatMap((p) => p.given);
    for (const roll of rolls(1000, LEC)) {
      expect(Object.keys(LEC.countries)).toContain(roll.country);
      expect(people).toContain(roll.name.split(" ")[0]);
      expect(LEC.names.teamFirst.some((first) => roll.teamName.startsWith(`${first} `))).toBe(true);
    }
    expect(Object.keys(LEC.countries)).not.toContain("South Korea");
  });
});
