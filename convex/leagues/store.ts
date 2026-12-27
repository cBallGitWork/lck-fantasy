// The three leagues every manager joins, stored (spec/08): joined at sign-up, and moved with the
// favourite team or the country. Each call acts only for an entry the signed-in account holds (SQ-809).
// The deadlines are read from the entry's season, never sent.
import { v } from "convex/values";
import { isCountry } from "../../shared/countries";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, internalQuery, type MutationCtx, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { requireSignedIn } from "../signIn/store";
import type { WriteKind } from "../signIn/writeLimits";
import { gameweekOf } from "../gameweeks/gameweek";
import { requireSeasonById } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { countActing, refuseLeague } from "./acting";
import { autoLeagues, canChangeFavouriteTeam, type AutoLeague } from "./membership";
import { join, leaguesWithSizes, membership } from "./rows";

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
    await moveFavouriteTeam(ctx, row, competition.name, team);
  },
});

/** `changeFavouriteTeam` inside another mutation, which counts its write: Settings' Save (convex/settings/page.ts). */
export async function moveFavouriteTeam(ctx: MutationCtx, row: Doc<"entries">, competition: string, team: Id<"teams">) {
  if (!canChangeFavouriteTeam(await firstDeadlineOf(ctx, row), await now(ctx))) throw refuseLeague({ rule: "favouriteTeamFixed" });
  if (!(await teamCodesOf(ctx, competition)).has(team)) throw refuseLeague({ rule: "unknownTeam", teamId: team });
  // Every entry joins its team's league at sign-up, so one that isn't in it is a broken row, said so.
  const old = await membership(ctx, await autoLeague(ctx, row.season, { kind: "team", teamId: row.favouriteTeam }), row._id);
  if (old === null) throw new Error(`Entry ${row._id} isn't in its favourite team's league.`);
  await ctx.db.delete(old._id);
  await ctx.db.patch(row._id, { favouriteTeam: team });
  await join(ctx, await autoLeague(ctx, row.season, { kind: "team", teamId: team }), row._id);
}

/** The country, and with it the country league in every region the manager plays, until the deadline
 *  of their first gameweek, as the favourite team (spec/08; spec/09). The country is the account's
 *  (spec/16), so that is the earliest first deadline of any of their entries. */
export const changeCountry = internalMutation({
  args: { entry: v.id("entries"), country: v.string() },
  handler: async (ctx, { entry, country }) => {
    const { manager } = await ownEntryWriting(ctx, entry, "saves");
    await moveCountry(ctx, manager, country);
  },
});

/** `changeCountry` inside another mutation, which counts its write: Settings' Save (convex/settings/page.ts). */
export async function moveCountry(ctx: MutationCtx, manager: Doc<"managers">, country: string) {
  const trimmed = country.trim();
  if (trimmed === "") throw refuseLeague({ rule: "noCountry" });
  if (!isCountry(trimmed)) throw refuseLeague({ rule: "unknownCountry", country: trimmed });
  const entries = await entriesOf(ctx, manager);
  if (!canChangeFavouriteTeam(await firstDeadlineOfAll(ctx, entries), await now(ctx))) throw refuseLeague({ rule: "countryFixed" });
  for (const row of entries) {
    // Every entry joins its country's league at sign-up, so one that isn't in it is a broken row, said so.
    const old = await membership(ctx, await autoLeague(ctx, row.season, { kind: "country", country: manager.country }), row._id);
    if (old === null) throw new Error(`Entry ${row._id} isn't in its country's league.`);
    await ctx.db.delete(old._id);
    await join(ctx, await autoLeague(ctx, row.season, { kind: "country", country: trimmed }), row._id);
  }
  await ctx.db.patch(manager._id, { country: trimmed });
}

/** Every entry the manager has, in every region. */
export const entriesOf = (ctx: QueryCtx, manager: Doc<"managers">) =>
  ctx.db.query("entries").withIndex("by_manager", (q) => q.eq("manager", manager._id)).collect();

/** The country's lock: the earliest first deadline of any of the manager's entries, as the country is the account's (spec/16). */
export async function firstDeadlineOfAll(ctx: QueryCtx, entries: readonly Doc<"entries">[]): Promise<number> {
  return Math.min(...(await Promise.all(entries.map((row) => firstDeadlineOf(ctx, row)))));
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

async function entryAndManager(ctx: QueryCtx, entry: Id<"entries">): Promise<{ row: Doc<"entries">; manager: Doc<"managers"> }> {
  const row = await ctx.db.get(entry);
  if (row === null) throw new Error(`No entry ${entry}.`);
  const manager = await ctx.db.get(row.manager);
  if (manager === null) throw new Error(`No manager for entry ${entry}.`);
  return { row, manager };
}

/** The entry and its manager; refused when nobody is signed in or the entry is another account's (SQ-809). */
async function ownEntry(ctx: QueryCtx, entry: Id<"entries">) {
  const account = await requireSignedIn(ctx);
  const found = await entryAndManager(ctx, entry);
  if (found.manager.account !== account) throw refuseLeague({ rule: "notYours" });
  return found;
}

/** An entry sent and its manager, refused as `ownEntry` is, with its season's competition, a `kind` of write counted. */
async function ownEntryWriting(ctx: MutationCtx, entry: Id<"entries">, kind: WriteKind) {
  const { row, manager } = await ownEntry(ctx, entry);
  const { season, competition } = await requireSeasonById(ctx, row.season, `Entry ${entry}`);
  await countActing(ctx, { account: manager.account, season }, kind);
  return { entry: row, manager, competition };
}

/** The deadline of an entry's first gameweek, in ms since the epoch. */
export async function firstDeadlineOf(ctx: QueryCtx, entry: Doc<"entries">): Promise<number> {
  return (await gameweekOf(ctx, entry.season, entry.firstGameweek)).deadline;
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
