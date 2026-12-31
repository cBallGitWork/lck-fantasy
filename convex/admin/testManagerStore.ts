// Test managers signed up (spec/10, The road to launch, steps 1 and 2; spec/15, Test managers): each
// joins the competitions his run gives him through Save team's own store, so the sign-up rules check
// his squad and he enters Overall, his country's and his team's leagues as a manager does. His first
// squad is his style's, or, for a twin, his source's (testManagerLeagues.ts). Run again, a test manager who
// already has a team in a season is left as he is. Once the last is in, their private leagues are made.
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, type QueryCtx } from "../_generated/server";
import { seeded } from "../../shared/seeded";
import { entryIn, entryOf, managerOf, signUpMarket, storeNewTeam, type SignUpMarket } from "../signIn/store";
import { pickKey } from "../squads/squad";
import { storedWeek } from "../squads/storedWeek";
import { gameweeksOf } from "../gameweeks/gameweek";
import { requireSeason } from "../world/season";
import { markPlaying, now } from "./clock";
import { testManagerLeagues, twinSources, type TestManagerLeague, type TestManagerLeagueSettings } from "./testManagerLeagues";
import {
  competitionsOf,
  rollFavouriteTeam,
  rollTestManager,
  styleOf,
  testManagerAccount,
  testManagerCount,
  type TestManagerGroup,
  type TestManagerRegion,
} from "./testManagerRoll";
import { testManagerFirstSquad, type FirstSquadWeek, type TestManagerHabits } from "./testManagers";
import testManagerData from "../../data/testManagers.json";
import { teamRowsOf } from "../world/teams";

const DATA = testManagerData as typeof testManagerData & {
  habits: TestManagerHabits;
  leagues: TestManagerLeagueSettings;
  plans: Record<string, TestManagerGroup[]>;
  regions: Record<string, TestManagerRegion>;
};

/** Test managers signed up per mutation: each builds a squad and writes an entry, its picks and its leagues
 *  per region, and Convex stops a mutation whose own code runs for a second, as 25 did on staging. */
const BATCH = 10;

/** The Terms' version held for an account the server made, a test manager's or a Spark run's: nobody ticked the box. */
export const NO_TERMS = "none: never shown";

export const group = v.object({ competitions: v.array(v.string()), managers: v.number() });

/** Signs up a run's test managers from number `from`, `BATCH` at a time, each batch scheduling the
 *  next; the sim's keys wait until the last is in. The run is a plan in data/testManagers.json
 *  (`sim`, `january`), or `groups` given instead. With `only`, just that competition's half of it: the LEC
 *  opening alone, the LCK's joining on a later run (spec/10, The road to launch). With `closedTestOnly`, as a real
 *  season's load runs it, a competition whose open week's split isn't marked a closed test is left out and the
 *  answer's `note` says so: test managers never play the public game, whatever its sign-up says (spec/15, Where; #1327). */
export const addTestManagers = internalMutation({
  args: {
    year: v.number(),
    plan: v.optional(v.string()),
    groups: v.optional(v.array(group)),
    only: v.optional(v.string()),
    closedTestOnly: v.optional(v.boolean()),
    from: v.optional(v.number()),
  },
  handler: async (ctx, { year, plan, groups: given, only, closedTestOnly, from = 0 }) => {
    const groups = groupsOf(plan, given);
    const total = testManagerCount(groups);
    if (only !== undefined && !groups.some((one) => one.competitions.includes(only))) throw new Error(`None of the run's test managers play the ${only}.`);
    const at = await now(ctx);
    const seasons = new Map<string, SeasonForTestManagers>();
    const named = [...new Set(groups.flatMap((one) => one.competitions))].filter((competition) => only === undefined || competition === only);
    const publicGames: string[] = [];
    for (const competition of closedTestOnly ? named : []) {
      const season = await seasonForTestManagers(ctx, competition, year, at);
      seasons.set(competition, season);
      if (!inClosedTest(season)) publicGames.push(competition);
    }
    const note = publicGames.length > 0 ? `no test managers in the ${publicGames.join(" or ")}: the week open now isn't in a closed test` : undefined;
    const played = named.filter((competition) => !publicGames.includes(competition));
    if (played.length === 0) return { added: 0, upTo: 0, of: 0, note };
    const plays = (competition: string) => played.includes(competition);
    const to = Math.min(from + BATCH, total);
    const twins = new Map(played.map((competition) => [competition, twinSources(testManagerLeaguesOf(groups, competition))]));
    let added = 0;
    for (let n = from; n < to; n++) {
      const random = seeded(n + 1);
      const competitions = competitionsOf(n, groups);
      const roll = rollTestManager(n, regionOf(competitions[0]!), random);
      for (const competition of competitions.filter(plays)) {
        const season = seasons.get(competition) ?? (await seasonForTestManagers(ctx, competition, year, at));
        seasons.set(competition, season);
        const { favouriteTeams, otherTeams } = regionOf(competition);
        const favourite = rollFavouriteTeam(season.teamCodes, favouriteTeams, otherTeams, random);
        const squad = testManagerFirstSquad({ style: roll.style, teamId: favourite }, season.week, DATA.habits, random);
        const manager = await managerOf(ctx, roll.account);
        if ((await entryIn(ctx, manager, season.season._id)) !== null) continue;
        const source = twins.get(competition)!.get(n);
        const team = source === undefined ? { squad, favouriteTeam: season.teamRow(favourite) } : await twinTeam(ctx, source, season);
        await storeNewTeam(ctx, season.season, season.market, at, manager, {
          account: roll.account,
          ...team,
          teamName: roll.teamName,
          country: roll.country,
          agreedVersion: NO_TERMS,
          name: roll.name,
          testStyle: roll.style,
        });
        added++;
      }
    }
    // The sim's keys wait for the leagues too, made once the last test manager is in.
    await markPlaying(ctx, true);
    if (to < total) await ctx.scheduler.runAfter(0, internal.admin.testManagerStore.addTestManagers, { year, plan, groups: given, only, closedTestOnly, from: to });
    else await ctx.scheduler.runAfter(0, internal.admin.testManagerLeagueStore.makeTestManagerLeagues, { year, plan, groups: given, competitions: played });
    const signedUp = (count: number) => Array.from({ length: count }, (_, n) => n).filter((n) => competitionsOf(n, groups).some(plays)).length;
    return { added, upTo: signedUp(to), of: signedUp(total), note };
  },
});

