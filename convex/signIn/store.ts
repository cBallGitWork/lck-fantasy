// Sign-up stored (spec/09, Signing up): Save team turns a guest's squad into a manager, an entry and its
// picks, at that moment's prices, and enters it into Overall, its country's and its team's leagues
// (spec/08). Each saves for the signed-in account, read from the sign-in and never from an argument (SQ-809).
import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { cleanName } from "../../shared/names";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import type { TestManagerStyle } from "../admin/testManagers";
import { refuse } from "../refusal";
import { gameweeksOf, openGameweek } from "../gameweeks/gameweek";
import { isRaiseDue } from "../gameweeks/raisedStage";
import { withSettings } from "../world/gameweekSettings";
import { findSeason, requireSeason, requireSeasonById, seasonArgs } from "../world/season";
import { marketAt } from "../world/markets";
import { joinAutoLeagues } from "../leagues/store";
import { teamCodesOf } from "../world/teams";
import { buyPricesAt, squadCost, type Prices } from "../squads/budget";
import { allPicks, offRoster, pickKey, squadArg, type Roster, type Squad, type SquadSettings } from "../squads/squad";
import { transferWeek, writeWeek } from "../squads/storedWeek";
import { transfersOpen } from "../squads/transfers";
import { weekBudget, weekRules } from "../squads/weekRules";
import { admit, isInviteOnly, type InviteRefusal } from "./invites";
import { SHUT_RULE, whyShut } from "./shut";
import { firstCaptain, signUpProblems, type SignUpProblem } from "./signUp";
import { countWrite } from "./writeLimits";

/** Why a Save was refused, for the sheet to say: nobody signed in, a sign-up rule, every stored deadline
 *  gone with the season over or with weeks still to add (`whyShut`), an account that already has a team this season, a closed test it has no invite to, or, on
 *  the short sheet, an account that has never signed up. */
export type SaveRefusal =
  | { rule: "signedOut" }
  | { rule: "signUp"; problems: SignUpProblem[] }
  | { rule: "seasonOver" }
  /** Every stored deadline has passed, but a split or a stage's weeks are still to add (#1333). */
  | { rule: "weeksToCome" }
  | { rule: "hasTeam" }
  | { rule: "noManager" }
  /** The gameweek joined opens a later split, whose transfers are shut until `opensAt` (spec/03, Between the splits). */
  | { rule: "transfersLocked"; opensAt: number }
  | InviteRefusal;

const refuseSave = refuse<SaveRefusal>;

/** What either sheet's Save team sends: the season, the squad and the team's two answers; who is
 *  saving comes from the sign-in. `invite` is the code in a personal invite's link, while the season
 *  runs as a closed test. */
const teamArgs = { ...seasonArgs, squad: squadArg, teamName: v.string(), favouriteTeam: v.string(), invite: v.optional(v.string()) };

/** Save team: the guest's squad, bought at this moment's prices, becomes the account's entry for the
 *  season. It starts on 0 points and scores from its first deadline still to come (spec/09, Joining
 *  late); its Captain is the highest-priced starter. Refused, with every reason, when it can't.
 *  Public, as the front door calls it; who saves is the sign-in's. */
export const saveNewTeam = mutation({
  args: {
    ...teamArgs,
    country: v.string(),
    /** The version of the Terms and Privacy the box was ticked against. */
    agreedVersion: v.string(),
  },
  handler: async (ctx, args) => {
    const account = await requireLiveAccount(ctx);
    const manager = await managerOf(ctx, account);
    const { season, open, at } = await openSeason(ctx, account, manager, args);
    return storeNewTeam(ctx, season, open, at, manager, { ...args, account, favouriteTeam: args.favouriteTeam as Id<"teams"> });
  },
});

/** The short sheet's Save team (spec/16, One account, two regions): a manager starting a second
 *  region gives only a team name and a favourite team. Sign-in, country and the 16-or-over tick are
 *  the account's, so the manager is left as it is; the new entry joins this region's Overall, the
 *  account's country's league and its favourite team's. Refused as Save team is, and with
 *  `noManager` for an account that has never signed up. Public, as the front door calls it. */
