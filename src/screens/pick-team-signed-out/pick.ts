// The front door's rules (spec/09, Picking as a guest): a guest picks nine into an empty squad, each
// pick to his own role's slot, then the Flex, then the bench, within the team cap; Auto-fill fills
// the rest; Save team is offered once all nine are picked, within the team cap and the budget.
import type { PlayerNews } from "../../parts";
import { autoFill, NoLegalFill, randomChooser } from "../../../convex/signIn/autoFill";
import { budgetProblems, priciestStarter, type Prices } from "../../../convex/squads/budget";
import { allPicks, pickKey, picksPerTeam, PLAYER_ROLES, squadProblems, type Pick, type PlayerRole, type Squad, type SquadSettings, type StarterSlot } from "../../../convex/squads/squad";
import type { SeasonStats } from "../../../convex/gameweeks/weekStats";
import type { FrontDoorPick } from "../../../convex/signIn/frontDoor";
import { formatWon, teamFull } from "../../parts";
import { headsById } from "../../server/card";
import { pageId } from "../../server/week";
import { BENCH_SLOTS, isBench, LINEUP_ORDER, RIFT_SLOT_OF, ROLE_NAME, riftMins, roleShort, roleShortfall, squadSize, STARTER_SLOT_OF, type PersonRole, type SquadSlot } from "../../rift";
import { addedFor, onlyLeft, WORDS, toPick } from "./words";

/** A player or coach the list offers. A coach is his team's pick (spec/01), shown by his name. Points
 *  are null before his first game, Owned % before the first deadline (spec/09; Craig, 24 Dec 2026). */
export interface GuestPlayer {
  name: string;
  /** How the server keys a player, where he was renamed since (Craig, 8 Dec 2026, #685); his name otherwise. */
  id?: string;
  team: string;
  role: PersonRole;
  priceWon: number;
  points: number | null;
  ownedPct: number | null;
  /** An admin's flag on him, while it stands (spec/12, News). */
  news?: PlayerNews;
  /** An LEC player's country, for his flag (spec/16, Flags). */
  nationality?: string;
}

/** The season's values the front door works from: data, never code (spec/10). */
export interface FrontDoorRules {
  squad: SquadSettings;
  budget: number | null;
  autoFillGap: number;
}

export const EMPTY_SQUAD: Squad = { starters: [], bench: [] };

/** A player's pick, as the server prices it: a player by handle, a coach by team (convex/world/season.ts). */
export const pickOf = (p: GuestPlayer): Pick => ({ id: p.role === "coach" ? p.team : (p.id ?? p.name), teamId: p.team, role: STARTER_SLOT_OF[p.role] });

/** A pick the server lists (convex/signIn/frontDoor.ts) as the list shows it: under the name the
 *  server gives, a renamed player's new one, a coach his team's code; no points or Owned % (`guestPlayersOf` adds them). */
export const guestPlayerOf = (pick: FrontDoorPick): GuestPlayer => ({
  name: pick.name,
  id: pick.id,
  team: pick.teamId,
  role: RIFT_SLOT_OF[pick.role],
  priceWon: pick.won,
  points: null,
  ownedPct: null,
  ...(pick.nationality !== undefined && { nationality: pick.nationality }),
});

/** Every pick the server lists, each with his season points and Owned % off Stats' season (`seasonStats`), as
 *  Transfers shows them (#678): none before his first game or the first deadline, nor for a season not stored. */
export function guestPlayersOf(picks: readonly FrontDoorPick[], stats: SeasonStats | null): GuestPlayer[] {
  const heads = headsById(stats);
  return picks.map((pick) => {
    const head = heads.get(pageId(pick));
    return { ...guestPlayerOf(pick), points: head?.season.points ?? null, ownedPct: head?.ownedPct ?? null };
  });
}

/** The listed player a card's id names, as the list's rows open their cards: `chovy`, a coach `t1`. */
export const listedAs = (players: readonly GuestPlayer[], id: string | undefined) => (id === undefined ? undefined : players.find((p) => pageId(pickOf(p)) === id));

/** A listed player's own key, among everyone the list holds. */
export const listKey = ({ role, team, name }: GuestPlayer) => `${role}:${team}:${name}`;

/** Every listed pick's price, keyed as the rules key them. */
export const pricesOf = (players: readonly GuestPlayer[]): Prices => new Map(players.map((p) => [pickKey(pickOf(p)), p.priceWon]));

/** Who Save team would make Captain of the squad as it stands, his pick's key: the priciest starting player, never the
 *  coach, the first in slot order on a tie (spec/09); nobody before one is picked. */
export function captainOf(squad: Squad, players: readonly GuestPlayer[]): string | undefined {
  const dearest = priciestStarter(squad, pricesOf(players));
  return dearest && pickKey(dearest);
}

