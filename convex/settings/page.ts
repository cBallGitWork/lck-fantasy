// The Settings page's calls (spec/12, Settings): the signed-in manager's settings in a season, and its one Save. Public,
// as the page calls them; who reads and saves is the sign-in's, never sent (SQ-809).
import { v } from "convex/values";
import { cleanName, isBlankName, nameLength } from "../../shared/names";
import { isZone } from "../../shared/zone";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { gameweeksOf, openGameweek } from "../gameweeks/gameweek";
import { countActing, type LeagueRefusal } from "../leagues/acting";
import { canChangeFavouriteTeam } from "../leagues/membership";
import { entriesOf, firstDeadlineOf, firstDeadlineOfAll, moveCountry, moveFavouriteTeam } from "../leagues/store";
import { refuse } from "../refusal";
import { entryOf, liveAccount, managerOf, signedInAccount } from "../signIn/store";
import type { WriteRefusal } from "../signIn/writeLimits";
import { findSeason, seasonArgs } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { deleteRowsOf, eraseAccount, eraseEntry } from "./deleting";
import { dataOf } from "./download";

/** Why a Save was refused, for the page to say: nobody signed in or no team in the season, a team name sign-up
 *  wouldn't take, a zone that doesn't exist, a favourite team or country past its lock, or the write limit. */
export type SettingsRefusal =
  | { rule: "signedOut" | "noTeam" | "noName" | "favouriteTeamFixed" | "countryFixed" | "noCountry" }
  | { rule: "nameTooLong"; max: number }
  | { rule: "unknownZone"; zone: string }
  | Extract<LeagueRefusal, { rule: "unknownTeam" | "unknownCountry" }>
  | WriteRefusal;

const refuseSettings = refuse<SettingsRefusal>;

/** The signed-in account's manager and entry in the season, with the season; null when nobody is signed in, the
 *  season isn't stored or the account has no team in it. */
async function mine(ctx: QueryCtx, { competition, year }: { competition: string; year: number }) {
  const account = await signedInAccount(ctx);
  if (account === null) return null;
  const found = await findSeason(ctx, competition, year);
  if (found === null) return null;
  const entry = await entryOf(ctx, account, found.season._id);
  const manager = await managerOf(ctx, account);
  return entry === null || manager === null ? null : { account, entry, manager, ...found };
}

/** The account's email and how it signs in, as Convex Auth keeps them (convex/auth.ts); null where it keeps none. */
async function signInOf(ctx: QueryCtx, account: string): Promise<{ email: string | null; provider: string | null }> {
  const user = ctx.db.normalizeId("users", account);
  if (user === null) return { email: null, provider: null };
  const row = await ctx.db.get(user);
  const way = await ctx.db
    .query("authAccounts")
    .withIndex("userIdAndProvider", (q) => q.eq("userId", user))
    .first();
  return { email: row?.email ?? null, provider: way?.provider ?? null };
}

/** The manager's teams in the year's other regions, by name (spec/12: delete one region's team or the account). */
async function otherTeamsOf(ctx: QueryCtx, entries: readonly Doc<"entries">[], season: Doc<"seasons">): Promise<string[]> {
  const others = entries.filter((row) => row.season !== season._id);
  const seasons = await Promise.all(others.map((row) => ctx.db.get(row.season)));
  return others.filter((_, i) => seasons[i]?.year === season.year).map((row) => row.teamName);
}

/**
 * The Settings page's data: what the manager has saved (the team name, favourite team by its code, country, the zone
 * picked or null for the browser's, the two emails), when favourite team and country each lock and whether they
 * have, the season's cap on the team name, the next deadline (null once every one has passed), the account's email and provider, and the
 * manager's teams in other regions, and what the Delete sheet lists (./deleting.ts). Null when nobody is signed in or
 * they have no team in the season.
 */
export const mySettings = query({
  args: seasonArgs,
  handler: async (ctx, args) => {
    const found = await mine(ctx, args);
    if (found === null) return null;
    const { account, entry, manager, season, competition } = found;
    const at = await now(ctx);
    const entries = await entriesOf(ctx, manager);
    const favouriteTeam = (await teamCodesOf(ctx, competition.name)).get(entry.favouriteTeam);
    if (favouriteTeam === undefined) throw new Error(`Entry ${entry._id}'s favourite team isn't one of ${competition.name}'s.`);
    const favouriteTeamLocks = await firstDeadlineOf(ctx, entry);
    const countryLocks = await firstDeadlineOfAll(ctx, entries);
    return {
      teamName: entry.teamName,
      favouriteTeam,
      country: manager.country,
      timeZone: manager.timeZone ?? null,
      deadlineReminder: manager.emails?.deadlineReminder ?? false,
      weeklyRecap: manager.emails?.weeklyRecap ?? false,
      favouriteTeamLocks,
      favouriteTeamLocked: !canChangeFavouriteTeam(favouriteTeamLocks, at),
      countryLocks,
      countryLocked: !canChangeFavouriteTeam(countryLocks, at),
      nameMax: season.settings.teamNameMaxLength,
      deadline: openGameweek(await gameweeksOf(ctx, season._id), at)?.deadline ?? null,
      ...(await signInOf(ctx, account)),
      otherTeams: await otherTeamsOf(ctx, entries, season),
      deleting: await deleteRowsOf(ctx, entry, manager, competition.name),
    };
  },
});

