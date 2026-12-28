// What the feed is made from (spec/14, The feed): a gameweek of every manager the signed-in one follows, as each left
// it at the deadline. The page scores them on the week's games, one read shared by everyone, by feed.ts's rules.
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { query } from "../_generated/server";
import { now } from "../admin/clock";
import { deadlinePassed } from "../gameweeks/gameweek";
import type { ManagerWeek as ScoredWeek, ScoringRules } from "../gameweeks/weekPoints";
import { scoringRulesOf } from "../gameweeks/weekPoints";
import { entryWeek } from "../gameweeks/pointsStore";
import { entryIn, managerOf, signedInAccount } from "../signIn/store";
import { allPicks, onRoster, pickKey, type Pick as SquadPick } from "../squads/squad";
import { playedBuff, transfersIn } from "../squads/storedWeek";
import { settledGameweeksOf } from "../world/gameweekSettings";
import { findSeason, marketAt, pickName, pickOfPrice, seasonArgs } from "../world/season";
import { followsOf } from "./page";

/** A followed manager's gameweek: his squad, Captains and buff at the deadline, his hits, and each transfer in the order made. */
export interface FollowedWeek extends Pick<ScoredWeek, "squad" | "armband" | "buff" | "hits"> {
  entry: Id<"entries">;
  team: string;
  /** The buff by name, as the feed says it. */
  buffName: string | null;
  transfers: { out: SquadPick; in: SquadPick }[];
}

/** The season's gameweeks past their deadlines, the one asked for with it, and who you follow in it. */
export interface FollowedGameweek {
  gameweek: number;
  /** The latest whose deadline has passed. */
  latest: number;
  deadline: number;
  managers: FollowedWeek[];
  /** Each pick's name as screens show it, by `pickKey`. */
  names: { key: string; name: string }[];
  rules: Pick<ScoringRules, "captainMultiplier" | "hitPoints"> & { bestGames: number };
}

/** The managers you follow in `gameweek`, or the latest whose deadline has passed: nobody's moves show before it. One
 *  still asked, with no team in this region, or with none saved for the split, isn't in it. Null for a visitor with no
 *  team, and for a gameweek still to come. */
export const followedWeeks = query({
  args: { ...seasonArgs, gameweek: v.optional(v.number()) },
  handler: async (ctx, { competition: name, year, gameweek }): Promise<FollowedGameweek | null> => {
    const account = await signedInAccount(ctx);
    const me = account === null ? null : await managerOf(ctx, account);
    const found = await findSeason(ctx, name, year);
    if (me === null || found === null) return null;
    const { season, competition } = found;
    const at = await now(ctx);
    const gameweeks = await settledGameweeksOf(ctx, season);
    const passed = gameweeks.filter((one) => deadlinePassed(one.deadline, at));
    const latest = passed.at(-1);
    const row = gameweek === undefined ? latest : passed.find((one) => one.number === gameweek);
    if (latest === undefined || row === undefined) return null;
    const { settings } = row.runsUnder;
    const { roster } = await marketAt(ctx, season._id, row.number);

    const followed = (await followsOf(ctx, me._id)).filter((follow) => follow.accepted);
    const weeks = await Promise.all(
      followed.map(async (follow): Promise<FollowedWeek | null> => {
        const entry = await entryIn(ctx, await ctx.db.get(follow.followed), season._id);
        if (entry === null || entry.firstGameweek > row.number) return null;
        const scoring = await entryWeek(ctx, gameweeks, entry, row.number, settings.buffs, competition.timeZone);
        if (scoring === null) return null;
        const { armband, buff, hits } = scoring.week;
        const squad = onRoster(scoring.week.squad, roster);
        const made = await transfersIn(ctx, entry._id, row.number);
        const buffName = (await playedBuff(ctx, entry._id, row.number, settings.buffs))?.name ?? null;
        return { entry: entry._id, team: entry.teamName, squad, armband, buff, buffName, hits, transfers: made.map((one) => ({ out: pickOfPrice(one.out), in: pickOfPrice(one.in) })) };
      }),
    );
    const managers = weeks.filter((week) => week !== null);
    const picks = new Map(managers.flatMap(({ squad, transfers }) => [...allPicks(squad), ...transfers.flatMap((one) => [one.out, one.in])]).map((pick) => [pickKey(pick), pick]));
    const names = await Promise.all([...picks].map(async ([key, pick]) => ({ key, name: await pickName(ctx, { competition: competition.name, year }, pick) })));
    const { captainMultiplier, hitPoints, series } = scoringRulesOf(settings);
    return { gameweek: row.number, latest: latest.number, deadline: row.deadline, managers, names, rules: { captainMultiplier, hitPoints, bestGames: series.bestGames } };
  },
});