/** Who holds each of the nine places; an empty place is absent. */
export function holders(squad: Squad, players: readonly GuestPlayer[]): Partial<Record<SquadSlot, GuestPlayer>> {
  const byKey = new Map(players.map((p) => [pickKey(pickOf(p)), p]));
  const held: Partial<Record<SquadSlot, GuestPlayer>> = {};
  for (const { slot, pick } of squad.starters) held[RIFT_SLOT_OF[slot]] = byKey.get(pickKey(pick));
  squad.bench.forEach((pick, i) => (held[BENCH_SLOTS[i]!] = byKey.get(pickKey(pick))));
  return held;
}

/** The squad as today's list has it: a pick no longer listed has left, so his place is empty and the
 *  rest stay (spec/09, Picking as a guest); one who has changed team since counts for his team now. */
export function stillListed(squad: Squad, players: readonly GuestPlayer[]): Squad {
  const listed = new Map(players.map(pickOf).map((pick) => [pickKey(pick), pick]));
  const today = (pick: Pick) => {
    const now = listed.get(pickKey(pick));
    return now === undefined ? [] : [now];
  };
  return { starters: squad.starters.flatMap(({ slot, pick }) => today(pick).map((now) => ({ slot, pick: now }))), bench: squad.bench.flatMap(today) };
}

/** The kept squad, or none of it where today's list makes it impossible (spec/09, Picking as a guest; Craig, 8 Dec 2026):
 *  more in a place than it holds, such as 12 starters, a pick in a place his role can't fill, or one picked twice. */
export function possible(kept: Squad, players: readonly GuestPlayer[], settings: SquadSettings): Squad {
  const broken = squadProblems(stillListed(kept, players), settings).filter(
    (problem) => problem.rule === "wrongRole" || problem.rule === "pickedTwice" || (problem.rule === "slotCount" && problem.actual > problem.expected),
  );
  if (broken.length === 0) return kept;
  console.error("The kept guest squad can't be a squad, so the pick starts fresh:", broken);
  return EMPTY_SQUAD;
}

/** How many places are still empty. */
export const leftToPick = (squad: Squad, settings: SquadSettings) => squadSize(settings) - allPicks(squad).length;

/** Whether a pick is in the squad already. */
export const isPicked = (squad: Squad, pick: Pick) => allPicks(squad).some((held) => pickKey(held) === pickKey(pick));

/** Everyone not picked yet. */
export const unpicked = (squad: Squad, players: readonly GuestPlayer[]) => players.filter((p) => !isPicked(squad, pickOf(p)));

export type Picked = { squad: Squad; news: string } | { refused: string };

const emptyIn = (squad: Squad, settings: SquadSettings, slot: StarterSlot) => settings.starterSlots[slot] - squad.starters.filter((s) => s.slot === slot).length;

/** Why the squad can no longer reach a role's minimum (spec/01, The squad), or nothing: each empty role slot
 *  will hold its own role, so a role still short needs more than the empty Flex and bench places can take. */
function roleBlock(squad: Squad, settings: SquadSettings): string | undefined {
  const mins = riftMins(settings.minPerRole);
  const coming = PLAYER_ROLES.flatMap((role) => Array<PersonRole>(Math.max(0, emptyIn(squad, settings, role))).fill(RIFT_SLOT_OF[role]));
  const short = roleShortfall([...allPicks(squad).map((pick) => RIFT_SLOT_OF[pick.role]), ...coming], mins);
  const open = emptyIn(squad, settings, "flex") + settings.benchSize - squad.bench.length;
  return short.first && short.total > open ? roleShort(short.first, mins[short.first]) : undefined;
}

/** The squad with a bench player, else the Flex, moved up to his own role's empty slot and `pick` in the place he left;
 *  null where nobody can move. */
function movedUp(squad: Squad, pick: Pick, filled: (slot: StarterSlot) => boolean): { squad: Squad; moved: Pick } | null {
  const canMove = (held: Pick) => !filled(held.role);
  const up = (moved: Pick) => ({ slot: moved.role, pick: moved });
  const onBench = squad.bench.find(canMove);
  if (onBench) return { moved: onBench, squad: { starters: [...squad.starters, up(onBench)], bench: squad.bench.map((held) => (held === onBench ? pick : held)) } };
  const flex = squad.starters.find((s) => s.slot === "flex" && canMove(s.pick));
  return flex ? { moved: flex.pick, squad: { ...squad, starters: [...squad.starters.map((s) => (s === flex ? { ...s, pick } : s)), up(flex.pick)] } } : null;
}

/** A `+`: the player goes to his role's slot, else the Flex, else the bench, else the place of one who can move up to his
 *  own role's empty slot; refused, saying why, past the team cap, with no place he fits, or where a role could then never
 *  reach its minimum (front door picture: as Transfers). `nameOf` names who moved. */
