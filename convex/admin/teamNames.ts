// Removing an offensive team name (spec/09, Signing up; Craig, 30 Nov 2026): an admin resets it to a
// plain stand-in, such as `Team 48213`, as FPL. The manager can rename it in Settings. A hangul
// banner is moderated like team names (spec/12, Settings; spec/13): being optional, it is cleared,
// and Profile shows just the team name until the manager sets a new one. An offensive private league is
// renamed (spec/08; Craig, 8 Dec 2026).
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation, query, type MutationCtx } from "../_generated/server";
import { leagueName } from "../leagues/privateLeagues";
import { refuse } from "../refusal";
import { requireSeasonById } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { requireAdmin } from "./access";
import { playedSeason } from "./seasonReport";

/** Why a name wasn't changed, for the admin page to say: its team or private league is gone, or the new name breaks a rule. */
export type NameRefusal = { rule: "teamGone" } | { rule: "leagueGone" } | { rule: "noName" } | { rule: "nameTooLong"; max: number };

/** The most teams or leagues one search finds: more than that, and the admin types more of the name. */
const NAMES_FOUND = 20;

/** What a search found, the closest first, and whether more were left out. */
export interface NamesFound<R> {
  found: R[];
  more: boolean;
}

/** A team found by its name, with what tells it from another of the same name. */
export interface FoundTeam {
  entry: Id<"entries">;
  teamName: string;
  country: string;
  /** Its favourite team's code; undefined for a team the data no longer has. */
  favouriteTeam?: string;
  /** When it signed up, in ms since the epoch. */
  joinedAt: number;
}

/** A private league found by its name, with what tells it from another of the same name: its code is its own. */
export interface FoundLeague {
  league: Id<"leagues">;
  name: string;
  code: string;
  /** Its maker's team name; undefined once the maker's team is gone. */
  maker?: string;
}

/** The season being played's teams with a word of their name starting with one of `name`'s, the closest first. */
export const findTeams = query({
  args: { competition: v.string(), name: v.string() },
  handler: async (ctx, { competition, name }): Promise<NamesFound<FoundTeam>> => {
    await requireAdmin(ctx);
    const season = await playedSeason(ctx, competition);
    if (season === undefined) return { found: [], more: false };
    const entries = await ctx.db
      .query("entries")
      .withSearchIndex("search_teamName", (q) => q.search("teamName", name).eq("season", season._id))
      .take(NAMES_FOUND + 1);
    const codes = await teamCodesOf(ctx, competition);
    const found = await Promise.all(
      entries.slice(0, NAMES_FOUND).map(async (entry) => {
        const manager = await ctx.db.get(entry.manager);
        if (manager === null) throw new Error(`Entry ${entry._id}'s manager is gone.`);
        return { entry: entry._id, teamName: entry.teamName, country: manager.country, favouriteTeam: codes.get(entry.favouriteTeam), joinedAt: entry._creationTime };
      }),
    );
    return { found, more: entries.length > NAMES_FOUND };
  },
});

/** The season being played's private leagues, found as `findTeams` finds a team. */
export const findLeagues = query({
  args: { competition: v.string(), name: v.string() },
  handler: async (ctx, { competition, name }): Promise<NamesFound<FoundLeague>> => {
    await requireAdmin(ctx);
    const season = await playedSeason(ctx, competition);
    if (season === undefined) return { found: [], more: false };
    const leagues = await ctx.db
      .query("leagues")
      .withSearchIndex("search_name", (q) => q.search("name", name).eq("season", season._id))
      .take(NAMES_FOUND + 1);
    const found = await Promise.all(
      leagues.slice(0, NAMES_FOUND).map(async (league) =>
        league.kind === "private" ? [{ league: league._id, name: league.name, code: league.code, maker: (await ctx.db.get(league.maker))?.teamName }] : [],
      ),
    );
    return { found: found.flat(), more: leagues.length > NAMES_FOUND };
  },
});

/** The stand-in's number runs from this to `STAND_IN_TOP` less one: always five digits. */
const STAND_IN_BOTTOM = 10_000;
const STAND_IN_TOP = 100_000;

/** A plain stand-in team name, such as `Team 48213`, its number from `random` (0 to under 1). */
export function standInName(random: () => number): string {
  return `Team ${STAND_IN_BOTTOM + Math.floor(random() * (STAND_IN_TOP - STAND_IN_BOTTOM))}`;
}

/** Checks the caller is an admin and that the entry is still there. */
async function adminEntry(ctx: MutationCtx, entry: Id<"entries">): Promise<void> {
  await requireAdmin(ctx);
  if ((await ctx.db.get(entry)) === null) throw refuse<NameRefusal>({ rule: "teamGone" });
}

/** An admin resets an entry's offensive team name to a stand-in and gets the new name back. */
export const resetTeamName = mutation({
  args: { entry: v.id("entries") },
  handler: async (ctx, { entry }) => {
    await adminEntry(ctx, entry);
    const teamName = standInName(Math.random);
    await ctx.db.patch(entry, { teamName });
    return teamName;
  },
});

/** An admin clears an entry's offensive hangul banner. */
export const clearBanner = mutation({
  args: { entry: v.id("entries") },
  handler: async (ctx, { entry }) => {
    await adminEntry(ctx, entry);
    await ctx.db.patch(entry, { banner: undefined });
  },
});

/** An admin renames an offensive private league, checked as its maker's name is; every member sees it. */
export const renameLeague = mutation({
  args: { league: v.id("leagues"), name: v.string() },
  handler: async (ctx, { league, name }) => {
    await requireAdmin(ctx);
    const row = await ctx.db.get(league);
    if (row?.kind !== "private") throw refuse<NameRefusal>({ rule: "leagueGone" });
    const { season } = await requireSeasonById(ctx, row.season, `League ${league}`);
    const stored = leagueName(name, season.settings);
    await ctx.db.patch(league, { name: stored });
    return stored;
  },
});
