// The two weeks past Week 4 and how hard each team is, made up for the next weeks' pictures.
import type { WeeksAhead } from "../rift";
import { weekName } from "../parts";
import type { TeamCode } from "./week3";

const RATINGS: Record<string, number> = { GEN: 5, T1: 5, HLE: 4, DK: 4, KT: 3, NS: 3, BFX: 2, DNS: 2, BRO: 1, KRX: 1 };

/** A week's series by team, each pair both ways. */
const both = (pairs: [TeamCode, TeamCode][]) => Object.fromEntries(Object.keys(RATINGS).map((team) => [team, pairs.filter((s) => s.includes(team as TeamCode)).map((s) => ({ opponent: s.find((t) => t !== team)! }))]));
export const AHEAD: WeeksAhead = {
  weeks: [
    { head: weekName(5), series: both([["T1", "DK"], ["NS", "KRX"], ["KT", "BRO"], ["HLE", "GEN"], ["DNS", "BFX"], ["T1", "HLE"], ["GEN", "KT"], ["DK", "KRX"], ["NS", "BFX"], ["BRO", "DNS"]]) },
    { head: weekName(6), series: both([["T1", "BFX"], ["GEN", "DK"], ["HLE", "KT"], ["NS", "BRO"], ["DNS", "KRX"], ["T1", "NS"], ["GEN", "KRX"], ["HLE", "BRO"], ["DK", "DNS"], ["KT", "BFX"]]) },
  ],
  ratings: RATINGS,
};
