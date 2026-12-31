// What Schedule reads (spec/12, LCK hub): the season's stages and every series in them, played and to come, and
// each team's roster at this week's prices. Small rows alone: no game is read, each with its Leaguepedia page.
// The page works the standings and records from the results. Open to a visitor, as the page is.
import type { Doc, Id } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { isSim, now } from "../admin/clock";
import { replayingSeries } from "../feeds/live";
import { requirePrice } from "../squads/budget";
import type { Pick } from "../squads/squad";
import { isKnockout } from "../squads/weekRules";
import { findSeason, pickName, seasonArgs } from "../world/season";
import { marketAt } from "../world/markets";
import { isSeriesOver } from "../world/series";
import { listingFor, pageScore } from "../../shared/sameSeries";
import { nationalityOf, teamCodesOf } from "../world/teams";
import { gameweeksOf, openGameweek } from "./gameweek";
import { listedOf, listingOf, namedListings } from "./listedSeries";

/** A stage of the season, or a whole split where its season has none yet, and its first deadline. */
export interface ScheduleStage {
  name: string;
  /** Its split's number: a team's record spans the split, its stages together (Craig, 30 Dec 2026). */
  split: number;
  startsAt: number;
  gameweeks: number[];
}

/** A series over, with its score, or still to finish: one under way tells no score here. */
export interface ScheduleSeries {
  id: string;
  gameweek: number;
  startsAt: number;
  teams: [string, string];
  score: [number, number] | null;
  /** A stored one's listing on the league page, by its match id, though on a later day it was played over or moved to (#1171). */
  listedAs?: string;
}

/** A series as lolesports.com's league page lists it, its two teams known. */
export interface ListedSeries extends Omit<ScheduleSeries, "score" | "listedAs"> {
  wins?: number[];
  bestOf?: number;
  over: boolean;
}

export interface SeasonSchedule {
  /** The split being played, or the next one once a split is over. */
  split: number;
  /** The first gameweek not final, or the season's last. */
  gameweek: number;
  /** The next deadline and the one after, null once there is none. */
  deadline: number | null;
  nextDeadline: number | null;
  stages: ScheduleStage[];
  series: ScheduleSeries[];
  listed: ListedSeries[];
  /** The sim's clock, null on the real site, for the page to count down by. */
  simNow: number | null;
}

export const seasonSchedule = query({
  args: seasonArgs,
  handler: async (ctx, { competition: name, year }): Promise<SeasonSchedule | null> => {
    const found = await findSeason(ctx, name, year);
    if (found === null) return null;
    const { season } = found;
    const gameweeks = await gameweeksOf(ctx, season._id);
    const current = gameweeks.find((one) => one.state !== "final") ?? gameweeks.at(-1);
    if (current === undefined) return null;
    const at = await now(ctx);
    const codes = await teamCodesOf(ctx, name);
    const from = gameweeks[0]!.deadline;
    const weekAt = (startsAt: number) => gameweeks.filter((one) => one.deadline <= startsAt).at(-1)!;

    const kinds = season.stages ?? season.splits.map(({ name: split, number }) => ({ name: split, split: number, teamCap: null }));
    const stageOf = ({ split, stage }: (typeof gameweeks)[number]) => kinds.findIndex((kind) => kind.split === split && (stage === undefined || kind.name === stage));
    const stages = kinds.flatMap((kind, i) => {
      const weeks = gameweeks.filter((one) => stageOf(one) === i);
      return weeks.length === 0 ? [] : [{ name: kind.name, split: kind.split, startsAt: weeks[0]!.deadline, gameweeks: weeks.map((one) => one.number) }];
    });
    /** The sim holds its whole season from the start: a later stage's teams, or a knockout's later rounds', would
     *  say who gets there, so they wait for the stage, or the week, to be the one being played. */
    const tellsTooMuch = (week: (typeof gameweeks)[number]) =>
      isSim() && week.number > current.number && (stageOf(week) !== stageOf(current) || isKnockout(kinds[stageOf(week)]!, season.settings.squad.teamCap));

    const held = await replayingSeries(ctx);
    const onPage = await ctx.db.query("scheduledSeries").withIndex("by_season", (q) => q.eq("season", season._id).gte("startsAt", from)).collect();
    const pageResults = onPage.map(listedOf);
    const pageRows = namedListings(onPage);
    const rows = await ctx.db.query("series").withIndex("by_startedAt", (q) => q.gte("startedAt", from)).collect();
    const series = rows.flatMap((row): ScheduleSeries[] => {
      const [first, second] = row.teams.map((team) => codes.get(team));
      const startsAt = row.startedAt!;
      const week = weekAt(startsAt);
      if (!first || !second || (startsAt > at && tellsTooMuch(week))) return [];
      const isHeld = held.has(row._id);
      const over = row.endedAt <= at && !isHeld && isSeriesOver({ ...row, listed: listingOf(pageResults, { teams: [first, second], startedAt: startsAt, endedAt: row.endedAt, score: row.score }) });
      // One the league page has over counts at once with the page's score, though its stats aren't all stored yet,
      // as on the Series page, once it has started; a sim replay still being played stays hidden.
      const listing = listingFor(pageRows, { teams: [first, second], startedAt: startsAt, endedAt: row.endedAt, score: row.score });
      const page = isHeld || !listing || listing.startsAt > at ? undefined : listing;
      // The page's wins, in its own teams' order, turned to the stored one.
      const wins = page?.teams?.[0] === first ? page.wins : page?.wins && [...page.wins].reverse();
      const score = over ? (row.score as [number, number]) : pageScore({ wins, over: page?.state === "stopped", bestOf: page?.bestOf });
      return [{ id: row._id, gameweek: week.number, startsAt, teams: [first, second], score, ...(listing && { listedAs: listing.matchId }) }];
    });
    const listed = onPage.flatMap(({ matchId, teams, startsAt, wins, bestOf, state }): ListedSeries[] => {
      const [first, second] = teams ?? [];
      return first && second ? [{ id: matchId, gameweek: weekAt(startsAt).number, startsAt, teams: [first, second], wins, bestOf, over: state === "stopped" }] : [];
    });

    const open = openGameweek(gameweeks, at);
    return {
      split: current.split,
      gameweek: current.number,
      deadline: open?.deadline ?? null,
      nextDeadline: gameweeks.find((one) => one.number === (open?.number ?? Infinity) + 1)?.deadline ?? null,
      stages,
      series,
      listed,
      simNow: isSim() ? at : null,
    };
  },
});

