// The job that finishes gameweeks (spec/10, Gameweeks; spec/11, Final; #758), run by the live site's timer
// and by the sim's presses. A gameweek is live from its deadline. Each time one of its series turns final,
// or a final one is corrected, every entry's points are stored again, and ranks move; once its last is, the
// points are stored with the auto-subs made and the gameweek is final; the season's last keeps every manager's final rank and tier first
// (spec/08, Overall tiers), and Split 1's last keeps Overall's Legend and Rise, each kept again as an earlier week settles after it (#1315).
// What the points count is kept on the gameweek (`counted`), so a run with nothing new reads a few small rows and stores nothing.
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { internalAction, internalMutation, internalQuery, type ActionCtx, type QueryCtx } from "../_generated/server";
import { hasOpenAlert, raiseAlert, raiseAlertOnce } from "../admin/alerts";
import { isSim, markPlaying, now } from "../admin/clock";
import { beingRead, replayingSeries, stopReplay } from "../feeds/live";
import { errorText } from "../helpers";
import { keepMoves } from "../following/weekMoves";
import { keepGroups } from "../leagues/overallGroups";
import { isLastSplit, keepFinishes, seasonEnded } from "../leagues/seasonFinishes";
import { keepTables } from "../leagues/tableStore";
import { keepTierPicks } from "../leagues/tierPicksStore";
import { JOB_CHECKS, watchedJob } from "../outbound/healthchecks";
import { countedSeries } from "../schema";
import { moveRun } from "../squads/priceMoveStore";
import { requireSeasonById } from "../world/season";
import { isFinalSeries } from "../world/series";
import { teamCodesOf } from "../world/teams";
import { DAYS_PER_WEEK, MS_PER_DAY, MS_PER_MINUTE, MS_PER_SECOND } from "../../shared/time";
import { zoneDate } from "../../shared/zone";
import { pressArg } from "./entryGameweeks";
import { listedInWeek, listingOf, unplayed } from "./listedSeries";
import { deadlinePassed, endOf, gameweekIn, gameweekOf, gameweeksOf, stagesToLoad } from "./gameweek";
import { everyPage, weekSeries } from "./pointsStore";
import { addTallies, figuresOf, keepFigures, weekTally, type TallyPage } from "./weekFigures";

const weekArgs = { season: v.id("seasons"), gameweek: v.number() };
type Week = { season: Id<"seasons">; gameweek: number };
type Counted = NonNullable<Doc<"gameweeks">["counted"]>;

/** What a storing of a gameweek's points counts, and whether it is the last, its final one. */
const storingArg = { counted: v.array(countedSeries), last: v.boolean() };
type Storing = { counted: Counted; last: boolean };
/** What a gameweek's step is to do: a storing, and whether it ends the season, as the last storing of its last
 *  gameweek does; its figures alone, with no points to store yet; or, on the sim, wait for the day's next series
 *  to finish its replay; or its league tables alone, kept again where an earlier step's keeping failed (#1168). */
type Step = (Storing & { endsSeason: boolean }) | "figures" | "replays" | "tables";

/** How often a sim press looks whether the day's replays are over. */
const REPLAYS_CHECK_MS = 10 * MS_PER_SECOND;
/** How long the day's replays may go with no new reading before they are stopped: a replay is read every few
 *  seconds, and one whose read died, as when the site is deployed, would never end. */
const REPLAYS_QUIET_MS = 2 * MS_PER_MINUTE;
/** How far the day's replays had got when a press last looked, and how many looks running found the same. */
const waitedArg = v.optional(v.object({ readTo: v.string(), looks: v.number() }));

/** How long after its deadline a gameweek should be over, an LCK week long: from then an admin is told
 *  what it waits for, and a week the league page never listed no longer waits for the page. */
const WEEK_MS = DAYS_PER_WEEK * MS_PER_DAY;

/** The live site's timer: every open gameweek's step, one after another, pinging the job's Healthchecks
 *  check. One that fails is an admin alert and holds up no other; the next run tries it again. */
export const watchWeeks = internalAction({
  args: {},
  handler: (ctx): Promise<null> =>
    watchedJob(JOB_CHECKS.finishWeeks, async () => {
      for (const week of await ctx.runQuery(internal.gameweeks.finishWeek.openWeeks, {})) {
        try {
          await finishWeek(ctx, week);
        } catch (e) {
          await ctx.runMutation(internal.gameweeks.finishWeek.weekFailed, { ...week, error: errorText(e) });
        }
      }
      return null;
    }),
});

