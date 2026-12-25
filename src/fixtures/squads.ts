// Baron Steal FC's squads and week totals at the pictures' moments, and each week's Perfect score.
// Every name and number is an example.

export { POINTS_SQUAD, WEEK1_PLAYED, WEEK2_PLAYED, type Played, type PointsPick } from "./played";

import { perfectScore } from "../../convex/gameweeks/perfectScore";
import { pickKey } from "../../convex/squads/squad";
import { SEASON_DATA } from "../../shared/region";
import { sum } from "../parts";
import type { Mark, PersonRole, SquadSlot } from "../rift";
import { STARTER_SLOT_OF } from "../rift/roles"; // Not the index: its MarkBadge reads the fixtures.
import { POINTS_SQUAD, WEEK1_PLAYED, WEEK2_PLAYED, type Played, type PointsPick } from "./played";
import { CAPTAIN_MULTIPLIER, captained, playerId, seriesPoints, type TeamCode } from "./competition";
import { EVERYONE, formOf, statsOf, weekPointsOf } from "./players";

/** Week 3 at the preview's moment, as every page heads it: Average and Highest beside the total. */
export const POINTS_WEEK = { week: 3, average: 74, highest: 110 } as const;

/** Each week's Average and Highest at the preview's moment, Weeks 1 to 3: Points and the top manager's profile share them. */
export const WEEK_FIGURES: ReadonlyMap<number, { average: number; highest: number }> = new Map([
  [1, { average: 61, highest: 112 }],
  [2, { average: 70, highest: 116 }],
  [3, { average: POINTS_WEEK.average, highest: POINTS_WEEK.highest }],
]);

/** A week's Average and Highest; a week with none is a broken fixture. */
export function figuresOf(week: number): { average: number; highest: number } {
  const figures = WEEK_FIGURES.get(week);
  if (!figures) throw new Error(`No Average or Highest for Week ${week}`);
  return figures;
}

/** Week 3's Average and Highest once final: the dev pictures of a later moment alone (Home's and Live's idle). */
export const WEEK3_FINAL = { average: 79, highest: 128 } as const;

/** The series live at Points' moment. */
export const LIVE_SERIES_ID = "w3-sat-2";

/** T1 v DK once final, for the squad members in it: the Series page's games, and kkOma's +3 for a series won. */
const LIVE_SERIES_FINAL: Record<string, { games: number[]; coachResult?: number }> = {
  Faker: { games: [4, 6] },
  Siwoo: { games: [2, 2] },
  kkOma: { games: [2, 3], coachResult: 3 },
};

/** Baron Steal FC once Week 3 is final: Points' squad with T1 v DK finished. */
export const WEEK3_FINAL_SQUAD: PointsPick[] = POINTS_SQUAD.map((pick) => ({
  ...pick,
  series: pick.series.map((s) => {
    if (s.id !== LIVE_SERIES_ID) return s;
    const final = LIVE_SERIES_FINAL[pick.name];
    if (!final) throw new Error(`No final ${LIVE_SERIES_ID} for ${pick.name}`);
    return { id: s.id, ...final };
  }),
}));

/** A squad member's points in each series he played, before the Captain's ×1.5. */
export const seriesPointsOf = (pick: PointsPick) => pick.series.map((s) => ({ id: s.id, points: seriesPoints(s.games, s.coachResult) }));

/** A squad member's week before the Captain's ×1.5. */
export const rawWeekOf = (pick: PointsPick) => sum(seriesPointsOf(pick).map((s) => s.points));

/** A squad member's week as it counts for Baron Steal FC: the Captain's ×1.5 in. */
export const weekOf = (pick: PointsPick) => (pick.mark === "C" ? captained(rawWeekOf(pick)) : rawWeekOf(pick));

/** Each starter's week by card id, at a moment's squad. */
const startersWeek = (squad: PointsPick[]): Readonly<Record<string, number>> =>
  Object.fromEntries(squad.filter((p) => p.slot !== "bench").map((p) => [playerId(p.name), weekOf(p)]));

const totalOf = (byId: Readonly<Record<string, number>>) => sum(Object.values(byId));

/** The same nine as Week 3, each with that week's series, and no auto-sub. */
export const squadIn = (played: Record<string, Played>): PointsPick[] =>
  POINTS_SQUAD.map((pick) => {
    const series = played[pick.name];
    if (!series) throw new Error(`No series for ${pick.name}`);
    return { slot: pick.slot, name: pick.name, team: pick.team, role: pick.role, mark: pick.mark, series };
  });

