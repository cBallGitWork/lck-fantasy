// The region the app shows, read from its season's data (#374): its name, its address, its season's
// label, its time zone and its money. The page's address says which (`/lec/points`, #738), out of the
// regions the site opens; the server, which has no address, reads the site's first, the LCK.

import type { TierCutoff } from "../convex/leagues/tiers";
import lck2026 from "../data/lck/2026/season-2026.json";
import lckRounds2026 from "../data/lck/2026/rounds-2026.json";
import lck2027 from "../data/lck/season-2027.json";
import lecRounds2027 from "../data/lec/rounds-2027.json";
import lec2027 from "../data/lec/season-2027.json";

/** A knockout stage's matches by round, its teams not known: each one's start, or its day alone, where it is out.
 *  `from` is the stage's first day, for one the server has no gameweeks for yet. */
export interface StageRounds {
  name: string;
  bestOf: number;
  from?: string;
  matches: { round: string; start?: string; day?: string }[];
}

/** A season's file and what it holds, and its knockout stages' rounds where they are out. */
type SeasonFile = { file: string; data: Omit<typeof lck2027, "splitCount"> & { splitCount?: number }; rounds?: { stages: StageRounds[] } };

/** Every season a site can show, by its region's address and its year: 2026 is the simulated one, staging's alone (spec/15, Where). */
const SEASONS = {
  lck: {
    2026: { file: "data/lck/2026/season-2026.json", data: lck2026, rounds: lckRounds2026 },
    2027: { file: "data/lck/season-2027.json", data: lck2027 },
  },
  lec: { 2027: { file: "data/lec/season-2027.json", data: lec2027, rounds: lecRounds2027 } },
} satisfies Record<string, Record<number, SeasonFile>>;

export type RegionKey = keyof typeof SEASONS;

const isRegion = (key: string): key is RegionKey => Object.hasOwn(SEASONS, key);

/** The season a site opens with no setting. */
const LIVE_YEAR = 2027;

/** What a site opens: its regions, the first where bare flol.gg goes, and the year of the season each plays. */
export type Site = { regions: readonly [RegionKey, ...RegionKey[]]; years: Partial<Record<RegionKey, number>> };

/**
 * A site from its two settings (ARCHITECTURE.md, Deploys): `FLOL_REGIONS`, the regions it opens (`lec`, or `lck,lec`), and
 * `FLOL_YEAR`, their season. A region may name its own (`lck:2026,lec:2027`), as staging's simulated LCK has no LEC beside it.
 * Unset, it opens the LCK's 2027. A region or a season with no data stops the build, never a page.
 */
export function siteFrom(regions: string | undefined, year: string | undefined): Site {
  const years: Site["years"] = {};
  const [first, ...rest] = (regions || "lck").split(",").map((entry) => {
    const [key = "", own] = entry.split(":").map((part) => part.trim());
    if (!isRegion(key)) throw new Error(`FLOL_REGIONS names no region "${key}": it takes ${Object.keys(SEASONS).join(" and ")}, split by commas.`);
    years[key] = Number(own ?? (year || LIVE_YEAR));
    seasonOf(key, years[key]);
    return key;
  });
  return { regions: [first as RegionKey, ...rest], years };
}

/** A region's season of a year; none is an error, never another year's. */
function seasonOf(key: RegionKey, year = LIVE_YEAR): SeasonFile {
  const season = (SEASONS[key] as Record<number, SeasonFile>)[year];
  if (!season) throw new Error(`There is no ${key.toUpperCase()} season for ${year} (FLOL_REGIONS, FLOL_YEAR).`);
  return season;
}

/**
 * The region an address opens: the one it names, else the site's first. One it names that this site doesn't open is `closed`,
 * shown in the first's frame.
 */
export function regionAt(path: string, { regions }: Site): { region: RegionKey; closed?: RegionKey } {
  const named = path.split("/").find(Boolean)?.toLowerCase() ?? "";
  if (!isRegion(named)) return { region: regions[0] };
  return regions.includes(named) ? { region: named } : { region: regions[0], closed: named };
}

/** Whether an address is bare flol.gg on a site that opens more than one region: there a visitor picks one (spec/16). */
export const choosesAt = (path: string, { regions }: Site) => regions.length > 1 && path.split("/").every((part) => part === "");

