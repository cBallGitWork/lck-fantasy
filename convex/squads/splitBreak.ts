// Between the splits and the cap dropping inside one (spec/03-transfers.md): Split 2 is a reset, its new
// team bought with the split's budget at its fresh prices; and Flol's fix of a squad left over the cap when
// a knockout stage ends part-way through a split, at no points cost (Craig, 8 Dec 2026), run at the
// deadline by capFixStore.ts.
import { heldPrices, priceOf, requirePrice, requireSellingPrice, squadCost, type Prices } from "./budget";
import { allPicks, pickKey, pickKeysOf, picksPerTeam, type Pick, type Squad } from "./squad";

/** The bank of a new split's team: the split's budget less the team's value at its fresh prices, so
 *  Split 1's team value and the Road to MSI raise are gone (spec/03). */
export function bankAtSplitStart(squad: Squad, freshPrices: Prices, budget: number): number {
  return budget - squadCost(squad, freshPrices);
}

/** One of Flol's sales and the buy for it, in won: what the pick out sold for and the pick in cost. */
export interface CapMove {
  out: Pick;
  in: Pick;
  outPrice: number;
  inPrice: number;
}

interface CapFix {
  squad: Squad;
  bank: number;
  moves: CapMove[];
}

/** Flol's fix, in spec/03's order: (1) for each team over the cap, sell its most expensive extra
 *  (over by one at most, from a knockout cap of 3 to 2; more is sold if more are over); (2) while
 *  the bank is below zero, sell the most expensive pick left of the squad he had, the coach included
 *  (Craig, 10 Dec 2026), never one Flol just bought, so the loop ends; (3) for each sale, buy the cheapest
 *  pick of the same role (a coach for a coach) that keeps the squad within the cap. The bank is
 *  read after each sale's buy. `pool` is every pick on sale. How expensive a pick is goes by his price
 *  now, or what was paid for one the prices no longer have; he sells as any sale does, at his selling
 *  price from `buyPrices` (spec/02, Selling), and each buy costs his price now. */
export function fixSquadOverCap(squad: Squad, bank: number, teamCap: number, pool: Pick[], prices: Prices, buyPrices: Prices): CapFix {
  let current = squad;
  let money = bank;
  const moves: CapMove[] = [];
  const held = heldPrices(prices, buyPrices);

  const swap = (out: Pick) => {
    const replacement = cheapestReplacement(current, out, teamCap, pool, prices);
    if (!replacement) throw new Error(`No pick on sale can replace ${pickKey(out)} within the cap.`);
    current = replacePick(current, out, replacement);
    const move = { out, in: replacement, outPrice: requireSellingPrice(out, prices, buyPrices), inPrice: requirePrice(replacement, prices) };
    money += move.outPrice - move.inPrice;
    moves.push(move);
  };

  for (const [teamId, count] of picksPerTeam(allPicks(squad))) {
    const extras = mostExpensiveFirst(allPicks(squad).filter((pick) => pick.teamId === teamId), held);
    for (const extra of extras.slice(0, Math.max(0, count - teamCap))) swap(extra);
  }

  const original = pickKeysOf(squad);
  while (money < 0) {
    const left = allPicks(current).filter((pick) => original.has(pickKey(pick)));
    const mostExpensive = mostExpensiveFirst(left, held)[0];
    if (!mostExpensive) throw new Error("Selling every pick left still leaves the bank below zero.");
    swap(mostExpensive);
  }
  return { squad: current, bank: money, moves };
}

function cheapestReplacement(squad: Squad, out: Pick, teamCap: number, pool: Pick[], prices: Prices): Pick | undefined {
  const inSquad = pickKeysOf(squad);
  const perTeam = picksPerTeam(allPicks(squad).filter((pick) => pick !== out));
  const candidates = pool.filter(
    (pick) =>
      pick.role === out.role &&
      !inSquad.has(pickKey(pick)) &&
      (perTeam.get(pick.teamId) ?? 0) < teamCap &&
      priceOf(pick, prices) !== undefined,
  );
  return candidates.sort((a, b) => requirePrice(a, prices) - requirePrice(b, prices))[0];
}

function replacePick(squad: Squad, out: Pick, replacement: Pick): Squad {
  return {
    starters: squad.starters.map((starter) => (starter.pick === out ? { ...starter, pick: replacement } : starter)),
    bench: squad.bench.map((pick) => (pick === out ? replacement : pick)),
  };
}

function mostExpensiveFirst(picks: Pick[], prices: Prices): Pick[] {
  return [...picks].sort((a, b) => requirePrice(b, prices) - requirePrice(a, prices));
}
