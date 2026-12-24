import { describe, expect, test } from "vitest";
import { OE_2025_GAMES } from "../../tests/support/oe2025";
import { OE_2026_GAMES } from "../../tests/support/oe2026";
import { LCK_2027 } from "./season";
import { rosterPrices, withFirstPrices, type RosterPlayer } from "./rosterPrices";
import { simIds } from "./simSeason";
import rosters from "../../data/lck/rosters-2027.json";

const S = LCK_2027.settings.prices;
const IDS = simIds("LCK");
const PAST = [OE_2026_GAMES, OE_2025_GAMES];
const ROSTER = rosters.players as RosterPlayer[];
const price = (roster: RosterPlayer[]) => rosterPrices(roster, PAST, IDS, LCK_2027.settings);
/** The 2027 roster priced once: the formula reads two seasons each time it runs. */
const PRICED = price(ROSTER);
const wonOf = (picks: { handle?: string; won: number }[], handle: string) => picks.find((p) => p.handle === handle)?.won;
/** The handles marked academy, in order. */
const academyHandles = (players: { handle?: string; academy?: boolean }[]) => players.filter((p) => p.academy === true).map((p) => p.handle).sort();

describe("rosterPrices: a real season's first prices (spec/02, First prices; Craig, 10 Dec 2026)", () => {
  const { picks, rookies } = PRICED;

  test("every rostered player and each team's coach is priced, coaches by their team's code", () => {
    expect(picks.filter((p) => p.role !== "coach").map((p) => p.handle)).toEqual(ROSTER.map((p) => p.handle));
    expect(picks.filter((p) => p.role === "coach").map((p) => p.team)).toEqual([...new Set(ROSTER.map((p) => p.team))]);
  });

  test("an academy player is at the academy price, ₩5m; a hand price stands: Chovy ₩20m, Faker ₩15m", () => {
    for (const p of ROSTER.filter((one) => one.academy)) expect(wonOf(picks, p.handle), p.handle).toBe(S.academy);
    expect(wonOf(picks, "Chovy")).toBe(20_000_000);
    expect(wonOf(picks, "Faker")).toBe(15_000_000);
  });

  test("an academy player carries his mark, so his floor is the academy price; nobody else has one", () => {
    expect(academyHandles(picks)).toEqual(academyHandles(ROSTER));
  });

  test("every other mid keeps ₩0.5m clear of Faker's hand price", () => {
    const others = picks.filter((p) => p.role === "mid" && p.handle !== "Faker");
    expect(Math.min(...others.map((p) => Math.abs(p.won - wonOf(picks, "Faker")!)))).toBeGreaterThanOrEqual(S.spacing);
  });

  test("a first-teamer is priced on 2026 and 2025 between the floor and the top, and Chovy is the dearest", () => {
    for (const p of picks.filter((one) => !ROSTER.find((r) => r.handle === one.handle)?.academy && one.handle !== "Chovy")) {
      expect(p.won, p.handle ?? p.team).toBeGreaterThanOrEqual(S.floor);
      expect(p.won, p.handle ?? p.team).toBeLessThan(wonOf(picks, "Chovy")!);
    }
  });

  test("a rookie, under 10 series, is written at the floor and named for Craig to price by hand", () => {
    const withRookie = price([...ROSTER, { team: "T1", role: "top", handle: "NotAPro" }]);
    expect(wonOf(withRookie.picks, "NotAPro")).toBe(S.floor);
    expect(withRookie.rookies).toContain("NotAPro");
    expect(rookies.every((handle) => wonOf(picks, handle) === S.floor)).toBe(true);
  });

  test("a handle finds his past in any case, and he is priced on his 2027 team's strength", () => {
    const one = (handle: string, team: string) => price([...ROSTER.filter((p) => p.handle !== "Gumayusi"), { team, role: "bot", handle }]);
    // His record is his own wherever he played it; his team strength is his 2027 team's.
    expect(wonOf(one("GUMAYUSI", "HLE").picks, "GUMAYUSI")).toBe(wonOf(picks, "Gumayusi"));
    expect(one("GUMAYUSI", "HLE").rookies).not.toContain("GUMAYUSI");
    expect(wonOf(one("Gumayusi", "BFX").picks, "Gumayusi")).toBeLessThan(wonOf(picks, "Gumayusi")!);
  });
});

describe("data/lck/season-2027.json's first prices (npm run prices:first)", () => {
  const first = LCK_2027.prices[0]!;

  test("are from Split 1's first gameweek, for every rostered player and each team's coach", () => {
    expect(first.fromGameweek).toBe(LCK_2027.gameweeks.find((gw) => gw.split === LCK_2027.splits[0]!.number)!.number);
    expect(first.picks.map((p) => p.handle ?? `coach ${p.team}`).sort()).toEqual(PRICED.picks.map((p) => p.handle ?? `coach ${p.team}`).sort());
  });

  test("mark each academy player the rosters file has", () => {
    expect(academyHandles(first.picks)).not.toEqual([]);
    expect(academyHandles(first.picks)).toEqual(academyHandles(ROSTER));
  });

  test("hold the formula's line and team strengths for Split 1, so its first move has a line to price form on", () => {
    const { line, teamShares } = PRICED;
    expect(LCK_2027.priceLines).toEqual([{ split: 1, line, teamShares }]);
  });
});

describe("withFirstPrices", () => {
  const priced = { picks: [{ team: "T1", role: "coach" as const, won: 9_000_000 }], line: { ...LCK_2027.priceLines![0]!.line, topBlend: 0.5 }, teamShares: [] };
  const later = { fromGameweek: 3, picks: [{ team: "T1", role: "coach" as const, won: 9_200_000 }] };
  const split2 = { split: 2, line: priced.line, teamShares: [] };

  test("replaces the first split's first prices and line, and keeps every other gameweek's and split's", () => {
    const got = withFirstPrices({ ...LCK_2027, prices: [...LCK_2027.prices, later], priceLines: [...LCK_2027.priceLines!, split2] }, priced);
    expect(got.prices).toEqual([{ fromGameweek: 1, picks: priced.picks }, later]);
    expect(got.priceLines).toEqual([{ split: 1, line: priced.line, teamShares: [] }, split2]);
  });

  test("adds them to a season with none", () => {
    const got = withFirstPrices({ ...LCK_2027, prices: [], priceLines: undefined }, priced);
    expect(got.prices).toEqual([{ fromGameweek: 1, picks: priced.picks }]);
    expect(got.priceLines).toEqual([{ split: 1, line: priced.line, teamShares: [] }]);
  });
});
