import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { REGION_SEASON } from "../../shared/region";
import { api, internal } from "../_generated/api";
import schema from "../schema";
import { modules, signedInAs } from "../test.setup";
import { HUNT_SETTING, MOST_ACCOUNTS, sparkEmail } from "./spark";

const RUN = "spark-202612221600-ab12";
const OTHER_RUN = "spark-202612221700-cd34";
/** Every table an account or its league can leave a row in. */
const OWN_TABLES = ["users", "managers", "entries", "picks", "transfers", "buffPlays", "entryGameweeks", "leagueEntries", "leagueRemovals", "accountWrites", "wrongCodes"] as const;

let t: ReturnType<typeof convexTest>;
beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-22T12:00:00Z"), toFake: ["Date"] });
  vi.stubEnv(HUNT_SETTING, "true");
  t = convexTest(schema, modules);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const make = (count = 2, runId = RUN) => t.mutation(internal.admin.spark.makeAccounts, { runId, count });
const clear = (runId = RUN) => t.mutation(internal.admin.spark.clearAccounts, { runId });
const rowsLeft = () =>
  t.run(async (ctx) => Object.fromEntries(await Promise.all(OWN_TABLES.map(async (table) => [table, (await ctx.db.query(table).collect()).length] as const))));
const privateLeagues = () => t.run(async (ctx) => (await ctx.db.query("leagues").collect()).filter((league) => league.kind === "private"));

test("a deployment not marked as Spark's makes and clears nothing", async () => {
  vi.stubEnv(HUNT_SETTING, "");
  await expect(make()).rejects.toThrow(`${HUNT_SETTING} isn't true here`);
  await expect(clear()).rejects.toThrow(`${HUNT_SETTING} isn't true here`);
  expect((await rowsLeft()).users).toBe(0);
});

test("on an empty deployment, each account signs in as its own manager with a team", async () => {
  const accounts = await make(3);
  expect(accounts.map((account) => account.email)).toEqual([0, 1, 2].map((index) => sparkEmail(RUN, index)));
  for (const { userId, teamName } of accounts) {
    expect(await signedInAs(t, userId).query(api.signIn.store.hasTeam, REGION_SEASON)).toBe(true);
    expect(teamName).toContain("ab12");
  }
  expect(new Set(accounts.map((account) => account.entry)).size).toBe(3);
});

test("a second run reuses the stored season and teams", async () => {
  await make();
  await make(2, OTHER_RUN);
  const stored = await t.run(async (ctx) => ({ seasons: await ctx.db.query("seasons").collect(), teams: await ctx.db.query("teams").collect() }));
  expect(stored.seasons).toHaveLength(1);
  expect(new Set(stored.teams.map((team) => team.oeId)).size).toBe(stored.teams.length);
});

test("a run id Cortana wouldn't give, or a count out of range, is refused", async () => {
  await expect(make(2, "craig")).rejects.toThrow("isn't a Spark run id");
  await expect(clear("spark-oops")).rejects.toThrow("isn't a Spark run id");
  await expect(make(0)).rejects.toThrow(`1 to ${MOST_ACCOUNTS} accounts`);
  await expect(make(MOST_ACCOUNTS + 1)).rejects.toThrow(`1 to ${MOST_ACCOUNTS} accounts`);
});

test("clearing takes a run's leagues, joins, removals and wrong codes with it, and leaves another run's alone", async () => {
  await make(1, OTHER_RUN);
  const before = await rowsLeft();
  const [maker, joiner, removed] = await make(3);
  const { league, code } = await signedInAs(t, maker!.userId).mutation(internal.leagues.store.createPrivateLeague, { entry: maker!.entry, name: "Hunt", startGameweek: maker!.firstGameweek });
  for (const { userId, entry } of [joiner!, removed!]) await signedInAs(t, userId).mutation(internal.leagues.store.joinPrivateLeague, { entry, code });
  await signedInAs(t, maker!.userId).mutation(internal.leagues.store.removeFromPrivateLeague, { entry: maker!.entry, league, member: removed!.entry });
  await signedInAs(t, joiner!.userId).mutation(internal.leagues.store.joinPrivateLeague, { entry: joiner!.entry, code: "NOPE-0000" });
  const during = await rowsLeft();
  expect(during).toMatchObject({ leagueRemovals: 1, wrongCodes: 1 });
  expect(during.accountWrites).toBeGreaterThan(before.accountWrites!);

  expect(await clear()).toEqual({ left: [] });
  expect(await rowsLeft()).toEqual(before);
  expect(await privateLeagues()).toEqual([]);
});

test("a run's account in another run's league leaves that league standing", async () => {
  const [host] = await make(1, OTHER_RUN);
  const [guest] = await make(1);
  const { code } = await signedInAs(t, host!.userId).mutation(internal.leagues.store.createPrivateLeague, { entry: host!.entry, name: "Theirs", startGameweek: host!.firstGameweek });
  await signedInAs(t, guest!.userId).mutation(internal.leagues.store.joinPrivateLeague, { entry: guest!.entry, code });
  await clear();
  expect(await privateLeagues()).toHaveLength(1);
});

test("clearing twice is harmless", async () => {
  await make();
  await clear();
  expect(await clear()).toEqual({ left: [] });
});
