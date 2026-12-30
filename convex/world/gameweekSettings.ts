// The settings each gameweek runs under (spec/10, Stages and their settings): its season's until its
// deadline, then those it kept. Held apart from the gameweek's row, in `gameweekSettings`, so the many
// reads of a gameweek row, such as the minute deadline job's, stay small (#888); what scores, prices
// or checks a gameweek reads them joined on, a season's at once.
import type { Infer } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { deadlinePassed, gameweekOf, gameweeksOf } from "../gameweeks/gameweek";
import type { ranUnder } from "./seasonSettings";

/** A gameweek's settings and stages. */
export type RanUnder = Infer<typeof ranUnder>;

/** A gameweek row with the settings it runs under joined on, whether its split is the season's first
 *  played for real (`firstPlayedSplit`), and whether the season's sign-up is open now (`signUpOpen`; missing is open). */
export type SettledGameweek = Doc<"gameweeks"> & { runsUnder: RanUnder; firstPlayedSplit: boolean; signUpOpen: boolean };

/** A season's gameweeks in number order, each with its settings: two reads, whatever their number. Given `at`, a
 *  page's moment, it reads only the kept settings of the weeks whose deadline has passed by then: a week before its
 *  deadline runs under its season's, as a season's load keeps them for every week still open (`upsertGameweeks`; #1205). */
export async function settledGameweeksOf(ctx: QueryCtx, season: Doc<"seasons">, at?: number): Promise<SettledGameweek[]> {
  const gameweeks = await gameweeksOf(ctx, season._id);
  const through = at === undefined ? Number.POSITIVE_INFINITY : Math.max(Number.NEGATIVE_INFINITY, ...gameweeks.filter((one) => deadlinePassed(one.deadline, at)).map((one) => one.number));
  const rows = through === Number.NEGATIVE_INFINITY ? [] : await ctx.db.query("gameweekSettings").withIndex("by_gameweek", (q) => q.eq("season", season._id).lte("gameweek", through)).collect();
  const kept = new Map(rows.map((row) => [row.gameweek, ranUnderOf(row)]));
  return gameweeks.map((gameweek) => settle(season, gameweek, kept.get(gameweek.number)));
}

/** A season's gameweek by its number with its settings; one that isn't stored is a broken call, said so. */
export async function settledGameweekOf(ctx: QueryCtx, season: Doc<"seasons">, number: number): Promise<SettledGameweek> {
  return withSettings(ctx, season, await gameweekOf(ctx, season._id, number));
}

/** A gameweek row already read, with its settings. */
export async function withSettings(ctx: QueryCtx, season: Doc<"seasons">, gameweek: Doc<"gameweeks">): Promise<SettledGameweek> {
  return settle(season, gameweek, await keptSettings(ctx, gameweek));
}

/** Its season's settings stand in on a row stored before gameweeks kept theirs (#533). */
const settle = (season: Doc<"seasons">, gameweek: Doc<"gameweeks">, kept: RanUnder | undefined): SettledGameweek => ({
  ...gameweek,
  runsUnder: kept ?? gameweek.ranUnder ?? { settings: season.settings, stages: season.stages },
  firstPlayedSplit: gameweek.split === firstPlayedSplit(season.splits),
  signUpOpen: season.settings.signUpOpen !== false,
});

/** The season's first split not played as a closed test (spec/10, The road to launch): the LCK Cup and the
 *  LEC's Winter are tests, so the split after either starts the season, open from launch (#1214). Infinity
 *  when every split is a test. */
export const firstPlayedSplit = (splits: Doc<"seasons">["splits"]): number =>
  Math.min(...splits.filter((split) => split.closedTest !== true).map((split) => split.number));

const ranUnderOf = (row: Doc<"gameweekSettings">): RanUnder => ({ settings: row.settings, stages: row.stages });

/** The settings a gameweek keeps: its `gameweekSettings` row, or the copy on its own row until
 *  `moveSettingsOut` has moved it; undefined where it keeps none. */
export async function keptSettings(ctx: QueryCtx, gameweek: Doc<"gameweeks">): Promise<RanUnder | undefined> {
  const row = await settingsRow(ctx, gameweek.season, gameweek.number);
  return row === null ? gameweek.ranUnder : ranUnderOf(row);
}

const settingsRow = (ctx: QueryCtx, season: Id<"seasons">, gameweek: number) =>
  ctx.db.query("gameweekSettings").withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", gameweek)).unique();

/** A gameweek's settings stored as `kept`, in place. */
export async function keepSettings(ctx: MutationCtx, season: Id<"seasons">, gameweek: number, kept: RanUnder) {
  const fields = { season, gameweek, settings: kept.settings, stages: kept.stages };
  const row = await settingsRow(ctx, season, gameweek);
  if (row === null) await ctx.db.insert("gameweekSettings", fields);
  else await ctx.db.replace(row._id, fields);
}

/** Each of `gameweeks` whose row still holds its settings, as rows did before #888, has them moved to
 *  `gameweekSettings`, nothing lost; one already kept there keeps those. The deadline job runs it, so
 *  stored seasons move over on its first run, and a season's reload moves its own. */
export async function moveSettingsOut(ctx: MutationCtx, gameweeks: readonly Doc<"gameweeks">[]) {
  for (const gameweek of gameweeks) {
    if (gameweek.ranUnder === undefined) continue;
    if ((await settingsRow(ctx, gameweek.season, gameweek.number)) === null) await keepSettings(ctx, gameweek.season, gameweek.number, gameweek.ranUnder);
    await ctx.db.patch(gameweek._id, { ranUnder: undefined });
  }
}
