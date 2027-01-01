// Following's calls (spec/14, Following): who the signed-in manager follows, who asks and who follows them, and each
// step from one to the next by follows.ts's rules. A page names a manager by an entry, as a league's row does; the
// follow is the person's, so it holds in both regions (spec/16, Profile and following).
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { refuse } from "../refusal";
import { entryIn, managerOf, signedInAccount } from "../signIn/store";
import { findSeason, requireSeason, seasonArgs } from "../world/season";
import { teamCodeOf } from "../world/teams";
import { acceptFollow, block, removeFollower, requestFollow, unblock, unfollow, type FollowProblem, type Follows } from "./follows";

/** Why a follow action was refused: a rule of follows.ts, nobody signed in, no team yet, or no such manager. */
export type FollowRefusal = FollowProblem | { rule: "signedOut" | "noTeam" | "noManager" };

const refuseFollow = refuse<FollowRefusal>;

/** A manager as Following names them: by a team of theirs, never their own name (spec/08, The Leagues page), and the team they support, by code; null for one the data no longer has. */
export interface FollowManager {
  entry: Id<"entries">;
  team: string;
  supports: string | null;
}

/** The profile's follow key (spec/14): your own profile has none. */
export type FollowState = "self" | "follow" | "requested" | "following";

/** The signed-in manager; null when nobody is signed in or they have never signed up. */
export async function me(ctx: QueryCtx): Promise<Doc<"managers"> | null> {
  const account = await signedInAccount(ctx);
  return account === null ? null : managerOf(ctx, account);
}

const followRow = (ctx: QueryCtx, follower: Id<"managers">, followed: Id<"managers">) =>
  ctx.db.query("follows").withIndex("by_follower", (q) => q.eq("follower", follower).eq("followed", followed)).unique();

const blockRow = (ctx: QueryCtx, blocker: Id<"managers">, blocked: Id<"managers">) =>
  ctx.db.query("blocks").withIndex("by_blocker", (q) => q.eq("blocker", blocker).eq("blocked", blocked)).unique();

/** Everyone `follower` follows or has asked to. */
export const followsOf = (ctx: QueryCtx, follower: Id<"managers">) => ctx.db.query("follows").withIndex("by_follower", (q) => q.eq("follower", follower)).collect();

/** The manager's newest team in any region; null once they have none, as after the launch wipe. */
const newestEntry = (ctx: QueryCtx, id: Id<"managers">) => ctx.db.query("entries").withIndex("by_manager", (q) => q.eq("manager", id)).order("desc").first();

/** What the rules need of two managers: the follows of `mine` the Following page can show, which the cap counts, and
 *  what stands between them. A follow of a manager left with no team stays stored, so it comes back if they return,
 *  but is left out, as the page leaves it off: nobody can see or unfollow it, so it uses up no place. */
export async function between(ctx: QueryCtx, mine: Id<"managers">, theirs: Id<"managers">): Promise<{ follows: Doc<"follows">[]; blocks: Doc<"blocks">[] }> {
  const back = mine === theirs ? null : await followRow(ctx, theirs, mine);
  const blocks = await Promise.all([blockRow(ctx, mine, theirs), blockRow(ctx, theirs, mine)]);
  const own = await followsOf(ctx, mine);
  const shown = await Promise.all(own.map(async (row) => row.followed === theirs || (await newestEntry(ctx, row.followed)) !== null));
  return {
    follows: [...own.filter((_, i) => shown[i]), ...(back === null ? [] : [back])],
    blocks: blocks.filter((row) => row !== null),
  };
}

/** One of follows.ts's steps taken by the signed-in manager towards `entry`'s, and what it changed stored. */
async function step(ctx: MutationCtx, entry: Id<"entries">, take: FollowStep): Promise<null> {
  const mine = await me(ctx);
  if (mine === null) throw refuseFollow({ rule: (await signedInAccount(ctx)) === null ? "signedOut" : "noTeam" });
  return stepFor(ctx, mine._id, entry, take);
}

type FollowStep = (state: Follows, mine: string, theirs: string) => Follows;

/** `step` for `mine`: a test manager, who never signs in, takes it from server code (convex/admin/testManagerEdges.ts). */
export async function stepFor(ctx: MutationCtx, mine: Id<"managers">, entry: Id<"entries">, take: FollowStep): Promise<null> {
  const theirs = (await ctx.db.get(entry))?.manager;
  if (theirs === undefined) throw refuseFollow({ rule: "noManager" });
  const before = await between(ctx, mine, theirs);
  const after = take(before, mine, theirs);

  const asId = (id: string) => id as Id<"managers">;
  for (const row of before.follows) {
    const kept = after.follows.find((one) => one.follower === row.follower && one.followed === row.followed);
    if (kept === undefined) await ctx.db.delete(row._id);
    else if (kept.accepted !== row.accepted) await ctx.db.patch(row._id, { accepted: kept.accepted });
  }
  for (const { follower, followed, accepted } of after.follows) {
    if (before.follows.some((row) => row.follower === follower && row.followed === followed)) continue;
    await ctx.db.insert("follows", { follower: asId(follower), followed: asId(followed), accepted });
  }
  for (const row of before.blocks) if (!after.blocks.some((one) => one.blocker === row.blocker && one.blocked === row.blocked)) await ctx.db.delete(row._id);
  for (const { blocker, blocked } of after.blocks) {
    if (before.blocks.some((row) => row.blocker === blocker && row.blocked === blocked)) continue;
    await ctx.db.insert("blocks", { blocker: asId(blocker), blocked: asId(blocked) });
  }
  return null;
}

