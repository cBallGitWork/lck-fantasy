// The server's week (convex/squads/weekStore.ts's myWeek) as Transfers' shapes, and the page's transfers as a
// confirm sends them. Pure, so each is tested without a deployment.
import type { FunctionArgs } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import type { WeekSeries } from "../../../convex/gameweeks/liveWeek";
import { pickKey, type Pick } from "../../../convex/squads/squad";
import { addTo } from "../../../shared/addTo";
import { momentIn, refusalLine, timeIn, weekName } from "../../parts";
import { RIFT_SLOT_OF, SQUAD_SLOTS } from "../../rift";
import { known } from "../../server/liveWeek";
import { heldOf, pageId, placesOf, weekFacts, type OnSale, type Refusal, type ServerWeek } from "../../server/week";
import type { Confirm } from "./confirm";
import type { ListPlayer } from "./plan";
import type { Shut, TransfersPageProps } from "./TransfersPage";
import type { Fixture } from "./weekAgainst";
import { FAILED, NEW_TEAM_FIRST, NOT_DONE, opensOn, REFUSED_WHY, triesTill, WORDS } from "./words";

type SentTransfers = FunctionArgs<typeof api.squads.weekStore.confirmTransfers>["transfers"];

/** A pick as the list shows him. No figures yet: the server keeps none of them to read. */
const playerOf = (pick: Pick, name: string, priceWon: number): ListPlayer => ({
  id: pageId(pick), name, team: pick.teamId, role: RIFT_SLOT_OF[pick.role], priceWon, stats: null,
});

/**
 * The week's confirms as Confirmed lists them, each with the hit its own transfers took: the free ones go to
 * the first made. `names` is each pick's name on screen.
 */
function confirmsOf({ transfers }: ServerWeek, names: ReadonlyMap<string, string>, zone: string): Confirm[] {
  const { confirms, hits, hitPoints } = transfers;
  const who = (pick: Pick) => ({ name: names.get(pickKey(pick)) ?? pick.id, team: pick.teamId });
  let free = confirms.reduce((made, one) => made + one.transfers.length, 0) - hits;
  return confirms.map(({ confirm, at, transfers: made }) => {
    const paid = Math.max(0, made.length - free);
    free = Math.max(0, free - made.length);
    const when = new Date(at).toISOString();
    return { id: String(confirm), at: when, ...timeIn(when, zone), moves: made.map((m) => ({ out: who(m.out), in: who(m.in) })), hit: paid * hitPoints };
  });
}

/** Why the week's transfers are shut, if they are: next week loading, or the break before a split and its new team (spec/03). */
function shutOf({ startsAnew, transfers: { opensAt } }: ServerWeek, zone: string): Shut | undefined {
  if (startsAnew) return { until: null, why: opensAt === null ? NEW_TEAM_FIRST : opensOn(momentIn(opensAt, zone, { date: true })) };
  return opensAt === null ? undefined : { until: opensAt, why: WORDS.loading };
}

/** Each team's opponents in the week, in the order played; a team with no series isn't there. */
function fixturesOf(schedule: readonly WeekSeries[], zone: string): Record<string, Fixture[]> {
  const fixtures = new Map<string, Fixture[]>();
  for (const { teams, startsAt } of [...schedule].sort((a, b) => a.startsAt - b.startsAt)) {
    if (!known(teams)) continue;
    const [home, away] = teams;
    const day = momentIn(startsAt, zone, { time: false });
    addTo(fixtures, home, { opponent: away, day });
    addTo(fixtures, away, { opponent: home, day });
  }
  return Object.fromEntries(fixtures);
}

/**
 * The page's data: the nine at what each sells for, everyone on sale at today's price, and the bank with the
 * stage's raise in it (spec/10), and who each team plays. No figures or cards: the server keeps none of them to read.
 */
export function dataOf(week: ServerWeek, market: { picks: OnSale; teams: readonly { code: string }[] }, schedule: readonly WeekSeries[], zone: string) {
  const { split, ...facts } = weekFacts(week, zone);
  const held = new Map(heldOf(week, market.picks).map((one) => [pickKey(one.pick), one]));
  const places = placesOf(week.squad);
  const captains = [week.armband.captain, week.armband.secondCaptain];
  const names = new Map([...[...held].map(([key, one]) => [key, one.name] as const), ...market.picks.map((pick) => [pickKey(pick), pick.name] as const)]);
  const { transfers, rules, bank } = week;
  return {
    ...facts,
    competition: split,
    week: weekName(week.gameweek),
    lastWeek: week.gameweek > 1 ? week.gameweek - 1 : null,
    squad: SQUAD_SLOTS.map((slot) => {
      const { pick, name, sellsFor } = held.get(pickKey(places[slot]))!;
      return { ...playerOf(pick, name, sellsFor), slot, ...(pick.role !== "coach" && captains.includes(pick.id) && { mark: "C" as const }) };
    }),
    players: market.picks.map((pick) => playerOf(pick, pick.name, pick.won)),
    rules: {
      freeTransfers: transfers.freeLeft,
      unlimited: transfers.unlimited,
      hitPoints: transfers.hitPoints,
      teamCap: rules.squad.teamCap ?? Infinity,
      bank: bank === null || rules.raise === null ? null : bank + rules.raise,
    },
    confirms: confirmsOf(week, names, zone),
    fixtures: fixturesOf(schedule, zone),
    teams: market.teams.map((team) => team.code).sort(),
    cards: {},
    shut: shutOf(week, zone),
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

/** Why the server refused a confirm or an Undo, in the manager's zone. */
export function refusedLine(refusal: Refusal, did: "confirm" | "undo", zone: string): string {
  const said = (why: string) => `${NOT_DONE[did]} ${why}`;
  if (refusal.rule === "tooManyWrites") return said(triesTill(momentIn(refusal.retryAt, zone)));
  if (refusal.rule === "transfersLocked") return said(`${opensOn(momentIn(refusal.opensAt, zone, { date: true }))}.`);
  const lines = Object.fromEntries(Object.entries(REFUSED_WHY).map(([rule, why]) => [rule, said(why)]));
  return refusalLine(refusal, lines, FAILED[did]);
}
