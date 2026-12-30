// The server's week (convex/squads/weekStore.ts's myWeek) as Transfers' shapes, and the page's transfers as a
// confirm sends them. Pure, so each is tested without a deployment.
import type { FunctionArgs } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import type { WeekSeries } from "../../../convex/gameweeks/liveWeek";
import type { SeasonStats } from "../../../convex/gameweeks/weekStats";
import { isLimitless } from "../../../convex/squads/buffs";
import { pickKey, type Pick } from "../../../convex/squads/squad";
import { momentIn, mToWon, refusalLine, sum, teamFull, timeIn, weekName } from "../../parts";
import { RIFT_SLOT_OF, riftMins, SQUAD_SLOTS } from "../../rift";
import { buffsOf } from "../../server/buffs";
import { headsById, type CardHead } from "../../server/card";
import { teamSeries } from "../../server/liveWeek";
import { heldOf, pageId, placesOf, weekFacts, type OnSale, type Refusal, type ServerWeek } from "../../server/week";
import type { CardFacts } from "./card";
import type { Confirm } from "./confirm";
import type { ListPlayer } from "./plan";
import type { Shut, TransfersPageProps } from "./TransfersPage";
import { FAILED, NOT_DONE, opensOn, REFUSED_WHY, triesTill, WORDS } from "./words";

type SentTransfers = FunctionArgs<typeof api.squads.weekStore.confirmTransfers>["transfers"];

type Heads = ReadonlyMap<string, CardHead>;

/** A pick as the list shows him, with his season points and owned, and an LEC player's nationality for his flag. */
function playerOf(pick: Pick & { nationality?: string }, name: string, priceWon: number, heads: Heads): ListPlayer {
  const id = pageId(pick);
  const head = heads.get(id);
  const { nationality } = pick;
  return { id, name, team: pick.teamId, role: RIFT_SLOT_OF[pick.role], priceWon, stats: head ? { points: head.season.points, ownedPct: head.ownedPct } : null, ...(nationality !== undefined && { nationality }) };
}

/** His strip's figures off his full card's head: his price's last move. */
const factsOf = ({ moveM }: CardHead): CardFacts => (moveM === 0 ? {} : { priceMoveWon: mToWon(moveM) });

/**
 * The week's confirms as Confirmed lists them, each with the hit its own transfers took: the free ones go to
 * the first made, and none to one made under Limitless, which leaves those before it as they were (spec/06); and Flol's
 * fix at the deadline before, at no cost (spec/03). `names` is each pick's name on screen.
 */
function confirmsOf({ transfers, buff, buffs }: ServerWeek, names: ReadonlyMap<string, string>, zone: string): Confirm[] {
  const { confirms, hits, hitPoints, flol } = transfers;
  const who = (pick: Pick) => ({ id: pageId(pick), name: names.get(pickKey(pick)) ?? pick.id, team: pick.teamId });
  const limitlessOn = isLimitless(buffs.find((one) => one.name === buff));
  let free = sum(confirms.map((one) => (one.limitless ? 0 : one.transfers.length))) - hits;
  const moved = (made: readonly { out: Pick; in: Pick }[]) => made.map((m) => ({ out: who(m.out), in: who(m.in) }));
  const own = confirms.map(({ confirm, at, limitless, transfers: made }): Confirm => {
    const paid = limitless ? 0 : Math.max(0, made.length - free);
    if (!limitless) free = Math.max(0, free - made.length);
    const when = new Date(at).toISOString();
    return { id: String(confirm), at: when, ...timeIn(when, zone), moves: moved(made), hit: paid * hitPoints, ...(limitlessOn && !limitless && { keeps: true as const }) };
  });
  if (flol === null) return own;
  const fixedAt = new Date(flol.at).toISOString();
  return [...own, { id: FLOL_FIX, at: fixedAt, ...timeIn(fixedAt, zone), moves: moved(flol.transfers), hit: 0, flol: true }];
}

/** Flol's fix's id among the week's confirms, whose own are numbers. */
const FLOL_FIX = "flol";

