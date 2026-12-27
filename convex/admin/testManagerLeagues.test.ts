import { describe, expect, test } from "vitest";
import testManagerData from "../../data/testManagers.json";
import { SMALLEST_LEAGUE, testManagerLeagues, twinSources, type TestManagerLeague } from "./testManagerLeagues";
import { styleOf } from "./testManagerRoll";

const SETTINGS = testManagerData.leagues;
const alike = (a: number, b: number) => styleOf(a) === styleOf(b);
const numbers = (count: number) => Array.from({ length: count }, (_, n) => n);
const membersOf = (league: TestManagerLeague) => [...league.founders, ...(league.lateJoiner === undefined ? [] : [league.lateJoiner])];

describe("test managers' private leagues (spec/15, Leagues)", () => {
  const sim = testManagerLeagues(numbers(1000), SETTINGS, alike);

  test("the sim's 1,000 make leagues of 3 to 200, each maker in his own, nobody in more than two, some in two", () => {
    expect(sim.length).toBeGreaterThan(20);
    for (const league of sim) {
      const members = membersOf(league);
      expect(members.length).toBeGreaterThanOrEqual(SMALLEST_LEAGUE);
      expect(members.length).toBeLessThanOrEqual(200);
      expect(new Set(members).size).toBe(members.length);
      expect(league.founders[0]).toBe(league.maker);
      expect(league.name.length).toBeLessThanOrEqual(30);
    }
    expect(new Set(sim.map((league) => league.maker)).size).toBe(sim.length);
    const leaguesEach = numbers(1000).map((n) => sim.filter((league) => membersOf(league).includes(n)).length);
    expect(Math.max(...leaguesEach)).toBe(2);
    expect(leaguesEach.filter((count) => count === 0)).toHaveLength(0);
  });

  test("every league of at least the cases' size holds a late joiner, a removed member and a tied pair (spec/15's set cases)", () => {
    const big = sim.filter((league) => membersOf(league).length >= SETTINGS.cases.minSize);
    expect(big.length).toBeGreaterThan(10);
    for (const { maker, founders, lateJoiner, removed, twin } of big) {
      expect(founders).not.toContain(lateJoiner);
      expect(founders).toContain(removed);
      expect(removed).not.toBe(maker);
      expect(twin).toBeDefined();
      const { source, copy } = twin!;
      expect(founders).toContain(source);
      expect(founders).toContain(copy);
      expect(source).toBeLessThan(copy);
      expect(styleOf(source)).toBe(styleOf(copy));
      expect([maker, removed, lateJoiner]).not.toContain(source);
      expect([maker, removed, lateJoiner]).not.toContain(copy);
    }
    for (const league of sim.filter((one) => membersOf(one).length < SETTINGS.cases.minSize)) {
      expect(league).toEqual({ name: league.name, maker: league.maker, founders: league.founders });
    }
  });

  test("nobody is in two tied pairs, so each copy follows one source", () => {
    const paired = sim.flatMap(({ twin }) => (twin === undefined ? [] : [twin.source, twin.copy]));
    expect(new Set(paired).size).toBe(paired.length);
    expect(twinSources(sim).size).toBe(paired.length / 2);
  });

  test("a small run cuts the leagues to its test managers, and too few make none", () => {
    const twelve = testManagerLeagues(numbers(12), SETTINGS, alike);
    expect(twelve).toHaveLength(1);
    expect(membersOf(twelve[0]!).sort((a, b) => a - b)).toEqual(numbers(12));
    expect(testManagerLeagues(numbers(SMALLEST_LEAGUE - 1), SETTINGS, alike)).toEqual([]);
  });

  test("it follows the numbers it is given: a region's own test managers, in sign-up order", () => {
    const lec = [400, 401, 402, 700, 701, 702, 703, 704, 705];
    for (const league of testManagerLeagues(lec, SETTINGS, alike)) for (const n of membersOf(league)) expect(lec).toContain(n);
  });
});
