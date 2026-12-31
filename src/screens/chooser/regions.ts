// What the home page at bare flol.gg shows of each region, as the server's reads (serverRegions.ts) and the picture's made-up
// data (fixtures.ts) both give it. Undefined is not known, still being read or failed to be: the page stands without it.
import type { TopScorer } from "../../../convex/gameweeks/topScorers";
import lckTeams from "../../../data/lck/teams.json";
import lecTeams from "../../../data/lec/teams.json";
import { SITE_REGIONS, type RegionKey } from "../../../shared/region";
import type { RoleKey, SquadSlot } from "../../rift";

export type SiteRegion = (typeof SITE_REGIONS)[number];

/** Picking in a region: its deadline in the visitor's own time (`Wed 3 Feb 7:45am`), and whether it is by invite only and they hold none. */
export interface Picking {
  deadline: string;
  inviteOnly: boolean;
}

/** The last finished week's top scorers, one a role, with their own points. */
export interface TopWeek {
  week: string;
  scorers: readonly (Pick<TopScorer, "name" | "team" | "points"> & { slot: RoleKey })[];
}

/** A series of the week, its day and time in the visitor's own zone. */
export interface HomeSeries {
  id: string;
  day: string;
  time: string;
  teams: readonly [string, string];
}

/** The week being picked for and its first series; `bestOf` where they are all as long. */
export interface HomeWeek {
  week: string;
  bestOf?: number;
  series: readonly HomeSeries[];
}

/** A pick in a squad started here; his price is unknown until the server's list is read. */
export interface KeptPick {
  team: string;
  name: string;
  priceWon?: number;
}

/** A squad started in this browser and not saved. */
export interface KeptSquad {
  picks: Partial<Record<SquadSlot, KeptPick>>;
  /** Places still empty, of how many. */
  left: number;
  size: number;
  /** What is left of the budget, in won; undefined until the prices are read, or with no budget. */
  bank?: number;
}

export interface HomeRegion {
  /** Null with nothing to pick for: every deadline has passed, or the season isn't stored yet. */
  picking: Picking | null | undefined;
  /** Null before a week has finished. */
  top: TopWeek | null | undefined;
  /** Null as `picking`. */
  week: HomeWeek | null | undefined;
  /** None where nothing is kept, or it can't be finished here yet. */
  kept?: KeptSquad;
}

export type HomeRegions = Record<RegionKey, HomeRegion>;

/** The two leagues in the site's order: the first at the left on the page's own ground, the second over the seam. */
export const [NEAR, FAR] = SITE_REGIONS as [SiteRegion, SiteRegion];

/** The region whose squad this visitor started here, the site's first where there are two; none for a new visitor. */
export const startedIn = (reads: HomeRegions): SiteRegion | undefined => [NEAR, FAR].find(({ key }) => reads[key].kept);

/** Each region's teams, in its data's order. */
export const TEAMS: Record<RegionKey, readonly string[]> = { lck: lckTeams.teams.map((team) => team.code), lec: lecTeams.teams.map((team) => team.code) };

/** How many of a week's series the page shows; the rest are a key away, on Schedule. */
export const SERIES_SHOWN = 3;