const entryArg = { entry: v.id("entries") };

/** Follow: a request to the manager, up to the season's cap, those waiting included. */
export const askToFollow = mutation({
  args: { ...seasonArgs, ...entryArg },
  handler: async (ctx, { competition, year, entry }): Promise<null> => {
    const { settings } = (await requireSeason(ctx, competition, year)).season;
    return step(ctx, entry, askingUnder(settings.followCap));
  },
});

/** Follow's step under the season's cap. */
export const askingUnder = (cap: number): FollowStep => (state, mine, theirs) => requestFollow(state, mine, theirs, cap);

/** ✓ Following or Requested pressed, or Unfollow in the list. */
export const stopFollowing = mutation({ args: entryArg, handler: (ctx, { entry }): Promise<null> => step(ctx, entry, unfollow) });

export const acceptRequest = mutation({ args: entryArg, handler: (ctx, { entry }): Promise<null> => step(ctx, entry, acceptFollow) });

/** Remove on a follower, or Decline on a request. */
export const dropFollower = mutation({ args: entryArg, handler: (ctx, { entry }): Promise<null> => step(ctx, entry, removeFollower) });

export const blockManager = mutation({ args: entryArg, handler: (ctx, { entry }): Promise<null> => step(ctx, entry, block) });

export const unblockManager = mutation({ args: entryArg, handler: (ctx, { entry }): Promise<null> => step(ctx, entry, unblock) });

/** The follow key on `entry`'s profile; null for a visitor with no team. One who blocked you still reads Follow. */
export const followState = query({
  args: entryArg,
  handler: async (ctx, { entry }): Promise<FollowState | null> => {
    const mine = await me(ctx);
    const theirs = (await ctx.db.get(entry))?.manager;
    if (mine === null || theirs === undefined) return null;
    if (mine._id === theirs) return "self";
    const row = await followRow(ctx, mine._id, theirs);
    if (row === null) return "follow";
    return row.accepted ? "following" : "requested";
  },
});

/** The Following page's lists: who you follow, your requests still waiting, who asks to follow you, who does and who
 *  you've blocked, each in the order it began, and the season's cap. Null for a visitor with no team. */
export const myFollowing = query({
  args: seasonArgs,
  handler: async (ctx, { competition, year }) => {
    const mine = await me(ctx);
    const season = (await findSeason(ctx, competition, year))?.season;
    if (mine === null || season === undefined) return null;
    const asked = await followsOf(ctx, mine._id);
    const back = await ctx.db.query("follows").withIndex("by_followed", (q) => q.eq("followed", mine._id)).collect();
    const blocked = await ctx.db.query("blocks").withIndex("by_blocker", (q) => q.eq("blocker", mine._id)).collect();
    const named = async (rows: readonly { _creationTime: number }[], managers: readonly Id<"managers">[]) => {
      const order = rows.map((row, i) => ({ at: row._creationTime, manager: managers[i]! })).sort((a, b) => a.at - b.at);
      return (await Promise.all(order.map(({ manager }) => nameIn(ctx, manager, season._id)))).filter((one) => one !== null);
    };
    const followed = (accepted: boolean) => {
      const rows = asked.filter((row) => row.accepted === accepted);
      return named(rows, rows.map((row) => row.followed));
    };
    const followers = (accepted: boolean) => {
      const rows = back.filter((row) => row.accepted === accepted);
      return named(rows, rows.map((row) => row.follower));
    };
    return {
      followCap: season.settings.followCap,
      following: await followed(true),
      waiting: await followed(false),
      requests: await followers(false),
      followers: await followers(true),
      blocked: await named(blocked, blocked.map((row) => row.blocked)),
    };
  },
});

/** A manager by their team in the season, or by their newest where they play only another region's; null with none left. */
async function nameIn(ctx: QueryCtx, id: Id<"managers">, season: Id<"seasons">): Promise<FollowManager | null> {
  const here = await entryIn(ctx, await ctx.db.get(id), season);
  const entry = here ?? (await newestEntry(ctx, id));
  return entry && followManager(ctx, entry);
}

/** An entry's manager, as Following names them. */
export async function followManager(ctx: QueryCtx, entry: Doc<"entries">): Promise<FollowManager> {
  const supported = await ctx.db.get(entry.favouriteTeam);
  return { entry: entry._id, team: entry.teamName, supports: (supported && teamCodeOf(supported.oeId)) ?? null };
}

/** A manager leaving the site takes their follows, blocks, cheers and jeers, both ways, with them. */
export async function clearFollowing(ctx: MutationCtx, manager: Id<"managers">): Promise<void> {
  const rows = [
    ...(await followsOf(ctx, manager)),
    ...(await ctx.db.query("follows").withIndex("by_followed", (q) => q.eq("followed", manager)).collect()),
    ...(await ctx.db.query("blocks").withIndex("by_blocker", (q) => q.eq("blocker", manager)).collect()),
    ...(await ctx.db.query("blocks").withIndex("by_blocked", (q) => q.eq("blocked", manager)).collect()),
    ...(await ctx.db.query("cheers").withIndex("by_from", (q) => q.eq("from", manager)).collect()),
    ...(await ctx.db.query("cheers").withIndex("by_to", (q) => q.eq("to", manager)).collect()),
  ];
  for (const { _id } of rows) await ctx.db.delete(_id);
}
