import { describe, expect, test } from "vitest";
import { m, PRICE_LINE as LINE, PRICE_SETTINGS } from "./squads.fixture";
import { firstPrices, formPrice, nextPrices, type FirstPriceInput, type PriceWeek } from "./prices";
import { PLAYER_ROLES, type Role } from "./squad";

const S = PRICE_SETTINGS;
const TEAMS = Array.from({ length: 10 }, (_, i) => `team${i}`);

/** Ten teams, team i winning i/9 of its series; each pick plays 12 series, scoring 1 + i a series,
 *  less a little for each role after top, so only team9's mid and top are stars. */
function market(): { picks: FirstPriceInput[]; teamShares: Map<string, number[]> } {
  const roles: Role[] = ["mid", "top", "jungle", "bot", "support", "coach"];
  const picks = TEAMS.flatMap((teamId, i) =>
    roles.map((role, r) => ({ key: `${role}:${teamId}`, role, teamId, seasonPoints: [Array<number>(12).fill(1 + i - (role === "coach" ? 0 : 1.5 * r))], played: 12 })),
  );
  return { picks, teamShares: new Map(TEAMS.map((teamId, i) => [teamId, [i / 9]])) };
}

const priceOf = (prices: { key: string; won: number | null }[], key: string) => prices.find((p) => p.key === key)?.won;

