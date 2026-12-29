// What Home alone reads (spec/12, Home; #817): the manager's team name, the deadlines
// to come, and the last final gameweek's star and flop. The rest of the page is Points' and Pick Team's own reads.
import { query, type QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { isSim, now } from "../admin/clock";
import { entryOf, requireSignedIn } from "../signIn/store";
import { findSeason, latestRows, marketAt, pickName, pickOfPrice, playerName, priceRowsOf, seasonArgs } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { top } from "../leagues/tierPicks";
import { coachKey, playerKey } from "../squads/squad";
import { weekPicksOf, type WeekPick } from "../squads/weekPicks";
import { sum } from "../../shared/sum";
import { deadlinePassed, gameweeksOf, openGameweek, splitStart } from "./gameweek";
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
  /** The sim's clock, null on the real site, for the page to count down by. */
  simNow: number | null;
  /** Every deadline still to come, soonest first. */
  deadlines: { split: number; gameweek: number; at: number }[];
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
    const lastFinal = gameweeks.filter((one) => one.state === "final").at(-1);
    const shown = [gameweeks.filter((one) => deadlinePassed(one.deadline, at)).at(-1), openGameweek(gameweeks, at)].flatMap((one) => one ?? []);
    return {
      teamName: entry.teamName,
      simNow: isSim() ? at : null,
      deadlines: gameweeks.filter((one) => !deadlinePassed(one.deadline, at)).map(({ split, number, deadline }) => ({ split, gameweek: number, at: deadline })),
      starFlop: lastFinal ? await starFlopOf(ctx, args, lastFinal) : null,
      managers: await Promise.all(shown.map((gameweek) => managersOf(ctx, args, gameweeks, gameweek))),
    };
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
async function starFlopOf(ctx: QueryCtx, names: { competition: string; year: number }, { season, number }: Doc<"gameweeks">): Promise<HomeFacts["starFlop"]> {
  const figures = await figuresOf(ctx, { season, gameweek: number });
  if (figures === null || figures.managers === 0) return null;
  const { stars, flops } = pickStarAndFlop(figures.picks, figures.managers, FLOP_POOL_SIZE);
  const { roster } = await marketAt(ctx, season, number);
  const named = (picks: typeof stars) =>
    Promise.all(picks.map(async ({ key, points, weight }): Promise<NamedPick> => {
      const pick = roster.get(key);
      const who = pick ? { name: await pickName(ctx, names, pick), team: pick.teamId } : await unpricedPick(ctx, names, { season, number }, key);
      return { key, ...who, points, effectiveOwnership: weight / figures.managers };
    }));
  return { gameweek: number, stars: await named(stars), flops: await named(flops) };
}

/** The name and team of a pick who scored in a gameweek he had no price for, as a player signed mid-split may (spec/02): the team is the one he last played the week for. */
async function unpricedPick(ctx: QueryCtx, names: { competition: string; year: number }, { season, number }: Pick<Doc<"gameweeks">, "season" | "number">, key: string): Promise<{ name: string; team: string }> {
  const rows = await ctx.db.query("seriesPoints").withIndex("by_pick", (q) => q.eq("season", season).eq("key", key)).collect();
  const last = rows.filter((one) => one.gameweek === number).at(-1);
  const series = last && (await ctx.db.get(last.series));
  const codes = await teamCodesOf(ctx, names.competition);
  const team = series?.teams.map((one) => codes.get(one)).find((code) => code !== last?.opponent);
  if (team === undefined) throw new Error(`${key} is in gameweek ${number}'s figures, not on its roster and in none of its series.`);
  const name = key === coachKey(team) ? await pickName(ctx, names, { id: team, teamId: team, role: "coach" }) : await playerName(ctx, key.slice(playerKey("").length));
  return { name, team };
}
