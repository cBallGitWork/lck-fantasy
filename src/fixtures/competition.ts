// The made-up Split 1's teams and values, and the sample manager, as the approved pictures share
// them. Every name and number is an example.

import { SAMPLE_MANAGER } from "./sampleManager";
import { bestGames } from "../../convex/scoring/series";
import type { BuffEffect } from "../../convex/squads/buffs";
import type { SeasonFile } from "../../convex/world/season";
import simPlan from "../../data/lck/2026/sim-plan.json";
import lck from "../../data/lck/teams.json";
import lec from "../../data/lec/teams.json";
import { REGION, REGION_KEY, SEASON_DATA as season, type RegionKey } from "../../shared/region";

export const TEAMS = {
  T1: "T1",
  GEN: "Gen.G",
  HLE: "Hanwha Life",
  DK: "Dplus KIA",
  KT: "KT Rolster",
  DNS: "DN SOOPers",
  NS: "Nongshim RedForce",
  KRX: "Kiwoom DRX",
  BRO: "HANJIN BRION",
  BFX: "BNK FEARX",
} as const;

export type TeamCode = keyof typeof TEAMS;

/** Each region's teams as data/<region>/teams.json holds them. */
const TEAMS_FILES: Record<RegionKey, { academyLeague?: string; teams: { code: string; name: string; coaches?: Record<string, string>; leaguepedia: { team: string; academy?: string } }[] }> = { lck, lec };

/** The region's teams' full names by code. */
const TEAM_NAMES: ReadonlyMap<string, string> = new Map(TEAMS_FILES[REGION_KEY].teams.map((team) => [team.code, team.name]));

/** A team's full name in the region where it has one (`Fnatic` in the LEC), else its code. */
export const teamName = (code: string): string => TEAM_NAMES.get(code) ?? code;

/** A team's head coach this season, the name its coach pick shows (spec/01); undefined where the data has none yet. */
export const headCoach = (code: string): string | undefined => TEAMS_FILES[REGION_KEY].teams.find((team) => team.code === code)?.coaches?.[season.year];

/** A team's academy, `T1 Esports Academy` in the `LCK CL`; none in a region whose file names none, as the LEC's. */
export function academyOf(code: string, region: RegionKey = REGION_KEY): { name: string; league: string } | undefined {
  const { teams, academyLeague } = TEAMS_FILES[region];
  const name = teams.find((team) => team.code === code)?.leaguepedia.academy;
  return name === undefined || academyLeague === undefined ? undefined : { name, league: academyLeague };
}

/** The split the pictures show, the season's first as its data names it: the LCK's Split 1, the LEC's Winter (spec/10, spec/16). */
export const COMPETITION = season.splits[0]?.name ?? "Split 1";

/** The season the splits belong to, as Overall's head names it: the region's and the year's. */
export const SEASON = REGION.season;

/** The split with its year, as the LCK hub and the cards title it. */
export const COMPETITION_TITLE = `${COMPETITION} ${season.year}`;

/**
 * The competition's values the pictures share: the Captain's multiplier, each series' length, the
 * most players from one team, the points a transfer over the free ones costs, the buffs (spec/06).
 * The multipliers, team cap, hit and buffs are the season's data's settings.
 */
export const CAPTAIN_MULTIPLIER = season.settings.carryMultiplier;
/** The games that count in a series: its best two (spec/05). */
export const COUNTED_PER_SERIES = season.settings.scoring.series.bestGames;
export const BEST_OF = 3;
export const TEAM_CAP = season.settings.squad.teamCap;
export const HIT_POINTS = season.settings.transfers.hitPoints;
export type BuffName = "Double Captain" | "Remake";
/** The season's buffs, as its data names them: Limitless only where the season has it (spec/06). */
export const BUFFS = season.settings.buffs.map(({ name }) => name as BuffName | "Limitless");

type SeasonBuff = SeasonFile["settings"]["buffs"][number];

/** Limitless, which only the sim's season holds until it has been played there clean (spec/06). */
export const LIMITLESS = (simPlan.buffs as SeasonBuff[]).find((buff) => buff.effect === "limitless")!;

/** Every buff a week can hold: the season's data's, and Limitless until a real season has it. */
export function knownBuffs(): SeasonBuff[] {
  const held = season.settings.buffs as SeasonBuff[];
  return held.some((buff) => buff.effect === LIMITLESS.effect) ? held : [...held, LIMITLESS];
}

/** A buff's multiplier, from the season's data: Double Captain's ×2. */
function buffMultiplier(name: BuffName): number {
  const multiplier = season.settings.buffs.find((buff) => buff.name === name)?.multiplier;
  if (multiplier === undefined) throw new Error(`The season data gives ${name} no multiplier.`);
  return multiplier;
}

/** Each Captain's multiplier under Double Captain (spec/06), which the C's hover says while it is on. */
export const DOUBLE_CAPTAIN_MULTIPLIER = buffMultiplier("Double Captain");

/** Each buff's one line (spec/06): its card's on Pick Team, or its sheet's on Transfers (approved/transfers/). */
export const BUFF_DOES: Record<BuffName | "Limitless", string> = {
  "Double Captain": `A second Captain; both score ×${DOUBLE_CAPTAIN_MULTIPLIER}`,
  Remake: "Free, unlimited transfers this week",
  Limitless: "No budget or team cap for one week",
};

/** The Captain's points: ×1.5, rounded down, a minus towards zero (spec/05, The Captain). */
export const captained = (points: number) => Math.trunc(points * CAPTAIN_MULTIPLIER);

/** The games of a series that count, by index: its best ones (spec/05). */
export function countedGames(games: readonly number[]): Set<number> {
  return bestGames(games, { bestGames: COUNTED_PER_SERIES });
}

/** A series' points: its counted games' sum, and a coach's series result (spec/05). */
export function seriesPoints(games: readonly number[], coachResult = 0): number {
  const counted = countedGames(games);
  return games.reduce((sum, p, i) => (counted.has(i) ? sum + p : sum), 0) + coachResult;
}

export { SAMPLE_MANAGER };

/** The account the top bar shows on a signed-in screen: the sample manager's team until real sign-in (#42) reads it. */
export const SIGNED_IN: string = SAMPLE_MANAGER.team;

/** A player's or coach's id, as his card is reached by: his name in lower case. */
export const playerId = (name: string) => name.toLowerCase();

/** Remake, the buff Transfers plays (spec/06), as the season's data names it: free to play in the picture. */
const FREES: BuffEffect = "freeTransfers";
const remake = season.settings.buffs.find((buff) => buff.effect === FREES);
if (!remake) throw new Error("The season's data has no buff that frees the week's transfers.");
export const REMAKE = { name: remake.name, effect: FREES, does: BUFF_DOES.Remake };
