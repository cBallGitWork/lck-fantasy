// The roles and lineup slots, named once (spec/01; plate.md, Card view). Their names are words.ts's.

import type { SquadSettings, StarterSlot } from "../../convex/squads/squad";
import { sum } from "../../shared/sum";
import { SEASON_DATA } from "../../shared/region";

export type RoleKey = "top" | "jng" | "mid" | "bot" | "sup";
export type SlotKey = RoleKey | "flex" | "coach";
/** The role a player plays, or coach. */
export type PersonRole = RoleKey | "coach";
/** The squad's two bench places, after the seven starters (spec/01). */
type BenchSlot = "bench1" | "bench2";
export const BENCH_SLOTS: readonly BenchSlot[] = ["bench1", "bench2"];
/** Any of the nine places in a squad. */
export type SquadSlot = SlotKey | BenchSlot;
export const isBench = (slot: SquadSlot | undefined): slot is BenchSlot => slot === "bench1" || slot === "bench2";

/** The five player roles, in lineup order. */
export const ROLE_KEYS: readonly RoleKey[] = ["top", "jng", "mid", "bot", "sup"];

/** The five player roles, then the coach. */
export const PERSON_ROLES: readonly PersonRole[] = [...ROLE_KEYS, "coach"];

/** The seven starters in the LCK broadcast's lineup order. */
export const LINEUP_ORDER: readonly SlotKey[] = [...ROLE_KEYS, "flex", "coach"];

/** The nine places in squad order: the starters, then the bench. */
export const SQUAD_SLOTS: readonly SquadSlot[] = [...LINEUP_ORDER, ...BENCH_SLOTS];

/** How many places a squad has: the starters' slots and the bench. */
export const squadSize = ({ starterSlots, benchSize }: Pick<SquadSettings, "starterSlots" | "benchSize">) => sum(Object.values(starterSlots)) + benchSize;

/** A squad's nine, as the season's data holds them. */
export const SQUAD_SIZE = squadSize(SEASON_DATA.settings.squad);

/** The server's starter slots, its roles among them, as the Rift's. */
export const RIFT_SLOT_OF = { top: "top", jungle: "jng", mid: "mid", bot: "bot", support: "sup", flex: "flex", coach: "coach" } as const satisfies Record<StarterSlot, SlotKey>;

/** The season's fewest of each role (spec/01, The squad), keyed by the Rift's roles. */
export const riftMins = (minPerRole: SquadSettings["minPerRole"]): Record<RoleKey, number> =>
  Object.fromEntries(Object.entries(minPerRole).map(([role, min]) => [RIFT_SLOT_OF[role as keyof typeof minPerRole], min])) as Record<RoleKey, number>;

/** The first role the players hold fewer of than its minimum, and how many more it needs; all of them, past what each role has. */
export function roleShortfall(roles: readonly (PersonRole | undefined)[], mins: Record<RoleKey, number>): { first: RoleKey | undefined; total: number } {
  const short = ROLE_KEYS.map((role) => [role, Math.max(0, mins[role] - roles.filter((held) => held === role).length)] as const).filter(([, n]) => n > 0);
  return { first: short[0]?.[0], total: sum(short.map(([, n]) => n)) };
}

/** The Rift's slots as the server's. */
export const STARTER_SLOT_OF = Object.fromEntries(Object.entries(RIFT_SLOT_OF).map(([starter, rift]) => [rift, starter])) as {
  [S in StarterSlot as (typeof RIFT_SLOT_OF)[S]]: S;
};

/** The role a Flex plays; every other slot, and the coach, plays none. */
export function flexPlays(slot: SquadSlot, role: PersonRole): RoleKey | undefined {
  return slot === "flex" && role !== "coach" ? role : undefined;
}
