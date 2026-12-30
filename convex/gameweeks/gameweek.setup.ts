// One stored gameweek, or the settings it keeps, changed, for any test's world. Its name's two dots keep it out of the deployment.
import type { TestConvex } from "convex-test";
import type { WithoutSystemFields } from "convex/server";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type schema from "../schema";
import { gameweekOf } from "./gameweek";

/** `season`'s gameweek `number` patched to `fields`; one that isn't stored throws. */
export const patchGameweek = (t: TestConvex<typeof schema>, season: Id<"seasons">, number: number, fields: Partial<WithoutSystemFields<Doc<"gameweeks">>>) =>
  t.run(async (ctx) => ctx.db.patch((await gameweekOf(ctx, season, number))._id, fields));

/** `season`'s stages cut to those with a gameweek stored, so its last stored week ends its split (#1198). */
export const onlyStagesStored = (t: TestConvex<typeof schema>, season: Id<"seasons">) =>
  t.run(async (ctx) => {
    const stored = new Set((await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).collect()).map((one) => `${one.split}:${one.stage}`));
    const { stages = [] } = (await ctx.db.get(season))!;
    await ctx.db.patch(season, { stages: stages.filter((stage) => stored.has(`${stage.split}:${stage.name}`)) });
  });

/** Every settings row `season`'s gameweeks keep removed, so each runs under its season's, as one stored before #533 did. */
export async function dropKeptSettings(ctx: MutationCtx, season: Id<"seasons">) {
  for (const row of await ctx.db.query("gameweekSettings").withIndex("by_gameweek", (q) => q.eq("season", season)).collect()) await ctx.db.delete(row._id);
}

type Settings = Doc<"gameweekSettings">["settings"];

/** The settings `season`'s gameweek `number` keeps, changed by `change`; one that keeps none throws. */
export const changeKeptSettings = (t: TestConvex<typeof schema>, season: Id<"seasons">, number: number, change: (settings: Settings) => Settings) =>
  t.run(async (ctx) => {
    const row = await ctx.db.query("gameweekSettings").withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", number)).unique();
    if (row === null) throw new Error(`Gameweek ${number} of season ${season} keeps no settings.`);
    await ctx.db.patch(row._id, { settings: change(row.settings) });
  });
