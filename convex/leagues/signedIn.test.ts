import { refusal } from "../refusal.setup";
import { describe, expect, test } from "vitest";
import { api } from "../_generated/api";
import { LCK } from "../world/season.fixture";
import { as, entryOf, make, onPage, store, world, type T } from "./store.setup";

const page = api.leagues.page;

/** Who calls: someone signed in, or the world with nobody signed in. */
type Caller = Pick<T, "mutation" | "query">;

/** Craig's league with Sam in it, Sam's own league, and Jo, in neither, signed in. */
async function leagues() {
  const { t, t1, gen } = await world();
  const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
  const sam = await entryOf(t, "Sam's Squad", "United Kingdom", t1);
  const jo = await entryOf(t, "Jo's Rift", "United Kingdom", t1);
  const { league, code } = await make(t, craig);
  await (await onPage(t, sam)).join(code);
  const { code: samsCode } = await make(t, sam, "Sam's League");
  return { t, gen, craig, sam, league, samsCode, joEntry: jo, jo: await as(t, jo) };
}

type World = Awaited<ReturnType<typeof leagues>>;

type Call = [string, (caller: Caller, w: World) => Promise<unknown>];

/** Every league call that takes an entry, each sent one that isn't the caller's. */
const ENTRY_CALLS: Call[] = [
  ["enterAutoLeagues", (c, { craig }) => c.mutation(store.enterAutoLeagues, { entry: craig })],
  ["changeFavouriteTeam", (c, { craig, gen }) => c.mutation(store.changeFavouriteTeam, { entry: craig, team: gen })],
  ["changeCountry", (c, { craig }) => c.mutation(store.changeCountry, { entry: craig, country: "South Korea" })],
  ["leaguesOf", (c, { craig }) => c.query(store.leaguesOf, { entry: craig })],
];

/** The page's calls on Craig's league: they take no entry, so the caller can only act as their own. */
const LEAGUE_CALLS: Call[] = [
  ["renameLeague", (c, { league }) => c.mutation(page.renameLeague, { ...LCK, league, name: "Hijack" })],
  ["removeFromLeague", (c, { league, sam }) => c.mutation(page.removeFromLeague, { ...LCK, league, member: sam })],
  ["deleteLeague", (c, { league }) => c.mutation(page.deleteLeague, { ...LCK, league })],
  ["leaveLeague", (c, { league }) => c.mutation(page.leaveLeague, { ...LCK, league })],
];

/** The page's calls that put the caller's entry in a league. */
const JOINING_CALLS: Call[] = [
  ["createLeague", (c) => c.mutation(page.createLeague, { ...LCK, name: "Hijack", startGameweek: 1 })],
  ["joinLeague", (c, { samsCode }) => c.mutation(page.joinLeague, { ...LCK, code: samsCode })],
];

/** Every row a league call could change. */
const rows = (t: T) =>
  t.run(async (ctx) => ({
    managers: await ctx.db.query("managers").collect(),
    entries: await ctx.db.query("entries").collect(),
    leagues: await ctx.db.query("leagues").collect(),
    members: await ctx.db.query("leagueEntries").collect(),
    removals: await ctx.db.query("leagueRemovals").collect(),
  }));

describe("a league call acts only for the signed-in account's entry (SQ-809, spec/09-onboarding.md:23)", () => {
  test.each(ENTRY_CALLS)("%s: signed in as Jo, Craig's or Sam's entry is refused and nothing changes", async (_name, call) => {
    const w = await leagues();
    const before = await rows(w.t);
    expect(await refusal(call(w.jo, w))).toEqual({ rule: "notYours" });
    expect(await rows(w.t)).toEqual(before);
  });

  test.each(LEAGUE_CALLS)("%s: signed in as Jo, in neither league, Craig's league is refused and nothing changes", async (_name, call) => {
    const w = await leagues();
    const before = await rows(w.t);
    expect(await refusal(call(w.jo, w))).toEqual({ rule: "notMember" });
    expect(await rows(w.t)).toEqual(before);
  });

  test.each(JOINING_CALLS)("%s: signed in as Jo, only Jo's entry joins, never Craig's or Sam's", async (_name, call) => {
    const w = await leagues();
    const before = await rows(w.t);
    await call(w.jo, w);
    const { members } = await rows(w.t);
    const added = members.filter((row) => !before.members.some((old) => old._id === row._id));
    expect(added.map((row) => row.entry)).toEqual([w.joEntry]);
    expect(members).toHaveLength(before.members.length + 1);
  });

  test.each([...ENTRY_CALLS, ...LEAGUE_CALLS, ...JOINING_CALLS])("%s: signed out, refused as signedOut and nothing changes", async (_name, call) => {
    const w = await leagues();
    const before = await rows(w.t);
    expect(await refusal(call(w.t, w))).toEqual({ rule: "signedOut" });
    expect(await rows(w.t)).toEqual(before);
  });

  test("the entry's own account is let through", async () => {
    const { t, craig } = await leagues();
    expect(await (await as(t, craig)).query(store.leaguesOf, { entry: craig })).toHaveLength(4);
  });
});
