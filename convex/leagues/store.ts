// Leagues stored (spec/08): the three every manager joins, and private leagues made, joined, renamed,
// left and deleted. Each acts only for an entry the signed-in account holds (SQ-809). The cap and
// size, the gameweeks and the deadlines are read from the entry's season, never sent. A private league
// action's own work is its `…For`, run by the Leagues page's calls (page.ts) for the entry they found.
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, internalQuery, type MutationCtx, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { refuse } from "../refusal";
import { signedInAccount } from "../signIn/store";
import { countWrite, type WriteKind } from "../signIn/writeLimits";
import { gameweekOf, gameweeksOf } from "../gameweeks/gameweek";
import { requireSeasonById } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { joinPausedUntil, wrongCode, type WrongCode } from "./wrongCodes";
import {
  autoLeagues,
  canChangeFavouriteTeam,
  currentGameweek,
  joinCode,
  joinProblems,
  mayAct,
  normalCode,
  startGameweekChoices,
  type AutoLeague,
  type LeagueSettings,
  type PrivateLeagueAction,
} from "./membership";

/** Why a league action was refused, for the page to say: first, nobody signed in or another account's entry. */
export type LeagueRefusal =
  | { rule: "signedOut" | "notYours" }
  | ReturnType<typeof joinProblems>[number]
  | { rule: "noName" | "notMaker" | "makerLeaves" | "notMember" | "favouriteTeamFixed" | "countryFixed" | "noCountry" }
  | { rule: "startGameweek"; choices: number[] }
  | { rule: "unknownTeam"; teamId: string }
  | { rule: "joinPaused"; retryAt: number };

const refuseLeague = refuse<LeagueRefusal>;

/** A new entry joins its season's Overall, its country's league and its favourite team's (spec/08;
 *  spec/16, Leagues in the LEC). */
export const enterAutoLeagues = internalMutation({
  args: { entry: v.id("entries") },
  handler: async (ctx, { entry }) => {
    await ownEntry(ctx, entry);
    await joinAutoLeagues(ctx, entry);
  },
});

/** `enterAutoLeagues` inside another mutation: sign-up's (convex/signIn). */
export async function joinAutoLeagues(ctx: MutationCtx, entry: Id<"entries">) {
  const { row, manager } = await entryAndManager(ctx, entry);
  for (const auto of autoLeagues({ country: manager.country, favouriteTeamId: row.favouriteTeam })) {
    await join(ctx, await autoLeague(ctx, row.season, auto), entry);
  }
}

/** The favourite team, and with it the team league, until the deadline of the entry's first
 *  gameweek (spec/08). It is one of the entry's own competition's teams, as at sign-up, so an LCK
 *  entry never backs an LEC team (spec/08-leagues.md:13; spec/16). */
export const changeFavouriteTeam = internalMutation({
  args: { entry: v.id("entries"), team: v.id("teams") },
  handler: async (ctx, { entry, team }) => {
    const { entry: row, competition } = await ownEntryWriting(ctx, entry, "saves");
    if (!canChangeFavouriteTeam(await firstDeadlineOf(ctx, row), await now(ctx))) throw refuseLeague({ rule: "favouriteTeamFixed" });
    if (!(await teamCodesOf(ctx, competition.name)).has(team)) throw refuseLeague({ rule: "unknownTeam", teamId: team });
    // Every entry joins its team's league at sign-up, so one that isn't in it is a broken row, said so.
    const old = await membership(ctx, await autoLeague(ctx, row.season, { kind: "team", teamId: row.favouriteTeam }), entry);
    if (old === null) throw new Error(`Entry ${entry} isn't in its favourite team's league.`);
    await ctx.db.delete(old._id);
    await ctx.db.patch(entry, { favouriteTeam: team });
    await join(ctx, await autoLeague(ctx, row.season, { kind: "team", teamId: team }), entry);
  },
});