/**
 * Baron Steal FC's Week 3 as Home, Live, Points and the cards give it, worked from the squad: each
 * starter's points at Points' moment, by card id (the Captain's after ×1.5), and once final. With
 * the feed down, the points stay at the live ones (spec/11, Live).
 */
export const MY_WEEK3 = (() => {
  const live = startersWeek(POINTS_SQUAD);
  const final = startersWeek(WEEK3_FINAL_SQUAD);
  return { live, liveTotal: totalOf(live), final, finalTotal: totalOf(final) };
})();

/** Baron Steal FC's Weeks 1 and 2, final, worked from their games as Points shows them. */
export const MY_EARLIER_WEEKS = [WEEK1_PLAYED, WEEK2_PLAYED].map((played) => totalOf(startersWeek(squadIn(played))));

/** A starter's points at Points' moment, by card id; a missing one is a broken fixture. */
export function livePointsOf(id: string): number {
  const points = MY_WEEK3.live[id];
  if (points === undefined) throw new Error(`No Week 3 live points for ${id}`);
  return points;
}

/** A squad member's series in Week 3, at Points' moment or once final; a missing one is a broken fixture. */
export function playedIn(name: string, seriesId: string, final = false): Played[number] {
  const played = (final ? WEEK3_FINAL_SQUAD : POINTS_SQUAD).find((p) => p.name === name)?.series.find((s) => s.id === seriesId);
  if (!played) throw new Error(`${name} has no ${seriesId} in the squad`);
  return played;
}

/** A squad member at the Pick Team picture's moment, with Week 4's price in m and form, from Stats. */
export interface PickTeamPick {
  slot: SquadSlot;
  name: string;
  team: TeamCode;
  role: PersonRole;
  priceM: number;
  form: number;
  mark?: Mark;
  news?: string;
}

const priced = (pick: Omit<PickTeamPick, "priceM" | "form">): PickTeamPick => {
  const stats = statsOf(pick.name);
  return { ...pick, priceM: stats.priceM, form: formOf(stats.points) };
};

/** Baron Steal FC at the Pick Team picture's moment (pick.html): prices and form are Stats'. */
export const PICK_TEAM_SQUAD: PickTeamPick[] = ([
  { slot: "top", name: "Zeus", team: "HLE", role: "top" },
  { slot: "jng", name: "Canyon", team: "GEN", role: "jng" },
  { slot: "mid", name: "Faker", team: "T1", role: "mid", mark: "C" },
  { slot: "bot", name: "Ruler", team: "GEN", role: "bot" },
  { slot: "sup", name: "Delight", team: "HLE", role: "sup" },
  { slot: "flex", name: "Siwoo", team: "DK", role: "top", news: "Not starting Wed" },
  { slot: "coach", name: "kkOma", team: "T1", role: "coach" },
  { slot: "bench1", name: "Bdd", team: "KT", role: "mid" },
  { slot: "bench2", name: "Cuzz", team: "KT", role: "jng" },
] satisfies Omit<PickTeamPick, "priceM" | "form">[]).map(priced);

/** A Pick Team squad member by name; a missing one is a broken fixture. */
export function pickedAt(name: string): PickTeamPick {
  const pick = PICK_TEAM_SQUAD.find((p) => p.name === name);
  if (!pick) throw new Error(`${name} is not in the Pick Team squad`);
  return pick;
}

/** The sample manager's nine: the same names in the Points and Pick Team squads. */
export const MY_PLAYERS: ReadonlySet<string> = new Set(PICK_TEAM_SQUAD.map((p) => p.name));

/** The most a team could have scored in a week at the preview's moment, from every player's points in it (spec/12, Perfect score). */
export const perfectScoreIn = (week: number): number | null => {
  const everyone = EVERYONE.map((p) => ({ pick: { id: p.role === "coach" ? p.team : p.name, teamId: p.team, role: STARTER_SLOT_OF[p.role] }, points: weekPointsOf(p.name, week) }));
  return perfectScore(everyone.map((one) => one.pick), new Map(everyone.map((one) => [pickKey(one.pick), one.points])), SEASON_DATA.settings.squad, CAPTAIN_MULTIPLIER);
};
