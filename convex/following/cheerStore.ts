// Cheers' calls (spec/14, Cheers and jeers): the lines that fit a manager you follow, sending one, and those sent and
// received for the current gameweek: the latest whose deadline has passed, until the next one's. A page names a
// manager by an entry; a cheer belongs to one region's season.
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { deadlinePassed, gameweeksOf } from "../gameweeks/gameweek";
import { refuse } from "../refusal";
import { entryIn, signedInAccount } from "../signIn/store";
import { findSeason, requireSeason, seasonArgs } from "../world/season";
import { cheerKind } from "./cheerTables";
import { cheerToSend, type CheerProblem } from "./cheers";
import { fillNames, linesThatFit } from "./fit";
import { storedLines } from "./lineStore";
import { CHEER_KINDS, type CheerKind } from "./lines";
import { between, me, type FollowManager } from "./page";
import { lineSettingsOf, receiverOf, type FoundSeason } from "./receiver";

/** Why a cheer was refused: a rule of cheers.ts, nobody signed in, no team here, no such manager here, or no gameweek under way. */
export type CheerRefusal = CheerProblem | { rule: "signedOut" | "noTeam" | "noManager" | "noGameweek" };

const refuseCheer = refuse<CheerRefusal>;

/** The most cheers and jeers a page lists, the newest: any number of followers may send one. */
const RECEIVED_SHOWN = 100;

/** The cheers and jeers a manager was sent on a gameweek, the newest first, each `text` with its names in as they are now
 *  (`fillNames`), and whether more were sent than it holds. One whose names can't be filled in isn't shown. */
export async function receivedIn(ctx: QueryCtx, to: Id<"managers">, season: Id<"seasons">, gameweek: number): Promise<{ rows: Doc<"cheers">[]; more: boolean }> {
  const rows = await ctx.db.query("cheers").withIndex("by_to", (q) => q.eq("to", to).eq("season", season).eq("gameweek", gameweek)).order("desc").take(RECEIVED_SHOWN + 1);
  const team = (await entryIn(ctx, await ctx.db.get(to), season))?.teamName;
  const templates = new Map((await storedLines(ctx)).map((line) => [line.id, line.text]));
  const shown = await Promise.all(rows.slice(0, RECEIVED_SHOWN).map(async (row) => {
    const named = row.league && (await ctx.db.get(row.league));
    const league = named?.kind === "private" ? named.name : undefined;
    // A line is never removed, so one not stored names nothing.
    const text = fillNames(row.text, templates.get(row.line) ?? "", { team, league });
    if (text === undefined) console.warn(`Cheer ${row._id} names a team or league that is gone, or was stored before it kept its names, so it isn't shown.`);
    return text === undefined ? [] : [{ ...row, text }];
  }));
  return { rows: shown.flat(), more: rows.length > RECEIVED_SHOWN };
}

/** The gameweek a cheer parks for; null before the season's first deadline. */
async function currentGameweek(ctx: QueryCtx, season: Id<"seasons">): Promise<number | null> {
  const at = await now(ctx);
  return (await gameweeksOf(ctx, season)).filter((one) => deadlinePassed(one.deadline, at)).at(-1)?.number ?? null;
}

/** Everyone `from` has cheered or jeered in a gameweek. */
const sentBy = (ctx: QueryCtx, from: Id<"managers">, season: Id<"seasons">, gameweek: number) =>
  ctx.db.query("cheers").withIndex("by_from", (q) => q.eq("from", from).eq("season", season).eq("gameweek", gameweek)).collect();

/** Who sends a cheer: a manager and their team in the season. */
export interface Sender {
  manager: Doc<"managers">;
  entry: Doc<"entries">;
}

/** The signed-in manager and their team in the season; null for either that isn't there. */
async function sender(ctx: QueryCtx, { season }: FoundSeason): Promise<Sender | null> {
  const manager = await me(ctx);
  const entry = await entryIn(ctx, manager, season._id);
  return manager === null || entry === null ? null : { manager, entry };
}

/** A line the picker offers, filled in with the receiver's numbers. */
export interface OfferedLine {
  id: string;
  kind: CheerKind;
  text: string;
}

/** The approved lines that fit `entry`'s last final gameweek, cheers then jeers, the heaviest first. None on a season
 *  stored before it held the lines' numbers; null for a visitor, or a manager you don't follow or who has no team here. */
export const linesFor = query({
  args: { ...seasonArgs, entry: v.id("entries") },
  handler: async (ctx, { competition, year, entry }): Promise<OfferedLine[] | null> => {
    const found = await findSeason(ctx, competition, year);
    const from = found && (await sender(ctx, found));
    return found === null || from === null ? null : linesFrom(ctx, found, from, entry);
  },
});