/** Why the week's transfers are shut, if they are, until they open by the page's clock: next week loading, or the break before a split (spec/03). Once a split's have opened, a new team is picked on Pick your squad first. */
function shutOf({ startsAnew, transfers: { opensAt } }: ServerWeek, zone: string): Shut | undefined {
  if (opensAt === null) return undefined;
  return { until: opensAt, why: startsAnew ? opensOn(momentIn(opensAt, zone, { date: true, dayName: false })) : WORDS.loading };
}

/**
 * The page's data: the nine at what each sells for, everyone on sale at today's price, and the bank with the
 * stage's raise in it (spec/10), who each team plays, and each one's figures, his full card's (#837).
 */
export function dataOf(week: ServerWeek, market: { picks: OnSale; teams: readonly { code: string }[] }, { schedule, stats }: { schedule: readonly WeekSeries[]; stats: SeasonStats | null }, zone: string) {
  const heads = headsById(stats);
  const held = new Map(heldOf(week, market.picks).map((one) => [pickKey(one.pick), one]));
  const places = placesOf(week.squad);
  const captains = [week.armband.captain, week.armband.secondCaptain];
  const names = new Map([...[...held].map(([key, one]) => [key, one.name] as const), ...market.picks.map((pick) => [pickKey(pick), pick.name] as const)]);
  const { transfers, rules, bank } = week;
  return {
    ...weekFacts(week, zone),
    week: weekName(week.gameweek),
    squad: SQUAD_SLOTS.map((slot) => {
      const { pick, name, sellsFor, paid, price } = held.get(pickKey(places[slot]))!;
      return { ...playerOf(pick, name, sellsFor, heads), slot, ...(paid !== null && { bought: { paidWon: paid, nowWon: price } }), ...(pick.role !== "coach" && captains.includes(pick.id) && { mark: "C" as const }) };
    }),
    players: market.picks.map((pick) => playerOf(pick, pick.name, pick.won, heads)),
    rules: {
      freeTransfers: transfers.freeLeft,
      unlimited: transfers.unlimited,
      hitPoints: transfers.hitPoints,
      teamCap: rules.squad.teamCap ?? Infinity,
      minPerRole: riftMins(rules.squad.minPerRole),
      bank: bank === null || rules.raise === null ? null : bank + rules.raise,
    },
    confirms: confirmsOf(week, names, zone),
    fixtures: teamSeries(schedule, zone),
    teams: market.teams.map((team) => team.code).sort(),
    cards: Object.fromEntries([...heads].map(([id, head]) => [id, factsOf(head)])),
    shut: shutOf(week, zone),
    buffs: buffsOf(week),
  } satisfies TransfersPageProps;
}

/** The page's transfers as a confirm sends them: each pick as the server gave him. */
export function sentTransfers(transfers: readonly { out: string; in: string }[], week: ServerWeek, onSale: OnSale): SentTransfers {
  const byId = (picks: readonly Pick[]) => new Map(picks.map(({ id, teamId, role }) => [pageId({ id, teamId, role }), { id, teamId, role }]));
  const [mine, theirs] = [byId(week.sells), byId(onSale)];
  const pickOf = (from: ReadonlyMap<string, Pick>, id: string) => {
    const pick = from.get(id);
    if (!pick) throw new Error(`${id} isn't one the server gave.`);
    return pick;
  };
  return transfers.map((one) => ({ out: pickOf(mine, one.out), in: pickOf(theirs, one.in) }));
}

/** What Transfers asks the server to do. */
export type Asking = keyof typeof FAILED;

/** Why the server refused a confirm, an Undo or a buff, in the manager's zone; a team over the cap by name, as the page says it. */
export function refusedLine(refusal: Refusal, did: Asking, zone: string): string {
  const said = (why: string) => `${NOT_DONE[did]} ${why}`;
  const overCap = refusal.rule === "transfers" ? refusal.problems.find((problem) => problem.rule === "overTeamCap") : undefined;
  if (overCap) return said(`${teamFull(overCap.cap, overCap.teamId)}.`);
  if (refusal.rule === "tooManyWrites") return said(triesTill(momentIn(refusal.retryAt, zone)));
  if (refusal.rule === "transfersLocked") return said(`${opensOn(momentIn(refusal.opensAt, zone, { date: true, dayName: false }))}.`);
  const lines = Object.fromEntries(Object.entries(REFUSED_WHY).map(([rule, why]) => [rule, said(why)]));
  return refusalLine(refusal, lines, FAILED[did]);
}