/** Every season's gameweeks with a step to take. None on the sim, whose presses run their own. */
export const openWeeks = internalQuery({
  args: {},
  handler: async (ctx): Promise<Week[]> => {
    if (isSim()) return [];
    const at = await now(ctx);
    const seasons = await ctx.db.query("seasons").collect();
    const weeks = await Promise.all(seasons.map((season) => gameweeksOf(ctx, season._id)));
    return weeks.flat().filter((gameweek) => hasStep(gameweek, at)).map(({ season, number }) => ({ season, gameweek: number }));
  },
});

/** Past its deadline and not final yet. */
export const isOpen = ({ deadline, state }: Doc<"gameweeks">, at: number): boolean => deadlinePassed(deadline, at) && state !== "final";

/** Open, or final with its league tables still to keep (#1168). */
export const hasStep = (gameweek: Doc<"gameweeks">, at: number): boolean => isOpen(gameweek, at) || gameweek.tablesDue === true;

/** A gameweek's step in a sim press, taken again as each of the day's series ends its replay, so the tables move once
 *  per series (spec/11, What moves when), then the check of what they stored (convex/admin/seasonCheck.ts, #401),
 *  which books what is left of the press (`then`). One that throws stops the press and is an admin alert:
 *  the next press runs it again. */
export const playWeek = internalAction({
  args: { ...weekArgs, then: pressArg, waited: waitedArg },
  handler: async (ctx, { then, waited, ...week }): Promise<null> => {
    try {
      const done = await finishWeek(ctx, week);
      if (done === "replays") await ctx.runMutation(internal.gameweeks.finishWeek.playWeekLater, { ...week, then, waited });
      else if (done === "stored" || waited !== undefined) await ctx.scheduler.runAfter(0, internal.admin.seasonCheck.checkGameweek, { ...week, cursor: null, then });
      else await ctx.runMutation(internal.gameweeks.entryGameweeks.bookLeft, { season: week.season, left: then });
    } catch (e) {
      await ctx.runMutation(internal.gameweeks.finishWeek.weekFailed, { ...week, error: errorText(e) });
      throw e;
    }
    return null;
  },
});

/** Books a gameweek's step again, the press still playing, and stops replays gone quiet. */
export const playWeekLater = internalMutation({
  args: { ...weekArgs, then: pressArg, waited: waitedArg },
  handler: async (ctx, { waited, ...args }): Promise<null> => {
    const replays = await beingRead(ctx);
    const readTo = replays.map((replay) => `${replay.esportsGameId}:${replay.reading?.lastFrameAt ?? 0}`).join();
    const looks = waited?.readTo === readTo ? waited.looks + 1 : 0;
    if (looks * REPLAYS_CHECK_MS >= REPLAYS_QUIET_MS) {
      for (const replay of replays) await stopReplay(ctx, replay, `no new reading for ${REPLAYS_QUIET_MS / MS_PER_MINUTE} minutes`);
    }
    await markPlaying(ctx, true);
    await ctx.scheduler.runAfter(REPLAYS_CHECK_MS, internal.gameweeks.finishWeek.playWeek, { ...args, waited: { readTo, looks } });
    return null;
  },
});

/** One step of a gameweek: Overall's Captains and buffs by tier counted, once, then its points stored a page
 *  of entries at a time where there is something new to count, the season's finishes kept where it ends the
 *  season, and what the points counted kept with the week's figures. Before there is anything to count the figures alone are kept, as who holds each pick is fixed at
 *  the deadline, and no table moves. */
async function finishWeek(ctx: ActionCtx, week: Week): Promise<"stored" | "replays" | null> {
  const step: Step | null = await ctx.runMutation(internal.gameweeks.finishWeek.startWeek, week);
  if (step === null || step === "replays") return step;
  if (step === "tables") {
    await keepWeekTables(ctx, week);
    return null;
  }
  await keepBeside(ctx, week, "tierPicks", () => keepTierPicks(ctx, week));
  if (step === "figures") {
    const pages = await everyPage((paginationOpts): Promise<TallyPage> => ctx.runQuery(internal.gameweeks.weekFigures.tallyPage, { ...week, paginationOpts }));
    await ctx.runMutation(internal.gameweeks.weekFigures.storeFigures, { ...week, tally: addTallies(pages) });
    return finishWeek(ctx, week);
  }
  const { endsSeason, ...storing } = step;
  const pages = await everyPage(({ cursor }): Promise<TallyPage> => ctx.runMutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { ...week, cursor, last: storing.last }));
  // Before the week turns final, so a keeping that fails leaves it open and the next run keeps them again.
  if (endsSeason) await keepFinishes(ctx, week.season);
  if (storing.last) {
    await keepGroups(ctx, week);
    // Only a profile's History and the cheer lines read these.
    await keepBeside(ctx, week, "moves", () => keepMoves(ctx, week));
  }
  const done = await ctx.runMutation(internal.gameweeks.finishWeek.endWeek, { ...week, ...storing, tally: addTallies(pages) });
  // Once the week's points are in, as the tables count only weeks whose points are all stored.
  await keepWeekTables(ctx, week);
  return done;
}

