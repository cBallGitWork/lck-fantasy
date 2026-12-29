// The Leagues page's calls (spec/08): the signed-in manager's leagues in a season, and the private
// league actions, each for the account's own entry there. Public, as the page calls them; who acts is
// the sign-in's, never sent. Each action runs its own in privateLeagues.ts, its rules and checks.
import { paginationOptsValidator, type PaginationResult } from "convex/server";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { deadlinePassed, gameweekIn, gameweeksOf } from "../gameweeks/gameweek";
import { refuse } from "../refusal";
import { entryOf, signedInAccount } from "../signIn/store";
import { findSeason, seasonArgs } from "../world/season";
import { teamCodesOf } from "../world/teams";
import type { Acting, LeagueRefusal } from "./acting";
import { currentGameweek, startGameweekChoices } from "./membership";
import {
  createPrivateLeagueFor,
  deletePrivateLeagueFor,
  joinPrivateLeagueFor,
  leavePrivateLeagueFor,
  removeFromPrivateLeagueFor,
  renamePrivateLeagueFor,
} from "./privateLeagues";
import { builtTable, keptRow, leaguesWithSizes, membersPageOf } from "./rows";
import { tabKey } from "./tabs";
import type { WrongCode } from "./wrongCodes";

/** Why a page call was refused: a league action's reasons, or no team in the season to act for. */
export type PageRefusal = LeagueRefusal | { rule: "noTeam" };

const refusePage = refuse<PageRefusal>;

/** The signed-in account's entry in the season; null when nobody is signed in, the season isn't
 *  stored or the account has no team in it. */
async function myEntry(ctx: QueryCtx, { competition, year }: { competition: string; year: number }): Promise<Acting | null> {
  const account = await signedInAccount(ctx);
  if (account === null) return null;
  const found = await findSeason(ctx, competition, year);
  if (found === null) return null;
  const entry = await entryOf(ctx, account, found.season._id);
  return entry === null ? null : { account, entry, ...found };
}

/** The entry an action is for; refused when nobody is signed in or they have no team in the season. */
async function actingEntry(ctx: QueryCtx, args: { competition: string; year: number }): Promise<Acting> {
  const mine = await myEntry(ctx, args);
  if (mine !== null) return mine;
  throw refusePage({ rule: (await signedInAccount(ctx)) === null ? "signedOut" : "noTeam" });
}

/** A league in the list, as the page names it: Overall, a country, a team by its code, or a private
 *  league with its code, its first gameweek and whether you made it. */
export type MyLeague = { id: Id<"leagues">; size: number } & (
  | { kind: "overall" }
  | { kind: "country"; country: string }
  | { kind: "team"; team: string }
  | { kind: "private"; name: string; code: string; startGameweek: number; maker: boolean }
);

/** A supporter league's team code, from its competition's `codes`; throws on a team the competition hasn't. */
export function teamCodeOf(league: Doc<"leagues"> & { kind: "team" }, codes: ReadonlyMap<Id<"teams">, string>): string {
  const team = codes.get(league.team);
  if (team === undefined) throw new Error(`League ${league._id}'s team ${league.team} isn't one of its competition's.`);
  return team;
}

/** A league as a page lists it: its kind and what names it, a team's by its code. */
export function myLeague(league: Doc<"leagues"> & { size: number }, entry: Id<"entries">, codes: ReadonlyMap<Id<"teams">, string>): MyLeague {
  const base = { id: league._id, size: league.size };
  switch (league.kind) {
    case "overall":
      return { ...base, kind: "overall" };
    case "country":
      return { ...base, kind: "country", country: league.country };
    case "team":
      return { ...base, kind: "team", team: teamCodeOf(league, codes) };
    case "private":
      return { ...base, kind: "private", name: league.name, code: league.code, startGameweek: league.startGameweek, maker: league.maker === entry };
  }
}

/**
 * The Leagues page's list (spec/08, The Leagues page): your leagues, Overall, country and team first,
 * then your private leagues, each with its size; how many private leagues you're in and the cap; the
 * gameweek it is and whether its deadline has passed; and the gameweeks a new league can count from,
 * each with its deadline. Null when nobody is signed in or they have no team in the season.
 */
export const myLeagues = query({
  args: seasonArgs,
  handler: async (ctx, args) => {
    const mine = await myEntry(ctx, args);
    if (mine === null) return null;
    const { entry, season, competition } = mine;
    const codes = await teamCodesOf(ctx, competition.name);
    const leagues = (await leaguesWithSizes(ctx, entry._id)).map((league) => myLeague(league, entry._id, codes));
    const gameweeks = await gameweeksOf(ctx, season._id);
    const at = await now(ctx);
    const current = currentGameweek(gameweeks, at);
    return {
      leagues,
      privates: { count: leagues.filter((league) => league.kind === "private").length, cap: season.settings.privateLeagueCap },
      gameweek: { number: current, deadlinePassed: deadlinePassed(gameweekIn(gameweeks, season._id, current).deadline, at) },
      startChoices: startGameweekChoices(gameweeks, at).map(({ number, deadline }) => ({ gameweek: number, deadline })),
    };
  },
});

