// What Home alone reads (spec/12, Home; #817): the manager's team, its banner and favourite team, the deadlines
// to come, and the last final gameweek's star and flop. The rest of the page is Points' and Pick Team's own reads.
import { query, type QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { isSim, now } from "../admin/clock";
import { entryOf, requireSignedIn } from "../signIn/store";
import { findSeason, marketAt, pickName, seasonArgs } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { deadlinePassed, gameweeksOf } from "./gameweek";
import { FLOP_POOL_SIZE, pickStarAndFlop } from "./starAndFlop";
import { figuresOf } from "./weekFigures";

/** A star or flop: his key, the name screens show, his team, his points and effective ownership (0.5 is 50%). */
export interface NamedPick {
  key: string;
  name: string;
  team: string;
  points: number;
  effectiveOwnership: number;
}

export interface HomeFacts {
  teamName: string;
  banner: string | null;
  /** The favourite team's code. */
  favouriteTeam: string;
  /** The sim's clock, null on the real site, for the page to count down by. */
  simNow: number | null;
  /** Every deadline still to come, soonest first. */
  deadlines: { split: number; gameweek: number; at: number }[];
  /** The last final gameweek's, more than one each when still tied; null until one is final (Craig, 8 Dec 2026). */
  starFlop: { gameweek: number; stars: NamedPick[]; flops: NamedPick[] } | null;
}

/** The signed-in manager's; null with no team this season. */
export const homeFacts = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<HomeFacts | null> => {
    const account = await requireSignedIn(ctx);
    const found = await findSeason(ctx, args.competition, args.year);
    const entry = found && (await entryOf(ctx, account, found.season._id));
    if (found === null || entry === null) return null;
    const at = await now(ctx);
    const gameweeks = await gameweeksOf(ctx, found.season._id);
    const favouriteTeam = (await teamCodesOf(ctx, args.competition)).get(entry.favouriteTeam);
    if (favouriteTeam === undefined) throw new Error(`Entry ${entry._id}'s favourite team isn't one of ${args.competition}'s.`);
    const lastFinal = gameweeks.filter((one) => one.state === "final").at(-1);
    return {
      teamName: entry.teamName,
      banner: entry.banner ?? null,
      favouriteTeam,
      simNow: isSim() ? at : null,
      deadlines: gameweeks.filter((one) => !deadlinePassed(one.deadline, at)).map(({ split, number, deadline }) => ({ split, gameweek: number, at: deadline })),
      starFlop: lastFinal ? await starFlopOf(ctx, args, lastFinal) : null,
    };
  },
});

/** A final gameweek's star and flop from its stored figures; null where none are stored or nobody's team scored. */
async function starFlopOf(ctx: QueryCtx, names: { competition: string; year: number }, { season, number }: Doc<"gameweeks">): Promise<HomeFacts["starFlop"]> {
  const figures = await figuresOf(ctx, { season, gameweek: number });
  if (figures === null || figures.managers === 0) return null;
  const { stars, flops } = pickStarAndFlop(figures.picks, figures.managers, FLOP_POOL_SIZE);
  const { roster } = await marketAt(ctx, season, number);
  const named = (picks: typeof stars) =>
    Promise.all(picks.map(async ({ key, points, weight }): Promise<NamedPick> => {
      const pick = roster.get(key);
      if (pick === undefined) throw new Error(`${key} is in gameweek ${number}'s figures and not on its roster.`);
      return { key, name: await pickName(ctx, names, pick), team: pick.teamId, points, effectiveOwnership: weight / figures.managers };
    }));
  return { gameweek: number, stars: await named(stars), flops: await named(flops) };
}
