import { refusal } from "../refusal.setup";
import { describe, expect, test } from "vitest";
import { as, entryOf, make, store, world, type T } from "./store.setup";

/** Who calls: someone signed in, or the world with nobody signed in. */
type Caller = Pick<T, "mutation" | "query">;

/** Craig's league with Sam in it, Sam's own league, and Jo, in neither, signed in. */
async function leagues() {
  const { t, t1, gen } = await world();
  const craig = await entryOf(t, "Faker Fan", "GB", t1);
  const sam = await entryOf(t, "Sam's Squad", "GB", t1);
  const jo = await entryOf(t, "Jo's Rift", "GB", t1);
  const { league, code } = await make(t, craig);
  await (await as(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code });
  const { code: samsCode } = await make(t, sam, "Sam's League");
  return { t, gen, craig, sam, league, samsCode, jo: await as(t, jo) };
}

type World = Awaited<ReturnType<typeof leagues>>;

/** Every league call, each acting for an entry that isn't the caller's. */
const CALLS: [string, (caller: Caller, w: World) => Promise<unknown>][] = [
  ["enterAutoLeagues", (c, { craig }) => c.mutation(store.enterAutoLeagues, { entry: craig })],
  ["changeFavouriteTeam", (c, { craig, gen }) => c.mutation(store.changeFavouriteTeam, { entry: craig, team: gen })],
  ["changeCountry", (c, { craig }) => c.mutation(store.changeCountry, { entry: craig, country: "KR" })],
  ["createPrivateLeague", (c, { craig }) => c.mutation(store.createPrivateLeague, { entry: craig, name: "Hijack", startGameweek: 1 })],
  ["joinPrivateLeague", (c, { craig, samsCode }) => c.mutation(store.joinPrivateLeague, { entry: craig, code: samsCode })],
  ["renamePrivateLeague", (c, { craig, league }) => c.mutation(store.renamePrivateLeague, { entry: craig, league, name: "Hijack" })],
  ["removeFromPrivateLeague", (c, { craig, league, sam }) => c.mutation(store.removeFromPrivateLeague, { entry: craig, league, member: sam })],
  ["deletePrivateLeague", (c, { craig, league }) => c.mutation(store.deletePrivateLeague, { entry: craig, league })],
  ["leavePrivateLeague", (c, { sam, league }) => c.mutation(store.leavePrivateLeague, { entry: sam, league })],
  ["leaguesOf", (c, { craig }) => c.query(store.leaguesOf, { entry: craig })],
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
  test.each(CALLS)("%s: signed in as Jo, Craig's or Sam's entry is refused and nothing changes", async (_name, call) => {
    const w = await leagues();
    const before = await rows(w.t);
    expect(await refusal(call(w.jo, w))).toEqual({ rule: "notYours" });
    expect(await rows(w.t)).toEqual(before);
  });

  test.each(CALLS)("%s: signed out, refused as signedOut and nothing changes", async (_name, call) => {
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