export const saveSecondTeam = mutation({
  args: teamArgs,
  handler: async (ctx, args) => {
    const account = await requireLiveAccount(ctx);
    const manager = await managerOf(ctx, account);
    if (manager === null) throw refuseSave({ rule: "noManager" });
    const { season, open } = await openSeason(ctx, account, manager, args);
    const team = { ...args, favouriteTeam: args.favouriteTeam as Id<"teams">, country: manager.country };
    refuseProblems(season, open, team);
    return storeEntry(ctx, season, open, manager._id, team);
  },
});

/** The season a Save joins, what it buys at and when: refused when the account already has a team
 *  in it, a closed test turns it away, every stored deadline has passed, the next split's transfers aren't open, or the account's new-team limit is
 *  reached (#617). */
async function openSeason(ctx: MutationCtx, account: string, manager: Doc<"managers"> | null, args: { competition: string; year: number; invite?: string }) {
  const at = await now(ctx);
  const { season, competition } = await requireSeason(ctx, args.competition, args.year);
  await countWrite(ctx, account, "newTeams", season.settings.writeLimits, at);
  if ((await entryIn(ctx, manager, season._id)) !== null) throw refuseSave({ rule: "hasTeam" });
  if (isInviteOnly(season)) {
    const turnedAway = await admit(ctx, account, args.invite, at);
    if (turnedAway !== null) throw refuseSave(turnedAway);
  }
  const open = await signUpMarket(ctx, args.competition, season, at);
  if (open === null) throw refuseSave({ rule: SHUT_RULE[whyShut(competition, season, await gameweeksOf(ctx, season._id))] });
  if (open.opensAt !== null) throw refuseSave({ rule: "transfersLocked", opensAt: open.opensAt });
  return { season, open, at };
}

/** What a sign-up at `at` buys at: its first scoring gameweek, that gameweek's squad rules (its stage's
 *  team cap, spec/10), prices and roster, and the teams a favourite team is one of, each code by its
 *  row: its own competition's, so an LCK team never backs an LEC one. Null when every deadline has passed. */
export interface SignUpMarket {
  gameweek: Doc<"gameweeks">;
  squadSettings: SquadSettings;
  /** What the first squad may cost: the season's budget plus the stage's raise; null with no budget. */
  budget: number | null;
  prices: Prices;
  roster: Roster;
  teamCodes: Map<Id<"teams">, string>;
  /** When picking opens while the gameweek opens a later split whose transfers are still shut (spec/03, Between the
   *  splits); null once they are open, and in the season's first split or mid-split, the hour after a deadline included. */
  opensAt: number | null;
}

export async function signUpMarket(ctx: QueryCtx, competition: string, season: Doc<"seasons">, at: number): Promise<SignUpMarket | null> {
  // A new entry scores from the first gameweek whose deadline is still to come when it joins, starting on
  // 0 points (spec/09, Joining late).
  const gameweeks = await gameweeksOf(ctx, season._id);
  const open = openGameweek(gameweeks, at);
  if (open === undefined) return null;
  const gameweek = await withSettings(ctx, season, open);
  const { prices, roster } = await marketAt(ctx, season._id, gameweek.number);
  const { competition: row } = await requireSeasonById(ctx, season._id, "signUpMarket");
  const window = transferWeek(gameweeks, gameweek, null, row.timeZone);
  const opensAt = window.opensSplit && !transfersOpen(window, at) ? window.opensAt : null;
  return { gameweek, squadSettings: weekRules(gameweek).squad, budget: weekBudget(gameweek), prices, roster, teamCodes: await teamCodesOf(ctx, competition), opensAt };
}

/** A sign-up's answers: the squad, the three questions and the Terms' version. A test manager also
 *  has a made-up name and his style (convex/admin/testManagerStore.ts). */
interface NewTeam {
  account: string;
  squad: Squad;
  teamName: string;
  favouriteTeam: Id<"teams">;
  country: string;
  agreedVersion: string;
  name?: string;
  testStyle?: TestManagerStyle;
}

/** Save team's store, for an account with no team in `season` yet and its manager, null for none:
 *  checked by the sign-up rules, then the manager, the entry, its picks and its three leagues. */