/** The country, and with it the country league in every region the manager plays, until the deadline
 *  of their first gameweek, as the favourite team (spec/08; spec/09). The country is the account's
 *  (spec/16), so that is the earliest first deadline of any of their entries. */
export const changeCountry = internalMutation({
  args: { entry: v.id("entries"), country: v.string() },
  handler: async (ctx, { entry, country }) => {
    const { manager } = await ownEntryWriting(ctx, entry, "saves");
    const trimmed = country.trim();
    if (trimmed === "") throw refuseLeague({ rule: "noCountry" });
    const entries = await ctx.db.query("entries").withIndex("by_manager", (q) => q.eq("manager", manager._id)).collect();
    const deadlines = await Promise.all(entries.map((row) => firstDeadlineOf(ctx, row)));
    if (!canChangeFavouriteTeam(Math.min(...deadlines), await now(ctx))) throw refuseLeague({ rule: "countryFixed" });
    for (const row of entries) {
      // Every entry joins its country's league at sign-up, so one that isn't in it is a broken row, said so.
      const old = await membership(ctx, await autoLeague(ctx, row.season, { kind: "country", country: manager.country }), row._id);
      if (old === null) throw new Error(`Entry ${row._id} isn't in its country's league.`);
      await ctx.db.delete(old._id);
      await join(ctx, await autoLeague(ctx, row.season, { kind: "country", country: trimmed }), row._id);
    }
    await ctx.db.patch(manager._id, { country: trimmed });
  },
});

/** A private league in its maker's season, so its region, its maker its first member, counting from
 *  this gameweek or a later one. */
export const createPrivateLeague = internalMutation({
  args: { entry: v.id("entries"), name: v.string(), startGameweek: v.number() },
  handler: async (ctx, { entry, ...args }) => createPrivateLeagueFor(ctx, await ownActing(ctx, entry), args),
});

/** `createPrivateLeague` for `acting`. */
export async function createPrivateLeagueFor(ctx: MutationCtx, acting: Acting, { name, startGameweek }: { name: string; startGameweek: number }) {
  await countActing(ctx, acting, "leagues");
  const { entry: { _id: entry }, season: { _id: season, settings } } = acting;
  const trimmed = name.trim();
  if (trimmed === "") throw refuseLeague({ rule: "noName" });
  const gameweeks = await gameweeksOf(ctx, season);
  const choices = startGameweekChoices(currentGameweek(gameweeks, await now(ctx)), Math.max(...gameweeks.map((gameweek) => gameweek.number)));
  if (!choices.includes(startGameweek)) throw refuseLeague({ rule: "startGameweek", choices });
  await checkJoin(ctx, entry, 0, settings);
  let code: string;
  do code = joinCode(trimmed, Math.random);
  while ((await leagueByCode(ctx, code)) !== null);
  const league = await ctx.db.insert("leagues", { season, kind: "private", name: trimmed, code, maker: entry, startGameweek });
  await join(ctx, league, entry);
  return { league, code };
}

/** Join a private league by its code, any case. Joining one already in changes nothing; a manager
 *  its maker removed can't rejoin (spec/08). A code joins only its own season's entries, so never
 *  another region's (spec/16). Each code that joins nothing counts towards the season's
 *  `wrongCodeLimit`, never its league writes; at the limit Join pauses, every code refused, until the
 *  window is up. */
export const joinPrivateLeague = internalMutation({
  args: { entry: v.id("entries"), code: v.string() },
  handler: async (ctx, { entry, code }) => joinPrivateLeagueFor(ctx, await ownActing(ctx, entry), code),
});