/** `linesFor` for `from`: a test manager, who never signs in, reads them from server code (convex/admin/testManagerEdges.ts). */
export async function linesFrom(ctx: QueryCtx, found: FoundSeason, from: Sender, id: Id<"entries">): Promise<OfferedLine[] | null> {
  const entry = await ctx.db.get(id);
  if (entry === null || entry.season !== found.season._id) return null;
  const { follows } = await between(ctx, from.manager._id, entry.manager);
  if (!follows.some((row) => row.followed === entry.manager && row.accepted)) return null;
  const settings = lineSettingsOf(found.season);
  if (settings === null) return [];
  const lines = await storedLines(ctx);
  const receiver = await receiverOf(ctx, found, from.entry, entry);
  return CHEER_KINDS.flatMap((kind) =>
    linesThatFit(lines, kind, receiver, settings)
      .sort((a, b) => b.line.weight - a.line.weight)
      .map(({ line, text }) => ({ id: line.id, kind, text })),
  );
}

/** A cheer or jeer to send: to whom, which, and its line. */
export interface Cheer {
  entry: Id<"entries">;
  kind: CheerKind;
  line: string;
}

/** Send: one cheer or jeer to a manager you follow, for the current gameweek. */
export const send = mutation({
  args: { ...seasonArgs, entry: v.id("entries"), kind: cheerKind, line: v.string() },
  handler: async (ctx, { competition, year, ...cheer }): Promise<null> => {
    const found = await requireSeason(ctx, competition, year);
    const from = await sender(ctx, found);
    if (from === null) throw refuseCheer({ rule: (await signedInAccount(ctx)) === null ? "signedOut" : "noTeam" });
    return sendFrom(ctx, found, from, cheer);
  },
});

/** `send` for `from`: a test manager, who never signs in, sends from server code (convex/admin/testManagerEdges.ts). */
export async function sendFrom(ctx: MutationCtx, found: FoundSeason, from: Sender, { entry: id, kind, line }: Cheer): Promise<null> {
  const { season } = found;
  const entry = await ctx.db.get(id);
  if (entry === null || entry.season !== season._id) throw refuseCheer({ rule: "noManager" });
  const gameweek = await currentGameweek(ctx, season._id);
  if (gameweek === null) throw refuseCheer({ rule: "noGameweek" });
  const settings = lineSettingsOf(season);
  if (settings === null) throw refuseCheer({ rule: "lineDoesNotFit", lineId: line });

  const wanted = { from: from.manager._id, to: entry.manager, kind, lineId: line, gameweek };
  const sent = await sentBy(ctx, from.manager._id, season._id, gameweek);
  const { text, league } = cheerToSend(sent, await between(ctx, from.manager._id, entry.manager), wanted, await storedLines(ctx), await receiverOf(ctx, found, from.entry, entry), settings);
  await ctx.db.insert("cheers", { season: season._id, gameweek, from: from.manager._id, to: entry.manager, kind, line, text, league });
  return null;
}

/** The current gameweek's cheers and jeers for the signed-in manager. */
export interface WeekCheers {
  gameweek: number;
  /** Some line is approved, so there is something to send. */
  open: boolean;
  /** The newest first. */
  received: { id: Id<"cheers">; kind: CheerKind; text: string; from: FollowManager }[];
  /** More were sent than `received` holds. */
  more: boolean;
  /** Who you have cheered or jeered, by their entry here. */
  sent: { entry: Id<"entries">; kind: CheerKind }[];
}

/** Null for a visitor, one with no team here, and before the season's first deadline. */
export const myCheers = query({
  args: seasonArgs,
  handler: async (ctx, { competition, year }): Promise<WeekCheers | null> => {
    const found = await findSeason(ctx, competition, year);
    const mine = found && (await sender(ctx, found));
    const gameweek = found && (await currentGameweek(ctx, found.season._id));
    if (found === null || mine === null || gameweek === null) return null;
    const season = found.season._id;
    const teamOf = async (manager: Id<"managers">) => entryIn(ctx, await ctx.db.get(manager), season);
    const { rows: received, more } = await receivedIn(ctx, mine.manager._id, season, gameweek);
    const sent = await sentBy(ctx, mine.manager._id, season, gameweek);
    return {
      gameweek,
      open: (await storedLines(ctx)).some((line) => line.approved),
      received: (await Promise.all(received.map(async ({ _id, kind, text, from }) => {
        const entry = await teamOf(from);
        return entry === null ? [] : [{ id: _id, kind, text, from: { entry: entry._id, team: entry.teamName } }];
      }))).flat(),
      more,
      sent: (await Promise.all(sent.map(async ({ to, kind }) => {
        const entry = await teamOf(to);
        return entry === null ? [] : [{ entry: entry._id, kind }];
      }))).flat(),
    };
  },
});