export async function storeNewTeam(ctx: MutationCtx, season: Doc<"seasons">, market: SignUpMarket, at: number, existing: Doc<"managers"> | null, team: NewTeam) {
  refuseProblems(season, market, team);

  // One manager per person (docs/data-model.md): an account back for a later season keeps its
  // manager, with this sign-up's answers. The country is set once for every region (spec/16), so a
  // second region's sign-up keeps the first's.
  const keepsCountry = existing !== null && (await playsIn(ctx, existing, season.year));
  const answers = {
    country: keepsCountry ? existing.country : team.country.trim(),
    agreed: { at, version: team.agreedVersion },
    ...(team.name === undefined ? {} : { name: team.name }),
    ...(team.testStyle === undefined ? {} : { testStyle: team.testStyle }),
  };
  if (existing !== null) await ctx.db.patch(existing._id, answers);
  const manager = existing?._id ?? (await ctx.db.insert("managers", { account: team.account, ...answers }));
  return storeEntry(ctx, season, market, manager, team);
}

/** A team's answers, the country being the account's. */
type TeamAnswers = Pick<NewTeam, "squad" | "teamName" | "favouriteTeam" | "country">;

/** Throws every sign-up rule the team breaks in `season`, at the market's prices; nothing when it breaks none. */
function refuseProblems({ settings }: Doc<"seasons">, { squadSettings, budget, prices, roster, teamCodes }: SignUpMarket, team: TeamAnswers) {
  // A pick's team and role are his roster's, checked before any rule counts them (spec/01). One off
  // the price list altogether is the rules' to refuse, as unpriced.
  const listed = allPicks(team.squad).filter((pick) => roster.has(pickKey(pick)));
  const forged = offRoster(listed, roster).map((pick) => ({ rule: "offRoster" as const, pickId: pick.id }));
  if (forged.length > 0) throw refuseSave({ rule: "signUp", problems: forged });
  const fields = { teamName: team.teamName, favouriteTeamId: team.favouriteTeam, country: team.country };
  const problems = signUpProblems(team.squad, prices, fields, {
    squad: squadSettings,
    budget,
    teamNameMaxLength: settings.teamNameMaxLength,
    teamIds: [...teamCodes.keys()],
  });
  if (problems.length > 0) throw refuseSave({ rule: "signUp", problems });
}

/** The manager's entry for `season`, already checked: the entry, its bank against the season's budget
 *  (below zero by any of a knockout stage's raise spent, as on Transfers, spec/10), its picks at the market's prices,
 *  its first Captain and its three leagues. */
async function storeEntry(ctx: MutationCtx, season: Doc<"seasons">, { gameweek, prices }: SignUpMarket, manager: Id<"managers">, team: TeamAnswers) {
  const { settings } = season;
  const firstGameweek = gameweek.number;
  const entry = await ctx.db.insert("entries", {
    manager,
    season: season._id,
    teamName: cleanName(team.teamName),
    favouriteTeam: team.favouriteTeam,
    firstGameweek,
    bank: settings.budget === null ? null : settings.budget - squadCost(team.squad, prices),
  });
  const captain = firstCaptain(team.squad, prices);
  await writeWeek(ctx, entry, firstGameweek, { squad: team.squad, armband: { captain }, buyPrices: buyPricesAt(team.squad, prices) });
  await joinAutoLeagues(ctx, entry);
  return { entry, firstGameweek, captain };
}

/** On log-in: whether the signed-in account already has a team this season. If it has, that team wins
 *  and the guest's squad is dropped with no question (spec/09, Signing in again). Public, as the front door reads it. */
export const hasTeam = query({
  args: seasonArgs,
  handler: async (ctx, args) => {
    const account = await requireSignedIn(ctx);
    // Every page asks, so with no season stored, as after the sim's Wipe, nobody has a team and /admin still opens.
    const found = await findSeason(ctx, args.competition, args.year);
    if (found === null) {
      console.warn(`No ${args.competition} ${args.year} season is stored, so nobody has a team in it.`);
      return false;
    }
    return (await entryOf(ctx, account, found.season._id)) !== null;
  },
});

/** Whether the signed-in account has no team this season but one in another region's season of its year, so its Save team
 *  opens the short sheet (spec/16, One account, two regions). Public, as the front door reads it. */
export const playsAnotherRegion = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<boolean> => {
    const manager = await managerOf(ctx, await requireSignedIn(ctx));
    const found = await findSeason(ctx, args.competition, args.year);
    if (manager === null || found === null || (await entryIn(ctx, manager, found.season._id)) !== null) return false;
    return playsIn(ctx, manager, args.year);
  },
});

