// The cheer lines stored (spec/14, Lines): an admin adds one or loads the drafts, each waiting, and Craig approves it before
// anyone can send it.
import { v } from "convex/values";
import draft from "../../data/cheer-lines.json";
import type { Doc } from "../_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { requireAdmin } from "../admin/access";
import { literals } from "../helpers";
import { cheerKind } from "./cheerTables";
import { addLine, approveLine, TRIGGERS, type CheerLine, type NewLine } from "./lines";

const lineOf = ({ line, kind, text, trigger, weight, approved }: Doc<"cheerLines">): CheerLine => ({ id: line, kind, text, trigger, weight, approved });

/** Every line, approved or waiting, in the order added. */
export const storedLines = async (ctx: QueryCtx): Promise<CheerLine[]> => (await ctx.db.query("cheerLines").collect()).map(lineOf);

/** `line` stored, waiting; refused by the lines' rules. */
async function add(ctx: MutationCtx, stored: readonly CheerLine[], line: NewLine): Promise<CheerLine[]> {
  const lines = addLine(stored, line);
  const { id, ...row } = lines.at(-1)!;
  await ctx.db.insert("cheerLines", { line: id, ...row });
  return lines;
}

/** The admin's list. */
export const adminLines = query({
  args: {},
  handler: async (ctx): Promise<CheerLine[]> => {
    await requireAdmin(ctx);
    return storedLines(ctx);
  },
});

export const addCheerLine = mutation({
  args: { id: v.string(), kind: cheerKind, text: v.string(), trigger: literals(TRIGGERS), weight: v.number() },
  handler: async (ctx, line): Promise<null> => {
    await requireAdmin(ctx);
    await add(ctx, await storedLines(ctx), line);
    return null;
  },
});

/** The drafts not stored yet (data/cheer-lines.json) added, each waiting: how many. */
export const loadDrafts = mutation({
  args: {},
  handler: async (ctx): Promise<number> => {
    await requireAdmin(ctx);
    let lines = await storedLines(ctx);
    const held = new Set(lines.map((line) => line.id));
    const missing = (draft as NewLine[]).filter((line) => !held.has(line.id));
    for (const line of missing) lines = await add(ctx, lines, line);
    return missing.length;
  },
});

/** A line approved, so it can be sent. */
export const approveCheerLine = mutation({
  args: { id: v.string() },
  handler: async (ctx, { id }): Promise<null> => {
    await requireAdmin(ctx);
    approveLine(await storedLines(ctx), id);
    const row = (await ctx.db.query("cheerLines").withIndex("by_line", (q) => q.eq("line", id)).unique())!;
    await ctx.db.patch(row._id, { approved: true });
    return null;
  },
});
