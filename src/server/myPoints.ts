// The manager's own week (convex/gameweeks/myPoints.ts's myWeekPoints) scored on its games as they stand, by the
// game's own code: what Points and Live both show. Pure, so it is tested without a deployment.
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import type { ManagerWeek } from "../../convex/gameweeks/weekPoints";
import { buffLineup, type BuffLineup } from "../../convex/squads/buffs";
import { captainsOf, lineupPoints } from "../../convex/squads/carry";
import { pickKey, pickKeysOf, playerKey, type Pick as SquadPick, type StarterSlot } from "../../convex/squads/squad";
import { addTo } from "../../shared/addTo";
import { sum } from "../../shared/sum";
import type { ShownPick, ShownSeries, ShownWeek } from "./liveWeek";
import { pageId } from "./week";

export type MyPoints = NonNullable<FunctionReturnType<typeof api.gameweeks.myPoints.myWeekPoints>>;
export type MyWeek = NonNullable<MyPoints["week"]>;

/** One of the nine with his week so far. */
export interface MyPick {
  pick: SquadPick;
  /** The id his card is reached by. */
  id: string;
  name: string;
  captain: boolean;
  /** His points, any multiplier in, and before it; unset with no game yet. */
  points?: number;
  before?: number;
  by?: number;
  /** His points are in the total. */
  counts: boolean;
  played: { series: ShownSeries; pick: ShownPick }[];
}

/** Who scores for a manager, and who is multiplied. Auto-subs are made once the week is final (spec/01), so
 *  until then each starter stands. */
export const scoringLineup = ({ squad, armband, buff, rules }: Pick<ManagerWeek, "squad" | "armband" | "buff"> & { rules: Pick<MyWeek["rules"], "captainMultiplier"> }, { final, series }: ShownWeek): BuffLineup =>
  buffLineup(buff, squad, armband, final ? new Set(series.flatMap((one) => one.picks.map(({ key }) => key))) : pickKeysOf(squad), rules.captainMultiplier);

/** Each pick's series in the week, by `pickKey`. */
function playedIn(games: ShownWeek): Map<string, MyPick["played"]> {
  const played = new Map<string, MyPick["played"]>();
  for (const series of games.series) for (const pick of series.picks) addTo(played, pick.key, { series, pick });
  return played;
}

const pointsOf = (played: ReadonlyMap<string, MyPick["played"]>) => new Map([...played].map(([key, all]) => [key, sum(all.map((one) => one.pick.points))]));

/** Each pick's points in the week's games as they stand, live ones in, by `pickKey`: what a total is scored on. */
export const weekPointsIn = (games: ShownWeek): Map<string, number> => pointsOf(playedIn(games));

/** The nine and their total, less what paid transfers cost, and the auto-subs a final week made: who came on in which slot. */
export function scoredWeek(week: MyWeek, games: ShownWeek): { total: number; starters: (MyPick & { slot: StarterSlot })[]; bench: MyPick[]; subs: BuffLineup["subs"] } {
  const { squad, armband, hits, rules, names } = week;
  const played = playedIn(games);
  const weekPoints = pointsOf(played);
  const { lineup, subs, multipliers } = scoringLineup(week, games);
  const scored = new Map(lineupPoints(lineup, weekPoints, multipliers).map((one) => [pickKey(one.pick), one.points]));
  const nameOf = new Map(names.map(({ key, name }) => [key, name]));
  const captains = new Set(captainsOf(armband).map(playerKey));
  const mine = (pick: SquadPick): MyPick => {
    const key = pickKey(pick);
    const before = weekPoints.get(key);
    return {
      pick, id: pageId(pick), name: nameOf.get(key) ?? pick.id, captain: captains.has(key),
      points: before === undefined ? undefined : (scored.get(key) ?? before),
      before, by: multipliers.get(key), counts: scored.has(key), played: played.get(key) ?? [],
    };
  };
  return {
    total: sum([...scored.values()]) - hits * rules.hitPoints,
    starters: squad.starters.map(({ slot, pick }) => ({ ...mine(pick), slot })),
    bench: squad.bench.map(mine),
    subs,
  };
}

/** The nine as the week scored them: an auto-sub in the slot he fills, the starter he replaced in his place on the bench (spec/12, Points). */
export function subbed({ starters, bench, subs }: Pick<ReturnType<typeof scoredWeek>, "starters" | "bench" | "subs">) {
  type Placed<T> = T & { autoSub?: true };
  const placed = { starters: starters.map((one): Placed<(typeof starters)[number]> => one), bench: bench.map((one): Placed<MyPick> => one) };
  for (const sub of subs) {
    const on = placed.starters.findIndex(({ slot }) => slot === sub.slot);
    const off = placed.bench.findIndex(({ pick }) => pickKey(pick) === pickKey(sub.in));
    const [starter, comesOn] = [placed.starters[on], placed.bench[off]];
    if (starter === undefined || comesOn === undefined) throw new Error(`An auto-sub names no pick of this week's: ${pickKey(sub.in)} for ${sub.slot}.`);
    placed.starters[on] = { ...comesOn, slot: sub.slot, autoSub: true };
    placed.bench[off] = { ...starter, autoSub: true };
  }
  return placed;
}
