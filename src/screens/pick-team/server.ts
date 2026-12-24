// The server's week (convex/squads/weekStore.ts's myWeek) as Pick Team's shapes, and the page's team as Save
// sends it. Pure, so each is tested without a deployment.
import type { FunctionArgs } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import { freesTransfers } from "../../../convex/squads/buffs";
import { allPicks, type StarterSlot } from "../../../convex/squads/squad";
import { BUFF_DOES } from "../../fixtures/week3";
import { momentIn, ownOf, refusalLine, weekLine, WON_PER_M } from "../../parts";
import { BENCH_SLOTS, isBench, RIFT_SLOT_OF, SQUAD_SLOTS, STARTER_SLOT_OF, type SquadSlot } from "../../rift";
import { heldOf, pageId, placesOf, weekFacts, type OnSale, type Refusal, type ServerWeek } from "../../server/week";
import type { PickPlayer, PickTeamData } from "./fixtures";
import type { PickTeam } from "./model";
import { SAVE_FAILED, SAVE_REFUSED, savesTill } from "./words";

/** What Save sends beside the season and the week. */
type SentTeam = Omit<FunctionArgs<typeof api.squads.weekStore.saveTeam>, "competition" | "year" | "gameweek">;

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
 * buffs played here: Remake is Transfers' (spec/06, The buffs). No figures or news on a player yet, and no series: the server keeps none of them to read.
 */
export function dataOf(week: ServerWeek, onSale: OnSale, zone: string): PickTeamData {
  const players = heldOf(week, onSale).map(({ pick, name, price }): PickPlayer => ({
    id: pageId(pick), name, team: pick.teamId, role: RIFT_SLOT_OF[pick.role], priceM: price / WON_PER_M, stats: null,
  }));
  const { split, ...facts } = weekFacts(week, zone);
  return {
    ...facts,
    week: weekLine(split, week.gameweek),
    players: Object.fromEntries(players.map((p) => [p.id, p])),
    series: [],
    buffs: week.buffs.filter((buff) => !freesTransfers(buff)).map(({ name, effect, playedIn }) => ({ name, does: doesOf(name), here: effect, ...(playedIn !== null && { playedWeek: playedIn }) })),
  };
}

/** Why the server refused a save, in the manager's zone. */
export const refusedLine = (refusal: Refusal, zone: string) =>
  refusal.rule === "tooManyWrites" ? savesTill(momentIn(refusal.retryAt, zone)) : refusalLine(refusal, SAVE_REFUSED, SAVE_FAILED);
