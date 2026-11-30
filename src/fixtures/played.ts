// Baron Steal FC's games, Weeks 1 to 3, point by point: the one source every page's figures for his
// nine are worked from, the Stats list's season points included (players.ts). Week 3 is at the
// preview's moment (weeks.ts, NOW). Every name and number is an example.

import type { Mark, PersonRole, SlotKey } from "../rift";
import type { TeamCode } from "./competition";

/** A squad member at the preview's moment, with his points game by game. */
export interface PointsPick {
  slot: SlotKey | "bench";
  name: string;
  team: TeamCode;
  /** The role he plays: his slot's, save the Flex and the bench. */
  role: PersonRole;
  mark?: Mark;
  /** Each series he played this week: its id and points per game. A live series' last game is live. */
  series: { id: string; games: number[]; coachResult?: number }[];
  birthday?: boolean;
  /** That he went off unplayed. */
  subbedOut?: boolean;
}

export type Played = PointsPick["series"];

/** Baron Steal FC at the preview's moment (points.html): Week 3, T1 v DK game 2 live. */
export const POINTS_SQUAD: PointsPick[] = [
  { slot: "top", name: "Zeus", team: "HLE", role: "top", series: [{ id: "w3-wed-1", games: [4, 1, 3] }, { id: "w3-sat-1", games: [2, 5, 0] }] },
  { slot: "jng", name: "Canyon", team: "GEN", role: "jng", series: [{ id: "w3-wed-2", games: [3, 4] }, { id: "w3-sat-1", games: [2, 3, 4] }] },
  { slot: "mid", name: "Faker", team: "T1", role: "mid", mark: "C", series: [{ id: "w3-wed-1", games: [5, 2, 7] }, { id: "w3-sat-2", games: [4, 1] }] },
  { slot: "bot", name: "Ruler", team: "GEN", role: "bot", series: [{ id: "w3-wed-2", games: [3, 4] }, { id: "w3-sat-1", games: [3, 1, 4] }] },
  { slot: "sup", name: "Delight", team: "HLE", role: "sup", birthday: true, series: [{ id: "w3-wed-1", games: [2, 3, 1] }, { id: "w3-sat-1", games: [1, 2, 2] }] },
  { slot: "flex", name: "Siwoo", team: "DK", role: "top", series: [{ id: "w3-thu-1", games: [3, 2] }, { id: "w3-sat-2", games: [2, 1] }] },
  {
    slot: "coach",
    name: "kkOma",
    team: "T1",
    role: "coach",
    series: [{ id: "w3-wed-1", games: [2, 0, 3], coachResult: 3 }, { id: "w3-sat-2", games: [2, 0] }],
  },
  { slot: "bench", name: "Bdd", team: "KT", role: "mid", subbedOut: true, series: [] },
  { slot: "bench", name: "Cuzz", team: "KT", role: "jng", series: [{ id: "w3-wed-2", games: [1, 0] }, { id: "w3-fri-1", games: [3, 2, 5] }] },
];

/** Weeks 1 and 2: each squad member's series and points game by game; the coach's +3 or −1 a series. */
export const WEEK1_PLAYED: Record<string, Played> = {
  Zeus: [{ id: "w1-wed-1", games: [4, 2, 3] }, { id: "w1-sat-2", games: [5, 3] }],
  Canyon: [{ id: "w1-wed-2", games: [3, 1, 4] }, { id: "w1-fri-2", games: [4, 3] }],
  Faker: [{ id: "w1-wed-2", games: [6, 1, 3] }, { id: "w1-sat-1", games: [5, 4] }],
  Ruler: [{ id: "w1-wed-2", games: [2, 3, 5] }, { id: "w1-fri-2", games: [4, 4] }],
  Delight: [{ id: "w1-wed-1", games: [2, 1, 2] }, { id: "w1-sat-2", games: [3, 2] }],
  Siwoo: [{ id: "w1-thu-1", games: [2, 3, 1] }, { id: "w1-fri-2", games: [1, 0] }],
  kkOma: [{ id: "w1-wed-2", games: [1, 0, 2], coachResult: -1 }, { id: "w1-sat-1", games: [2, 2], coachResult: 3 }],
  Bdd: [{ id: "w1-wed-1", games: [2, 1, 3] }, { id: "w1-sun-1", games: [3, 2, 1] }],
  Cuzz: [{ id: "w1-wed-1", games: [1, 3, 0] }, { id: "w1-sun-1", games: [2, 2, 4] }],
};

export const WEEK2_PLAYED: Record<string, Played> = {
  Zeus: [{ id: "w2-thu-2", games: [3, 4] }, { id: "w2-sat-2", games: [2, 5, 3] }],
  Canyon: [{ id: "w2-wed-2", games: [5, 3] }, { id: "w2-sat-1", games: [1, 4, 3] }],
  Faker: [{ id: "w2-wed-1", games: [5, 4] }, { id: "w2-fri-2", games: [4, 7, 2] }],
  Ruler: [{ id: "w2-wed-2", games: [4, 2] }, { id: "w2-sat-1", games: [2, 3, 6] }],
  Delight: [{ id: "w2-thu-2", games: [2, 2] }, { id: "w2-sat-2", games: [1, 3, 2] }],
  Siwoo: [{ id: "w2-thu-1", games: [4, 1, 3] }, { id: "w2-sat-2", games: [2, 4, 1] }],
  kkOma: [{ id: "w2-wed-1", games: [2, 2], coachResult: 3 }, { id: "w2-fri-2", games: [2, 0, 3], coachResult: 3 }],
  Bdd: [{ id: "w2-thu-1", games: [3, 2, 2] }, { id: "w2-sun-1", games: [4, 3] }],
  Cuzz: [{ id: "w2-thu-1", games: [2, 1, 3] }, { id: "w2-sun-1", games: [3, 2] }],
};

/** A squad member's series in Weeks 1 to 3, at the preview's moment, by week; none for anyone else. */
export function squadPlayedOf(name: string): Played[] | undefined {
  const week3 = POINTS_SQUAD.find((p) => p.name === name)?.series;
  const week1 = WEEK1_PLAYED[name];
  const week2 = WEEK2_PLAYED[name];
  if (!week3 || !week1 || !week2) return undefined;
  return [week1, week2, week3];
}
