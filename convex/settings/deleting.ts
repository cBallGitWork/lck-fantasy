// Deleting a team or the whole account (spec/12, Settings): what the Delete sheet lists, and the erase itself. A private
// league its maker's team takes with it passes to its next member, the one who joined earliest; with nobody else in it,
// it goes (Craig, 15 and 16 Nov 2026). Follows, sign-in and limits are the person's, so only the account's delete takes them.
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { clearEntry } from "../admin/wipe";
import { clearFollowing, followsOf } from "../following/page";
import { gameweeksOf } from "../gameweeks/gameweek";
import { myLeague } from "../leagues/page";
import { freeInvite } from "../signIn/invites";
import { keepTablesSoon, leagueOf, membersOf, membershipsOf } from "../leagues/rows";
import { entriesOf } from "../leagues/store";
import { teamCodesOf } from "../world/teams";

/** A private league's next member once its maker goes: the one who joined earliest, or none with nobody else in it. */
export async function heirOf(ctx: QueryCtx, league: Id<"leagues">, maker: Id<"entries">): Promise<Doc<"entries"> | null> {
  const others = (await membersOf(ctx, league)).filter((row) => row.entry !== maker);
  const first = others.sort((a, b) => a._creationTime - b._creationTime)[0];
  return first === undefined ? null : ctx.db.get(first.entry);
}

/** The private leagues an entry made. */
async function madeBy(ctx: QueryCtx, entry: Id<"entries">) {
  const leagues = await Promise.all((await membershipsOf(ctx, entry)).map((row) => leagueOf(ctx, row)));
  return leagues.filter((league): league is Doc<"leagues"> & { kind: "private" } => league.kind === "private" && league.maker === entry);
}

/**
 * What the Delete sheet lists for the manager, `entry` this region's team: its weeks scored from its first gameweek
 * and their points (null before any), its leagues, how many it follows and is followed by, and each private league any of the manager's teams
 * made, with the team it passes to (null where it goes) and whether it is this region's.
 */
export async function deleteRowsOf(ctx: QueryCtx, entry: Doc<"entries">, manager: Doc<"managers">, competition: string) {
  // From its first gameweek on: a team scores from its first deadline (spec/09), so a 0 stored before then isn't a week played.
  const weeks = await ctx.db
    .query("entryGameweeks")
    .withIndex("by_entry", (q) => q.eq("entry", entry._id).gte("gameweek", entry.firstGameweek))
    .collect();
  const codes = await teamCodesOf(ctx, competition);
  const leagues = await Promise.all((await membershipsOf(ctx, entry._id)).map((row) => leagueOf(ctx, row)));
  const made = [];
  for (const team of await entriesOf(ctx, manager)) {
    for (const league of await madeBy(ctx, team._id)) {
      const heir = await heirOf(ctx, league._id, team._id);
      made.push({ name: league.name, heir: heir?.teamName ?? null, here: team._id === entry._id });
    }
  }
  const followers = await ctx.db.query("follows").withIndex("by_followed", (q) => q.eq("followed", manager._id)).collect();
  return {
    weeks:
      weeks.length === 0
        ? null
        : { from: weeks[0]!.gameweek, to: weeks[weeks.length - 1]!.gameweek, points: weeks.reduce((sum, week) => sum + week.points, 0) },
    leagues: leagues.map((league) => myLeague({ ...league, size: 0 }, entry._id, codes)),
    following: (await followsOf(ctx, manager._id)).filter((row) => row.accepted).length,
    followers: followers.filter((row) => row.accepted).length,
    made,
  };
}

/** One region's team erased with every row it has: each private league it made passed on or deleted, its rows on every
 *  league's tables, kept or still being written, its removals from leagues, its deadline tiers and the season's cheers
 *  to and from its manager, then all `clearEntry` clears. */
export async function eraseEntry(ctx: MutationCtx, entry: Doc<"entries">): Promise<void> {
  const kept: Id<"leagues">[] = [];
  for (const { _id } of await ctx.db.query("leagueRows").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect()) await ctx.db.delete(_id);
  for (const row of await membershipsOf(ctx, entry._id)) {
    const league = await leagueOf(ctx, row);
    // Overall, every team of the season, closes up at its next keeping, as it shows no chase tag (#1149).
    if (league.kind === "overall") continue;
    if (league.kind === "private" && league.maker === entry._id) {
      const heir = await heirOf(ctx, league._id, entry._id);
      // With nobody to pass to, `clearEntry` deletes it with its maker.
      if (heir === null) continue;
      await ctx.db.patch(league._id, { maker: heir._id });
    }
    kept.push(league._id);
  }
  for (const { number } of await gameweeksOf(ctx, entry.season)) {
    const tier = await ctx.db
      .query("deadlineTiers")
      .withIndex("by_gameweek", (q) => q.eq("season", entry.season).eq("gameweek", number).eq("entry", entry._id))
      .unique();
    if (tier !== null) await ctx.db.delete(tier._id);
  }
  const rows = [
    ...(await ctx.db.query("leagueRemovals").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect()),
    ...(await ctx.db.query("cheers").withIndex("by_from", (q) => q.eq("from", entry.manager).eq("season", entry.season)).collect()),
    ...(await ctx.db.query("cheers").withIndex("by_to", (q) => q.eq("to", entry.manager).eq("season", entry.season)).collect()),
  ];
  for (const { _id } of rows) await ctx.db.delete(_id);
  await clearEntry(ctx, entry._id);
  // Each country, team and private league left keeps its tables again without it, so ranks and chase tags close up.
  for (const league of kept) await keepTablesSoon(ctx, league);
}

/** The whole account erased: every team, then the person's follows, blocks and cheers, write limits, invite, manager and
 *  sign-in (Convex Auth's user, its accounts, sessions and their tokens), so it is signed out everywhere. An account
 *  that never saved a team has no manager, and loses its limits and sign-in alone (#1170). */
export async function eraseAccount(ctx: MutationCtx, account: string, manager: Doc<"managers"> | null): Promise<void> {
  if (manager !== null) {
    for (const entry of await entriesOf(ctx, manager)) await eraseEntry(ctx, entry);
    await clearFollowing(ctx, manager._id);
    await ctx.db.delete(manager._id);
  }
  const rows = [
    ...(await ctx.db.query("accountWrites").withIndex("by_account", (q) => q.eq("account", account)).collect()),
    ...(await ctx.db.query("wrongCodes").withIndex("by_account", (q) => q.eq("account", account)).collect()),
  ];
  for (const { _id } of rows) await ctx.db.delete(_id);
  await freeInvite(ctx, account);
  const user = ctx.db.normalizeId("users", account);
  if (user === null) return;
  for (const way of await ctx.db.query("authAccounts").withIndex("userIdAndProvider", (q) => q.eq("userId", user)).collect()) {
    for (const code of await ctx.db.query("authVerificationCodes").withIndex("accountId", (q) => q.eq("accountId", way._id)).collect()) await ctx.db.delete(code._id);
    await ctx.db.delete(way._id);
  }
  for (const session of await ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", user)).collect()) {
    for (const token of await ctx.db.query("authRefreshTokens").withIndex("sessionId", (q) => q.eq("sessionId", session._id)).collect()) await ctx.db.delete(token._id);
    await ctx.db.delete(session._id);
  }
  await ctx.db.delete(user);
}
