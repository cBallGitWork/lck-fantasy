// A squad's shape (spec/01-squad-and-slots.md): which slots it has, who may fill them, and the cap
// on picks from one team. The sizes and the cap are the competition's settings, never code.
import { v } from "convex/values";
import { literals } from "../helpers";

/** LoL's five roles: a rule of the sport, like FPL's four positions (docs/data-model.md). */
export const PLAYER_ROLES = ["top", "jungle", "mid", "bot", "support"] as const;
export type PlayerRole = (typeof PLAYER_ROLES)[number];

/** A pick's listed role on its team's roster. A coach pick is the team itself. */
export type Role = PlayerRole | "coach";
export type StarterSlot = PlayerRole | "flex" | "coach";
/** Any seat in a squad. */
export type AnySlot = StarterSlot | "bench";

/** One pick. `id` is the player's, or for a coach the team's: the pick is the team, not the
 *  person, so a new head coach changes no pick (spec/01, The coach). */
export interface Pick {
  id: string;
  teamId: string;
  /** The role on the roster, not the one played on the day (spec/01, Roles). */
  role: Role;
}

export interface SquadPick {
  slot: StarterSlot;
  pick: Pick;
}

/** A pick in a gameweek's scoring line-up: a starter, or a bench player when the bench scores. */
export interface ScoringPick {
  slot: AnySlot;
  pick: Pick;
}

export interface Squad {
  starters: SquadPick[];
  /** In bench order: the first is bench 1. */
  bench: Pick[];
}

export interface SquadSettings {
  /** How many of each starter slot a squad has. */
  starterSlots: Record<StarterSlot, number>;
  benchSize: number;
  /** The fewest players of each role a squad holds, wherever they sit (spec/01, The squad). */
  minPerRole: Record<PlayerRole, number>;
  /** The most picks from one team, the coach included; null for no cap. */
  teamCap: number | null;
}

export type SquadProblem =
  | { rule: "slotCount"; slot: AnySlot; expected: number; actual: number }
  | { rule: "wrongRole"; slot: AnySlot; pickId: string }
  | { rule: "pickedTwice"; pickId: string }
  | { rule: "roleShort"; role: PlayerRole; min: number; actual: number }
  | { rule: "overTeamCap"; teamId: string; cap: number; actual: number };

export const STARTER_SLOTS = [...PLAYER_ROLES, "flex", "coach"] as const satisfies readonly StarterSlot[];

/** A pick and a squad as a call sends them: the argument checks for `Pick` and `Squad`. */
export const pickArg = v.object({ id: v.string(), teamId: v.string(), role: literals([...PLAYER_ROLES, "coach"]) });
export const squadArg = v.object({ starters: v.array(v.object({ slot: literals(STARTER_SLOTS), pick: pickArg })), bench: v.array(pickArg) });
/** A squad as placed with its armband (`Armband`, carry.ts): a confirm keeps the week before it, for its Undo (spec/03). */
export const placedWeekArg = v.object({ squad: squadArg, armband: v.object({ captain: v.string(), secondCaptain: v.optional(v.string()) }) });

/** Whether a pick of `role` may fill `slot`: its own role, a player in the flex, a coach in the
 *  coach slot, and only players on the bench (spec/01: there is no bench coach). */
export function fitsSlot(role: Role, slot: AnySlot): boolean {
  if (slot === "flex" || slot === "bench") return role !== "coach";
  return role === slot;
}

/** Every rule the squad breaks; empty when it is valid. */
export function squadProblems(squad: Squad, settings: SquadSettings): SquadProblem[] {
  const problems: SquadProblem[] = [];

  for (const slot of STARTER_SLOTS) {
    const actual = squad.starters.filter((starter) => starter.slot === slot).length;
    const expected = settings.starterSlots[slot];
    if (actual !== expected) problems.push({ rule: "slotCount", slot, expected, actual });
  }
  if (squad.bench.length !== settings.benchSize) {
    problems.push({ rule: "slotCount", slot: "bench", expected: settings.benchSize, actual: squad.bench.length });
  }

  for (const { slot, pick } of squad.starters) {
    if (!fitsSlot(pick.role, slot)) problems.push({ rule: "wrongRole", slot, pickId: pick.id });
  }
  for (const pick of squad.bench) {
    if (!fitsSlot(pick.role, "bench")) problems.push({ rule: "wrongRole", slot: "bench", pickId: pick.id });
  }

  const picks = allPicks(squad);
  problems.push(...roleShortfalls(picks, settings));
  problems.push(...pickedTwice(picks));

  if (settings.teamCap !== null) {
    for (const [teamId, actual] of picksPerTeam(picks)) {
      if (actual > settings.teamCap) problems.push({ rule: "overTeamCap", teamId, cap: settings.teamCap, actual });
    }
  }
  return problems;
}