/** Whether the week a season's test managers would sign up for is in a split marked a closed test. */
const inClosedTest = ({ season, market }: SeasonForTestManagers): boolean =>
  season.splits.some((split) => split.number === market.gameweek.split && split.closedTest === true);

/** How many test managers the sim's plan signs up. */
export const simManagers = (): number => testManagerCount(planOf("sim"));

/** Whether a season's test managers have begun to sign up: its first has a team. */
export async function testManagersIn(ctx: QueryCtx, season: Id<"seasons">): Promise<boolean> {
  return (await entryOf(ctx, testManagerAccount(0), season)) !== null;
}

function planOf(plan: string | undefined): TestManagerGroup[] {
  const groups = plan === undefined ? undefined : DATA.plans[plan];
  if (groups === undefined) throw new Error(`Name a plan in data/testManagers.json (${Object.keys(DATA.plans).join(", ")}) or give groups.`);
  return groups;
}

/** A run's groups: `groups` given, else its plan's. */
export const groupsOf = (plan: string | undefined, groups: TestManagerGroup[] | undefined) => groups ?? planOf(plan);

/** The private leagues a run's test managers make in `competition`, from data/testManagers.json: a
 *  twin pair is two of one style. */
export function testManagerLeaguesOf(groups: readonly TestManagerGroup[], competition: string): TestManagerLeague[] {
  const numbers = Array.from({ length: testManagerCount(groups) }, (_, n) => n).filter((n) => competitionsOf(n, groups).includes(competition));
  return testManagerLeagues(numbers, DATA.leagues, (a, b) => styleOf(a) === styleOf(b));
}

/** A twin's team: his source's first squad and favourite team, his source signed up before him. */
async function twinTeam(ctx: QueryCtx, source: number, { season, gameweeks }: SeasonForTestManagers) {
  const entry = await entryOf(ctx, testManagerAccount(source), season._id);
  const week = entry && (await storedWeek(ctx, entry._id, gameweeks, entry.firstGameweek));
  if (!week) throw new Error(`Test manager ${source} has no team for his twin to copy.`);
  return { squad: week.squad, favouriteTeam: entry!.favouriteTeam };
}

/** A competition's fans, from data/testManagers.json. */
function regionOf(competition: string): TestManagerRegion {
  const region = DATA.regions[competition];
  if (region === undefined) throw new Error(`data/testManagers.json has no ${competition} fans (${Object.keys(DATA.regions).join(", ")}).`);
  return region;
}

/** What a season's test managers sign up into: the season, what it sells now, its picks and teams. */
interface SeasonForTestManagers {
  season: Doc<"seasons">;
  market: SignUpMarket;
  week: FirstSquadWeek;
  gameweeks: Doc<"gameweeks">[];
  teamCodes: string[];
  teamRow: (code: string) => Id<"teams">;
}

async function seasonForTestManagers(ctx: QueryCtx, competition: string, year: number, at: number): Promise<SeasonForTestManagers> {
  const { season } = await requireSeason(ctx, competition, year);
  const market = await signUpMarket(ctx, competition, season, at);
  if (market === null) throw new Error(`Every ${competition} ${year} deadline has passed: test managers can't sign up.`);
  // Each pick on his team and in his role at the first gameweek, as the sign-up rules check him: a
  // later price row may list him on another team (the 2026 sim's Aiming, #401).
  const pool = [...market.roster.values()].filter((pick) => market.prices.has(pickKey(pick)));
  const teamCodes = [...new Set(pool.map((pick) => pick.teamId))];
  const teamRows = await teamRowsOf(ctx, competition, teamCodes);
  const { settings } = season;
  return {
    season,
    market,
    // No form before he has seen a game: his style picks among the season's prices.
    week: { squadSettings: market.squadSettings, budget: market.budget, autoFillGap: settings.autoFillGap, pool, prices: market.prices, form: new Map() },
    gameweeks: await gameweeksOf(ctx, season._id),
    teamCodes,
    teamRow: (code) => teamRows.get(code)!,
  };
}
