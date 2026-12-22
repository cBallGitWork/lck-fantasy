// A Spark run's throwaway accounts (Forge's bug hunt): scripts/cortana.mjs makes them at a run's start,
// calls the public functions as each one, and clears them at its end. Each is a real manager with a team
// in the region's season, signed up by Save team's own store. An account's email carries the run's id, so
// a run's people are found again by email alone. Nothing here runs unless the deployment is marked as the
// hunting one, so staging and the real site, which never are, can't make or clear an account this way.
import { v } from "convex/values";
import lckTeams from "../../data/lck/teams.json";
import { REGION_SEASON } from "../../shared/region";
import { seeded } from "../../shared/seeded";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { deleteLeague } from "../leagues/store";
import { autoFill, randomChooser } from "../signIn/autoFill";
import { signUpMarket, storeNewTeam } from "../signIn/store";
import { findSeason, LCK_2027, requireSeason, storeSeason } from "../world/season";
import { now } from "./clock";
import { NO_TERMS } from "./testManagerStore";

/** The deployment setting that marks a Convex deployment as Spark's to hunt on: `true` there, unset everywhere else. */
export const HUNT_SETTING = "FLOL_SPARK";
/** Cortana's own cap: at most this many accounts a run. */
export const MOST_ACCOUNTS = 7;
/** The run ids Cortana gives: `spark-`, when it started, and four random letters. */
const RUN_ID = /^spark-\d{12}-[a-z0-9]{4}$/;
/** example.com never receives mail. */
const EMAIL_DOMAIN = "spark.example.com";
/** Every account's country, which no hunt is about. */
const COUNTRY = "GB";

/** Account `index`'s letter, as Cortana names it: A, B, C… */
const letter = (index: number) => String.fromCharCode("A".charCodeAt(0) + index);
export const sparkEmail = (runId: string, index: number) => `${runId}-${letter(index).toLowerCase()}@${EMAIL_DOMAIN}`;

function checkRun(runId: string) {
  if (process.env[HUNT_SETTING] !== "true") throw new Error(`${HUNT_SETTING} isn't true here: Spark's accounts are made only on its own deployment.`);
  if (!RUN_ID.test(runId)) throw new Error(`"${runId}" isn't a Spark run id, such as spark-202612221600-ab12.`);
}

/** Makes a run's accounts, each with a team for the first gameweek still open. Its squad is Auto-fill's, the same every run. */
export const makeAccounts = internalMutation({
  args: { runId: v.string(), count: v.number() },
  handler: async (ctx, { runId, count }) => {
    checkRun(runId);
    if (!Number.isInteger(count) || count < 1 || count > MOST_ACCOUNTS) throw new Error(`A Spark run has 1 to ${MOST_ACCOUNTS} accounts.`);
    await storeWorldOnce(ctx);
    const { competition, year } = REGION_SEASON;
    const { season } = await requireSeason(ctx, competition, year);
    const at = await now(ctx);
    const market = await signUpMarket(ctx, competition, season, at);
    if (market === null) throw new Error(`Every ${competition} ${year} deadline has passed: a Spark account can't sign up.`);
    const { budget, autoFillGap } = season.settings;
    const teams = [...market.teamCodes.keys()];
    const accounts = [];
    for (let index = 0; index < count; index++) {
      const email = sparkEmail(runId, index);
      const userId = await ctx.db.insert("users", { email, emailVerificationTime: Date.now() });
      const teamName = `Spark ${runId.slice(-4)} ${letter(index)}`;
      const empty = { starters: [], bench: [] };
      const squad = autoFill(empty, [...market.roster.values()], market.prices, market.squadSettings, { budget, gap: autoFillGap }, randomChooser(seeded(index + 1)));
      const favouriteTeam = teams[index % teams.length]!;
      const { entry, firstGameweek } = await storeNewTeam(ctx, season, market, at, null, { account: userId, squad, teamName, favouriteTeam, country: COUNTRY, agreedVersion: NO_TERMS });
      accounts.push({ userId, email, entry, teamName, firstGameweek, role: `manages ${teamName}, in no private league` });
    }
    return accounts;
  },
});

/** Clears a run's accounts and everything they made, naming any left behind. Safe to run twice. */
export const clearAccounts = internalMutation({
  args: { runId: v.string() },
  handler: async (ctx, { runId }) => {
    checkRun(runId);
    const emails = Array.from({ length: MOST_ACCOUNTS }, (_, index) => sparkEmail(runId, index));
    for (const email of emails) {
      const user = await userOf(ctx, email);
      if (user !== null) await clearAccount(ctx, user);
    }
    const left: string[] = [];
    for (const email of emails) if ((await userOf(ctx, email)) !== null) left.push(`user ${email}`);
    return { left };
  },
});

const userOf = (ctx: QueryCtx, email: string) => ctx.db.query("users").withIndex("email", (q) => q.eq("email", email)).unique();

/** The region's teams and season, on a deployment that has neither: a new one hunts with no loading by hand. */
async function storeWorldOnce(ctx: MutationCtx) {
  for (const { name, oeId } of lckTeams.teams) {
    const stored = await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", oeId)).unique();
    if (stored === null) await ctx.db.insert("teams", { name, oeId });
  }
  if ((await findSeason(ctx, REGION_SEASON.competition, REGION_SEASON.year)) === null) await storeSeason(ctx, LCK_2027);
}

async function clearAccount(ctx: MutationCtx, user: Doc<"users">) {
  const account = user._id;
  const managers = await ctx.db.query("managers").withIndex("by_account", (q) => q.eq("account", account)).collect();
  for (const manager of managers) {
    const entries = await ctx.db.query("entries").withIndex("by_manager", (q) => q.eq("manager", manager._id)).collect();
    for (const { _id: entry } of entries) await clearEntry(ctx, entry);
    await ctx.db.delete(manager._id);
  }
  const writes = await ctx.db.query("accountWrites").withIndex("by_account", (q) => q.eq("account", account)).collect();
  const codes = await ctx.db.query("wrongCodes").withIndex("by_account", (q) => q.eq("account", account)).collect();
  for (const row of [...writes, ...codes]) await ctx.db.delete(row._id);
  await ctx.db.delete(account);
}

async function clearEntry(ctx: MutationCtx, entry: Id<"entries">) {
  const memberships = await ctx.db.query("leagueEntries").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  for (const membership of memberships) {
    const league = await ctx.db.get(membership.league);
    // A private league goes with its maker, who can never leave it, and takes this membership with it.
    if (league?.kind === "private" && league.maker === entry) await deleteLeague(ctx, league._id);
    else await ctx.db.delete(membership._id);
  }
  const picks = await ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  const transfers = await ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  const plays = await ctx.db.query("buffPlays").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  const weeks = await ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  for (const row of [...picks, ...transfers, ...plays, ...weeks]) await ctx.db.delete(row._id);
  await ctx.db.delete(entry);
}