// Written into the pages by vite.config.ts; on the server neither is there.
declare const __FLOL_REGIONS__: string | undefined;
declare const __FLOL_YEAR__: string | undefined;

const site = siteFrom(
  typeof __FLOL_REGIONS__ === "undefined" ? undefined : __FLOL_REGIONS__,
  typeof __FLOL_YEAR__ === "undefined" ? undefined : __FLOL_YEAR__,
);
/** The page's address in a browser; the server and most tests have none. */
const address = (globalThis as { location?: { pathname?: string } }).location?.pathname;
const { region, closed } = regionAt(address ?? "", site);
const { file, data: season, rounds } = seasonOf(region, site.years[region]);

/** The region's key, as its data folder and its address name it: `lck`. */
export const REGION_KEY = region;

/** The region's season, as data/<region>/ holds it: read here once, every other file reads it from here. */
export const SEASON_DATA = season;
/** The season's knockout stages by round, where they are out. */
export const STAGE_ROUNDS: readonly StageRounds[] = rounds?.stages ?? [];
/** How many splits a season's file gives it, those whose dates aren't out counted. */
const splitsIn = ({ splitCount, splits }: SeasonFile["data"]) => splitCount ?? splits.length;
/** How many splits the season has, those whose dates aren't out counted. */
export const SPLIT_COUNT = splitsIn(season);
/** `SPLIT_COUNT` for any season, by its competition's name and its year, for the server: the count isn't stored. Undefined for one with no file. */
export function splitCountOf(competition: string, year: number): number | undefined {
  const held = Object.values(SEASONS).flatMap((years): SeasonFile[] => Object.values(years)).find(({ data }) => data.competition.name === competition && data.year === year);
  return held && splitsIn(held.data);
}
/** Overall's tier cut-offs from the season's settings (spec/08), typed as the tier rules take them:
 *  convex/world/season.ts's validators check the file's tiers and divisions as it is loaded. */
export const TIER_CUTOFFS = season.settings.tierCutoffs as readonly TierCutoff[];
/** The season's file, as an error names it. */
export const SEASON_FILE = file;

/** What a region is made from, as data/<region>/ holds it: its competition and its season's year. */
type RegionSeason = {
  competition: { name: string; timeZone: string; currency: string };
  year: number;
};

/** A region's name (`LCK`), its address (`/lck`, #374), its season's label, as Overall's head
 *  names it (`LCK 2027`), its time zone and the sign its money is written with. Its zone is never shown:
 *  every time on screen is the manager's own (Craig, 19 Nov 2026). */
export function regionOf({ competition: { name, timeZone, currency }, year }: RegionSeason) {
  return { name, address: `/${name.toLowerCase()}`, season: `${name} ${year}`, timeZone, currency };
}

export const REGION = regionOf(season);

/** Every region this site opens, in its order, each with its name and address (the top bar's switcher), its season as
 *  the server's calls name it and its Overall's tier cut-offs (a two-region profile's halves). */
export const SITE_REGIONS = site.regions.map((key) => {
  const { data } = seasonOf(key, site.years[key]);
  const { name, address: home } = regionOf(data);
  return { key, name, address: home, season: { competition: name, year: data.year }, tierCutoffs: data.settings.tierCutoffs as readonly TierCutoff[] };
});

/** A region's season as this site plays it, as data/<region>/ holds it: the chooser names each region's weeks from it. */
export const siteSeasonOf = (key: RegionKey) => seasonOf(key, site.years[key]).data;

/** The page is bare flol.gg's chooser (spec/16): it is in no region, and its links load each region's own pages. */
export const AT_CHOOSER = address !== undefined && choosesAt(address, site);

/** What every page's address starts with: the region's own (`/lec`). Nothing where there is no address, nor on the chooser. */
export const REGION_BASE = address === undefined || AT_CHOOSER ? "" : REGION.address;

/** The region the address names that this site doesn't open (`LCK`); none on every other page. */
export const CLOSED_REGION = closed?.toUpperCase();

/** Whether the region has the Korean touches (spec/13): hangul and 화이팅!. The LEC has none (spec/16). */
export const KOREAN = season.competition.region === "Korea";

/** The region's season as the server's calls name it: `{ competition: "LCK", year: 2027 }`. */
export const REGION_SEASON = { competition: REGION.name, year: season.year };
