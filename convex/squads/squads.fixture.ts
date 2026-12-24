// Test fixtures for every convex test and the guest squad's: picks, never product data, and the
// settings read from the season file, so tests run on the numbers the data holds. Its name's two dots
// keep it out of the deployment.
import { allPicks, pickKey, type Pick, type PlayerRole, type Squad, type SquadSettings, type StarterSlot } from "./squad";
import type { ConfirmedTransfer, TransferSettings } from "./transfers";
import type { PriceLine, PriceSettings } from "./prices";
import { WON_PER_M } from "../../shared/money";
import season2027 from "../../data/lck/season-2027.json";

/** An amount in millions, as whole won. */
export const m = (millions: number) => Math.round(millions * WON_PER_M);

export const TRANSFER_SETTINGS: TransferSettings = season2027.settings.transfers;

/** The Carry's multiplier. */
export const CARRY_MULTIPLIER = season2027.settings.carryMultiplier;

/** A confirmed transfer; prices in won, 5 a pick unless given. */
export const confirmed = (out: Pick, pickIn: Pick, prices: { outPrice?: number; inPrice?: number } = {}): ConfirmedTransfer =>
  ({ out, in: pickIn, outPrice: prices.outPrice ?? 5, inPrice: prices.inPrice ?? 5 });

/** `count` confirmed transfers, none netting with another; who moves doesn't matter to the count. */
export const confirmedTransfers = (count: number): ConfirmedTransfer[] =>
  Array.from({ length: count }, (_, i) => confirmed(player(`out${i}`, "t1", "mid"), player(`in${i}`, "gen", "mid")));

export const player = (id: string, teamId: string, role: PlayerRole): Pick => ({ id, teamId, role });
export const coach = (teamId: string): Pick => ({ id: teamId, teamId, role: "coach" });

/** The season file's squad rules. */
export const REGULAR_SETTINGS: SquadSettings = season2027.settings.squad;

export const zeus = player("zeus", "hle", "top");
export const oner = player("oner", "t1", "jungle");
export const chovy = player("chovy", "gen", "mid");
export const gumayusi = player("gumayusi", "hle", "bot");
export const keria = player("keria", "t1", "support");
export const ruler = player("ruler", "gen", "bot");
export const ktCoach = coach("kt");
export const bdd = player("bdd", "kt", "mid");
export const lucid = player("lucid", "dk", "jungle");

// Picks outside the valid squad.
export const faker = player("faker", "t1", "mid");
export const showmaker = player("showmaker", "dk", "mid");
export const peyz = player("peyz", "dk", "bot");
export const canyon = player("canyon", "dk", "jungle");
export const doran = player("doran", "t1", "top");

/** A valid squad under REGULAR_SETTINGS: two from each of HLE, T1, GEN and KT, one from DK. */
export function validSquad(): Squad {
  return {
    starters: [
      { slot: "top", pick: zeus },
      { slot: "jungle", pick: oner },
      { slot: "mid", pick: chovy },
      { slot: "bot", pick: gumayusi },
      { slot: "support", pick: keria },
      { slot: "flex", pick: ruler },
      { slot: "coach", pick: ktCoach },
    ],
    bench: [bdd, lucid],
  };
}

/** The squad with one starter slot's pick swapped. */
export function withStarter(squad: Squad, slot: StarterSlot, pick: Pick): Squad {
  return { ...squad, starters: squad.starters.map((s) => (s.slot === slot ? { ...s, pick } : s)) };
}

/** The valid squad with T1's coach and Faker at mid: four from T1. */
export function fourFromT1(): Squad {
  return withStarter(withStarter(validSquad(), "coach", coach("t1")), "mid", faker);
}

/** A number per pick, keyed by `pickKey`: prices or points. */
export function byPick(entries: readonly (readonly [Pick, number])[]): Map<string, number> {
  return new Map(entries.map(([pick, n]) => [pickKey(pick), n]));
}

/** The `pickKey`s of everyone in the squad who played, all but `sitOut`. */
export function playedExcept(squad: Squad, ...sitOut: Pick[]): Set<string> {
  const out = new Set(sitOut.map(pickKey));
  return new Set(allPicks(squad).map(pickKey).filter((key) => !out.has(key)));
}

/** spec/02's approved formula and moves (The formula; Price moves), in won. */
export const PRICE_SETTINGS: PriceSettings = season2027.settings.prices;

/** A line where a player scoring 10 a series on the best team is the top, and a coach scoring 10 the coaches' top. */
export const PRICE_LINE: PriceLine = { ownLow: 0, ownHigh: 10, teamLow: 0, teamHigh: 1, coachLow: 0, coachHigh: 10, topBlend: 1 };

/** A split's price line on PRICE_LINE, every team in season-2027.json at full strength. */
export const fullStrengthLine = (split: number) => ({
  split,
  line: PRICE_LINE,
  teamShares: [...new Set(season2027.prices[0]!.picks.map((p) => p.team))].map((team) => ({ team, share: 1 })),
});