describe("first prices (spec/02, The formula)", () => {
  test("the best team's best player is the top, and the worst first-teamer the floor", () => {
    const { prices } = firstPrices(market().picks, market().teamShares, S);
    expect(priceOf(prices, "mid:team9")).toBe(S.top);
    expect(priceOf(prices, "support:team0")).toBe(S.floor);
  });

  test("nothing lands inside the gap, and the stars are a step apart, dearest first, down to ₩21m", () => {
    const { prices } = firstPrices(market().picks, market().teamShares, S);
    const won = prices.map((p) => p.won!);
    expect(won.filter((w) => w > S.gap.low && w < S.gap.high)).toEqual([]);
    const stars = won.filter((w) => w >= S.gap.high).sort((a, b) => b - a);
    expect(stars.slice(0, 3)).toEqual([m(22.5), m(22), m(21.5)]);
    expect(stars.slice(3).every((w) => w === S.gap.high)).toBe(true);
  });

  test("each role's ten starters, and the ten coaches, are at least ₩0.5m apart", () => {
    const { prices } = firstPrices(market().picks, market().teamShares, S);
    for (const role of [...PLAYER_ROLES, "coach"]) {
      const won = prices.filter((p) => p.key.startsWith(`${role}:`)).map((p) => p.won!).sort((a, b) => a - b);
      won.slice(1).forEach((w, i) => expect(w - won[i]!).toBeGreaterThanOrEqual(S.spacing));
    }
  });

  test("coaches have a line of their own, the worst at the floor and the best at the coaches' top", () => {
    const { prices } = firstPrices(market().picks, market().teamShares, S);
    expect(priceOf(prices, "coach:team0")).toBe(S.floor);
    expect(priceOf(prices, "coach:team9")).toBe(S.coachTop);
  });

  test("a price set by hand stands, and the stars start a step under it", () => {
    const { picks, teamShares } = market();
    const handPicks = picks.map((p) => (p.key === "mid:team9" ? { ...p, byHand: m(23) } : p));
    const { prices } = firstPrices(handPicks, teamShares, S);
    expect(priceOf(prices, "mid:team9")).toBe(m(23));
    expect(Math.max(...prices.filter((p) => p.key !== "mid:team9").map((p) => p.won!))).toBe(m(22.5));
  });

  test("a rookie priced by hand moves no price but those kept clear of his: he has no record to count as 0 points", () => {
    const { picks, teamShares } = market();
    // Everyone scores well over 0, as real players do, so a rookie's 0 would be the lowest of all.
    const rookies = picks.map((p) => (p.role === "jungle" ? { ...p, seasonPoints: [[]], played: 0 } : { ...p, seasonPoints: p.seasonPoints.map((xs) => xs.map((x) => x + 10)) }));
    const before = firstPrices(rookies, teamShares, S);
    const after = firstPrices(rookies.map((p) => (p.played === 0 ? { ...p, byHand: m(12) } : p)), teamShares, S);
    expect(after.line).toEqual(before.line);
    const otherRoles = ({ prices }: typeof before) => prices.filter((p) => !p.key.startsWith("jungle:"));
    expect(otherRoles(after)).toEqual(otherRoles(before));
  });

  test("a hand price is a fixed point: a role's other starters keep ₩0.5m clear of it, and it never moves", () => {
    const { picks, teamShares } = market();
    const before = firstPrices(picks, teamShares, S).prices;
    const mids = (byHand: number) => {
      const handPicks = picks.map((p) => (p.key === "mid:team5" ? { ...p, byHand } : p));
      const { prices } = firstPrices(handPicks, teamShares, S);
      expect(priceOf(prices, "mid:team5")).toBe(byHand);
      expect(prices.filter((p) => p.key !== "mid:team5" && p.won! % S.rounding !== 0)).toEqual([]);
      return prices.filter((p) => p.key.startsWith("mid:")).map((p) => p.won!).sort((a, b) => a - b);
    };
    // On another starter's price, a little off it, and at the gap's foot, where only down is left.
    for (const byHand of [priceOf(before, "mid:team4")!, priceOf(before, "mid:team4")! + m(0.2), S.gap.low, S.gap.low - m(0.2)]) {
      const won = mids(byHand);
      won.slice(1).forEach((w, i) => expect(w - won[i]!, `hand price ${byHand}: ${won.join(", ")}`).toBeGreaterThanOrEqual(S.spacing));
      expect(won.filter((w) => w > S.gap.low && w < S.gap.high)).toEqual([]);
    }
  });

  test("a second star priced by hand is a fixed point among the stars", () => {
    const { picks, teamShares } = market();
    const hand = new Map([["mid:team9", m(23)], ["mid:team8", m(22)]]);
    const { prices } = firstPrices(picks.map((p) => ({ ...p, byHand: hand.get(p.key) })), teamShares, S);
    expect(priceOf(prices, "mid:team8")).toBe(m(22));
    const others = prices.filter((p) => !hand.has(p.key) && p.won! >= S.gap.high).map((p) => p.won!);
    expect(others).toContain(m(22.5));
    expect(others).not.toContain(m(22));
  });

  test("a rookie with under 10 series is left for Craig to price; an academy player is ₩5m", () => {
    const { picks, teamShares } = market();
    const rookie: FirstPriceInput = { key: "rookie", role: "top", teamId: "team5", seasonPoints: [[9, 9, 9]], played: 3 };
    const academy: FirstPriceInput = { key: "academy", role: "jungle", teamId: "team5", seasonPoints: [], played: 0, academy: true };
    const { prices } = firstPrices([...picks, rookie, academy], teamShares, S);
    expect(priceOf(prices, "rookie")).toBeNull();
    expect(priceOf(prices, "academy")).toBe(S.academy);
  });

  test("last season counts 75% and the one before 25%", () => {
    const { picks, teamShares } = market();
    // team5's mid: 2 a series last season, 10 the one before: 4 on the weights, against 6 for all 10 last season.
    const recent = picks.map((p) => (p.key === "mid:team5" ? { ...p, seasonPoints: [Array<number>(12).fill(2), Array<number>(12).fill(10)] } : p));
    const older = picks.map((p) => (p.key === "mid:team5" ? { ...p, seasonPoints: [Array<number>(12).fill(10), Array<number>(12).fill(2)] } : p));
    const a = priceOf(firstPrices(recent, teamShares, S).prices, "mid:team5")!;
    const b = priceOf(firstPrices(older, teamShares, S).prices, "mid:team5")!;
    expect(a).toBeLessThan(b);
  });
});

const MANAGERS = 1000;

