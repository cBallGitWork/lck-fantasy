// Sign-up stored (spec/09, Signing up): Save team turns a guest's squad into a manager, an entry and its
// picks, at that moment's prices, and enters it into Overall, its country's and its team's leagues
// (spec/08). Each saves for the signed-in account, read from the sign-in and never from an argument (SQ-809).
import { v } from "convex/values";
import { sum } from "../../shared/sum";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, internalQuery, type MutationCtx, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import type { TestManagerStyle } from "../admin/testManagers";
import { refuse } from "../refusal";
import { marketAt, requireSeason } from "../world/season";
import { joinAutoLeagues } from "../leagues/store";
import { literals } from "../helpers";
import { teamCodesOf } from "../world/teams";
import { requirePrice, type Prices } from "../squads/budget";
import { allPicks, offRoster, pickKey, PLAYER_ROLES, STARTER_SLOTS, type Roster, type Squad } from "../squads/squad";
import { writeWeek } from "../squads/storedWeek";
import { admit, type InviteRefusal } from "./invites";
import { firstCaptain, firstScoringGameweek, signUpProblems, type SignUpProblem } from "./signUp";

/** A squad's pick and the squad as a call sends them (convex/squads/squad.ts's Pick and Squad), and
 *  the season it is for. */
export const pick = v.object({ id: v.string(), teamId: v.string(), role: literals([...PLAYER_ROLES, "coach"]) });
export const squad = v.object({ starters: v.array(v.object({ slot: literals(STARTER_SLOTS), pick })), bench: v.array(pick) });
export const season = { competition: v.string(), year: v.number() };

/** Why a Save was refused, for the sheet to say: nobody signed in, a sign-up rule, every deadline
 *  gone, an account that already has a team this season, a closed test it has no invite to, or, on
 *  the short sheet, an account that has never signed up. */
export type SaveRefusal =
  | { rule: "signedOut" }
  | { rule: "signUp"; problems: SignUpProblem[] }
  | { rule: "seasonOver" }
  | { rule: "hasTeam" }
  | { rule: "noManager" }
  | InviteRefusal;

const refuseSave = refuse<SaveRefusal>;

/** What either sheet's Save team sends: the season, the squad and the team's two answers; who is
 *  saving comes from the sign-in. `invite` is the code in a personal invite's link, while the season
 *  runs as a closed test. */
const teamArgs = { ...season, squad, teamName: v.string(), favouriteTeam: v.string(), invite: v.optional(v.string()) };

/** Save team: the guest's squad, bought at this moment's prices, becomes the account's entry for the
 *  season. It starts on 0 points and scores from its first deadline still to come (spec/09, Joining
 *  late); its Captain is the highest-priced starter. Refused, with every reason, when it can't. */
export const saveNewTeam = internalMutation({
  args: {
    ...teamArgs,
    country: v.string(),
    /** The version of the Terms and Privacy the box was ticked against. */
    agreedVersion: v.string(),
  },
  handler: async (ctx, args) => {
    const account = await requireSignedIn(ctx);
    const { season, open, at } = await openSeason(ctx, account, args);
    return storeNewTeam(ctx, season, open, at, { ...args, account, favouriteTeam: args.favouriteTeam as Id<"teams"> });
  },
});

/** The short sheet's Save team (spec/16, One account, two regions): a manager starting a second
 *  region gives only a team name and a favourite team. Sign-in, country and the 16-or-over tick are
 *  the account's, so the manager is left as it is; the new entry joins this region's Overall, the
 *  account's country's league and its favourite team's. Refused as Save team is, and with
 *  `noManager` for an account that has never signed up. */
export const saveSecondTeam = internalMutation({
  args: teamArgs,
  handler: async (ctx, args) => {
    const account = await requireSignedIn(ctx);
    const manager = await managerOf(ctx, account);
    if (manager === null) throw refuseSave({ rule: "noManager" });
    const { season, open } = await openSeason(ctx, account, args);
    const team = { ...args, favouriteTeam: args.favouriteTeam as Id<"teams">, country: manager.country };
    refuseProblems(season, open, team);
    return storeEntry(ctx, season, open, manager._id, team);
  },
});

/** The season a Save joins, what it buys at and when: refused when the account already has a team
 *  in it, a closed test turns it away, or every deadline has passed. */
async function openSeason(ctx: MutationCtx, account: string, args: { competition: string; year: number; invite?: string }) {
  const at = await now(ctx);
  const { season } = await requireSeason(ctx, args.competition, args.year);
  if ((await entryOf(ctx, account, season._id)) !== null) throw refuseSave({ rule: "hasTeam" });
  if (season.settings.signUpOpen === false) {
    const turnedAway = await admit(ctx, account, args.invite, at);
    if (turnedAway !== null) throw refuseSave(turnedAway);
  }
  const open = await signUpMarket(ctx, args.competition, season._id, at);
  if (open === null) throw refuseSave({ rule: "seasonOver" });
  return { season, open, at };
}

/** What a sign-up at `at` buys at: its first scoring gameweek, that gameweek's prices and roster, and
 *  the teams a favourite team is one of: its own competition's, so an LCK team never backs an LEC one.
 *  Null when every deadline has passed. */
export interface SignUpMarket {
  firstGameweek: number;
  prices: Prices;
  roster: Roster;
  teamIds: string[];
}

