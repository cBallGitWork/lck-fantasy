import { describe, expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { signedInAs } from "../test.setup";
import { LEC_2027, as, entryOf, make, onPage, passDeadlines, secondEntry, world } from "../leagues/store.setup";
import { LCK_2027 } from "../world/season";
import { storeTeam } from "../world/teams.fixture";

const page = api.settings.page;

const ZEUS = { team: "T1", role: "top", handle: "Zeus" } as const;
const DORAN = { team: "T1", role: "top", handle: "Doran" } as const;

describe("Download my data (spec/12, Settings, Your data)", () => {
  test("holds the team, squads, transfers, leagues, follows and settings, from every region, with no ids", async () => {
    const { t, t1, gen } = await world();
    const craig = await entryOf(t, "Faker Fan", "United Kingdom", t1);
    const sam = await entryOf(t, "Sam's Nine", "South Korea", gen);
    const { code } = await make(t, craig, "Pub League");
    await (await onPage(t, sam)).join(code);
    await t.run(async (ctx) => {
      const [mine, theirs] = (await Promise.all([craig, sam].map(async (id) => (await ctx.db.get(id))!))) as [Doc<"entries">, Doc<"entries">];
      await ctx.db.patch(mine.manager, { timeZone: "Europe/London", emails: { deadlineReminder: true, weeklyRecap: false } });
      await ctx.db.insert("entryGameweeks", { season: mine.season, entry: craig, gameweek: 1, points: 40, hitPoints: 4, state: "final" });
      await ctx.db.insert("picks", { entry: craig, gameweek: 1, slot: "top", ...ZEUS, captain: true, buyPrice: 9 });
      await ctx.db.insert("picks", { entry: craig, gameweek: 1, slot: "bench", benchOrder: 1, ...DORAN, captain: false, buyPrice: 7 });
      await ctx.db.insert("buffPlays", { entry: craig, gameweek: 1, buff: "Baron" });
      await ctx.db.insert("transfers", { entry: craig, gameweek: 2, confirm: 1, out: DORAN, in: ZEUS, outPrice: 7, inPrice: 9, outBuyPrice: 7 });
      await ctx.db.insert("capFixes", { entry: craig, gameweek: 3, out: ZEUS, in: DORAN, outPrice: 9, inPrice: 7, outBuyPrice: 9 });
      await ctx.db.insert("follows", { follower: mine.manager, followed: theirs.manager, accepted: true });
      await ctx.db.insert("follows", { follower: theirs.manager, followed: mine.manager, accepted: false });
    });
    const lec = await t.mutation(internal.world.season.loadSeason, { data: LEC_2027 });
    await passDeadlines(t, 0);
    const g2 = await t.run((ctx) => storeTeam(ctx, "G2", "G2 Esports"));
    await secondEntry(t, craig, lec, "Caps Lock", g2);

    const data = (await (await as(t, craig)).query(page.myData, {}))!;
    expect(Object.keys(data).sort()).toEqual(["follows", "leagues", "settings", "squads", "team", "transfers"]);
    const lck = { region: LCK_2027.competition.name, year: LCK_2027.year };
    const lecWhere = { region: LEC_2027.competition.name, year: LEC_2027.year };
    expect(data.team).toEqual([
      { ...lck, name: "Faker Fan", favouriteTeam: "T1", firstGameweek: 1, bank: expect.anything(), weeks: [{ gameweek: 1, points: 40, hitPoints: 4, state: "final" }] },
      { ...lecWhere, name: "Caps Lock", favouriteTeam: expect.stringMatching(/^G2/), firstGameweek: 1, bank: 0, weeks: [] },
    ]);
    expect(data.squads.filter((week) => week.region === lck.region && week.gameweek === 1)).toEqual([
      {
        ...lck,
        gameweek: 1,
        picks: expect.arrayContaining([
          { slot: "top", ...ZEUS, captain: true, buyPrice: 9 },
          { slot: "bench", benchOrder: 1, ...DORAN, captain: false, buyPrice: 7 },
        ]),
        buffs: ["Baron"],
      },
    ]);
    expect(data.transfers).toEqual([
      { ...lck, gameweek: 2, confirm: 1, out: DORAN, in: ZEUS, outPrice: 7, inPrice: 9 },
      { ...lck, gameweek: 3, out: ZEUS, in: DORAN, outPrice: 9, inPrice: 7, flol: true },
    ]);
    expect(data.leagues).toContainEqual({ ...lck, kind: "private", name: "Pub League", code, startGameweek: expect.any(Number), made: true });
    expect(data.leagues).toContainEqual({ ...lck, kind: "country", country: "United Kingdom" });
    expect(data.leagues).toContainEqual({ ...lck, kind: "team", team: "T1" });
    expect(data.leagues.filter((league) => league.region === lecWhere.region).map((league) => league.kind)).toEqual(["overall", "country", "team"]);
    expect(data.follows).toEqual({ following: [{ teams: ["Sam's Nine"], accepted: true }], followers: [{ teams: ["Sam's Nine"], accepted: false }] });
    expect(data.settings).toMatchObject({ country: "United Kingdom", timeZone: "Europe/London", deadlineReminder: true, weeklyRecap: false });
    expect(JSON.stringify(data)).not.toMatch(/"_id"|"entry"|"manager"/);
  });

  test("holds a week with a Limitless squad or a buff and no saved squad (#1239)", async () => {
    const { t, t1 } = await world();
    const minji = await entryOf(t, "Minji's Nine", "South Korea", t1);
    await t.run(async (ctx) => {
      await ctx.db.insert("picks", { entry: minji, gameweek: 2, slot: "top", ...ZEUS, captain: true, buyPrice: 9 });
      await ctx.db.insert("limitlessPicks", { entry: minji, gameweek: 3, slot: "top", ...DORAN, captain: true, buyPrice: 7 });
      await ctx.db.insert("buffPlays", { entry: minji, gameweek: 3, buff: "Limitless" });
      await ctx.db.insert("buffPlays", { entry: minji, gameweek: 4, buff: "Remake" });
    });

    const data = (await (await as(t, minji)).query(page.myData, {}))!;
    const lck = { region: LCK_2027.competition.name, year: LCK_2027.year };
    expect(data.squads).toEqual([
      { ...lck, gameweek: 2, picks: [{ slot: "top", ...ZEUS, captain: true, buyPrice: 9 }], buffs: [] },
      { ...lck, gameweek: 3, limitlessPicks: [{ slot: "top", ...DORAN, captain: true, buyPrice: 7 }], buffs: ["Limitless"] },
      { ...lck, gameweek: 4, buffs: ["Remake"] },
    ]);
  });

  test("is nothing for someone signed out or never signed up", async () => {
    const { t } = await world();
    expect(await t.query(page.myData, {})).toBeNull();
    expect(await signedInAs(t, "nobody").query(page.myData, {})).toBeNull();
  });
});
