// Baron Steal FC's squads and week totals at the pictures' moments, and Week 3's perfect game.
// Every name and number is an example.

export { POINTS_SQUAD, WEEK1_PLAYED, WEEK2_PLAYED, type Played, type PointsPick } from "./played";

import { against, DOT, sum } from "../parts";
import { LINEUP_ORDER, type Mark, type PersonRole, type SlotKey, type SquadSlot } from "../rift";
import { POINTS_SQUAD, WEEK1_PLAYED, WEEK2_PLAYED, type Played, type PointsPick } from "./played";
import { captained, playerId, seriesPoints, TEAM_CAP, type TeamCode } from "./competition";
import { EVERYONE, formOf, SERIES_BY_WEEK, seriesPointsIn, statsOf, weekPointsOf } from "./players";
import { fromSide, seriesOf } from "./series";

/** Week 3 at the preview's moment, as every page heads it: Average and Highest beside the total. */
export const POINTS_WEEK = { week: 3, average: 74, highest: 121 } as const;

/** Each week's Average and Highest at the preview's moment, Weeks 1 to 3: Points, Perfect game and the top manager's profile share them. */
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

/** A squad member's week before the Captain's ×1.5; `without` leaves a series out. */
export const rawWeekOf = (pick: PointsPick, without?: string) =>
  sum(
    seriesPointsOf(pick)
      .filter((s) => s.id !== without)
      .map((s) => s.points),
  );

/** A squad member's week as it counts for Baron Steal FC: the Captain's ×1.5 in. */
export const weekOf = (pick: PointsPick, without?: string) => (pick.mark === "C" ? captained(rawWeekOf(pick, without)) : rawWeekOf(pick, without));

/** Each starter's week by card id, at a moment's squad. */
const startersWeek = (squad: PointsPick[], without?: string): Readonly<Record<string, number>> =>
  Object.fromEntries(squad.filter((p) => p.slot !== "bench").map((p) => [playerId(p.name), weekOf(p, without)]));

const totalOf = (byId: Readonly<Record<string, number>>) => sum(Object.values(byId));

/** The same nine as Week 3, each with that week's series, and no birthday or auto-sub. */
export const squadIn = (played: Record<string, Played>): PointsPick[] =>
  POINTS_SQUAD.map((pick) => {
    const series = played[pick.name];
    if (!series) throw new Error(`No series for ${pick.name}`);
    return { slot: pick.slot, name: pick.name, team: pick.team, role: pick.role, mark: pick.mark, series };
  });

/**
 * Baron Steal FC's Week 3 as Home, Live, Points and the cards give it, worked from the squad: each
 * starter's points at Points' moment, by card id (the Captain's after ×1.5), the same with the live
 * series left out (the feed down), and once final.
 */
export const MY_WEEK3 = (() => {
  const live = startersWeek(POINTS_SQUAD);
  const down = startersWeek(POINTS_SQUAD, LIVE_SERIES_ID);
  const final = startersWeek(WEEK3_FINAL_SQUAD);
  return { live, liveTotal: totalOf(live), down, downTotal: totalOf(down), final, finalTotal: totalOf(final) };
})();

/** Baron Steal FC's Weeks 1 and 2, final, worked from their games as Points shows them. */
export const MY_EARLIER_WEEKS = [WEEK1_PLAYED, WEEK2_PLAYED].map((played) => totalOf(startersWeek(squadIn(played))));

/** A starter's points at Points' moment, by card id; a missing one is a broken fixture. */
export function livePointsOf(id: string): number {
  const points = MY_WEEK3.live[id];
  if (points === undefined) throw new Error(`No Week 3 live points for ${id}`);
  return points;
}