export async function signUpMarket(ctx: QueryCtx, competition: string, season: Id<"seasons">, at: number): Promise<SignUpMarket | null> {
  const gameweeks = await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).collect();
  const firstGameweek = firstScoringGameweek(at, gameweeks);
  if (firstGameweek === null) return null;
  const { prices, roster } = await marketAt(ctx, season, firstGameweek);
  const teamIds = [...(await teamCodesOf(ctx, competition)).keys()] as string[];
  return { firstGameweek, prices, roster, teamIds };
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

/** Save team's store, for an account with no team in `season` yet: checked by the sign-up rules,
 *  then the manager, the entry, its picks and its three leagues. */
export async function storeNewTeam(ctx: MutationCtx, season: Doc<"seasons">, market: SignUpMarket, at: number, team: NewTeam) {
  refuseProblems(season, market, team);

  // One manager per person (docs/data-model.md): an account back for a later season keeps its
  // manager, with this sign-up's answers.
  const answers = {
    country: team.country.trim(),
    agreed: { at, version: team.agreedVersion },
    ...(team.name === undefined ? {} : { name: team.name }),
    ...(team.testStyle === undefined ? {} : { testStyle: team.testStyle }),
  };
  const existing = await managerOf(ctx, team.account);
  if (existing !== null) await ctx.db.patch(existing._id, answers);
  const manager = existing?._id ?? (await ctx.db.insert("managers", { account: team.account, ...answers }));
  return storeEntry(ctx, season, market, manager, team);
}

/** A team's answers, the country being the account's. */
type TeamAnswers = Pick<NewTeam, "squad" | "teamName" | "favouriteTeam" | "country">;

/** Throws every sign-up rule the team breaks in `season`, at the market's prices; nothing when it breaks none. */
function refuseProblems({ settings }: Doc<"seasons">, { prices, roster, teamIds }: SignUpMarket, team: TeamAnswers) {
  // A pick's team and role are his roster's, checked before any rule counts them (spec/01). One off
  // the price list altogether is the rules' to refuse, as unpriced.
  const listed = allPicks(team.squad).filter((pick) => roster.has(pickKey(pick)));
  const forged = offRoster(listed, roster).map((pick) => ({ rule: "offRoster" as const, pickId: pick.id }));
  if (forged.length > 0) throw refuseSave({ rule: "signUp", problems: forged });
  const fields = { teamName: team.teamName, favouriteTeamId: team.favouriteTeam, country: team.country };
  const problems = signUpProblems(team.squad, prices, fields, {
    squad: settings.squad,
    budget: settings.budget,
    teamNameMaxLength: settings.teamNameMaxLength,
    teamIds,
  });
  if (problems.length > 0) throw refuseSave({ rule: "signUp", problems });
}

/** The manager's entry for `season`, already checked: the entry, its picks at the market's prices,
 *  its first Captain and its three leagues. */
async function storeEntry(ctx: MutationCtx, season: Doc<"seasons">, { firstGameweek, prices }: SignUpMarket, manager: Id<"managers">, team: TeamAnswers) {
  const { settings } = season;
  const cost = sum(allPicks(team.squad).map((p) => requirePrice(p, prices)));
  const entry = await ctx.db.insert("entries", {
    manager,
    season: season._id,
    teamName: team.teamName.trim().normalize("NFC"),
    favouriteTeam: team.favouriteTeam,
    firstGameweek,
    bank: settings.budget === null ? null : settings.budget - cost,
  });
  const captain = firstCaptain(team.squad, prices);
  const buyPrices = new Map(allPicks(team.squad).map((pick) => [pickKey(pick), requirePrice(pick, prices)]));
  await writeWeek(ctx, entry, firstGameweek, { squad: team.squad, armband: { captain }, buyPrices });
  await joinAutoLeagues(ctx, entry);
  return { entry, firstGameweek, captain };
}

/** On log-in: whether the signed-in account already has a team this season. If it has, that team wins
 *  and the guest's squad is dropped with no question (spec/09, Signing in again). */
export const hasTeam = internalQuery({
  args: season,
  handler: async (ctx, args) => {
    const account = await requireSignedIn(ctx);
    const { season } = await requireSeason(ctx, args.competition, args.year);
    return (await entryOf(ctx, account, season._id)) !== null;
  },
});

/** The signed-in account (spec/09-onboarding.md:23), read from the sign-in and never from an argument;
 *  null when nobody is signed in. It is the subject's part before "|", the user id as Convex Auth's
 *  `getAuthUserId` reads it, so wiring Convex Auth (#42) keeps it. */
export async function signedInAccount(ctx: QueryCtx): Promise<string | null> {
  const identity = await ctx.auth.getUserIdentity();
  return identity === null ? null : identity.subject.split("|")[0]!;
}

/** The signed-in account; refused as `signedOut` when nobody is signed in. */
async function requireSignedIn(ctx: QueryCtx): Promise<string> {
  const account = await signedInAccount(ctx);
  if (account === null) throw refuseSave({ rule: "signedOut" });
  return account;
}

/** The account's manager, if it has signed up before. */
const managerOf = (ctx: QueryCtx, account: string) =>
  ctx.db.query("managers").withIndex("by_account", (q) => q.eq("account", account)).unique();

/** The account's entry for a season, if it has one. */
export async function entryOf(ctx: QueryCtx, account: string, season: Id<"seasons">) {
  const manager = await managerOf(ctx, account);
  if (manager === null) return null;
  return ctx.db.query("entries").withIndex("by_manager", (q) => q.eq("manager", manager._id).eq("season", season)).unique();
}