/** A member a league's maker may remove who has no row on the table shown. */
export interface OffTable {
  entry: Id<"entries">;
  teamName: string;
  country: string;
}

/**
 * One page of the members of a private league with no row on its table on `split`'s tab, the season's when not given:
 * every member before the table has its first counted gameweek, then only a manager new to the game whose first gameweek
 * hasn't counted. A page at a time, so a league of thousands never asks one call for more reads than Convex allows
 * (#1169); the page sorts them by team name. Read for the maker alone, so Remove a manager reaches them too (spec/08,
 * Private leagues: the maker removes a manager, with no condition); anyone else, or a league that isn't private, gets none.
 */
export const membersOffTable = query({
  args: { ...seasonArgs, league: v.id("leagues"), split: v.optional(v.number()), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { league: leagueId, split, paginationOpts, ...args }): Promise<PaginationResult<OffTable>> => {
    const mine = await myEntry(ctx, args);
    const league = await ctx.db.get(leagueId);
    if (mine === null || league === null || league.kind !== "private" || league.maker !== mine.entry._id) return { page: [], isDone: true, continueCursor: "" };
    const built = await builtTable(ctx, league._id, tabKey(split, undefined));
    const members = await membersPageOf(ctx, league._id, paginationOpts);
    const off: OffTable[] = [];
    for (const { entry: id } of members.page) {
      if (id === mine.entry._id || (built !== null && (await keptRow(ctx, built, id)) !== null)) continue;
      const entry = await ctx.db.get(id);
      if (entry === null) throw new Error(`League ${league._id} holds entry ${id}, which isn't stored.`);
      const manager = await ctx.db.get(entry.manager);
      if (manager === null) throw new Error(`Entry ${id}'s manager ${entry.manager} isn't stored.`);
      off.push({ entry: id, teamName: entry.teamName, country: manager.country });
    }
    return { ...members, page: off };
  },
});

export const createLeague = mutation({
  args: { ...seasonArgs, name: v.string(), startGameweek: v.number() },
  handler: async (ctx, { name, startGameweek, ...season }): Promise<{ league: Id<"leagues">; code: string }> =>
    createPrivateLeagueFor(ctx, await actingEntry(ctx, season), { name, startGameweek }),
});

/** Join by code, or a link's code: the league joined, or why the code joined nothing, returned so its
 *  count towards Join's pause is kept. A league you were removed from says what a code no league has
 *  says, so a ban isn't announced (Craig, 28 Nov 2026); another region's names its region (Craig,
 *  9 Dec 2026). A pause, the cap or a full league is refused (spec/08). */
export const joinLeague = mutation({
  args: { ...seasonArgs, code: v.string() },
  handler: async (ctx, { code, ...season }): Promise<{ joined: Id<"leagues"> } | { wrong: Exclude<WrongCode, { rule: "removed" }> }> => {
    const joined = await joinPrivateLeagueFor(ctx, await actingEntry(ctx, season), code);
    if ("joined" in joined) return joined;
    return { wrong: joined.wrong.rule === "removed" ? { rule: "noCode", code } : joined.wrong };
  },
});

const leagueArgs = { ...seasonArgs, league: v.id("leagues") };

export const renameLeague = mutation({
  args: { ...leagueArgs, name: v.string() },
  handler: async (ctx, { league, name, ...season }): Promise<null> => {
    await renamePrivateLeagueFor(ctx, await actingEntry(ctx, season), league, name);
    return null;
  },
});

export const removeFromLeague = mutation({
  args: { ...leagueArgs, member: v.id("entries") },
  handler: async (ctx, { league, member, ...season }): Promise<null> => {
    await removeFromPrivateLeagueFor(ctx, await actingEntry(ctx, season), league, member);
    return null;
  },
});

export const deleteLeague = mutation({
  args: leagueArgs,
  handler: async (ctx, { league, ...season }): Promise<null> => {
    await deletePrivateLeagueFor(ctx, await actingEntry(ctx, season), league);
    return null;
  },
});

export const leaveLeague = mutation({
  args: leagueArgs,
  handler: async (ctx, { league, ...season }): Promise<null> => {
    await leavePrivateLeagueFor(ctx, await actingEntry(ctx, season), league);
    return null;
  },
});
