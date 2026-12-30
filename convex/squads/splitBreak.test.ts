import { WON_PER_M } from "../../shared/money";
import { describe, expect, test } from "vitest";
import { byPick, chovy, coach, ktCoach, lucid, oner, player, REGULAR_SETTINGS, validSquad, withStarter } from "./squads.fixture";
import { bankAtSplitStart, fixSquadOverCap } from "./splitBreak";
import { allPicks, pickKey, squadProblems, type Pick, type Squad } from "./squad";
import type { Prices } from "./budget";

const CAP = 2;

const cheapMid = player("cheapmid", "bro", "mid");
const cheaperMidOverCap = player("cheapermid", "hle", "mid"); // HLE already has 2 in validSquad
const cheapCoach = coach("bro");
const cheapJungler = player("cheapjungle", "bro", "jungle");
const pool: Pick[] = [cheapMid, cheaperMidOverCap, cheapCoach, player("dearmid", "ns", "mid")];

/** Every pick at 10m, then the overrides in m. */
function pricesWith(picks: Pick[], overrides: [Pick, number][]) {
  const prices = byPick(picks.map((pick) => [pick, 10 * WON_PER_M]));
  for (const [pick, money] of overrides) prices.set(pickKey(pick), money * WON_PER_M);
  return prices;
}

describe("bankAtSplitStart", () => {
  const squad = validSquad();
  /** The squad's nine picks at Split 2's fresh prices: eight at 11m and Chovy at `chovyM`. */
  const fresh = (chovyM: number) => pricesWith(allPicks(squad), [...allPicks(squad).map((pick): [Pick, number] => [pick, 11]), [chovy, chovyM]]);

  test("the bank is the budget less the team's value: ₩100m and ₩103m leave −₩3m", () => {
    expect(bankAtSplitStart(squad, fresh(15), 100 * WON_PER_M)).toBe(-3 * WON_PER_M);
  });

  test("a team worth less than the budget leaves money over", () => {
    expect(bankAtSplitStart(squad, fresh(10), 100 * WON_PER_M)).toBe(2 * WON_PER_M);
  });

  test("a pick with no fresh price is a data fault, never free", () => {
    expect(() => bankAtSplitStart(squad, new Map(), 100 * WON_PER_M)).toThrow("No current price");
  });
});

/** Flol's fix within `CAP`, each pick bought at his price now unless `buyPrices` says, with who it sold and bought. */
function fixAt(squad: Squad, bank: number, onSale: Pick[], prices: Prices, buyPrices: Prices = prices) {
  const fix = fixSquadOverCap(squad, bank, CAP, onSale, prices, buyPrices);
  return { ...fix, sold: fix.moves.map((move) => move.out), bought: fix.moves.map((move) => move.in) };
}