/** `joinPrivateLeague` for `acting`. */
export async function joinPrivateLeagueFor(ctx: MutationCtx, acting: Acting, code: string): Promise<{ joined: Id<"leagues"> } | { wrong: WrongCode }> {
  const { account, entry: { _id: entry }, season, competition } = acting;
  const { wrongCodeLimit, privateLeagueSize } = season.settings;
  const at = await now(ctx);
  const pausedUntil = await joinPausedUntil(ctx, account, wrongCodeLimit, at);
  if (pausedUntil !== null) throw refuseLeague({ rule: "joinPaused", retryAt: pausedUntil });
  // Counted before the code is looked up, so an account out of league writes can't try codes either.
  const write = await countActing(ctx, acting, "leagues");
  const wrong = async (why: WrongCode) => {
    // A wrong code has its own limit, so it gives its league write back; a season without that limit keeps it.
    if (wrongCodeLimit !== undefined) await ctx.db.delete(write);
    return wrongCode(ctx, account, at, why);
  };
  const league = await leagueByCode(ctx, normalCode(code));
  if (league === null) return wrong({ rule: "noCode", code });
  if (league.season !== season._id) {
    const theirs = (await requireSeasonById(ctx, league.season, `League ${league._id}`)).competition.name;
    // The same competition's other season is an old code, which joins nothing here either.
    return wrong(theirs === competition.name ? { rule: "noCode", code } : { rule: "otherRegion", competition: theirs });
  }
  if ((await membership(ctx, league._id, entry)) === null) {
    if ((await removal(ctx, league._id, entry)) !== null) return wrong({ rule: "removed" });
    // With no size limit the members aren't read: a big league's would count against the read limit for nothing.
    const size = privateLeagueSize === null ? 0 : (await members(ctx, league._id)).length;
    await checkJoin(ctx, entry, size, season.settings);
    await join(ctx, league._id, entry);
  }
  return { joined: league._id };
}

export const renamePrivateLeague = internalMutation({
  args: { entry: v.id("entries"), league: v.id("leagues"), name: v.string() },
  handler: async (ctx, { entry, league, name }) => renamePrivateLeagueFor(ctx, await ownActing(ctx, entry), league, name),
});

/** `renamePrivateLeague` for `acting`. */
export async function renamePrivateLeagueFor(ctx: MutationCtx, acting: Acting, league: Id<"leagues">, name: string) {
  await allowed(ctx, "rename", acting, league);
  const trimmed = name.trim();
  if (trimmed === "") throw refuseLeague({ rule: "noName" });
  await ctx.db.patch(league, { name: trimmed });
}

/** The maker takes a manager out of the league for good: they can't rejoin it (spec/08). */
export const removeFromPrivateLeague = internalMutation({
  args: { entry: v.id("entries"), league: v.id("leagues"), member: v.id("entries") },
  handler: async (ctx, { entry, league, member }) => removeFromPrivateLeagueFor(ctx, await ownActing(ctx, entry), league, member),
});

/** `removeFromPrivateLeague` for `acting`. */
export async function removeFromPrivateLeagueFor(ctx: MutationCtx, acting: Acting, league: Id<"leagues">, member: Id<"entries">) {
  await allowed(ctx, "remove", acting, league);
  if (member === acting.entry._id) throw refuseLeague({ rule: "makerLeaves" });
  await leave(ctx, league, member);
  await ctx.db.insert("leagueRemovals", { league, entry: member });
}

/** The maker deletes the league, and every membership and removal with it. */
export const deletePrivateLeague = internalMutation({
  args: { entry: v.id("entries"), league: v.id("leagues") },
  handler: async (ctx, { entry, league }) => deletePrivateLeagueFor(ctx, await ownActing(ctx, entry), league),
});

/** `deletePrivateLeague` for `acting`. */
export async function deletePrivateLeagueFor(ctx: MutationCtx, acting: Acting, league: Id<"leagues">) {
  await allowed(ctx, "delete", acting, league);
  await deleteLeague(ctx, league);
}

/** A league gone, and every membership and removal with it; who may delete it is the caller's to check. */
export async function deleteLeague(ctx: MutationCtx, league: Id<"leagues">) {
  for (const row of await members(ctx, league)) await ctx.db.delete(row._id);
  const removals = await ctx.db.query("leagueRemovals").withIndex("by_league", (q) => q.eq("league", league)).collect();
  for (const row of removals) await ctx.db.delete(row._id);
  await ctx.db.delete(league);
}

