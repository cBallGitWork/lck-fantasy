// The front door picture's moment (docs/design/approved/front-door/): Split 1 Week 4 before its
// deadline, built on the shared made-up week. Its rules are data/lck's season settings.

import type { Squad } from "../../../convex/squads/squad";
import { opponent, seriesOf } from "../../fixtures/series";
import { COMPETITION, EVERYONE, WEEK4_DEADLINE, WEEK4_SERIES } from "../../fixtures/week3";
import { mToWon, weekName, type SlotSeries } from "../../parts";
import { REGION_SEASON, SEASON_DATA as season } from "../../../shared/region";
import { competitionIdOf } from "./guestSquad";
import { pickOf, type FrontDoorRules, type GuestPlayer } from "./pick";

/** Every player and coach the list offers, at Stats' prices, points and owned %. */
export const PLAYERS: GuestPlayer[] = EVERYONE
  .map((p) => ({ name: p.name, team: p.team, role: p.role, priceWon: mToWon(p.priceM), points: p.points, ownedPct: p.ownedPct, ...(p.name === "Lucid" && { news: { flag: "Not starting", note: "Fri 22 Jan" } }) }))
  .sort((a, b) => b.points - a.points);

/** The season's squad shape, budget and Auto-fill gap, as data/lck holds them. */
export const RULES: FrontDoorRules = {
  squad: season.settings.squad,
  budget: season.settings.budget,
  autoFillGap: season.settings.autoFillGap,
};

/** The season's cap on a team name. */
export const NAME_MAX = season.settings.teamNameMaxLength;

/** The competition the guest's squad is kept for (guestSquad.ts). */
export const COMPETITION_ID = competitionIdOf(REGION_SEASON);

/** Each team's series this week, in the order they are played: the day and the other side, `Wed` `BRO`. */
export const SERIES: Record<string, SlotSeries[]> = Object.fromEntries(
  [...new Set(WEEK4_SERIES.flatMap((s) => [s.home, s.away]))].map((team) => [team, seriesOf(WEEK4_SERIES, team).map((s) => ({ day: s.day, opponent: opponent(s, team) }))]),
);

export const WEEK = { competition: COMPETITION, week: weekName(4), deadline: WEEK4_DEADLINE };

/** The teams the Team filter offers. */
export const TEAMS = [...new Set(PLAYERS.map((p) => p.team))].sort();

const named = (name: string) => {
  const p = PLAYERS.find((player) => player.name === name);
  if (!p) throw new Error(`${name} isn't in the front door's list`);
  return pickOf(p);
};

/** The part-picked picture: Zeus, Faker, Ruler and kkOma. */
export const PART_SQUAD: Squad = {
  starters: [
    { slot: "top", pick: named("Zeus") },
    { slot: "mid", pick: named("Faker") },
    { slot: "bot", pick: named("Ruler") },
    { slot: "coach", pick: named("kkOma") },
  ],
  bench: [],
};