export function add(squad: Squad, player: GuestPlayer, settings: SquadSettings, nameOf: (pick: Pick) => string = ({ id }) => id): Picked {
  const pick = pickOf(player);
  const cap = settings.teamCap;
  if (cap !== null && (picksPerTeam(allPicks(squad)).get(pick.teamId) ?? 0) >= cap) return { refused: teamFull(cap, pick.teamId) };
  const filled = (slot: StarterSlot) => emptyIn(squad, settings, slot) <= 0;
  const news = `${player.name} ${WORDS.added}`;
  if (pick.role === "coach") {
    return filled("coach") ? { refused: WORDS.oneCoach } : { squad: { ...squad, starters: [...squad.starters, { slot: "coach", pick }] }, news };
  }
  const into = (next: Squad, said = news): Picked => {
    const why = roleBlock(next, settings);
    return why ? { refused: why } : { squad: next, news: said };
  };
  const slot = [pick.role as PlayerRole, "flex" as const].find((s) => !filled(s));
  if (slot) return into({ ...squad, starters: [...squad.starters, { slot, pick }] });
  if (squad.bench.length < settings.benchSize) return into({ ...squad, bench: [...squad.bench, pick] });
  const room = movedUp(squad, pick, filled);
  if (room) return into(room.squad, addedFor(player.name, nameOf(room.moved), ROLE_NAME[RIFT_SLOT_OF[room.moved.role]]));
  const empty = LINEUP_ORDER.filter((place) => !squad.starters.some((s) => RIFT_SLOT_OF[s.slot] === place));
  return { refused: empty.length > 0 ? onlyLeft(empty.map((place) => ROLE_NAME[place])) : WORDS.noRoom };
}

/** `×` on a picked tile: that place is empty again. */
export function removeAt(squad: Squad, slot: SquadSlot): Squad {
  const bench = BENCH_SLOTS.indexOf(slot as (typeof BENCH_SLOTS)[number]);
  if (bench >= 0) return { ...squad, bench: squad.bench.filter((_, i) => i !== bench) };
  return { ...squad, starters: squad.starters.filter((s) => RIFT_SLOT_OF[s.slot] !== slot) };
}

/** `×` on a picked player's row in the list: his place is empty again, as `×` on it in the squad leaves it. */
export const removePick = (squad: Squad, pick: Pick): Squad => ({
  starters: squad.starters.filter((s) => pickKey(s.pick) !== pickKey(pick)),
  bench: squad.bench.filter((held) => pickKey(held) !== pickKey(pick)),
});

/** Auto-fill: the empty places filled at random, close to the budget (convex/signIn/autoFill.ts). When no
 *  legal squad fits the money left, the squad comes back as it was (spec/09; Craig, 23 Dec 2026), as it
 *  does when it is already over the team cap. */
export function autoFilled(squad: Squad, players: readonly GuestPlayer[], rules: FrontDoorRules, random: () => number = Math.random): Squad {
  try {
    return autoFill(squad, players.map(pickOf), pricesOf(players), rules.squad, { budget: rules.budget, gap: rules.autoFillGap }, randomChooser(random));
  } catch (error) {
    if (error instanceof NoLegalFill) return squad;
    throw error;
  }
}

/** The bank: the budget less what the squad costs; below zero when over. Null with no budget. */
export function bankOf(squad: Squad, players: readonly GuestPlayer[], budget: number | null): number | null {
  if (budget === null) return null;
  const prices = pricesOf(players);
  return allPicks(squad).reduce((left, pick) => left - (prices.get(pickKey(pick)) ?? 0), budget);
}

/** The team with the most picks, and how many; no team and 0 with none picked. The coach counts (spec/01). */
export function mostFromATeam(squad: Squad): { team: string | null; most: number } {
  const counts = [...picksPerTeam(allPicks(squad))].sort((a, b) => b[1] - a[1]);
  const [team, most] = counts[0] ?? [null, 0];
  return { team, most };
}

/** Whether the nine fitted as he landed back from Save team's sign-in: settled on the first draw signing up, then kept,
 *  so a squad fixed later waits for Save team (spec/09: sign-up is asked on Save, once the squad is valid). Null until he lands. */
export const fittedOnLanding = (fitted: boolean | null, signingUp: boolean, fits: boolean): boolean | null => fitted ?? (signingUp ? fits : null);

/** Why Save team is off, for the bar: `Max 2 from T1` once a kept player's move put it over the cap, places
 *  still empty or not (spec/01, The coach; Craig, 23 Dec 2026), `5 to pick`, or `0.3m over` after the money sign (spec/09); none when it can save. */
export function saveBlock(squad: Squad, players: readonly GuestPlayer[], rules: FrontDoorRules): string | undefined {
  const overCap = squadProblems(squad, rules.squad).find((problem) => problem.rule === "overTeamCap");
  if (overCap) return teamFull(overCap.cap, overCap.teamId);
  const roleShortNow = roleBlock(squad, rules.squad);
  if (roleShortNow) return roleShortNow;
  const left = leftToPick(squad, rules.squad);
  if (left > 0) return toPick(left);
  const [over] = budgetProblems(squad, pricesOf(players), rules.budget);
  if (over?.rule === "overBudget") return `${formatWon(over.cost - over.budget)} ${WORDS.over}`;
  return undefined;
}

/** The role filter an empty slot sets: its own role, or every role for the Flex and the bench. */
export const filterFor = (slot: SquadSlot): PersonRole | null => (isBench(slot) || slot === "flex" ? null : slot);
