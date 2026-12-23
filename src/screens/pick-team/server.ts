// The server's week (convex/squads/weekStore.ts's myWeek) as Pick Team's shapes, and the page's team as Save
// sends it. Pure, so each is tested without a deployment.
import type { FunctionArgs, FunctionReturnType } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import type { WeekRefusal } from "../../../convex/squads/weekStore";
import { allPicks, pickKey, type Pick, type Squad, type StarterSlot } from "../../../convex/squads/squad";
import type { WriteRefusal } from "../../../convex/signIn/writeLimits";
import { REGION, SEASON_DATA } from "../../../shared/region";
import { BUFF_DOES } from "../../fixtures/week3";
import { momentIn, ownOf, weekLine, WON_PER_M } from "../../parts";
import { BENCH_SLOTS, isBench, RIFT_SLOT_OF, SQUAD_SLOTS, STARTER_SLOT_OF, type SquadSlot } from "../../rift";
import type { PickPlayer, PickTeamData } from "./fixtures";
import type { PickTeam } from "./model";
import { SAVE_FAILED, SAVE_REFUSED, savesTill } from "./words";

/** A manager's open week, as the server reads it. */
export type ServerWeek = NonNullable<FunctionReturnType<typeof api.squads.weekStore.myWeek>>;
/** What Save sends beside the season and the week. */
type SentTeam = Omit<FunctionArgs<typeof api.squads.weekStore.saveTeam>, "competition" | "year" | "gameweek">;
/** The players on sale this week with their prices and names (convex/signIn/frontDoor.ts). */
export type OnSale = readonly (Pick & { won: number; name: string })[];

/** A pick's id on the page and in an address: `faker`; a coach's is his team's, `t1`. */
export const pageId = (pick: Pick) => pick.id.toLowerCase();

/** The pick in each of the nine places. */
function placesOf({ starters, bench }: Squad): Record<SquadSlot, Pick> {
  return Object.fromEntries([
    ...starters.map(({ slot, pick }) => [RIFT_SLOT_OF[slot], pick]),
    ...bench.map((pick, i) => [BENCH_SLOTS[i], pick]),
  ]) as Record<SquadSlot, Pick>;
}

/** The saved team as the page edits it. */
export function teamOf({ squad, armband, buff, buffs }: ServerWeek): PickTeam {
  const places = placesOf(squad);
  const played = buffs.find((one) => one.name === buff)?.effect;
  return {
    slots: Object.fromEntries(SQUAD_SLOTS.map((slot) => [slot, pageId(places[slot])])) as Record<SquadSlot, string>,
    captain: armband.captain.toLowerCase(),
    ...(armband.secondCaptain !== undefined && { secondCaptain: armband.secondCaptain.toLowerCase() }),
    ...(played && { buff: played }),
  };
}

/** The page's team as Save sends it: the squad the server gave, each pick where the page has him now. */
export function sentTeam(team: PickTeam, { squad, buffs }: ServerWeek): SentTeam {
  const byId = new Map(allPicks(squad).map((pick) => [pageId(pick), pick]));
  const pickOf = (id: string) => {
    const pick = byId.get(id);
    if (!pick) throw new Error(`${id} isn't in the squad the server gave.`);
    return pick;
  };
  return {
    squad: {
      starters: SQUAD_SLOTS.filter((slot) => !isBench(slot)).map((slot) => ({ slot: STARTER_SLOT_OF[slot] as StarterSlot, pick: pickOf(team.slots[slot]) })),
      bench: BENCH_SLOTS.map((slot) => pickOf(team.slots[slot])),
    },
    captain: pickOf(team.captain).id,
    ...(team.secondCaptain !== undefined && { secondCaptain: pickOf(team.secondCaptain).id }),
    buff: buffs.find((one) => one.effect === team.buff)?.name ?? null,
  };
}

/** What a buff does, by its name in the season's data. */
function doesOf(name: string): string {
  const does = ownOf<string>(BUFF_DOES, name);
  if (does === undefined) console.error(`Flol has no words for the buff ${name}.`);
  return does ?? "";
}

/**
 * The page's data: the nine at today's prices, under the names screens show, the deadline in `zone` and the
 * buffs. No figures or news on a player yet, and no series: the server keeps none of them to read.
 */
export function dataOf(week: ServerWeek, onSale: OnSale, zone: string): PickTeamData {
  const listed = new Map(onSale.map((pick) => [pickKey(pick), pick]));
  const players = week.sells.map((held): PickPlayer => {
    // One who has left the list since is still his: under his handle, at what he sells for.
    const now = listed.get(pickKey(held)) ?? { ...held, name: held.id };
    return { id: pageId(held), name: now.name, team: held.teamId, role: RIFT_SLOT_OF[held.role], priceM: now.won / WON_PER_M, stats: null };
  });
  const split = SEASON_DATA.splits.find((one) => one.number === week.split)?.name ?? REGION.name;
  const deadlineAt = (at: number) => ({ local: momentIn(at, zone), at: new Date(at).toISOString() });
  return {
    account: week.teamName,
    week: weekLine(split, week.gameweek),
    players: Object.fromEntries(players.map((p) => [p.id, p])),
    series: [],
    deadline: { ...deadlineAt(week.deadline), countdown: "" },
    nextDeadline: week.nextDeadline === null ? null : deadlineAt(week.nextDeadline),
    buffs: week.buffs.map(({ name, effect, playedIn }) => ({ name, does: doesOf(name), here: effect, ...(playedIn !== null && { playedWeek: playedIn }) })),
  };
}

/** A save's refusal, by its rule. */
export type Refusal = WeekRefusal | WriteRefusal;

/** Why the server refused a save, in the manager's zone; a rule only a transfer breaks reads as a failure, and is logged. */
export function refusedLine(refusal: Refusal, zone: string): string {
  if (refusal.rule === "tooManyWrites") return savesTill(momentIn(refusal.retryAt, zone));
  const line = ownOf<string>(SAVE_REFUSED, refusal.rule);
  if (line === undefined) console.error("Pick Team's save was refused:", refusal);
  return line ?? SAVE_FAILED;
}
