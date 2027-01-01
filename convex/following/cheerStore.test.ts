import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { asAdmin } from "../admin/access.setup";
import { BRO_SQUAD, T1_SQUAD, world as played, type Row } from "../gameweeks/pointsStore.fixture";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { refusal } from "../refusal.setup";
import { multiplied } from "../squads/carry";
import { signedInAs } from "../test.setup";
import { findSeason } from "../world/season";
import { LCK } from "../world/season.fixture";
import { MS_PER_DAY } from "../../shared/time";
import { clearFollowing } from "./page";
import { receiverOf } from "./receiver";

const { cheerStore, lineStore } = api.following;

afterEach(() => vi.unstubAllEnvs());

/**
 * BRION v DRX is gameweek 1's only series, so Jun (BRION's five) scores and Minji (T1's, Faker Captain) has 0. The two
 * follow each other and share the league Office; Dan follows nobody. Gameweek 2 is under way.
 */
async function world({ finished = true, drafts = true, minjis = T1_SQUAD as Row[] } = {}) {
  const w = await played();
  const { t, season } = w;
  await t.run(async (ctx) => {
    for (const { _id } of await ctx.db.query("gameweeks").collect()) await ctx.db.patch(_id, { state: "toCome" });
  });
  const jun = await w.entry("Jun", BRO_SQUAD);
  const minji = await w.entry("Minji", minjis);
  const dan = await w.entry("Dan", BRO_SQUAD);
  for (const [account, entry] of [["Jun", jun], ["Minji", minji], ["Dan", dan]] as const) await signedInAs(t, account).mutation(internal.leagues.store.enterAutoLeagues, { entry });
  await t.run(async (ctx) => {
    const of = async (entry: Id<"entries">) => (await ctx.db.get(entry))!.manager;
    const pair = [await of(jun), await of(minji)] as const;
    await ctx.db.insert("follows", { follower: pair[0], followed: pair[1], accepted: true });
    await ctx.db.insert("follows", { follower: pair[1], followed: pair[0], accepted: true });
    const league = await ctx.db.insert("leagues", { season, kind: "private", name: "Office", code: "OFFICE", maker: jun, startGameweek: 1 });
    for (const entry of [jun, minji]) await ctx.db.insert("leagueEntries", { league, entry });
  });
  if (finished) await t.action(internal.gameweeks.finishWeek.watchWeeks, {});
  if (drafts) {
    await asAdmin(t).mutation(lineStore.loadDrafts, {});
    for (const { id } of await asAdmin(t).query(lineStore.adminLines, {})) await asAdmin(t).mutation(lineStore.approveCheerLine, { id });
  }
  const as = (who: string) => signedInAs(t, who);
  const linesFor = async (who: string, entry: Id<"entries">) => new Map((await as(who).query(cheerStore.linesFor, { ...LCK, entry }))?.map((line) => [line.id, line.text]));
  const send = (who: string, entry: Id<"entries">, line: string, kind: "cheer" | "jeer" = "jeer") => as(who).mutation(cheerStore.send, { ...LCK, entry, kind, line });
  const cheersOf = (who: string) => as(who).query(cheerStore.myCheers, LCK);
  return { ...w, jun, minji, dan, linesFor, send, cheersOf };
}

