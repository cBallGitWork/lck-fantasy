// The job that finishes gameweeks (spec/10, Gameweeks; spec/11, Final; #758), run by the live site's timer
// and by the sim's presses. A gameweek is live from its deadline. Each time one of its series turns final,
// or a final one is corrected, every entry's points are stored again, and ranks move; once its last is, the
// points are stored with the auto-subs made and the gameweek is final; the season's last keeps every manager's
// final rank and tier first (spec/08, Overall tiers), and Split 1's last keeps Overall's Legend and Rise. What the points count is kept on the
// gameweek (`counted`), so a run with nothing new reads a few small rows and stores nothing.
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
import { keepFinishes } from "../leagues/seasonFinishes";
import { keepTierPicks } from "../leagues/tierPicksStore";
import { JOB_CHECKS, watchedJob } from "../outbound/healthchecks";
import { countedSeries } from "../schema";
import { moveRun } from "../squads/priceMoveStore";
import { requireSeasonById } from "../world/season";
import { isFinalSeries, pairKey } from "../world/series";
import { teamCodesOf } from "../world/teams";
import { DAYS_PER_WEEK, MS_PER_DAY, MS_PER_MINUTE, MS_PER_SECOND } from "../../shared/time";
import { sum } from "../../shared/sum";
import { zoneDate } from "../../shared/zone";
import { pressArg } from "./entryGameweeks";
import { deadlinePassed, endOf, gameweekIn, gameweekOf, gameweeksOf } from "./gameweek";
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
 *  to finish its replay. */
type Step = (Storing & { endsSeason: boolean }) | "figures" | "replays";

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

/** Every season's gameweeks past their deadline and not final. None on the sim, whose presses run their own. */
export const openWeeks = internalQuery({
  args: {},
  handler: async (ctx): Promise<Week[]> => {
    if (isSim()) return [];
    const at = await now(ctx);
    const seasons = await ctx.db.query("seasons").collect();
    const weeks = await Promise.all(seasons.map((season) => gameweeksOf(ctx, season._id)));
    return weeks.flat().filter((gameweek) => isOpen(gameweek, at)).map(({ season, number }) => ({ season, gameweek: number }));
  },
});

/** Past its deadline and not final yet. */
export const isOpen = ({ deadline, state }: Doc<"gameweeks">, at: number): boolean => deadlinePassed(deadline, at) && state !== "final";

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
  // A count that fails never holds up the week's points: the admin is told, and the week's next step counts again.
  try {
    await keepTierPicks(ctx, week);
  } catch (e) {
    await ctx.runMutation(internal.gameweeks.finishWeek.tierPicksFailed, { ...week, error: errorText(e) });
  }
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
    // Only a profile's History and the cheer lines read these, so one that fails never holds up the week: the admin is told.
    try {
      await keepMoves(ctx, week);
    } catch (e) {
      await ctx.runMutation(internal.gameweeks.finishWeek.movesFailed, { ...week, error: errorText(e) });
    }
  }
  return ctx.runMutation(internal.gameweeks.finishWeek.endWeek, { ...week, ...storing, tally: addTallies(pages) });
}

/** Sets a gameweek live, and says what its points are to count; null with nothing new. It waits for its
 *  deadline's price move, which fixes a split's kept teams (#768), until the next deadline, when that can no longer run. */