/** A pick at ₩15m in form for ₩22.5m, played this week, quiet in the market and widely owned. */
const week = (over: Partial<PriceWeek> = {}): PriceWeek => ({
  key: "kiin",
  role: "top",
  won: m(15),
  teamShare: 1,
  weekSeriesPoints: [[10, 10], [10, 10]],
  playedThisWeek: true,
  netTransfers: 0,
  owners: 300,
  ...over,
});
const next = (w: PriceWeek) => nextPrices([w], MANAGERS, LINE, S).get(w.key);

describe("price moves (spec/02, Price moves)", () => {
  test("prices move once a week, at the deadline: each deadline moves a pick one step at most", () => {
    // Form, transfers in and the market all say rise: still one step.
    expect(next(week({ netTransfers: 200 }))).toBe(m(15.2));
  });

  test("form ₩3m or more above his price lifts him ₩0.2m, and below drops him", () => {
    expect(formPrice(week(), LINE, S)).toBe(m(22.5));
    expect(next(week())).toBe(m(15.2));
    expect(next(week({ weekSeriesPoints: [[0, 0], [0, 0]], teamShare: 0, won: m(9) }))).toBe(m(8.8));
  });

  test("form under ₩3m from his price doesn't move him", () => {
    expect(next(week({ won: m(20) }))).toBe(m(20));
  });

  test("form is his last 2 gameweeks, older ones left out", () => {
    const w = week({ weekSeriesPoints: [[0, 0], [0], [10, 10], [10]] });
    expect(formPrice(w, LINE, S)).toBe(m(22.5));
  });

  test("a gameweek he played no series is skipped: form reaches back to his last 2 with one", () => {
    const w = week({ weekSeriesPoints: [[0], [10, 10], [], [10]] });
    expect(formPrice(w, LINE, S)).toBe(m(22.5));
  });

  test("a week he played no series, form doesn't move him", () => {
    expect(next(week({ playedThisWeek: false }))).toBe(m(15));
  });

  test("net transfers of 5% of managers move him, and sales beat form", () => {
    expect(next(week({ won: m(20), netTransfers: 50 }))).toBe(m(20.2));
    expect(next(week({ won: m(20), netTransfers: 49 }))).toBe(m(20));
    expect(next(week({ netTransfers: -60 }))).toBe(m(14.8));
  });

  test("owned by under 2% of managers, with form not above his price, he falls", () => {
    // Form ₩19.5m: under his price, but not by ₩3m.
    expect(next(week({ won: m(20), owners: 19, weekSeriesPoints: [[7, 7], [7, 7]] }))).toBe(m(19.8));
    expect(next(week({ won: m(20), owners: 20, weekSeriesPoints: [[7, 7], [7, 7]] }))).toBe(m(20));
    expect(next(week({ won: m(21), owners: 19 }))).toBe(m(21)); // form ₩22.5m, above: he holds
  });

  test("a pick who hasn't played yet can't take the low-ownership step down", () => {
    // A rookie owned by 1% before his first series stays at his price (Craig, 8 Dec 2026).
    expect(next(week({ owners: 10, weekSeriesPoints: [], playedThisWeek: false }))).toBe(m(15));
  });

  test("no price falls below the floor; one under it never falls", () => {
    const low = { owners: 0, weekSeriesPoints: [[0]], teamShare: 0, playedThisWeek: false };
    expect(next(week({ ...low, won: S.floor }))).toBe(S.floor);
    expect(next(week({ ...low, won: m(6.1) }))).toBe(S.floor);
    expect(next(week({ ...low, won: m(5.5) }))).toBe(m(5.5));
  });

  test("an academy player's floor is the academy price: one at ₩5.2m can fall back to ₩5m", () => {
    const academy = { academy: true, won: m(5.2), netTransfers: -100 };
    expect(next(week(academy))).toBe(S.academy);
    expect(next(week({ ...academy, won: S.academy }))).toBe(S.academy);
  });

  test("a coach moves by the same rule on its own score, through the coaches' line", () => {
    const coach = week({ key: "coach:gen", role: "coach", won: m(12) });
    expect(formPrice(coach, LINE, S)).toBe(S.coachTop);
    expect(next(coach)).toBe(m(12.2));
    expect(next({ ...coach, won: m(14) })).toBe(m(14));
  });
});