/** A squad member once Week 3 is final, by name; a missing one is a broken fixture. */
export function finalPickOf(name: string): PointsPick {
  const pick = WEEK3_FINAL_SQUAD.find((p) => p.name === name);
  if (!pick) throw new Error(`${name} is not in Baron Steal FC's Week 3 squad`);
  return pick;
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

/** A starter in the Perfect game: Week 3's best team so far, at the preview's moment. */
export interface PerfectPick {
  slot: SlotKey;
  name: string;
  team: TeamCode;
  role: PersonRole;
  points: number;
  /** Before ×1.5, for the Captain. */
  raw?: number;
  captain?: boolean;
  /** One of the sample manager's players. */
  mine?: boolean;
  /** Each series he has points in this week, and his points in it, a coach's result in. */
  played: { id: string; points: number }[];
  /** Each series he played and his points in it: `v GEN 12`. */
  seriesLines: string[];
  /** His series on one line: `v GEN 12 · v DK 5`. */
  line: string;
}

/** Someone in the running, with his week's points. */
interface Candidate {
  name: string;
  team: TeamCode;
  role: PersonRole;
  points: number;
}

/** How many of each role's best are tried for a slot, twice that for the Flex: more than the team cap can rule out. */
const TRIED = 6;

/** A team's total with its best as Captain: the Captain's ×1.5 goes to the most points. */
const withCaptain = (team: readonly Candidate[]) => {
  const best = Math.max(...team.map((c) => c.points));
  return sum(team.map((c) => c.points)) - best + captained(best);
};

/** A week's best seven under the team cap (spec/12, Perfect game), in lineup order, the first found of the most points. */
function bestSeven(week: number): Candidate[] {
  const candidates = EVERYONE.map((p) => ({ name: p.name, team: p.team, role: p.role, points: weekPointsOf(p.name, week) })).sort(
    (a, b) => b.points - a.points || a.name.localeCompare(b.name),
  );
  const tryFor = (slot: SlotKey) =>
    candidates.filter((c) => (slot === "flex" ? c.role !== "coach" : c.role === slot)).slice(0, slot === "flex" ? TRIED * 2 : TRIED);
  let best: Candidate[] = [];
  let bestTotal = -Infinity;
  const pick = (i: number, chosen: Candidate[]) => {
    const slot = LINEUP_ORDER[i];
    if (!slot) {
      const total = withCaptain(chosen);
      if (total > bestTotal) [best, bestTotal] = [chosen, total];
      return;
    }
    for (const c of tryFor(slot)) {
      if (chosen.some((o) => o.name === c.name)) continue;
      if (chosen.filter((o) => o.team === c.team).length >= TEAM_CAP) continue;
      pick(i + 1, [...chosen, c]);
    }
  };
  pick(0, []);
  return best;
}

/** A week's perfect game at the preview's moment, picked from every player's week; Week 3's builds live (spec/12). */
function perfectGameOf(week: number): PerfectPick[] {
  const list = SERIES_BY_WEEK[week - 1] ?? [];
  const seven = bestSeven(week);
  const captain = seven.reduce((a, b) => (b.points > a.points ? b : a));
  return seven.map((c, i) => {
    const played = seriesOf(list, c.team).flatMap((s) => {
      const points = seriesPointsIn(c.name, s.id);
      return points === undefined ? [] : [{ id: s.id, points, opponent: fromSide(s, c.team).opponent }];
    });
    const seriesLines = played.map((s) => `${against([s.opponent])} ${s.points}`);
    const isCaptain = c === captain;
    return {
      slot: LINEUP_ORDER[i] ?? "coach",
      name: c.name,
      team: c.team,
      role: c.role,
      points: isCaptain ? captained(c.points) : c.points,
      raw: isCaptain ? c.points : undefined,
      captain: isCaptain || undefined,
      mine: MY_PLAYERS.has(c.name) || undefined,
      played: played.map(({ id, points }) => ({ id, points })),
      seriesLines,
      line: seriesLines.join(DOT),
    };
  });
}

/** Each week's perfect game, Weeks 1 to 3, as Perfect game and Home's Star and Flop links reach them. */
export const PERFECT_GAMES: ReadonlyMap<number, PerfectPick[]> = new Map(SERIES_BY_WEEK.map((_, i) => [i + 1, perfectGameOf(i + 1)]));

/** Week 3's perfect game so far (perfect.html). */
export const PERFECT_GAME: PerfectPick[] = perfectGameOf(3);
