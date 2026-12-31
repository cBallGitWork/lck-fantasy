// What Home alone reads of the manager's own (spec/12, Home; #817): the team name and the deadlines to come. What it shows of
// every manager is allManagers.ts's, a read they all share (#1204). The rest of the page is Points' and Pick Team's own reads.
// And the playoffs pop-up's facts and its one write (spec/12, The playoffs pop-up): a page asks for them only once `myTeam`
// says the pop-up is due (convex/signIn/store.ts), so nobody pays for them in any other week.
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { mutation, query, type QueryCtx } from "../_generated/server";
import { isSim, now } from "../admin/clock";
import { entryOf, requireSignedIn } from "../signIn/store";
import { buffPlaysOf, teamFrom, transfersAt } from "../squads/storedWeek";
import { settledGameweeksOf } from "../world/gameweekSettings";
import { findSeason, requireSeason, seasonArgs } from "../world/season";
import { codesByOeId } from "../world/teams";
import { deadlinePassed, gameweeksOf, openGameweek } from "./gameweek";
import { isRaiseDue, raiseOf } from "./raisedStage";

export interface HomeFacts {
  teamName: string;
  /** The sim's clock, null on the real site, for the page to count down by. */
  simNow: number | null;
  /** Every deadline still to come, soonest first. */
  deadlines: { split: number; gameweek: number; at: number }[];
}

/** The signed-in manager's; null with no team this season. */
export const homeFacts = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<HomeFacts | null> => ownFacts(ctx, await requireSignedIn(ctx), args),
});

/** `account`'s facts for the season `names` names; null with no team in it. Reads no week's counts or prices, so a save to the open week leaves it be. */
export async function ownFacts(ctx: QueryCtx, account: string, names: { competition: string; year: number }): Promise<HomeFacts | null> {
  const found = await findSeason(ctx, names.competition, names.year);
  const entry = found && (await entryOf(ctx, account, found.season._id));
  if (found === null || entry === null) return null;
  const at = await now(ctx);
  const gameweeks = await gameweeksOf(ctx, found.season._id);
  return {
    teamName: entry.teamName,
    simNow: isSim() ? at : null,
    deadlines: gameweeks.filter((one) => !deadlinePassed(one.deadline, at)).map(({ split, number, deadline }) => ({ split, gameweek: number, at: deadline })),
  };
}

/** A limit in the raised stage and in the one before; null is no limit. */
export interface RaisedLimit {
  now: number | null;
  was: number | null;
}

export interface RaisedStageFacts {
  /** The sim's clock, null on the real site. */
  simNow: number | null;
  split: number;
  stage: string;
  /** Who is in it, best seed first; null where the season's data names none yet, or once its first week has begun, as some may be out. */
  teams: string[] | null;
  /** The team the manager supports, by code. */
  favourite: string | null;
  /** In won. */
  budget: RaisedLimit;
  teamCap: RaisedLimit;
  /** Free transfers left this week; null for unlimited. */
  freeTransfers: number | null;
  /** The buff that frees a week's transfers, by its name, and whether the split's are all played; null in a season without one. */
  remake: { name: string; played: boolean } | null;
  deadline: number;
}

/** What the signed-in manager is told of the raised stage; null when there is nothing to tell: told already, no team that
 *  played the split's earlier weeks, or the week to pick for isn't in the stage. */
export const raisedStageFacts = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<RaisedStageFacts | null> => {
    const account = await requireSignedIn(ctx);
    const found = await findSeason(ctx, args.competition, args.year);
    const entry = found && (await entryOf(ctx, account, found.season._id));
    if (found === null || entry === null || !isRaiseDue(found.season, entry)) return null;
    const { season, competition } = found;
    const at = await now(ctx);
    const gameweeks = await settledGameweeksOf(ctx, season, at);
    const open = openGameweek(gameweeks, at);
    const raised = season.raisedStage!;
    const raise = raiseOf(season, gameweeks, raised.split);
    if (raise === null || open === undefined || open.split !== raised.split || open.stage !== raised.stage) return null;
    const team = await teamFrom(ctx, entry._id, gameweeks, open.number);
    if (team === null || team >= raise.gameweek) return null;
    const { free, regular, unlimited } = await transfersAt(ctx, gameweeks, entry, open.number, competition.timeZone);
    return {
      simNow: isSim() ? at : null,
      split: raised.split,
      stage: raised.stage,
      teams: open.number === raise.gameweek ? (raise.stage.teams ?? null) : null,
      favourite: codesByOeId(competition.name).get((await ctx.db.get(entry.favouriteTeam))?.oeId ?? "") ?? null,
      budget: { now: raise.stage.budget, was: raise.before.budget },
      teamCap: { now: raise.stage.teamCap, was: raise.before.teamCap },
      freeTransfers: unlimited ? null : Math.max(0, free - regular),
      remake: await remakeOf(ctx, season, gameweeks, entry, raised.split),
      deadline: open.deadline,
    };
  },
});

async function remakeOf(ctx: QueryCtx, season: Doc<"seasons">, gameweeks: readonly Doc<"gameweeks">[], entry: Doc<"entries">, split: number): Promise<RaisedStageFacts["remake"]> {
  const buff = season.settings.buffs.find((one) => one.effect === "freeTransfers");
  if (buff === undefined) return null;
  const inSplit = new Set(gameweeks.filter((one) => one.split === split).map((one) => one.number));
  const plays = (await buffPlaysOf(ctx, entry._id)).filter((play) => play.buff === buff.name && inSplit.has(play.gameweek));
  return { name: buff.name, played: plays.length >= buff.perSplit };
}

/** The pop-up closed: its split kept on the manager's entry, so no device opens it again. Closed a second time, or for a
 *  split since over, it writes nothing. */
export const raisedStageSeen = mutation({
  args: { ...seasonArgs, split: v.number() },
  handler: async (ctx, { split, ...args }): Promise<null> => {
    const account = await requireSignedIn(ctx);
    const { season } = await requireSeason(ctx, args.competition, args.year);
    const entry = await entryOf(ctx, account, season._id);
    if (entry === null) throw new Error(`An account with no team closed ${args.competition} ${args.year}'s playoffs pop-up.`);
    if (season.raisedStage?.split === split && entry.raisedSeen !== split) await ctx.db.patch(entry._id, { raisedSeen: split });
    return null;
  },
});