/** The league tables that count a gameweek kept, and no longer due; failing, they stay due for its next step, final or not (#1168). */
async function keepWeekTables(ctx: ActionCtx, week: Week): Promise<void> {
  await keepBeside(ctx, week, "tables", async () => {
    await keepTables(ctx, week.season, week.gameweek);
    await ctx.runMutation(internal.gameweeks.finishWeek.tablesKept, week);
  });
}

/** A gameweek's tables kept with its points. */
export const tablesKept = internalMutation({
  args: weekArgs,
  handler: async (ctx, week): Promise<null> => {
    await ctx.db.patch((await gameweekOf(ctx, week.season, week.gameweek))._id, { tablesDue: undefined });
    return null;
  },
});

/** Sets a gameweek live, and says what its points are to count; null with nothing new. It waits for its
 *  deadline's price move, which fixes a split's kept teams (#768), until the next deadline, when that can no longer run, or one that moves later (#1198). */
export const startWeek = internalMutation({
  args: weekArgs,
  handler: async (ctx, week): Promise<Step | null> => {
    const { row, next, at, counted, last, waiting, competition, season, movesLater, seasonOver } = await standing(ctx, week);
    if (!isOpen(row, at)) return row.tablesDue === true ? "tables" : null;
    if (row.state === "toCome") await ctx.db.patch(row._id, { state: "live" });
    const name = `${competition.name} ${season.year} gameweek ${row.number}`;
    const names = [season._id, String(row.number)];
    if (season.settings.settled.finalAfterHours === undefined) {
      const message = `${name} can't score: its season was stored before it held how long after its end a series turns final. Load its season file again.`;
      await raiseAlertOnce(ctx, { kind: "weekStuck", message, names: [...names, "settings"], season: season._id }, competition, "ever");
      return null;
    }
    const late = waiting.filter(({ startedAt, isReplaying }) => startedAt <= at && !isReplaying);
    if (at >= row.deadline + WEEK_MS && (late.length > 0 || (waiting.length === 0 && !last))) {
      const what = late.length > 0 ? `waits for ${late.map((one) => one.name).join(", ")}` : "has no series stored";
      const message = `${name} should be over but isn't final: it ${what}. Its auto-subs wait until then.`;
      await raiseAlertOnce(ctx, { kind: "weekStuck", message, names: [...names, "late"], season: season._id }, competition, "ever");
    }
    if (!movesLater && !deadlinePassed(endOf(next), at) && (await moveRun(ctx, season._id, row.number)) === null) return null;
    if (last || !sameSeries(counted, row.counted ?? [])) return { counted, last, endsSeason: last && ((next === null && !movesLater && isLastSplit(competition, season, row.split)) || seasonOver) };
    if ((await figuresOf(ctx, week)) === null) return "figures";
    if (row.tablesDue === true) return "tables";
    return (await stillReplaying(ctx)) ? "replays" : null;
  },
});

/** Whether any of the sim's day is still being replayed: its press waits for it (spec/15, The clock). */
const stillReplaying = async (ctx: QueryCtx): Promise<boolean> => isSim() && (await beingRead(ctx)).length > 0;

/** A storing done: what it counted and the week's figures are kept, league tables count the week, and its last makes it final. One
 *  whose week changed under its last storing keeps nothing, so the next run stores it again. Says whether replays are still to count. */
export const endWeek = internalMutation({
  args: { ...weekArgs, ...storingArg, tally: weekTally },
  handler: async (ctx, { counted, last, tally, ...week }): Promise<"stored" | "replays"> => {
    const done = (await stillReplaying(ctx)) ? "replays" : "stored";
    if (last) {
      const still = await standing(ctx, week);
      if (!still.last || !sameSeries(still.counted, counted)) return done;
    }
    const row = await gameweekOf(ctx, week.season, week.gameweek);
    await ctx.db.patch(row._id, { counted, pointsIn: true, tablesDue: true, ...(last && { state: "final" as const }) });
    await keepFigures(ctx, week, tally, counted.length > 0);
    return done;
  },
});

/** A gameweek's step that threw, said to the admin once while its alert is open. */
export const weekFailed = internalMutation({
  args: { ...weekArgs, error: v.string() },
  handler: async (ctx, { season, gameweek, error }): Promise<null> => {
    await markPlaying(ctx, false);
    const names = [season, String(gameweek)];
    if (await hasOpenAlert(ctx, "weekStuck", names)) return null;
    const { season: { year }, competition: home } = await requireSeasonById(ctx, season, `Gameweek ${gameweek}`);
    const next = isSim() ? "the next press tries again" : "the job tries again in a few minutes";
    await raiseAlert(ctx, { kind: "weekStuck", message: `${home.name} ${year} gameweek ${gameweek}'s points weren't stored, and ${next}: ${error}`, names, season }, home);
    return null;
  },
});