describe("the lines that fit a manager's last final week (spec/14, Lines)", () => {
  test("a week on 0: the Captain blanked, a dear player flopped, a low score, bottom of the league you share", async () => {
    const { t, minji, linesFor } = await world();
    const row = await t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", minji).eq("gameweek", 1)).unique());
    expect(row).toMatchObject({ state: "final", points: 0, band: "low", rankMove: 0 });
    const lines = await linesFor("Jun", minji);
    expect(lines.get("p01")).toBe("MANAGEMENT MUST EXPLAIN THE ARMBAND. 0 PTS.");
    expect(lines.get("p20")).toBe("₩10.0M SPENT. WE DEMAND TO SEE THE SPREADSHEET.");
    expect(lines.get("p24")).toBe("0 POINTS. WE ARE NOT ANGRY. WE ARE GUTTED.");
    expect(lines.get("p11")).toBe("LAST IN Office. PAST GLORY IS ALL WE HAVE LEFT.");
    expect(lines.has("p15")).toBe(true); // no transfer
    for (const id of ["p05", "p08", "p18", "c03", "c06", "c11"]) expect(lines.has(id), id).toBe(false);
  });

  test("a dear flop's price is in the competition's own money, as the LEC's euros (#1018)", async () => {
    const { t, minji, linesFor } = await world();
    await t.run(async (ctx) => {
      for (const { _id } of await ctx.db.query("competitions").collect()) await ctx.db.patch(_id, { currency: "€" });
    });
    expect((await linesFor("Jun", minji)).get("p20")).toBe("€10.0M SPENT. WE DEMAND TO SEE THE SPREADSHEET.");
  });

  test("the week's best: a high score with its points, top of the league, and no blank", async () => {
    const { t, jun, linesFor } = await world();
    const { points } = (await t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", jun).eq("gameweek", 1)).unique()))!;
    expect(points).toBeGreaterThan(0);
    const lines = await linesFor("Minji", jun);
    expect(lines.get("c11")).toBe(`${points} POINTS. A COFFEE TRUCK FOR Jun.`);
    expect(lines.get("c07")).toBe("TOP OF Office. MASSIVE. DRINK UP.");
    expect(lines.has("p24")).toBe(false);
  });

  test("the week is the line-up that scored: a starter with no game is subbed out for the bench, the Captain's points multiplied", async () => {
    // T1's Doran at top has no game; Rich, first on the bench, comes on for him.
    const { t, jun, minji } = await world({ minjis: BRO_SQUAD.map((row): Row => (row[0] === "top" ? ["top", "T1", "top", "Doran"] : row)) });
    const { week, figures } = await t.run(async (ctx) => {
      const found = (await findSeason(ctx, LCK.competition, LCK.year))!;
      const { week } = await receiverOf(ctx, found, (await ctx.db.get(jun))!, (await ctx.db.get(minji))!);
      return { week: week!, figures: (await ctx.db.query("weekFigures").collect()).find((one) => one.gameweek === 1)!.picks };
    });
    const pointsOf = (key: string) => figures.find((one) => one.key === key)?.points ?? 0;
    expect(week.starters.map((one) => one.name)).toContain("Rich");
    expect(week.starters.map((one) => one.name)).not.toContain("Doran");
    expect(week.benchPoints).toBe(pointsOf("player:Sponge"));
    // One series, so its points are his week's.
    const clozer = multiplied(pointsOf("player:Clozer"), 1.5);
    expect(week.captain).toEqual({ name: "Clozer", points: clozer, bestSeries: Math.max(0, clozer) });
  });

  // Minji's Captain is Clozer, on BRION's one series of the week; his week and series are set to `points`.
  test.each([
    [19, "c01", "28 FROM Clozer. WELL PLAYED."],
    [-3, "p01", "MANAGEMENT MUST EXPLAIN THE ARMBAND. -4 PTS."],
  ])("a Captain on %i quotes his points as Points does, rounded towards zero (spec/05, The Captain)", async (points, id, text) => {
    const { t, minji, linesFor } = await world({ minjis: BRO_SQUAD });
    await t.run(async (ctx) => {
      const figures = (await ctx.db.query("weekFigures").collect()).find((one) => one.gameweek === 1)!;
      await ctx.db.patch(figures._id, { picks: figures.picks.map((one) => (one.key === "player:Clozer" ? { ...one, points } : one)) });
      for (const row of await ctx.db.query("seriesPoints").collect()) if (row.key === "player:Clozer" && row.gameweek === 1) await ctx.db.patch(row._id, { points });
    });
    expect((await linesFor("Jun", minji)).get(id)).toBe(text);
  });

  test("before their first week is final, only any-week lines", async () => {
    const { minji, linesFor } = await world({ finished: false });
    const lines = await linesFor("Jun", minji);
    expect(lines.has("p26")).toBe(true);
    for (const id of ["p01", "p11", "p15", "p24"]) expect(lines.has(id), id).toBe(false);
  });

  test("a week stored before it kept a move and band: only any-week lines, and it is logged", async () => {
    const { t, minji, linesFor } = await world();
    await t.run(async (ctx) => {
      const row = (await ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", minji).eq("gameweek", 1)).unique())!;
      await ctx.db.patch(row._id, { band: undefined, rankMove: undefined });
    });
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
    const lines = await linesFor("Jun", minji);
    expect(warned).toHaveBeenCalledWith(expect.stringContaining("no kept move"));
    warned.mockRestore();
    expect(lines.has("p26")).toBe(true);
    for (const id of ["p01", "p11", "p15", "p24"]) expect(lines.has(id), id).toBe(false);
  });

  test("none for a manager you don't follow, nor for a visitor; none until one is approved", async () => {
    const { t, minji, dan, linesFor } = await world({ drafts: false });
    expect((await linesFor("Jun", minji)).size).toBe(0);
    expect(await signedInAs(t, "Jun").query(cheerStore.linesFor, { ...LCK, entry: dan })).toBeNull();
    expect(await t.query(cheerStore.linesFor, { ...LCK, entry: minji })).toBeNull();
  });
});

describe("sending (spec/14, Cheers and jeers)", () => {
  test("a jeer arrives with its line and the sender's team, for the current gameweek", async () => {
    const { jun, minji, send, cheersOf } = await world();
    await send("Jun", minji, "p01");
    expect(await cheersOf("Minji")).toMatchObject({ gameweek: 2, open: true, received: [{ kind: "jeer", text: "MANAGEMENT MUST EXPLAIN THE ARMBAND. 0 PTS.", from: { entry: jun, team: "Jun", supports: "T1" } }], sent: [] });
    expect(await cheersOf("Jun")).toMatchObject({ received: [], sent: [{ entry: minji, kind: "jeer" }] });
  });

  test("one a manager a gameweek, a cheer or a jeer; the next gameweek takes another and the page starts afresh", async () => {
    const { t, season, minji, send, cheersOf } = await world();
    await send("Jun", minji, "p01");
    expect(await refusal(send("Jun", minji, "c13", "cheer"))).toEqual({ rule: "alreadySent" });
    await patchGameweek(t, season, 3, { deadline: Date.now() - MS_PER_DAY });
    expect(await cheersOf("Minji")).toMatchObject({ gameweek: 3, received: [] });
    await send("Jun", minji, "c13", "cheer");
    expect((await cheersOf("Minji"))!.received).toHaveLength(1);
  });

  test("refused: a manager you don't follow, a line that doesn't fit or isn't its kind, and nobody signed in", async () => {
    const { t, jun, minji, dan, send } = await world();
    expect(await refusal(send("Jun", dan, "p26"))).toEqual({ rule: "notFollowing" });
    expect(await refusal(send("Minji", jun, "p24"))).toEqual({ rule: "lineDoesNotFit", lineId: "p24" });
    expect(await refusal(send("Jun", minji, "p26", "cheer"))).toEqual({ rule: "lineDoesNotFit", lineId: "p26" });
    expect(await refusal(t.mutation(cheerStore.send, { ...LCK, entry: minji, kind: "jeer", line: "p26" }))).toEqual({ rule: "signedOut" });
    expect(await t.run((ctx) => ctx.db.query("cheers").collect())).toEqual([]);
  });

  test("a line not approved can't be sent, and nothing is open", async () => {
    const { t, minji, send, cheersOf } = await world({ drafts: false });
    await asAdmin(t).mutation(lineStore.loadDrafts, {});
    expect((await cheersOf("Jun"))!.open).toBe(false);
    expect(await refusal(send("Jun", minji, "p26"))).toEqual({ rule: "lineDoesNotFit", lineId: "p26" });
  });

  test("a team name an admin resets and a league an admin renames are gone from the cheers already sent (#1228)", async () => {
    const { t, jun, minji, send, cheersOf } = await world();
    await send("Jun", minji, "c16", "cheer");
    await send("Minji", jun, "c06", "cheer");
    const team = await asAdmin(t).mutation(api.admin.teamNames.resetTeamName, { entry: minji });
    const office = (await t.run((ctx) => ctx.db.query("leagues").collect())).find((league) => league.kind === "private")!;
    await asAdmin(t).mutation(api.admin.teamNames.renameLeague, { league: office._id, name: "Pub" });
    const profile = (entry: Id<"entries">) => t.query(api.profile.page.weekCheers, { ...LCK, manager: entry, gameweek: 2 });
    expect((await cheersOf("Minji"))!.received.map((one) => one.text)).toEqual([`${team}: A DIFFERENTIAL IN A TEMPLATE WORLD.`]);
    expect((await profile(minji)).list.map((one) => one.text)).toEqual([`${team}: A DIFFERENTIAL IN A TEMPLATE WORLD.`]);
    expect((await cheersOf("Jun"))!.received.map((one) => one.text)).toEqual(["TOP OF Pub. YOUR MINI-LEAGUE RIVALS ARE GUTTED."]);
    expect((await profile(jun)).list.map((one) => one.text)).toEqual(["TOP OF Pub. YOUR MINI-LEAGUE RIVALS ARE GUTTED."]);
  });

  test("a cheer naming a league its maker then deletes still shows, by the name an admin gave it (#1334)", async () => {
    const { t, jun, send, cheersOf } = await world();
    await send("Minji", jun, "c06", "cheer");
    const office = (await t.run((ctx) => ctx.db.query("leagues").collect())).find((league) => league.kind === "private")!;
    await asAdmin(t).mutation(api.admin.teamNames.renameLeague, { league: office._id, name: "Pub" });
    await signedInAs(t, "Jun").mutation(api.leagues.page.deleteLeague, { ...LCK, league: office._id });
    const shown = ["TOP OF Pub. YOUR MINI-LEAGUE RIVALS ARE GUTTED."];
    expect((await cheersOf("Jun"))!.received.map((one) => one.text)).toEqual(shown);
    expect((await t.query(api.profile.page.weekCheers, { ...LCK, manager: jun, gameweek: 2 })).list.map((one) => one.text)).toEqual(shown);
  });

  test("a cheer naming a team, stored before it kept its names, isn't shown, and it is logged (#1228)", async () => {
    const { t, season, jun, minji, cheersOf } = await world();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await t.run(async (ctx) => {
      const [from, to] = [(await ctx.db.get(jun))!.manager, (await ctx.db.get(minji))!.manager];
      await ctx.db.insert("cheers", { season, gameweek: 2, from, to, kind: "cheer", line: "c16", text: "Minji: A DIFFERENTIAL IN A TEMPLATE WORLD." });
    });
    expect((await cheersOf("Minji"))!.received).toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("stored before it kept its names"));
    warn.mockRestore();
  });

  test("a manager who leaves takes theirs, sent and received, with them", async () => {
    const { t, jun, minji, send } = await world();
    await send("Jun", minji, "p01");
    await send("Minji", jun, "c13", "cheer");
    await t.run(async (ctx) => clearFollowing(ctx, (await ctx.db.get(jun))!.manager));
    expect(await t.run((ctx) => ctx.db.query("cheers").collect())).toEqual([]);
  });
});

describe("the lines an admin keeps (spec/14, Lines)", () => {
  test("the drafts load once, each waiting; one added waits too, and a bad one is refused", async () => {
    const { t } = await world({ drafts: false, finished: false });
    const admin = asAdmin(t);
    const added = await admin.mutation(lineStore.loadDrafts, {});
    expect(added).toBeGreaterThan(0);
    expect(await admin.mutation(lineStore.loadDrafts, {})).toBe(0);
    const line = { id: "x1", kind: "jeer" as const, text: "EXPLAIN.", trigger: "any" as const, weight: 1 };
    await admin.mutation(lineStore.addCheerLine, line);
    const lines = await admin.query(lineStore.adminLines, {});
    expect(lines).toHaveLength(added + 1);
    expect(lines.some((one) => one.approved)).toBe(false);
    expect(await refusal(admin.mutation(lineStore.addCheerLine, { ...line, id: "x2", text: "{captain}, EXPLAIN." }))).toEqual({ rule: "jeerNamesPlayer", placeholder: "captain" });
    await admin.mutation(lineStore.approveCheerLine, { id: "x1" });
    expect((await admin.query(lineStore.adminLines, {})).filter((one) => one.approved).map((one) => one.id)).toEqual(["x1"]);
  });

  test("only an admin", async () => {
    const { t } = await world({ drafts: false, finished: false });
    asAdmin(t);
    const notAdmin = { rule: "notAdmin", account: "Jun" };
    expect(await refusal(signedInAs(t, "Jun").mutation(lineStore.loadDrafts, {}))).toEqual(notAdmin);
    expect(await refusal(signedInAs(t, "Jun").mutation(lineStore.approveCheerLine, { id: "p01" }))).toEqual(notAdmin);
  });
});