/** Any member but the maker leaves (spec/08). */
export const leavePrivateLeague = internalMutation({
  args: { entry: v.id("entries"), league: v.id("leagues") },
  handler: async (ctx, { entry, league }) => leavePrivateLeagueFor(ctx, await ownActing(ctx, entry), league),
});

/** `leavePrivateLeague` for `acting`. */
export async function leavePrivateLeagueFor(ctx: MutationCtx, acting: Acting, league: Id<"leagues">) {
  await allowed(ctx, "leave", acting, league);
  await leave(ctx, league, acting.entry._id);
}

/** Every league an entry is in, Overall, country and team first, then its private leagues, each
 *  with its member count. */
export const leaguesOf = internalQuery({
  args: { entry: v.id("entries") },
  handler: async (ctx, { entry }) => {
    await ownEntry(ctx, entry);
    return leaguesWithSizes(ctx, entry);
  },
});

/** `leaguesOf` for an entry already checked as the caller's: the Leagues page's (page.ts). */
export async function leaguesWithSizes(ctx: QueryCtx, entry: Id<"entries">) {
  const rows = await ctx.db.query("leagueEntries").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  const leagues = await Promise.all(rows.map(async (row) => ({ ...(await leagueOf(ctx, row)), size: (await members(ctx, row.league)).length })));
  const order: Doc<"leagues">["kind"][] = ["overall", "country", "team", "private"];
  return leagues.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}

async function entryAndManager(ctx: QueryCtx, entry: Id<"entries">): Promise<{ row: Doc<"entries">; manager: Doc<"managers"> }> {
  const row = await ctx.db.get(entry);
  if (row === null) throw new Error(`No entry ${entry}.`);
  const manager = await ctx.db.get(row.manager);
  if (manager === null) throw new Error(`No manager for entry ${entry}.`);
  return { row, manager };
}

/** The entry and its manager; refused when nobody is signed in or the entry is another account's (SQ-809). */
async function ownEntry(ctx: QueryCtx, entry: Id<"entries">) {
  const account = await signedInAccount(ctx);
  if (account === null) throw refuseLeague({ rule: "signedOut" });
  const found = await entryAndManager(ctx, entry);
  if (found.manager.account !== account) throw refuseLeague({ rule: "notYours" });
  return found;
}

/** Who a league action is for: the signed-in account and its own entry, with the entry's season and
 *  competition. Made from the sign-in only: `ownActing` checks an entry sent against it, and page.ts's
 *  `actingEntry` finds the account's own. */
export interface Acting {
  account: string;
  entry: Doc<"entries">;
  season: Doc<"seasons">;
  competition: Doc<"competitions">;
}

/** An entry sent, as `Acting`, with its manager: refused as `ownEntry` is. */
async function ownActing(ctx: QueryCtx, entry: Id<"entries">): Promise<Acting & { manager: Doc<"managers"> }> {
  const { row, manager } = await ownEntry(ctx, entry);
  const { season, competition } = await requireSeasonById(ctx, row.season, `Entry ${entry}`);
  return { account: manager.account, entry: row, manager, season, competition };
}

/** Counts a `kind` of write by the account, and gives the count's row; refused when its limit is reached (#617). */
const countActing = async (ctx: MutationCtx, { account, season }: Acting, kind: WriteKind) =>
  countWrite(ctx, account, kind, season.settings.writeLimits, await now(ctx));

/** `ownActing` for a `kind` of write, counted. */
async function ownEntryWriting(ctx: MutationCtx, entry: Id<"entries">, kind: WriteKind) {
  const acting = await ownActing(ctx, entry);
  await countActing(ctx, acting, kind);
  return acting;
}

/** The deadline of an entry's first gameweek, in ms since the epoch. */
async function firstDeadlineOf(ctx: QueryCtx, entry: Doc<"entries">): Promise<number> {
  return (await gameweekOf(ctx, entry.season, entry.firstGameweek)).deadline;
}