/** The signed-in account's entry this season and its season; null with no team, or no season stored. */
async function myEntry(ctx: QueryCtx, { competition, year }: { competition: string; year: number }): Promise<{ entry: Doc<"entries">; season: Doc<"seasons"> } | null> {
  const account = await requireSignedIn(ctx);
  const found = await findSeason(ctx, competition, year);
  const entry = found && (await entryOf(ctx, account, found.season._id));
  return entry && { entry, season: found.season };
}

/** The signed-in account's team this season, for every page: its name, for the top bar, its entry, whose page My profile
 *  opens, and whether the manager is still to be told of a stage's raised limits (`isRaiseDue`), known from the same rows;
 *  null with no team, or no season stored. */
export const myTeam = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<{ entry: Id<"entries">; teamName: string; raiseDue: boolean } | null> => {
    const mine = await myEntry(ctx, args);
    return mine && { entry: mine.entry._id, teamName: mine.entry.teamName, raiseDue: isRaiseDue(mine.season, mine.entry) };
  },
});

/** The team's name alone, for a page opened before `myTeam` was there: without it, every page of an open tab fails until a reload. */
export const myTeamName = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<string | null> => (await myEntry(ctx, args))?.entry.teamName ?? null,
});

/** The zone the signed-in manager picked in Settings, which every page shows times in (spec/12, Settings); null
 *  where they kept the browser's, or have never signed up. */
export const myTimeZone = query({
  args: {},
  handler: async (ctx): Promise<string | null> => (await managerOf(ctx, await requireSignedIn(ctx)))?.timeZone ?? null,
});

/** The signed-in account (spec/09-onboarding.md:23), read from the sign-in and never from an argument;
 *  null when nobody is signed in. It is Convex Auth's user id (convex/auth.ts). */
export const signedInAccount = (ctx: QueryCtx): Promise<string | null> => getAuthUserId(ctx);

/** The signed-in account; refused as `signedOut` when nobody is signed in. Every page's calls share it. */
export async function requireSignedIn(ctx: QueryCtx): Promise<string> {
  const account = await signedInAccount(ctx);
  if (account === null) throw refuseSave({ rule: "signedOut" });
  return account;
}

/** The signed-in account, null when nobody is signed in and when its user is gone: after Delete account, a token
 *  handed out before it still lasts out its hour (convex/auth.ts), on another device too (#1269). An account that
 *  isn't a user's id, as tests' made-up ones are, is taken as it is. */
export async function liveAccount(ctx: QueryCtx): Promise<string | null> {
  const account = await signedInAccount(ctx);
  const user = account === null ? null : ctx.db.normalizeId("users", account);
  return user !== null && (await ctx.db.get(user)) === null ? null : account;
}

/** The live account for Save team, so a deleted account's open device can't store a team nobody can log in to;
 *  refused as `signedOut` without one. The reads every page runs keep `requireSignedIn`: a deleted account has no
 *  manager, so they answer no team, never throw, before its sign-out lands. */
async function requireLiveAccount(ctx: QueryCtx): Promise<string> {
  const account = await liveAccount(ctx);
  if (account === null) throw refuseSave({ rule: "signedOut" });
  return account;
}

/** The account's manager, if it has signed up before. */
export const managerOf = (ctx: QueryCtx, account: string) =>
  ctx.db.query("managers").withIndex("by_account", (q) => q.eq("account", account)).unique();

/** The manager's entry for a season, if there is a manager and they have one. */
export async function entryIn(ctx: QueryCtx, manager: Doc<"managers"> | null, season: Id<"seasons">) {
  if (manager === null) return null;
  return ctx.db.query("entries").withIndex("by_manager", (q) => q.eq("manager", manager._id).eq("season", season)).unique();
}

/** Whether the manager already has a team in any region's season of `year`. */
async function playsIn(ctx: QueryCtx, manager: Doc<"managers">, year: number): Promise<boolean> {
  const entries = await ctx.db.query("entries").withIndex("by_manager", (q) => q.eq("manager", manager._id)).collect();
  const seasons = await Promise.all(entries.map((entry) => ctx.db.get(entry.season)));
  return seasons.some((season) => season?.year === year);
}

/** The account's entry for a season, if it has one. */
export const entryOf = async (ctx: QueryCtx, account: string, season: Id<"seasons">) => entryIn(ctx, await managerOf(ctx, account), season);
