import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import lecSeason from "../../data/lec/season-2027.json";
import lckTeams from "../../data/lck/teams.json";
import lecTeams from "../../data/lec/teams.json";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { add, LCK, world, YEAR } from "../admin/testManagerStore.setup";
import { refusal } from "../refusal.setup";
import { signedInAs } from "../test.setup";
import type { SeasonFile } from "../world/season";
import { clearFollowing } from "./page";

const page = api.following.page;
const IN_LCK = { competition: LCK, year: YEAR };
const IN_LEC = { competition: "LEC", year: YEAR };
const EMPTY = { following: [], waiting: [], requests: [], followers: [], blocked: [] };

beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-23T12:00:00Z"), toFake: ["Date", "setTimeout"] }));
afterEach(() => vi.useRealTimers());

/** Three managers with a team in both regions, each as the page's calls and as a league row names them. */
async function three() {
  const t = await world();
  await t.run(async (ctx) => {
    for (const { name, oeId } of lecTeams.teams) await ctx.db.insert("teams", { name, oeId });
  });
  await t.mutation(internal.world.season.loadSeason, { data: lecSeason as SeasonFile });
  await add(t, 3, [LCK, "LEC"]);
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const people = await t.run(async (ctx) => {
    const seasons = await ctx.db.query("seasons").collect();
    const lck = (await ctx.db.query("competitions").collect()).find((one) => one.name === LCK)!;
    const lckSeason = seasons.find((one) => one.competition === lck._id)!;
    const entries = await ctx.db.query("entries").collect();
    const codeOf = new Map([...lckTeams.teams, ...lecTeams.teams].map(({ oeId, code }) => [oeId, code]));
    const codes = new Map((await ctx.db.query("teams").collect()).map((team) => [team._id, codeOf.get(team.oeId)]));
    return (await ctx.db.query("managers").collect()).map((manager) => {
      const own = entries.filter((entry) => entry.manager === manager._id);
      const supports = (entry: (typeof own)[number]) => codes.get(entry.favouriteTeam)!;
      const inLck = own.find((entry) => entry.season === lckSeason._id)!;
      const inLec = own.find((entry) => entry.season !== lckSeason._id)!;
      return { id: manager._id, account: manager.account, lck: inLck._id, lec: inLec._id, name: { entry: inLck._id, team: inLck.teamName, supports: supports(inLck) }, lecName: { entry: inLec._id, team: inLec.teamName, supports: supports(inLec) } };
    });
  });
  const [jun, minji, dan] = people.map((one) => ({ ...one, as: signedInAs(t, one.account) }));
  const rows = () => t.run(async (ctx) => ({ follows: (await ctx.db.query("follows").collect()).length, blocks: (await ctx.db.query("blocks").collect()).length }));
  return { t, jun: jun!, minji: minji!, dan: dan!, rows };
}

type Person = Awaited<ReturnType<typeof three>>["jun"];
const ask = (who: Person, entry: Id<"entries">) => who.as.mutation(page.askToFollow, { ...IN_LCK, entry });
const lists = async (who: Person, season = IN_LCK) => {
  const { following, waiting, requests, followers, blocked } = (await who.as.query(page.myFollowing, season))!;
  return { following, waiting, requests, followers, blocked };
};

/** `follower` asks and `followed` accepts. */
async function follow(follower: Person, followed: Person) {
  await ask(follower, followed.lck);
  await followed.as.mutation(page.acceptRequest, { entry: follower.lck });
}