/** A membership's league; a membership whose league is gone is a broken row, said so. */
async function leagueOf(ctx: QueryCtx, row: Doc<"leagueEntries">): Promise<Doc<"leagues">> {
  const league = await ctx.db.get(row.league);
  if (league === null) throw new Error(`No league ${row.league} for membership ${row._id}.`);
  return league;
}

/** A season's one league of an auto kind, made the first time a manager needs it. */
async function autoLeague(ctx: MutationCtx, season: Id<"seasons">, auto: AutoLeague): Promise<Id<"leagues">> {
  const leagues = ctx.db.query("leagues");
  const found =
    auto.kind === "overall"
      ? await leagues.withIndex("by_kind", (q) => q.eq("season", season).eq("kind", "overall")).first()
      : auto.kind === "country"
        ? await leagues.withIndex("by_country", (q) => q.eq("season", season).eq("country", auto.country)).first()
        : await leagues.withIndex("by_team", (q) => q.eq("season", season).eq("team", auto.teamId as Id<"teams">)).first();
  if (found !== null) return found._id;
  if (auto.kind === "overall") return ctx.db.insert("leagues", { season, kind: "overall" });
  if (auto.kind === "country") return ctx.db.insert("leagues", { season, kind: "country", country: auto.country });
  return ctx.db.insert("leagues", { season, kind: "team", team: auto.teamId as Id<"teams"> });
}

const leagueByCode = (ctx: QueryCtx, code: string) =>
  ctx.db.query("leagues").withIndex("by_code", (q) => q.eq("code", code)).first();

const members = (ctx: QueryCtx, league: Id<"leagues">) =>
  ctx.db.query("leagueEntries").withIndex("by_league", (q) => q.eq("league", league)).collect();

const membership = (ctx: QueryCtx, league: Id<"leagues">, entry: Id<"entries">) =>
  ctx.db.query("leagueEntries").withIndex("by_league", (q) => q.eq("league", league).eq("entry", entry)).first();

const removal = (ctx: QueryCtx, league: Id<"leagues">, entry: Id<"entries">) =>
  ctx.db.query("leagueRemovals").withIndex("by_league", (q) => q.eq("league", league).eq("entry", entry)).first();

async function join(ctx: MutationCtx, league: Id<"leagues">, entry: Id<"entries">) {
  if ((await membership(ctx, league, entry)) === null) await ctx.db.insert("leagueEntries", { league, entry });
}

async function leave(ctx: MutationCtx, league: Id<"leagues">, entry: Id<"entries">) {
  const row = await membership(ctx, league, entry);
  if (row === null) throw refuseLeague({ rule: "notMember" });
  await ctx.db.delete(row._id);
}

/** Refused when the entry is at its season's private league cap, or the league is full. */
async function checkJoin(ctx: QueryCtx, entry: Id<"entries">, size: number, settings: LeagueSettings) {
  const rows = await ctx.db.query("leagueEntries").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  const kinds = await Promise.all(rows.map(async (row) => (await leagueOf(ctx, row)).kind));
  const [problem] = joinProblems(kinds.filter((kind) => kind === "private").length, size, settings);
  if (problem !== undefined) throw refuseLeague(problem);
}

/** Counts the write, then refused unless the league is private, `acting`'s entry is in it, and the rule
 *  lets it act (spec/08). */
async function allowed(ctx: MutationCtx, action: PrivateLeagueAction, acting: Acting, leagueId: Id<"leagues">) {
  await countActing(ctx, acting, "leagues");
  const entry = acting.entry._id;
  const league = await ctx.db.get(leagueId);
  if (league === null || league.kind !== "private" || (await membership(ctx, leagueId, entry)) === null) {
    throw refuseLeague({ rule: "notMember" });
  }
  if (!mayAct(action, entry, league.maker)) throw refuseLeague({ rule: action === "leave" ? "makerLeaves" : "notMaker" });
}
