// A test manager's week that throws an error no rule raised (#1174): his saves are undone, an alert
// names him, and the rest of the week's pages and the private leagues' cases still run.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SIM_SETTING } from "./clock";
import { hourBefore, play, signedUp } from "./testManagerStore.setup";

/** The account whose lineup save, once it has gone through, throws an error no rule raised. */
const breaks = vi.hoisted(() => ({ account: null as string | null }));
vi.mock("../squads/weekStore", async (actual) => {
  const real = await actual<typeof import("../squads/weekStore")>();
  const saveLineupFor: typeof real.saveLineupFor = async (ctx, saver, args) => {
    await real.saveLineupFor(ctx, saver, args);
    if (saver.account === breaks.account) throw new Error("the lineup's save broke");
  };
  return { ...real, saveLineupFor };
});

beforeEach(() => {
  vi.stubEnv(SIM_SETTING, "true");
  vi.useFakeTimers({ toFake: ["setTimeout"] });
});
afterEach(() => {
  breaks.account = null;
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

test("an error on page two raises one alert naming him, keeps nothing of his week, and every later one still makes his", async () => {
  const { t, season } = await signedUp(30);
  await hourBefore(t, 2);
  const entries = await t.run((ctx) => ctx.db.query("entries").withIndex("by_season", (q) => q.eq("season", season)).collect());
  // Ten to a page: the eleventh is page two's first.
  const broken = entries[10]!;
  breaks.account = (await t.run((ctx) => ctx.db.get(broken.manager)))!.account;
  expect(await play(t, season)).toEqual({ made: 10, gameweek: 2 });
  const { alerts, lineups, transfers, pages } = await t.run(async (ctx) => ({
    alerts: await ctx.db.query("alerts").collect(),
    lineups: (await ctx.db.query("picks").collect()).filter((row) => row.gameweek === 2 && row.slot === "coach").map((row) => row.entry),
    transfers: (await ctx.db.query("transfers").collect()).filter((row) => row.gameweek === 2).map((row) => row.entry),
    pages: (await ctx.db.system.query("_scheduled_functions").collect()).filter((job) => job.name.startsWith("admin/testManager")),
  }));
  expect(alerts.map(({ kind, names }) => ({ kind, names }))).toEqual([{ kind: "testManagerRefused", names: [breaks.account] }]);
  expect(alerts[0]!.message).toContain("the lineup's save broke (nothing saved)");
  expect(new Set(lineups)).toEqual(new Set(entries.filter((entry) => entry !== broken).map((entry) => entry._id)));
  expect(lineups).toHaveLength(entries.length - 1);
  expect(transfers).not.toContain(broken._id);
  expect(pages.filter((job) => job.state.kind !== "success")).toEqual([]);
  expect(pages.filter((job) => job.name === "admin/testManagerLeagueStore:playTestManagerLeagues")).toHaveLength(1);
});
