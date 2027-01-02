// The manager's open week as the server reads it (convex/squads/weekStore.ts's myWeek), in the shapes the
// squad pages share. Pure, so each is tested without a deployment.
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import type { WeekRefusal } from "../../convex/squads/weekStore";
import type { WriteRefusal } from "../../convex/signIn/writeLimits";
import { COACH_KEY_PREFIX, pickKey, type Pick, type Squad } from "../../convex/squads/squad";
import { REGION, SEASON_DATA } from "../../shared/region";
import { cardGo } from "../paths";
import { BUFF_DOES } from "../fixtures/week3";
import { momentIn, ownOf } from "../parts";
import { BENCH_SLOTS, RIFT_SLOT_OF, type SquadSlot } from "../rift";

/** A manager's open week. */
export type ServerWeek = NonNullable<FunctionReturnType<typeof api.squads.weekStore.myWeek>>;
/** When shut transfers or picking open, by the page's clock `at`: null once that has passed, though the server's last
 *  answer, read before then, still has them shut (a query doesn't run again as time passes). */
export const stillShutTill = (opensAt: number | null, at: number): number | null => (opensAt !== null && at < opensAt ? opensAt : null);
/** Whether the manager must pick a new team before anything else: none is saved for this split and its transfers have
 *  opened by the page's clock `at`, or it is a week he has already missed one for, the hour it loads included (spec/03). */
export const needsNewTeam = ({ startsAnew, transfers: { opensAt, opensSplit } }: ServerWeek, at: number) => startsAnew && (stillShutTill(opensAt, at) === null || !opensSplit);
/** The players on sale this week with their prices and names, and an LEC player's nationality (convex/signIn/frontDoor.ts). */
export type OnSale = readonly (Pick & { won: number; name: string; nationality?: string })[];
/** Why a save, a confirm or an undo was refused, by its rule. */
export type Refusal = WeekRefusal | WriteRefusal;

/** A key's own id, as a squad's picks and a series' both name him: `Faker` of `player:Faker`. */
export const idOfKey = (key: string) => key.slice(key.indexOf(":") + 1);

/** A pick's id on a page and in an address: `faker`; a coach's is his team's, `t1`. */
export const pageId = (pick: Pick) => pick.id.toLowerCase();

/** The card a pick's key opens: a player's, or his team's coach's. */
export const cardOfKey = (key: string) => cardGo(idOfKey(key).toLowerCase(), key.startsWith(COACH_KEY_PREFIX));

/** The pick in each of the nine places. */
export function placesOf({ starters, bench }: Squad): Record<SquadSlot, Pick> {
  return Object.fromEntries([
    ...starters.map(({ slot, pick }) => [RIFT_SLOT_OF[slot], pick]),
    ...bench.map((pick, i) => [BENCH_SLOTS[i], pick]),
  ]) as Record<SquadSlot, Pick>;
}

/** Each of the nine with what he sells for and cost (null on a wiped team), and his name and price on the list: one who has left it since goes by his handle, at what he sells for. */
export function heldOf({ sells }: ServerWeek, onSale: OnSale) {
  const listed = new Map(onSale.map((pick) => [pickKey(pick), pick]));
  return sells.map((held) => {
    const now = listed.get(pickKey(held));
    return { pick: held as Pick, sellsFor: held.won, paid: held.paid, name: now?.name ?? held.id, price: now?.won ?? held.won };
  });
}

/** What a buff does, by its name in the season's data. */
export function doesOf(name: string): string {
  const does = ownOf<string>(BUFF_DOES, name);
  if (does === undefined) console.error(`Flol has no words for the buff ${name}.`);
  return does ?? "";
}

/** A split's name in the season's data. */
export const splitName = (split: number) => SEASON_DATA.splits.find((one) => one.number === split)?.name ?? REGION.name;

/** What a page's title line says of the week: whose team, and the two deadlines in `zone`. */
export function weekFacts(week: ServerWeek, zone: string) {
  const deadlineAt = (at: number) => ({ local: momentIn(at, zone), at: new Date(at).toISOString() });
  return {
    account: week.teamName,
    deadline: { ...deadlineAt(week.deadline), countdown: "" },
    nextDeadline: week.nextDeadline === null ? null : deadlineAt(week.nextDeadline),
  };
}
