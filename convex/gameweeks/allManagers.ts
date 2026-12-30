// What Home shows of every manager (spec/12, Home; #1204): All managers' counts and the last final gameweek's star and flop.
// Its own read, with no sign-in, so every open Home shares one run of it, and a save to the open week re-runs only this.
// A card's transfers in and out are one pick's row of the same counts (spec/12, The player card).
import { v } from "convex/values";
import { query, type QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { now } from "../admin/clock";
import { findSeason, latestRows, pickName, pickOfPrice, priceRowsOf, seasonArgs } from "../world/season";
import { marketAt } from "../world/markets";
import { top } from "../leagues/tierPicks";
import { weekPicksOf, type WeekPick } from "../squads/weekPicks";
import { sum } from "../../shared/sum";
import { gameweeksOf, lastFinal, latestPassed, openGameweek, splitStart } from "./gameweek";
import { FLOP_POOL_SIZE, pickStarAndFlop } from "./starAndFlop";
import { unpricedPick } from "./unpricedPick";
import { figuresOf } from "./weekFigures";
import { firstPlayedSplit } from "../world/gameweekSettings";

/** A star or flop: his key, the name screens show, his team, his points and effective ownership (0.5 is 50%). */
export interface NamedPick {
  key: string;
  name: string;
  team: string;
  points: number;
  effectiveOwnership: number;
}

export interface AllManagers {
  /** The last final gameweek's, more than one each when still tied; null until one is final (Craig, 8 Dec 2026). */
  starFlop: { gameweek: number; stars: NamedPick[]; flops: NamedPick[] } | null;
  /** All managers' counts (spec/12, Home) for the latest gameweek whose deadline has passed and the one being picked for, each where there is one. */
  managers: WeekManagers[];
}

/** A pick All managers names: his key, name and team, and how many managers. */
export interface CountedPick {
  key: string;
  name: string;
  team: string;
  count: number;
}

/** A gameweek's most captained, the Captain who plays and Double Captain's second each counting (spec/04, spec/06), and its most bought
 *  and most sold, each null with none; `managers` is how many have a team for it, whom the Captains are a share of. */
export interface WeekManagers {
  gameweek: number;
  managers: number;
  captained: CountedPick | null;
  bought: CountedPick | null;
  sold: CountedPick | null;
}

/** The region's season's; null before it is loaded. */
export const allManagers = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<AllManagers | null> => {
    const found = await findSeason(ctx, args.competition, args.year);
    if (found === null) return null;
    const at = await now(ctx);
    const gameweeks = await gameweeksOf(ctx, found.season._id);
    const final = lastFinal(gameweeks);
    const shown = [latestPassed(gameweeks, at), openGameweek(gameweeks, at)].flatMap((one) => one ?? []);
    return {
      starFlop: final ? await starFlopOf(ctx, args, final) : null,
      managers: await Promise.all(shown.map((gameweek) => managersOf(ctx, args, gameweeks, gameweek))),
    };
  },
});

/** One pick's transfers in and out for a gameweek. */
export interface PickTransfers {
  in: number;
  out: number;
}

/** One pick's transfers in and out for the week whose deadline is next, as his card shows them (spec/12, The player card:
 *  Header): his own row alone, so nobody else's transfer reloads an open card. 0 each where the week has no row of his
 *  yet, as after each deadline; null before the season's first deadline, after its last, or before it is loaded. The
 *  season starts with its first split not played as a closed test (#1214), so while that split is open a test's
 *  passed deadlines don't count: nothing shows until one of its own has passed, as with Owned (#1317). */
export const pickTransfers = query({
  args: { ...seasonArgs, key: v.string() },
  handler: async (ctx, { competition, year, key }): Promise<PickTransfers | null> => {
    const found = await findSeason(ctx, competition, year);
    if (found === null) return null;
    const at = await now(ctx);
    const gameweeks = await gameweeksOf(ctx, found.season._id);
    const open = openGameweek(gameweeks, at);
    if (open === undefined) return null;
    const first = firstPlayedSplit(found.season.splits);
    const counted = open.split === first ? gameweeks.filter(({ split }) => split === first) : gameweeks;
    if (latestPassed(counted, at) === undefined) return null;
    const row = await ctx.db
      .query("weekPicks")
      .withIndex("by_gameweek", (q) => q.eq("season", found.season._id).eq("gameweek", open.number).eq("key", key))
      .unique();
    return { in: row?.bought ?? 0, out: row?.sold ?? 0 };
  },
});

/** A gameweek's All managers from its kept counts (convex/squads/weekPicks.ts). A tie goes to the dearer pick at its prices, then the first by name, as Overall's Captains by tier.
 *  A pick still held is named by his latest price row, an earlier split's or played week's too; one the season file has dropped
 *  before any week he was priced for was played has none, so has no team to show, and is left out (#1191). */
async function managersOf(ctx: QueryCtx, names: { competition: string; year: number }, gameweeks: readonly Doc<"gameweeks">[], { season, number }: Doc<"gameweeks">): Promise<WeekManagers> {
  const counts = await weekPicksOf(ctx, { season, gameweek: number, splitStart: splitStart(gameweeks, number) });
  const latest = latestRows(await priceRowsOf(ctx, season), number);
  const unnamed = counts.filter(({ key }) => !latest.has(key)).map(({ key }) => key);
  if (unnamed.length > 0) console.warn(`${unnamed.join(", ")} in gameweek ${number}'s counts have no price row, so All managers leaves them out.`);
  const named = counts.filter(({ key }) => latest.has(key));
  const wonOf = (key: string) => latest.get(key)!.won;
  const most = async (count: (pick: WeekPick) => number): Promise<CountedPick | null> => {
    const counted = named.map((pick) => ({ item: pick.key, count: count(pick) })).filter((one) => one.count > 0);
    const best = top(counted, (a, b) => wonOf(b) - wonOf(a) || a.localeCompare(b, "en"));
    if (best === null) return null;
    const pick = pickOfPrice(latest.get(best.item)!);
    return { key: best.item, name: await pickName(ctx, names, pick), team: pick.teamId, count: best.count };
  };
  return {
    gameweek: number,
    managers: sum(counts.map(({ saved }) => saved)),
    captained: await most(({ saved, limitless, second }) => saved + limitless + second),
    bought: await most(({ bought }) => bought),
    sold: await most(({ sold }) => sold),
  };
}

/** A final gameweek's star and flop from its stored figures; null where none are stored or nobody's team scored. */
async function starFlopOf(ctx: QueryCtx, names: { competition: string; year: number }, { season, number }: Doc<"gameweeks">): Promise<AllManagers["starFlop"]> {
  const figures = await figuresOf(ctx, { season, gameweek: number });
  if (figures === null || figures.managers === 0) return null;
  const { stars, flops } = pickStarAndFlop(figures.picks, figures.managers, FLOP_POOL_SIZE);
  const { roster } = await marketAt(ctx, season, number);
  const named = (picks: typeof stars) =>
    Promise.all(picks.map(async ({ key, points, weight }): Promise<NamedPick> => {
      // One with no price that week, as a player signed mid-split may have (spec/02), by the team he last played it for.
      const pick = roster.get(key) ?? (await unpricedPick(ctx, names.competition, season, key, number));
      return { key, name: await pickName(ctx, names, pick), team: pick.teamId, points, effectiveOwnership: weight / figures.managers };
    }));
  return { gameweek: number, stars: await named(stars), flops: await named(flops) };
}