/** Every gameweek's deadline as stored, so moved with its first series (movedDeadline.ts), for Help's Deadlines. Open to a visitor. */
export const seasonDeadlines = query({
  args: seasonArgs,
  handler: async (ctx, { competition, year }): Promise<{ week: number; deadline: number }[]> => {
    const found = await findSeason(ctx, competition, year);
    if (found === null) return [];
    return (await gameweeksOf(ctx, found.season._id)).map(({ number, deadline }) => ({ week: number, deadline }));
  },
});

/** A pick as a list shows him: his `pickName`, and a player's nationality from his league's rosters file, so his flag shows
 *  before his first game is loaded; none for a coach or in a league without flags (spec/16, Flags). */
export async function shownPick(ctx: QueryCtx, names: { competition: string; year: number }, pick: Pick): Promise<{ name: string; nationality?: string }> {
  const nationality = pick.role === "coach" ? undefined : nationalityOf(names.competition, pick.id);
  return { name: await pickName(ctx, names, pick), ...(nationality !== undefined && { nationality }) };
}

/** Anyone in the game on his team, at his price and under the name screens show. */
/** `academy` marks an academy player (spec/02); `nationality` an LEC player's, for his flag (`shownPick`). */
export type RosterPick = Pick & { won: number; name: string; nationality?: string; academy?: true };

/** The gameweek `pricedRoster` prices: the open one, or the last once every deadline has passed. */
export const rosterGameweek = <T extends Doc<"gameweeks">>(gameweeks: readonly T[], at: number): T | undefined => openGameweek(gameweeks, at) ?? gameweeks.at(-1);

/** Everyone in the game at the open gameweek's prices, or the last's once every deadline has passed, and which it is. */
export async function pricedRoster(ctx: QueryCtx, names: { competition: string; year: number }, season: Id<"seasons">, gameweeks: readonly Doc<"gameweeks">[], at: number): Promise<{ gameweek: number; picks: RosterPick[] }> {
  const gameweek = rosterGameweek(gameweeks, at);
  if (gameweek === undefined) return { gameweek: 0, picks: [] };
  const { prices, roster, academy } = await marketAt(ctx, season, gameweek.number);
  const picks = await Promise.all(
    [...roster].map(async ([key, pick]): Promise<RosterPick> => ({ ...pick, won: requirePrice(pick, prices), ...(await shownPick(ctx, names, pick)), ...(academy.has(key) && { academy: true as const }) })),
  );
  return { gameweek: gameweek.number, picks };
}

/** Each team by its code, once however many names it has had, with everyone in the game on it (`pricedRoster`). */
export const teamRosters = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<{ team: string; picks: RosterPick[] }[]> => {
    const found = await findSeason(ctx, args.competition, args.year);
    if (found === null) return [];
    const { picks } = await pricedRoster(ctx, args, found.season._id, await gameweeksOf(ctx, found.season._id), await now(ctx));
    const codes = await teamCodesOf(ctx, args.competition);
    return [...new Set(codes.values())].map((team) => ({ team, picks: picks.filter((pick) => pick.teamId === team) })).filter((one) => one.picks.length > 0);
  },
});