describe("fixSquadOverCap", () => {
  test("a valid squad with money in the bank is left alone", () => {
    const squad = validSquad();
    const fix = fixSquadOverCap(squad, 0, CAP, pool, pricesWith([...allPicks(squad), ...pool], []), new Map());
    expect(fix).toEqual({ squad, bank: 0, moves: [] });
  });

  test("a sale is at the pick's selling price: bought at ₩10m, Chovy at ₩12.4m sells for ₩11.2m (spec/02, Selling)", () => {
    const squad = withStarter(validSquad(), "coach", coach("gen"));
    const prices = pricesWith([...allPicks(squad), ...pool], [[chovy, 12.4], [cheapMid, 6], [cheaperMidOverCap, 5]]);
    const fix = fixAt(squad, 0, pool, prices, pricesWith(allPicks(squad), []));
    expect(fix.moves).toEqual([{ out: chovy, in: cheapMid, outPrice: 11.2 * WON_PER_M, inPrice: 6 * WON_PER_M }]);
    expect(fix.bank).toBe(5.2 * WON_PER_M);
  });

  test("over the cap: the team's most expensive extra is sold for the cheapest same role within the cap", () => {
    // Three from GEN: Chovy (mid, 12m), Ruler and a GEN coach. Chovy is the dearest, so he goes.
    const squad = withStarter(validSquad(), "coach", coach("gen"));
    const prices = pricesWith([...allPicks(squad), ...pool], [[chovy, 12], [cheapMid, 6], [cheaperMidOverCap, 5]]);
    const fix = fixAt(squad, 0, pool, prices);
    expect(fix.sold).toEqual([chovy]);
    expect(fix.bought).toEqual([cheapMid]); // the cheaper HLE mid would put HLE over the cap
    expect(fix.bank).toBe(6 * WON_PER_M);
    expect(squadProblems(fix.squad, REGULAR_SETTINGS)).toEqual([]);
  });

  test("a coach sold over the cap is replaced by the cheapest coach", () => {
    const squad = withStarter(validSquad(), "coach", coach("gen"));
    const prices = pricesWith([...allPicks(squad), ...pool], [[coach("gen"), 15], [cheapCoach, 4]]);
    const fix = fixAt(squad, 0, pool, prices);
    expect(fix.sold).toEqual([coach("gen")]);
    expect(fix.bought).toEqual([cheapCoach]);
  });

  test("TR-109: below zero the coach counts too: a ₩16m coach goes before a ₩9m player (Craig, 10 Dec 2026)", () => {
    const squad = validSquad();
    const prices = pricesWith([...allPicks(squad), ...pool], [...allPicks(squad).map((pick): [Pick, number] => [pick, 9]), [ktCoach, 16], [cheapCoach, 4]]);
    const fix = fixAt(squad, -1 * WON_PER_M, pool, prices);
    expect(fix.sold).toEqual([ktCoach]);
    expect(fix.bought).toEqual([cheapCoach]);
    expect(fix.bank).toBe(11 * WON_PER_M);
  });

  test("below zero: the most expensive pick left is sold until the bank is zero or more", () => {
    const squad = validSquad();
    const prices = pricesWith([...allPicks(squad), ...pool], [[chovy, 14], [cheapMid, 6]]);
    const fix = fixAt(squad, -4 * WON_PER_M, pool, prices);
    expect(fix.sold).toEqual([chovy]);
    expect(fix.bought).toEqual([cheapMid]);
    expect(fix.bank).toBe(4 * WON_PER_M);
  });

  test("it keeps selling while the bank stays below zero", () => {
    const squad = validSquad();
    const prices = pricesWith([...allPicks(squad), ...pool, cheapJungler], [
      [chovy, 14], [oner, 11], [cheapMid, 13], [pool[3]!, 16], [cheapJungler, 2],
    ]);
    const fix = fixAt(squad, -3 * WON_PER_M, [...pool, cheapJungler], prices);
    // Chovy for the cheapest mid within the cap (13m) gains 1m, leaving −2m; the next dearest
    // left, Oner at 11m, goes for a 2m jungler: −2 + 9 = 7m.
    expect(fix.sold.map((pick) => pick.id)).toEqual(["chovy", "oner"]);
    expect(fix.bank).toBe(7 * WON_PER_M);
  });

  test("a pick already in the squad is never bought again, though he is the cheapest", () => {
    const squad = validSquad();
    const onSale = [...pool, lucid, cheapJungler];
    // Oner goes; Lucid, on the bench, is the cheapest jungler on sale.
    const fix = fixAt(squad, -1 * WON_PER_M, onSale, pricesWith([...allPicks(squad), ...onSale], [[oner, 14], [lucid, 4], [cheapJungler, 6]]));
    expect(fix.bought).toEqual([cheapJungler]);
    expect(new Set(allPicks(fix.squad).map(pickKey)).size).toBe(9);
  });

  test("the pick sold frees his team's place: another of his team can take his slot", () => {
    const squad = validSquad();
    const cheapGenMid = player("cheapgenmid", "gen", "mid");
    const onSale = [...pool, cheapGenMid];
    // GEN has Chovy and Ruler, the cap of 2, until Chovy goes.
    const fix = fixAt(squad, -1 * WON_PER_M, onSale, pricesWith([...allPicks(squad), ...onSale], [[chovy, 14], [cheapMid, 6], [cheapGenMid, 5]]));
    expect(fix.sold).toEqual([chovy]);
    expect(fix.bought).toEqual([cheapGenMid]);
  });
});
