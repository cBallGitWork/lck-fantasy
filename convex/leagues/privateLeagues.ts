// Private leagues stored (spec/08): made, joined, renamed, left and deleted. Each action is run by its
// Leagues page call (page.ts) for `acting`, the signed-in account's own entry. The cap and size and the
// gameweeks are read from the entry's season, never sent.
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { gameweeksOf } from "../gameweeks/gameweek";
import { requireSeasonById } from "../world/season";
import { countActing, refuseLeague, type Acting } from "./acting";
import { joinCode, joinProblems, mayAct, normalCode, startGameweekChoices, type LeagueSettings, type PrivateLeagueAction } from "./membership";
import { dropTables, join, keepTablesSoon, leagueOf, membersOf, membership, membershipsOf } from "./rows";
import { joinPausedUntil, wrongCode, type WrongCode } from "./wrongCodes";
import { cleanName, nameLength } from "../../shared/names";

/** A private league's name as it is stored, whoever names it: cleaned as a team's is, and refused when it shows nothing or
 *  runs over its season's limit (spec/08). */
export function leagueName(name: string, { leagueNameMax }: Pick<Doc<"seasons">["settings"], "leagueNameMax">): string {
  const kept = cleanName(name);
  if (kept === "") throw refuseLeague({ rule: "noName" });
  if (leagueNameMax !== undefined && nameLength(kept) > leagueNameMax) throw refuseLeague({ rule: "nameTooLong", max: leagueNameMax });
  return kept;
}

/** A private league in its maker's season, so its region, its maker its first member, counting from
 *  the next gameweek open for transfers or a later one, never a locked one. */
export async function createPrivateLeagueFor(ctx: MutationCtx, acting: Acting, { name, startGameweek }: { name: string; startGameweek: number }) {
  await countActing(ctx, acting, "leagues");
  const { entry: { _id: entry }, season: { _id: season, settings } } = acting;
  const stored = leagueName(name, settings);
  const choices = startGameweekChoices(await gameweeksOf(ctx, season), await now(ctx)).map((gameweek) => gameweek.number);
  if (!choices.includes(startGameweek)) throw refuseLeague({ rule: "startGameweek", choices });
  await checkJoin(ctx, entry, 0, settings);
  let code: string;
  do code = joinCode(stored, Math.random);
  while ((await leagueByCode(ctx, code)) !== null);
  const league = await ctx.db.insert("leagues", { season, kind: "private", name: stored, code, maker: entry, startGameweek });
  await join(ctx, league, entry);
  await keepTablesSoon(ctx, league);
  return { league, code };
}

/** Join a private league by its code, any case. Joining one already in changes nothing; a manager
 *  its maker removed can't rejoin (spec/08). A code joins only its own season's entries, so never
 *  another region's (spec/16). Each code that joins nothing counts towards the season's
 *  `wrongCodeLimit`, never its league writes; at the limit Join pauses, every code refused, until the
 *  window is up. */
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
    const size = privateLeagueSize === null ? 0 : (await membersOf(ctx, league._id)).length;
    await checkJoin(ctx, entry, size, season.settings);
    await join(ctx, league._id, entry);
    await keepTablesSoon(ctx, league._id);
  }
  return { joined: league._id };
}

export async function renamePrivateLeagueFor(ctx: MutationCtx, acting: Acting, league: Id<"leagues">, name: string) {
  await allowed(ctx, "rename", acting, league);
  await ctx.db.patch(league, { name: leagueName(name, acting.season.settings) });
}

/** The maker takes a manager out of the league for good: they can't rejoin it (spec/08). */
export async function removeFromPrivateLeagueFor(ctx: MutationCtx, acting: Acting, league: Id<"leagues">, member: Id<"entries">) {
  await allowed(ctx, "remove", acting, league);
  if (member === acting.entry._id) throw refuseLeague({ rule: "makerLeaves" });
  await leave(ctx, league, member);
  await ctx.db.insert("leagueRemovals", { league, entry: member });
}

/** The maker deletes the league, and every membership and removal with it. */
export async function deletePrivateLeagueFor(ctx: MutationCtx, acting: Acting, league: Id<"leagues">) {
  await allowed(ctx, "delete", acting, league);
  await deleteLeague(ctx, league);
}

/** A league gone, and every membership and removal with it; the cheers that name it keep its last name (#1334). Who
 *  may delete it is the caller's to check. */
export async function deleteLeague(ctx: MutationCtx, league: Id<"leagues">) {
  const held = await ctx.db.get(league);
  const leagueName = held?.kind === "private" ? held.name : undefined;
  const cheers = await ctx.db.query("cheers").withIndex("by_league", (q) => q.eq("league", league)).collect();
  for (const row of cheers) await ctx.db.patch(row._id, { league: undefined, leagueName });
  for (const row of await membersOf(ctx, league)) await ctx.db.delete(row._id);
  await dropTables(ctx, league);
  const removals = await ctx.db.query("leagueRemovals").withIndex("by_league", (q) => q.eq("league", league)).collect();
  for (const row of removals) await ctx.db.delete(row._id);
  await ctx.db.delete(league);
}

/** Any member but the maker leaves (spec/08). */
export async function leavePrivateLeagueFor(ctx: MutationCtx, acting: Acting, league: Id<"leagues">) {
  await allowed(ctx, "leave", acting, league);
  await leave(ctx, league, acting.entry._id);
}

const leagueByCode = (ctx: QueryCtx, code: string) =>
  ctx.db.query("leagues").withIndex("by_code", (q) => q.eq("code", code)).first();

const removal = (ctx: QueryCtx, league: Id<"leagues">, entry: Id<"entries">) =>
  ctx.db.query("leagueRemovals").withIndex("by_league", (q) => q.eq("league", league).eq("entry", entry)).first();

async function leave(ctx: MutationCtx, league: Id<"leagues">, entry: Id<"entries">) {
  const row = await membership(ctx, league, entry);
  if (row === null) throw refuseLeague({ rule: "notMember" });
  await ctx.db.delete(row._id);
  await keepTablesSoon(ctx, league);
}

/** Refused when the entry is at its season's private league cap, or the league is full. */
async function checkJoin(ctx: QueryCtx, entry: Id<"entries">, size: number, settings: LeagueSettings) {
  const rows = await membershipsOf(ctx, entry);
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
