// The server's week (convex/squads/weekStore.ts's myWeek) as Pick Team's shapes, and the page's team as Save
// sends it. Pure, so each is tested without a deployment.
import type { FunctionArgs } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import type { WeekSeries } from "../../../convex/gameweeks/liveWeek";
import type { SeasonStats } from "../../../convex/gameweeks/weekStats";
import type { StoredNews } from "../../../convex/world/news";
import { freesTransfers } from "../../../convex/squads/buffs";
import { allPicks, type StarterSlot } from "../../../convex/squads/squad";
import { momentIn, refusalLine, WON_PER_M } from "../../parts";
import { BENCH_SLOTS, isBench, rankedAmong, RIFT_SLOT_OF, SQUAD_SLOTS, STARTER_SLOT_OF, type SquadSlot } from "../../rift";
import { buffsOf } from "../../server/buffs";
import { headsById, type CardHead } from "../../server/card";
import { known } from "../../server/liveWeek";
import { flagIn } from "../../server/news";
import { doesOf, heldOf, pageId, placesOf, weekFacts, type OnSale, type Refusal, type ServerWeek } from "../../server/week";
import type { PickPlayer, PickSeries, PickStats, PickTeamData } from "./fixtures";
import type { PickTeam } from "./model";
import { notSavedTill, SAVE_FAILED, SAVE_REFUSED, savesTill } from "./words";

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

/** His figures off his card's head; none for one the season no longer prices. */
const statsOf = (head: CardHead | undefined): PickStats | null =>
  head === undefined
    ? null
    : {
        among: rankedAmong(head.season.field, head.role),
        ownedPct: head.ownedPct,
        ownedRank: head.ownedPlace,
        season: head.season.points,
        seasonRank: head.season.place,
      };

/** The week's series with both sides known, in the order played, each at its day and time in `zone`. */
const seriesOf = (schedule: readonly WeekSeries[], zone: string): PickSeries[] =>
  [...schedule]
    .sort((a, b) => a.startsAt - b.startsAt)
    .flatMap(({ id, teams, startsAt }) =>
      known(teams) ? [{ id, day: momentIn(startsAt, zone, { time: false }), local: momentIn(startsAt, zone, { day: false }), home: teams[0], away: teams[1] }] : [],
    );

/**
 * The page's data: the nine at today's prices, under the names screens show, the deadline in `zone` and the
 * buffs, those played on Transfers apart (spec/06, The buffs). Each player's figures are his card's (#837), and
 * his Not starting flag where it holds for one of the week's series (Craig, 28 Dec 2026). The week's series are those
 * with both sides known.
 */
export function dataOf(week: ServerWeek, onSale: OnSale, { schedule, stats, news }: { schedule: readonly WeekSeries[]; stats: SeasonStats | null; news: readonly StoredNews[] }, zone: string): PickTeamData {
  const heads = headsById(stats);
  const players = heldOf(week, onSale).map(({ pick, name, price }): PickPlayer => {
    const id = pageId(pick);
    const role = RIFT_SLOT_OF[pick.role];
    const head = heads.get(id);
    const flagged = flagIn(news, pick, schedule, zone);
    return { id, name, team: pick.teamId, role, priceM: price / WON_PER_M, stats: statsOf(head), ...(head && head.moveM !== 0 && { priceMove: head.moveM }), ...(flagged && { news: flagged }) };
  });
  const { account, deadline, nextDeadline } = weekFacts(week, zone);
  const shutTill = shutTillOf(week);
  return {
    account,
    deadline,
    nextDeadline,
    weekNumber: week.gameweek,
    players: Object.fromEntries(players.map((p) => [p.id, p])),
    series: seriesOf(schedule, zone),
    buffs: week.buffs.filter((buff) => !freesTransfers(buff)).map(({ name, effect, playedIn }) => ({ name, does: doesOf(name), here: effect, ...(playedIn !== null && { playedWeek: playedIn }) })),
    onTransfers: buffsOf(week) ?? [],
    ...(shutTill !== null && { shutTill: momentIn(shutTill, zone, OPENING_DAY) }),
  };
}

/** A day as an opening is written: `15 Jul 8:45am`. */
const OPENING_DAY = { date: true, dayName: false } as const;

/** When a wiped team's next split opens its transfers, while they are still shut; null otherwise (spec/03, Between the splits). */
const shutTillOf = ({ startsAnew, transfers: { opensAt, opensSplit } }: ServerWeek): number | null => (startsAnew && opensSplit ? opensAt : null);

/** Why the server refused a save, in the manager's zone. */
export function refusedLine(refusal: Refusal, zone: string): string {
  if (refusal.rule === "tooManyWrites") return savesTill(momentIn(refusal.retryAt, zone));
  if (refusal.rule === "transfersLocked") return notSavedTill(momentIn(refusal.opensAt, zone, OPENING_DAY));
  return refusalLine(refusal, SAVE_REFUSED, SAVE_FAILED);
}
