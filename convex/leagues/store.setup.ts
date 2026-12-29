// The leagues store's test world: an LCK season, two teams, managers entered into their leagues.
// Multi-dotted, as test.setup.ts, so Convex never deploys it.
import { convexTest } from "convex-test";
import type { FunctionArgs, FunctionReturnType } from "convex/server";
import { api, internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { gameweekOf } from "../gameweeks/gameweek";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import schema from "../schema";
import { modules, signedInAs } from "../test.setup";
import { LCK_2027, type SeasonFile } from "../world/season";
import { MADE_UP_2027 } from "../world/season.fixture";
import { storeTeam } from "../world/teams.fixture";
import { MS_PER_HOUR } from "../../shared/time";
import type { Standings } from "./standings";
import { OFF_TABLE_PAGE } from "./tables";

export const store = internal.leagues.store;
const page = api.leagues.page;

/** The test world, typed by the schema, so a run reads its tables and indexes. */
export type T = Awaited<ReturnType<typeof world>>["t"];

/** data/lck's 2027 season on the made-up prices, every deadline still to come whatever the date the
 *  test runs on; `transactionLimits` as convexTest takes them. */
export async function world({ transactionLimits = false }: Pick<Parameters<typeof convexTest>[0], "transactionLimits"> = {}) {
  const t = convexTest({ schema, modules, transactionLimits });
  const [t1, gen] = await t.run(async (ctx) => [
    await storeTeam(ctx, "T1"),
    await storeTeam(ctx, "GEN", "Gen.G"),
  ]);
  const lck = await t.mutation(internal.world.season.loadSeason, { data: MADE_UP_2027 });
  await passDeadlines(t, 0);
  return { t, t1, gen, lck };
}

/** Every league's tables kept now, as the job that finishes gameweeks keeps them, so each league's size reads its members. */
export async function keepAllTables(t: T): Promise<void> {
  for (const league of await t.run((ctx) => ctx.db.query("leagues").collect())) await t.action(internal.leagues.tableStore.keepLeagueTables, { league: league._id });
}

/** A league's table as its page shows it: its tables kept first, as the job that stores points keeps them, then page 1
 *  read by `reader`, without what a page adds round the rows. */
export async function tableOf(t: T, reader: Pick<T, "query">, args: FunctionArgs<typeof api.leagues.tablePage.leagueTablePage>): Promise<Standings | null> {
  const league = await t.run(async (ctx) => ctx.db.normalizeId("leagues", args.league));
  if (league !== null) await t.action(internal.leagues.tableStore.keepLeagueTables, { league });
  const read = await reader.query(api.leagues.tablePage.leagueTablePage, { ...args, page: 1 });
  return read && { league: read.league, week: read.week, rows: read.rows };
}

/** A league's members off its table, every page `reader` reads of them, `numItems` a page, as Remove a manager reads them (#1169). */
export async function everyOffTable(reader: Pick<T, "query">, args: Omit<FunctionArgs<typeof api.leagues.page.membersOffTable>, "paginationOpts">, numItems = OFF_TABLE_PAGE) {
  const off = [];
  for (let cursor: string | null = null; ; ) {
    const read: FunctionReturnType<typeof page.membersOffTable> = await reader.query(page.membersOffTable, { ...args, paginationOpts: { numItems, cursor } });
    off.push(...read.page);
    if (read.isDone) return off;
    cursor = read.continueCursor;
  }
}

/** An entry's stored gameweek, the last the week waited for: its points, level with everyone on the tie chain's steps. */
export const storeWeek = (t: T, entry: Id<"entries">, gameweek: number, points: number) =>
  t.run(async (ctx) => {
    const { season } = (await ctx.db.get(entry))!;
    await ctx.db.insert("entryGameweeks", { season, entry, gameweek, points, hitPoints: 0, state: "final", transfers: 0, captainPoints: 0, teamValue: 0 });
    await ctx.db.patch((await gameweekOf(ctx, season, gameweek))._id, { pointsIn: true });
  });

/** Gameweeks up to `last` final, the rest to come. */
export const finalUpTo = (t: T, last: number) =>
  t.run(async (ctx) => {
    for (const gameweek of await ctx.db.query("gameweeks").collect()) await ctx.db.patch(gameweek._id, { state: gameweek.number <= last ? "final" : "toCome" });
  });

/** Every season's deadlines an hour apart, gameweeks up to `last` in the past and the rest to come:
 *  `last` is the current gameweek. */
export async function passDeadlines(t: T, last: number): Promise<void> {
  await t.run(async (ctx) => {
    for (const gameweek of await ctx.db.query("gameweeks").collect()) {
      await ctx.db.patch(gameweek._id, { deadline: Date.now() + (gameweek.number - last - 0.5) * MS_PER_HOUR });
    }
  });
}

/** A made-up LEC season beside the LCK's: euros, Spring and Summer, an Overall that stays whole. */
export const LEC_2027: SeasonFile = {
  ...LCK_2027,
  competition: { name: "LEC", region: "EMEA", timeZone: "Europe/Berlin", currency: "€" },
  splits: [
    { number: 1, name: "Spring" },
    { number: 2, name: "Summer" },
  ],
  settings: { ...LCK_2027.settings, overallSplits: false },
};

/** A manager and their entry, in no league yet: in `season`, the first stored when not given. */
export const newEntry = (t: T, teamName: string, country: string, favouriteTeam: Id<"teams">, season?: Id<"seasons">) =>
  t.run(async (ctx) => {
    const agreed = { at: 0, version: "test" };
    const manager = await ctx.db.insert("managers", { account: `account-${teamName}`, country, agreed });
    return ctx.db.insert("entries", {
      manager,
      season: season ?? (await ctx.db.query("seasons").first())!._id,
      teamName,
      favouriteTeam,
      firstGameweek: 1,
      bank: 0,
    });
  });

/** The world signed in as the entry's account: every league call reads the caller from the sign-in. */
export async function as(t: T, entry: Id<"entries">) {
  const account = await t.run(async (ctx) => (await ctx.db.get((await ctx.db.get(entry))!.manager))!.account);
  return signedInAs(t, account);
}

/** The Leagues page's private league calls, as the entry's account makes them in the entry's season. */
export async function onPage(t: T, entry: Id<"entries">) {
  const caller = await as(t, entry);
  const season = await t.run(async (ctx) => {
    const { competition, year } = (await ctx.db.get((await ctx.db.get(entry))!.season))!;
    return { competition: (await ctx.db.get(competition))!.name, year };
  });
  return {
    create: (name: string, startGameweek: number) => caller.mutation(page.createLeague, { ...season, name, startGameweek }),
    join: (code: string) => caller.mutation(page.joinLeague, { ...season, code }),
    rename: (league: Id<"leagues">, name: string) => caller.mutation(page.renameLeague, { ...season, league, name }),
    remove: (league: Id<"leagues">, member: Id<"entries">) => caller.mutation(page.removeFromLeague, { ...season, league, member }),
    delete: (league: Id<"leagues">) => caller.mutation(page.deleteLeague, { ...season, league }),
    leave: (league: Id<"leagues">) => caller.mutation(page.leaveLeague, { ...season, league }),
  };
}

/** The same manager's entry in another season, entered into its three leagues. */
export async function secondEntry(t: T, first: Id<"entries">, season: Id<"seasons">, teamName: string, favouriteTeam: Id<"teams">) {
  const entry = await t.run(async (ctx) => {
    const { manager } = (await ctx.db.get(first))!;
    return ctx.db.insert("entries", { manager, season, teamName, favouriteTeam, firstGameweek: 1, bank: 0 });
  });
  await (await as(t, entry)).mutation(store.enterAutoLeagues, { entry });
  return entry;
}

/** A signed-up manager's entry, entered into its three leagues. */
export async function entryOf(t: T, teamName: string, country: string, favouriteTeam: Id<"teams">) {
  const entry = await newEntry(t, teamName, country, favouriteTeam);
  await (await as(t, entry)).mutation(store.enterAutoLeagues, { entry });
  return entry;
}

/** Moves the deadline of the entry's first gameweek an hour into the past. */
export async function passFirstDeadline(t: T, entry: Id<"entries">): Promise<void> {
  const { season, firstGameweek } = await t.run(async (ctx) => (await ctx.db.get(entry))!);
  await patchGameweek(t, season, firstGameweek, { deadline: Date.now() - MS_PER_HOUR });
}

export const kinds = async (t: T, entry: Id<"entries">) =>
  (await (await as(t, entry)).query(store.leaguesOf, { entry })).map((l) => (l.kind === "private" ? l.name : l.kind));

export const make = async (t: T, entry: Id<"entries">, name = "Pub League", startGameweek = 1) =>
  (await onPage(t, entry)).create(name, startGameweek);

/** A season's settings with `changes` over them, as Craig would tune them in its data; one changed to
 *  undefined is taken out. */
export const patchSettings = (t: T, season: Id<"seasons">, changes: Partial<Doc<"seasons">["settings"]>) =>
  t.run(async (ctx) => {
    const { settings } = (await ctx.db.get(season))!;
    await ctx.db.patch(season, { settings: { ...settings, ...changes } });
  });

/** The season's private league cap and size. */
export const setLeagueCaps = (t: T, season: Id<"seasons">, privateLeagueCap: number, privateLeagueSize: number | null) =>
  patchSettings(t, season, { privateLeagueCap, privateLeagueSize });