/** Delete team: this region's team erased, for a manager with a team in another region too, who keeps it and the
 *  account (spec/12). A manager with no other team deletes the account instead, as the page offers no other key. */
export const deleteTeam = mutation({
  args: seasonArgs,
  handler: async (ctx, args): Promise<null> => {
    const found = await mine(ctx, args);
    if (found === null) throw refuseSettings({ rule: (await signedInAccount(ctx)) === null ? "signedOut" : "noTeam" });
    const others = await otherTeamsOf(ctx, await entriesOf(ctx, found.manager), found.season);
    if (others.length === 0) throw new Error(`Manager ${found.manager._id} has no other team: Delete account erases this one.`);
    await eraseEntry(ctx, found.entry);
    return null;
  },
});

/** The signed-in account's email and provider, for Settings with no team in the season: its Account part alone
 *  (#1170). `elsewhere` is null with no team anywhere; else the account's teams, newest first, which Delete account
 *  would erase too, and what the Delete sheet lists for the newest (./deleting.ts) (#1243). Null when nobody is
 *  signed in, and once the account is deleted, so the page loads until its sign-out lands (#1269). */
export const mySignIn = query({
  args: {},
  handler: async (ctx) => {
    const account = await liveAccount(ctx);
    if (account === null) return null;
    const manager = await managerOf(ctx, account);
    return { ...(await signInOf(ctx, account)), elsewhere: manager === null ? null : await elsewhereOf(ctx, manager) };
  },
});

/** The manager's teams, newest first, and the Delete sheet's rows for the newest; null with none. */
async function elsewhereOf(ctx: QueryCtx, manager: Doc<"managers">) {
  const entries = [...(await entriesOf(ctx, manager))].sort((a, b) => b._creationTime - a._creationTime);
  const newest = entries[0];
  if (newest === undefined) return null;
  const season = await ctx.db.get(newest.season);
  const competition = season === null ? null : await ctx.db.get(season.competition);
  if (competition === null) throw new Error(`Entry ${newest._id}'s season or its competition isn't stored.`);
  return { teams: entries.map((row) => row.teamName), deleting: await deleteRowsOf(ctx, newest, manager, competition.name) };
}

/** Download my data: the signed-in manager's six parts, every region's teams in them (./download.ts). Null when
 *  nobody is signed in or they have never signed up. */
export const myData = query({
  args: {},
  handler: async (ctx) => {
    const account = await signedInAccount(ctx);
    if (account === null) return null;
    const manager = await managerOf(ctx, account);
    return manager === null ? null : dataOf(ctx, manager, await signInOf(ctx, account));
  },
});

/** Delete account: every team and the account itself erased at once, signed out everywhere (spec/12); with no team,
 *  the sign-in alone (#1170). */
export const deleteAccount = mutation({
  args: {},
  handler: async (ctx): Promise<null> => {
    const account = await signedInAccount(ctx);
    if (account === null) throw refuseSettings({ rule: "signedOut" });
    await eraseAccount(ctx, account, await managerOf(ctx, account));
    return null;
  },
});

/**
 * Save: every setting at once, as the page's one Save button sends them, counted as one save towards the write limit
 * (#617). The team name follows sign-up's rules and the season's cap (spec/09; spec/12); the favourite team, sent by
 * its code, and the country move their leagues, and are refused once locked, only when they change (spec/08). A null
 * zone is the browser's. Refused whole, with nothing saved, when any part can't be.
 */
export const saveSettings = mutation({
  args: {
    ...seasonArgs,
    teamName: v.string(),
    favouriteTeam: v.string(),
    country: v.string(),
    timeZone: v.union(v.string(), v.null()),
    deadlineReminder: v.boolean(),
    weeklyRecap: v.boolean(),
  },
  handler: async (ctx, { favouriteTeam, country, timeZone, deadlineReminder, weeklyRecap, ...args }): Promise<null> => {
    const found = await mine(ctx, args);
    if (found === null) throw refuseSettings({ rule: (await signedInAccount(ctx)) === null ? "signedOut" : "noTeam" });
    const { account, entry, manager, season, competition } = found;
    await countActing(ctx, { account, season }, "saves");
    const teamName = cleanName(args.teamName);
    if (isBlankName(teamName)) throw refuseSettings({ rule: "noName" });
    const max = season.settings.teamNameMaxLength;
    if (nameLength(teamName) > max) throw refuseSettings({ rule: "nameTooLong", max });
    if (timeZone !== null && !isZone(timeZone)) throw refuseSettings({ rule: "unknownZone", zone: timeZone });
    const team = teamIdOf(await teamCodesOf(ctx, competition.name), favouriteTeam);
    if (team !== entry.favouriteTeam) await moveFavouriteTeam(ctx, entry, competition.name, team);
    if (country.trim() !== manager.country) await moveCountry(ctx, manager, country);
    await ctx.db.patch(entry._id, { teamName });
    await ctx.db.patch(manager._id, { timeZone: timeZone ?? undefined, emails: { deadlineReminder, weeklyRecap } });
    return null;
  },
});

/** The team a code names among the competition's; refused for one it hasn't. */
function teamIdOf(codes: ReadonlyMap<Id<"teams">, string>, code: string): Id<"teams"> {
  for (const [id, teamCode] of codes) if (teamCode === code) return id;
  throw refuseSettings({ rule: "unknownTeam", teamId: code });
}