export const startWeek = internalMutation({
  args: weekArgs,
  handler: async (ctx, week): Promise<Step | null> => {
    const { row, next, at, counted, last, waiting, competition, season } = await standing(ctx, week);
    if (!isOpen(row, at)) return null;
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
    if (!deadlinePassed(endOf(next), at) && (await moveRun(ctx, season._id, row.number)) === null) return null;
    if (last || !sameSeries(counted, row.counted ?? [])) return { counted, last, endsSeason: last && next === null };
    if ((await figuresOf(ctx, week)) === null) return "figures";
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
    await ctx.db.patch(row._id, { counted, pointsIn: true, ...(last && { state: "final" as const }) });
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

/** Overall's Captains and buffs by tier that couldn't be counted, said to the admin once a gameweek. */
export const tierPicksFailed = internalMutation({
  args: { ...weekArgs, error: v.string() },
  handler: async (ctx, { season, gameweek, error }): Promise<null> => {
    const { season: { year }, competition: home } = await requireSeasonById(ctx, season, `Gameweek ${gameweek}`);
    const message = `${home.name} ${year} gameweek ${gameweek}'s Captains and buffs by tier weren't counted, so Leagues shows none; its points aren't held up, and its next step tries again: ${error}`;
    await raiseAlertOnce(ctx, { kind: "weekStuck", message, names: [season, String(gameweek), "tierPicks"], season }, home, "ever");
    return null;
  },
});

/** Each manager's ranks, move and band that couldn't be kept, said to the admin once a gameweek. */
export const movesFailed = internalMutation({
  args: { ...weekArgs, error: v.string() },
  handler: async (ctx, { season, gameweek, error }): Promise<null> => {
    const { season: { year }, competition: home } = await requireSeasonById(ctx, season, `Gameweek ${gameweek}`);
    const message = `${home.name} ${year} gameweek ${gameweek}'s ranks and top and bottom scores weren't kept, so managers' History shows none and no cheer or jeer about them fits; its points aren't held up: ${error}`;
    await raiseAlertOnce(ctx, { kind: "weekStuck", message, names: [season, String(gameweek), "moves"], season }, home, "ever");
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
  const series = (await weekSeries(ctx, row, next, codes)).map((one) => {
    const isReplaying = replaying.has(one._id);
    return { ...one, teams: one.teams.map((team) => codes.get(team) ?? null), isReplaying, isFinal: !isReplaying && isFinalSeries(one, season.settings.settled, at) };
  });
  const listed = await listedInWeek(ctx, row, next);
  const nameOf = ({ teams, startedAt }: { teams: readonly (string | null)[]; startedAt: number }) =>
    `${teams.map((team) => team ?? "a team not known yet").join(" v ")} on ${new Date(zoneDate(startedAt, competition.timeZone)).toISOString().slice(0, 10)}`;
  const waiting = [...series.filter((one) => !one.isFinal), ...unplayed(listed, series).map((one) => ({ ...one, isReplaying: false }))].map((one) => ({ startedAt: one.startedAt, isReplaying: one.isReplaying, name: nameOf(one) }));
  // The sim holds its whole season's series, those still to come with them; the live site knows of one to come only from the league page.
  const allKnown = isSim() || listed.length > 0 || at >= row.deadline + WEEK_MS;
  const counted: Counted = series.filter((one) => one.isFinal).map(({ _id, version = 0 }) => ({ series: _id, version }));
  return { season, competition, row, next, at, counted, last: allKnown && counted.length > 0 && waiting.length === 0, waiting };
}

/** A series the league page lists: its teams' codes, one not known yet null, whether it is over there, and
 *  how many of its games have been won by then. */
interface ListedInWeek {
  teams: (string | null)[];
  startedAt: number;
  over: boolean;
  gamesWon: number;
}

/** The series the league page lists in a gameweek, by their scheduled starts. */
async function listedInWeek(ctx: QueryCtx, { season, deadline }: Doc<"gameweeks">, next: Doc<"gameweeks"> | null): Promise<ListedInWeek[]> {
  const rows = await ctx.db
    .query("scheduledSeries")
    .withIndex("by_season", (q) => q.eq("season", season).gte("startsAt", deadline).lt("startsAt", endOf(next)))
    .collect();
  return rows.map(({ teams, startsAt, state, wins = [] }) => ({ teams: teams ?? [null, null], startedAt: startsAt, over: state === "stopped", gamesWon: sum(wins) }));
}

/** The listed series still to be played or stored: each stored series is one listed for its pair, those
 *  left over standing for the ones listed with a team not known. One the page still has going on, or with
 *  more games won there than are stored, isn't all in: the stats file was read part-way through it. */
export function unplayed(listed: readonly ListedInWeek[], stored: readonly { teams: readonly (string | null)[]; score: readonly number[] }[]): ListedInWeek[] {
  const pairOf = ([one, other]: readonly (string | null)[]) => (one && other ? pairKey([one, other]) : null);
  const left = stored.map(({ teams, score }) => ({ pair: pairOf(teams), games: sum(score) }));
  const named = listed.filter(({ teams }) => pairOf(teams) !== null);
  const unnamed = listed.filter(({ teams }) => pairOf(teams) === null);
  return [...named, ...unnamed].filter(({ teams, over, gamesWon }) => {
    const pair = pairOf(teams);
    const i = pair === null ? left.length - 1 : left.findIndex((one) => one.pair === pair);
    const [played] = i < 0 ? [] : left.splice(i, 1);
    return played === undefined || !over || played.games < gamesWon;
  });
}

/** Whether two storings count the same series at the same versions, in any order. */
function sameSeries(a: Counted, b: Counted): boolean {
  const versions = new Map(b.map(({ series, version }) => [series, version]));
  return a.length === b.length && a.every(({ series, version }) => versions.get(series) === version);
}
