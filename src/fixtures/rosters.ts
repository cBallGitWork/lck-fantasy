// The LCK teams' rosters as the pictures share them: 2026's, a placeholder until real data. Each in
// role order, Top to Support then the coach, by game name.
import type { TeamCode } from "./competition";
import { statsOf } from "./players";

export const ROSTERS: Record<TeamCode, readonly string[]> = {
  T1: ["Doran", "Oner", "Faker", "Peyz", "Keria", "kkOma"],
  GEN: ["Kiin", "Canyon", "Chovy", "Ruler", "Duro", "Ryu"],
  HLE: ["Zeus", "Kanavi", "Zeka", "Gumayusi", "Delight", "Homme"],
  DK: ["Siwoo", "Lucid", "ShowMaker", "Aiming", "BeryL", "cvMax"],
  KT: ["PerfecT", "Cuzz", "Bdd", "deokdam", "Peter", "Score"],
  DNS: ["DuDu", "Pyosik", "BuLLDoG", "Berserker", "Life", "Ssong"],
  NS: ["Kingen", "Sponge", "Scout", "Taeyoon", "Lehends", "DanDy"],
  KRX: ["Rich", "Willer", "ucal", "Hype", "Andil", "Joker"],
  BRO: ["Casting", "GIDEON", "Clozer", "Teddy", "Pollu", "Edgar"],
  BFX: ["Clear", "Raptor", "VicLa", "Diable", "Kellin", "Mowgli"],
};

/** T1's prices in m, in roster order, the coach's last: Stats' prices, as the LCK hub's and the coach card's Roster tab show them. */
export const T1_PRICES_M: readonly number[] = ROSTERS.T1.map((name) => statsOf(name).priceM);

const TEAM_OF = new Map(Object.entries(ROSTERS).flatMap(([team, roster]) => roster.map((name) => [name, team as TeamCode])));

/** A rostered player's or coach's team; a name off every roster is a broken fixture. */
export function teamOf(name: string): TeamCode {
  const team = TEAM_OF.get(name);
  if (team === undefined) throw new Error(`${name} is on no LCK roster`);
  return team;
}