describe("following stored (spec/14, Following)", () => {
  test("a request waits for its yes, then the follow is one-way", async () => {
    const { jun, minji } = await three();
    expect(await jun.as.query(page.followState, { entry: minji.lck })).toBe("follow");
    await ask(jun, minji.lck);
    expect(await jun.as.query(page.followState, { entry: minji.lck })).toBe("requested");
    expect(await lists(jun)).toEqual({ ...EMPTY, waiting: [minji.name] });
    expect(await lists(minji)).toEqual({ ...EMPTY, requests: [jun.name] });

    await minji.as.mutation(page.acceptRequest, { entry: jun.lck });
    expect(await jun.as.query(page.followState, { entry: minji.lck })).toBe("following");
    expect(await minji.as.query(page.followState, { entry: jun.lck })).toBe("follow");
    expect(await lists(jun)).toEqual({ ...EMPTY, following: [minji.name] });
    expect(await lists(minji)).toEqual({ ...EMPTY, followers: [jun.name] });
  });

  // spec/16, Profile and following: "following a manager follows them in both regions".
  test("a follow holds in both regions, each naming the manager by their team there", async () => {
    const { jun, minji, rows } = await three();
    await follow(jun, minji);
    expect(await lists(jun, IN_LEC)).toEqual({ ...EMPTY, following: [minji.lecName] });
    expect(await jun.as.query(page.followState, { entry: minji.lec })).toBe("following");
    expect(await refusal(ask(jun, minji.lec))).toEqual({ rule: "alreadyAsked", accepted: true });
    await jun.as.mutation(page.stopFollowing, { entry: minji.lec });
    expect(await rows()).toEqual({ follows: 0, blocks: 0 });
  });

  test("a manager with no team in the region shown is named by the one they have", async () => {
    const { t, jun, minji } = await three();
    await follow(jun, minji);
    await t.run((ctx) => ctx.db.delete(minji.lck));
    expect((await lists(jun)).following).toEqual([minji.lecName]);
  });

  test("a request is cancelled, declined or a follower removed, and each can be asked again", async () => {
    const { jun, minji, rows } = await three();
    await ask(jun, minji.lck);
    await jun.as.mutation(page.stopFollowing, { entry: minji.lck });
    await ask(jun, minji.lck);
    await minji.as.mutation(page.dropFollower, { entry: jun.lck });
    await follow(jun, minji);
    await minji.as.mutation(page.dropFollower, { entry: jun.lck });
    expect(await rows()).toEqual({ follows: 0, blocks: 0 });
    expect(await jun.as.query(page.followState, { entry: minji.lck })).toBe("follow");
  });

  // spec/14: "A block is one way ... It can be undone later".
  test("a block ends their follow and stops another, leaves yours, and can be undone", async () => {
    const { jun, minji } = await three();
    await follow(jun, minji);
    await follow(minji, jun);
    await minji.as.mutation(page.blockManager, { entry: jun.lck });
    expect(await lists(minji)).toEqual({ ...EMPTY, following: [jun.name], blocked: [jun.name] });
    expect(await lists(jun)).toEqual({ ...EMPTY, followers: [minji.name] });
    expect(await refusal(ask(jun, minji.lck))).toEqual({ rule: "blocked" });
    await minji.as.mutation(page.unblockManager, { entry: jun.lck });
    await ask(jun, minji.lck);
    expect((await lists(minji)).requests).toEqual([jun.name]);
  });

  test("the season's cap counts requests waiting; one more is refused and nothing is stored", async () => {
    const { t, jun, minji, dan, rows } = await three();
    await t.run(async (ctx) => {
      for (const season of await ctx.db.query("seasons").collect()) await ctx.db.patch(season._id, { settings: { ...season.settings, followCap: 1 } });
    });
    await ask(jun, minji.lck);
    expect(await refusal(ask(jun, dan.lck))).toEqual({ rule: "followCap", cap: 1 });
    expect(await rows()).toEqual({ follows: 1, blocks: 0 });
    expect(await jun.as.query(page.myFollowing, IN_LCK)).toMatchObject({ followCap: 1 });
  });

  test("after the launch wipe, a follow of a manager who never makes a new team uses up no place (#1181)", async () => {
    const { t, jun, minji, dan, rows } = await three();
    // Real managers, whom the wipe keeps; Jun and Dan make a new team after it, Minji never does.
    const returning = await t.run(async (ctx) => {
      for (const { id } of [jun, minji, dan]) await ctx.db.patch(id, { testStyle: undefined });
      return [(await ctx.db.get(jun.lck))!, (await ctx.db.get(dan.lck))!];
    });
    await follow(jun, minji);
    for (const competition of [LCK, "LEC"]) await t.mutation(internal.admin.wipe.wipeSeason, { competition, year: YEAR });
    await t.finishAllScheduledFunctions(vi.runAllTimers, 100_000);
    const [, danNow] = await t.run(async (ctx) => {
      for (const season of await ctx.db.query("seasons").collect()) await ctx.db.patch(season._id, { settings: { ...season.settings, followCap: 1 } });
      return Promise.all(returning.map(({ manager, season, teamName, favouriteTeam, bank }) => ctx.db.insert("entries", { manager, season, teamName, favouriteTeam, firstGameweek: 1, bank })));
    });
    await ask(jun, danNow!);
    expect(await rows()).toEqual({ follows: 2, blocks: 0 });
    // Minji's follow stays stored, to come back if she returns, but neither shows nor counts.
    expect(await lists(jun)).toEqual({ ...EMPTY, waiting: [{ entry: danNow, team: dan.name.team, supports: "GEN" }] });
  });

  test("your own profile has no key, and following yourself is refused", async () => {
    const { jun } = await three();
    expect(await jun.as.query(page.followState, { entry: jun.lck })).toBe("self");
    expect(await refusal(ask(jun, jun.lck))).toEqual({ rule: "followSelf" });
  });

  test("nobody signed in, or signed up with no team ever: nothing to read, and a follow is refused", async () => {
    const { t, minji } = await three();
    const visitors: { who: Pick<typeof t, "query" | "mutation">; rule: string }[] = [
      { who: t, rule: "signedOut" },
      { who: signedInAs(t, "nobody"), rule: "noTeam" },
    ];
    for (const { who, rule } of visitors) {
      expect(await who.query(page.myFollowing, IN_LCK)).toBeNull();
      expect(await who.query(page.followState, { entry: minji.lck })).toBeNull();
      expect(await refusal(who.mutation(page.askToFollow, { ...IN_LCK, entry: minji.lck }))).toEqual({ rule });
    }
  });

  test("a manager who leaves the site takes their follows and blocks, both ways", async () => {
    const { t, jun, minji, dan, rows } = await three();
    await follow(jun, minji);
    await follow(minji, dan);
    await follow(jun, dan);
    await minji.as.mutation(page.blockManager, { entry: dan.lck });
    await dan.as.mutation(page.blockManager, { entry: minji.lck });
    await t.run((ctx) => clearFollowing(ctx, minji.id));
    expect(await rows()).toEqual({ follows: 1, blocks: 0 });
    expect(await lists(jun)).toEqual({ ...EMPTY, following: [dan.name] });
  });
});
