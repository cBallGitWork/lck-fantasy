// Where a gameweek stands, as the job that finishes gameweeks reads it (convex/gameweeks/finishWeek.ts): the final
// series its points count, those it waits for, and whether it is over, or is a week left with no series.
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { isSim, now } from "../admin/clock";
import { replayingSeries } from "../feeds/live";
import { seasonEnded } from "../leagues/seasonFinishes";
import { requireSeasonById } from "../world/season";
import { isFinalSeries } from "../world/series";
import { teamCodesOf } from "../world/teams";
import { DAYS_PER_WEEK, MS_PER_DAY } from "../../shared/time";
import { zoneDate } from "../../shared/zone";
import { listedInWeek, listingOf, unplayed } from "./listedSeries";
import { deadlinePassed, endOf, gameweekIn, gameweeksOf, stagesToLoad } from "./gameweek";
import { weekSeries } from "./pointsStore";

export type Week = { season: Id<"seasons">; gameweek: number };
export type Counted = NonNullable<Doc<"gameweeks">["counted"]>;

/** How long after its deadline a gameweek should be over, an LCK week long: from then an admin is told
 *  what it waits for, and a week the league page never listed no longer waits for the page. */
export const WEEK_MS = DAYS_PER_WEEK * MS_PER_DAY;

/** Where a gameweek stands: the final series its points count, whether every series of it is final, and
 *  those it waits for, each with its start and as an alert names it: `T1 v GEN on 2027-01-20`. One the sim is
 *  still replaying isn't final until its last game has played. */
export async function standing(ctx: QueryCtx, { season: seasonId, gameweek }: Week) {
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
  const movesLater = stagesToLoad(season, gameweeks, row).length > 0;
  // No series can still fall in a week whose window has closed with none known, as when every one was moved out (#1314).
  const empty = allKnown && series.length === 0 && waiting.length === 0 && deadlinePassed(endOf(next), at) && !movesLater;
  return { season, competition, row, next, at, counted, last: allKnown && counted.length > 0 && waiting.length === 0, empty, waiting, movesLater, seasonOver: seasonEnded(competition, season, gameweeks) };
}

/** Whether two storings count the same series at the same versions, in any order. */
export function sameSeries(a: Counted, b: Counted): boolean {
  const versions = new Map(b.map(({ series, version }) => [series, version]));
  return a.length === b.length && a.every(({ series, version }) => versions.get(series) === version);
}