/** What a gameweek's step keeps beside its points, each of which, failing, never holds up the week: what the admin is
 *  told it leaves. */
const KEPT_BESIDE = {
  tierPicks: "Captains and buffs by tier weren't counted, so Leagues shows none; its points aren't held up, and its next step tries again",
  moves: "ranks and top and bottom scores weren't kept, so managers' History shows none and no cheer or jeer about them fits; its points aren't held up",
  tables: "league tables weren't kept, so every page shows the ranks from before it; its points aren't held up, and they are tried again until they are kept, its final week's too",
} as const;
const keptBeside = v.union(...Object.keys(KEPT_BESIDE).map((kept) => v.literal(kept as keyof typeof KEPT_BESIDE)));

/** `keep` run beside a gameweek's points; one that throws is said to the admin, once a gameweek. */
async function keepBeside(ctx: ActionCtx, week: Week, kept: keyof typeof KEPT_BESIDE, keep: () => Promise<void>): Promise<void> {
  try {
    await keep();
  } catch (e) {
    await ctx.runMutation(internal.gameweeks.finishWeek.keepingFailed, { ...week, kept, error: errorText(e) });
  }
}

export const keepingFailed = internalMutation({
  args: { ...weekArgs, kept: keptBeside, error: v.string() },
  handler: async (ctx, { season, gameweek, kept, error }): Promise<null> => {
    const { season: { year }, competition: home } = await requireSeasonById(ctx, season, `Gameweek ${gameweek}`);
    const message = `${home.name} ${year} gameweek ${gameweek}'s ${KEPT_BESIDE[kept]}: ${error}`;
    await raiseAlertOnce(ctx, { kind: "weekStuck", message, names: [season, String(gameweek), kept], season }, home, "ever");
    return null;
  },
});

/** Where a gameweek stands: the final series its points count, whether every series of it is final, and
 *  those it waits for, each with its start and as an alert names it: `T1 v GEN on 2027-01-20`. One the sim is
 *  still replaying isn't final until its last game has played. */
async function standing(ctx: QueryCtx, { season: seasonId, gameweek }: Week) {
  const { season, competition } = await requireSeasonById(ctx, seasonId, `Gameweek ${gameweek}`);
  const gameweeks = await gameweeksOf(ctx, seasonId);
  const row = gameweekIn(gameweeks, seasonId, gameweek);
  const next = gameweeks.find((one) => one.number === gameweek + 1) ?? null;
  const codes = await teamCodesOf(ctx, competition.name);
  const at = await now(ctx);
  const replaying = await replayingSeries(ctx);
  const { listings, inWeek: listed } = await listedInWeek(ctx, row, next, codes);
  const series = (await weekSeries(ctx, row, next, codes)).map((one) => {
    const isReplaying = replaying.has(one._id);
    const teams = one.teams.map((team) => codes.get(team) ?? null);
    const isFinal = !isReplaying && isFinalSeries({ ...one, listed: listingOf(listings, { ...one, teams }) }, season.settings.settled, at);
    return { ...one, teams, isReplaying, isFinal };
  });
  const nameOf = ({ teams, startedAt }: { teams: readonly (string | null)[]; startedAt: number }) =>
    `${teams.map((team) => team ?? "a team not known yet").join(" v ")} on ${new Date(zoneDate(startedAt, competition.timeZone)).toISOString().slice(0, 10)}`;
  const waiting = [...series.filter((one) => !one.isFinal), ...unplayed(listed, series).map((one) => ({ ...one, isReplaying: false }))].map((one) => ({ startedAt: one.startedAt, isReplaying: one.isReplaying, name: nameOf(one) }));
  // The sim holds its whole season's series, those still to come with them; the live site knows of one to come only from the league page.
  const allKnown = isSim() || listed.length > 0 || at >= row.deadline + WEEK_MS;
  const counted: Counted = series.filter((one) => one.isFinal).map(({ _id, version = 0 }) => ({ series: _id, version }));
  return { season, competition, row, next, at, counted, last: allKnown && counted.length > 0 && waiting.length === 0, waiting, movesLater: stagesToLoad(season, gameweeks, row).length > 0, seasonOver: seasonEnded(competition, season, gameweeks) };
}

/** Whether two storings count the same series at the same versions, in any order. */
function sameSeries(a: Counted, b: Counted): boolean {
  const versions = new Map(b.map(({ series, version }) => [series, version]));
  return a.length === b.length && a.every(({ series, version }) => versions.get(series) === version);
}
