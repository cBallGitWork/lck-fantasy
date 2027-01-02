// A two-region manager's profile top (spec/16, Profile and following; approved/regions/profile-top.html): a half for each
// region they play, from the server's list of their teams. Pure, so it is tested without a deployment.
import type { ManagerRegion } from "../../../convex/profile/regions";
import type { TablePage } from "../../../convex/leagues/tablePage";
import { REGION_KEY, SITE_REGIONS } from "../../../shared/region";
import type { Standing } from "../../parts";
import { PATHS } from "../../paths";
import { rowOf, tierOf } from "../../server/leagues";

type SiteRegion = (typeof SITE_REGIONS)[number];

/** A region on a two-region manager's top: its team, favourite team and Overall. */
export interface RegionHalf {
  key: string;
  /** The region's name: `LCK`. */
  name: string;
  team: string;
  favouriteTeam: string;
  overall: Standing;
  /** The manager's profile in that region; none on the half shown. */
  href?: string;
}

/** A profile's address in a region: `/lec/manager/<entry>`. A region's look is set as its page loads, so it is a page's address, never the router's. */
export const profileIn = (region: Pick<SiteRegion, "address">, entry: string) => `${region.address}${PATHS.profile.replace("$managerId", entry)}`;

/** The regions this site opens and the one shown: the page's own, but for a test. */
type Where = { site?: readonly SiteRegion[]; shown?: string };

/** The manager's teams in the regions this site opens, in the site's order. */
function played(regions: readonly ManagerRegion[], site: readonly SiteRegion[]) {
  return site.flatMap((region) => {
    const team = regions.find((one) => one.competition === region.season.competition && one.year === region.season.year);
    return team ? [{ region, team }] : [];
  });
}

/**
 * The halves, the region shown first, so the league you came from leads (Craig, 2 Jan 2027),
 * with `here`'s Overall, and each other with its own, read from its Overall's table on its region's cut-offs, and its
 * address. None for a manager in one region: the top is as it was (spec/16).
 */
export function halvesOf(
  regions: readonly ManagerRegion[],
  here: Standing,
  tableOf: (league: string) => TablePage | null | undefined,
  { site = SITE_REGIONS, shown = REGION_KEY }: Where = {},
): RegionHalf[] | undefined {
  const teams = played(regions, site);
  if (teams.length < 2) return undefined;
  const halves = teams.map(({ region, team }): RegionHalf => {
    const half = { key: region.key, name: region.name, team: team.team, favouriteTeam: team.favouriteTeam };
    if (region.key === shown) return { ...half, overall: here };
    const table = team.overall === null ? null : tableOf(team.overall);
    const row = rowOf(table, team.entry);
    return { ...half, overall: { tier: tierOf(row, table?.size ?? 0, region.tierCutoffs), rank: row?.rank ?? null, move: row?.move ?? null }, href: profileIn(region, team.entry) };
  });
  return [...halves.filter(({ href }) => href === undefined), ...halves.filter(({ href }) => href !== undefined)];
}

/** Each other region's Overall, as the tables read them, with the manager's row there. */
export const otherOveralls = (regions: readonly ManagerRegion[] | undefined, { site = SITE_REGIONS, shown = REGION_KEY }: Where = {}) =>
  played(regions ?? [], site).flatMap(({ region, team }) => (region.key === shown || team.overall === null ? [] : [{ id: team.overall, season: region.season, entry: team.entry }]));

/** Where a manager with no team in the region shown opens: their team in another this site opens (spec/16: from the LCK,
 *  an LEC-only manager opens on their LEC team). None where they play none. */
export function openedElsewhere(regions: readonly ManagerRegion[], { site = SITE_REGIONS, shown = REGION_KEY }: Where = {}): string | undefined {
  const other = played(regions, site).find(({ region }) => region.key !== shown);
  return other && profileIn(other.region, other.team.entry);
}