/** Each pick held a second time among the picks. */
export function pickedTwice(picks: readonly Pick[]): SquadProblem[] {
  const seen = new Set<string>();
  return picks.flatMap((pick) => {
    const key = pickKey(pick);
    if (seen.has(key)) return [{ rule: "pickedTwice" as const, pickId: pick.id }];
    seen.add(key);
    return [];
  });
}

/** Each role the picks hold fewer of than the minimum: one of each role, past that roles are free
 *  (spec/01, The squad). */
export function roleShortfalls(picks: Pick[], settings: SquadSettings): SquadProblem[] {
  return PLAYER_ROLES.flatMap((role) => {
    const min = settings.minPerRole[role];
    const actual = picks.filter((pick) => pick.role === role).length;
    return actual < min ? [{ rule: "roleShort" as const, role, min, actual }] : [];
  });
}

/** A pick's key, apart from a player and a team sharing an id: prices and ownership are keyed by it. */
export function pickKey(pick: Pick): string {
  return pick.role === "coach" ? coachKey(pick.id) : playerKey(pick.id);
}

export function playerKey(playerId: string): string {
  return `player:${playerId}`;
}

/** What every coach's `pickKey` starts with. */
export const COACH_KEY_PREFIX = "coach:";

export function coachKey(teamCode: string): string {
  return `${COACH_KEY_PREFIX}${teamCode}`;
}

export function allPicks(squad: Squad): Pick[] {
  return [...squad.starters.map((starter) => starter.pick), ...squad.bench];
}

/** The starters who are players, the five roles and the flex: never the coach. */
export function startingPlayers(squad: Squad): Pick[] {
  return squad.starters.filter((starter) => starter.slot !== "coach").map((starter) => starter.pick);
}

/** Every pick's `pickKey` in the squad. */
export function pickKeysOf(squad: Squad): Set<string> {
  return new Set(allPicks(squad).map(pickKey));
}

/** Each pick as its team's roster lists him, keyed by `pickKey`: the season's prices name each pick's
 *  team and role, so a call never does (spec/01, Roles). */
export type Roster = ReadonlyMap<string, Pick>;

/** Each pick whose team or role isn't the one the roster lists for him, or who isn't on it at all:
 *  Faker sent as Gen.G's, or as a bot laner. */
export function offRoster(picks: readonly Pick[], roster: Roster): Pick[] {
  return picks.filter((pick) => {
    const listed = roster.get(pickKey(pick));
    return listed === undefined || listed.teamId !== pick.teamId || listed.role !== pick.role;
  });
}

/** The squad with each pick on the team the roster lists him with now, every pick in his seat: a
 *  player who moved team mid-split counts towards his new team's cap, even over it (spec/01; Craig,
 *  8 Dec 2026). A pick the roster no longer lists keeps the team he was stored with. */
export function onRoster(squad: Squad, roster: Roster): Squad {
  const now = (pick: Pick): Pick => {
    const listed = roster.get(pickKey(pick));
    return listed === undefined ? pick : { ...pick, teamId: listed.teamId };
  };
  return { starters: squad.starters.map(({ slot, pick }) => ({ slot, pick: now(pick) })), bench: squad.bench.map(now) };
}

/** How many picks each team fills, the coach counting as one (spec/01, The coach). */
export function picksPerTeam(picks: Pick[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const pick of picks) counts.set(pick.teamId, (counts.get(pick.teamId) ?? 0) + 1);
  return counts;
}
