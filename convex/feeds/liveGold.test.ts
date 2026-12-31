// A game whose settled stats have no gold figures takes its gold leads from the live reading caught at
// 15:00, else 0, with an admin alert either way (spec/11, Live; Craig, 30 Dec 2026, #1353).
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { MS_PER_MINUTE } from "../../shared/time";
import { OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS, OE_GAME_1 } from "./fixtures/oe.fixture";
import { readWindow } from "./liveWindow";
import type { OeRow } from "./oraclesElixir";
import { replayWindow } from "./replay";

const GOLD_AT = LCK_2027.settings.scoring.player.goldLeadAt.atMinutes;
/** The fixture's year, so its games are this season's. */
const YEAR = Number(OE_GAME_1.teams[0].raw.year);
/** The feed's own id for game 1: not Oracle's Elixir's, so the reading is matched by its teams and start. */
const FEED_ID = "113475798006669000";

/** Game 1's rows with the gold figures left blank, as a file missing them sends them. */
const noGold = (rows: readonly OeRow[]) => rows.map((row) => (row.gameid === OE_GAME_1.gameId ? { ...row, golddiffat15: "" } : row));

async function season() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, { data: { ...LCK_2027, year: YEAR } });
  return t;
}
type Test = Awaited<ReturnType<typeof season>>;

/** Game 1 read live from before its start to its end, the feed's id its own. */
const watchedLive = (t: Test) =>
  t.run(async (ctx) => {
    const { _id } = (await ctx.db.query("seasons").unique())!;
    const reading = readWindow(null, replayWindow(OE_GAME_1, GOLD_AT), GOLD_AT);
    await ctx.db.insert("liveFrames", { esportsGameId: FEED_ID, season: _id, state: "finished", since: OE_GAME_1.startedAt - 30 * MS_PER_MINUTE, readAt: reading.lastFrameAt, reading });
  });

const load = (t: Test, rows: OeRow[]) => t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: OE_FIXTURE_LEAGUE });

/** Game 1's stored gold leads, by player name. */
const goldLeads = (t: Test) =>
  t.run(async (ctx) => {
    const game = (await ctx.db.query("games").withIndex("by_oeId", (q) => q.eq("oeId", OE_GAME_1.gameId)).unique())!;
    const stats = await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", game._id)).collect();
    const names = new Map(OE_GAME_1.players.map((p) => [p.participantId, p.playerName]));
    return Object.fromEntries(stats.map((s) => [names.get(s.participantId), s.goldLeadAt]));
  });

const goldAlerts = (t: Test) => t.run(async (ctx) => (await ctx.db.query("alerts").collect()).filter((a) => a.kind === "noGoldFigures"));

/** The file's own gold leads for game 1, by player name. */
const fileLeads = Object.fromEntries(OE_GAME_1.players.map((p) => [p.playerName, p.goldLeadAt]));

describe("a game whose stats have no gold figures (DA-1353)", () => {
  test("takes each gold lead from the live reading at 15:00, and an admin is told", async () => {
    const t = await season();
    await watchedLive(t);
    await load(t, noGold(OE_FIXTURE_ROWS));
    expect(await goldLeads(t)).toEqual(fileLeads);
    const [alert, ...more] = await goldAlerts(t);
    expect(more).toEqual([]);
    expect(alert!.names).toEqual([OE_GAME_1.gameId]);
    expect(alert!.message).toContain("From the live reading at 15:00");
    expect(alert!.message).not.toContain("a gold lead of 0");
  });

  test("with no live reading, every gold lead is 0, and an admin is told", async () => {
    const t = await season();
    await load(t, noGold(OE_FIXTURE_ROWS));
    expect(Object.values(await goldLeads(t))).toEqual(OE_GAME_1.players.map(() => null));
    const [alert] = await goldAlerts(t);
    expect(alert!.message).toContain(`No live reading at 15:00, so a gold lead of 0: ${OE_GAME_1.players.map((p) => p.playerName).join(", ")}.`);
  });

  test("a reading of another pair of teams is not this game's", async () => {
    const t = await season();
    await watchedLive(t);
    const other = "oe:team:another";
    await t.run(async (ctx) => {
      const row = (await ctx.db.query("liveFrames").unique())!;
      const reading = row.reading!;
      await ctx.db.patch(row._id, { reading: { ...reading, teams: reading.teams.map((team, i) => (i === 0 ? { ...team, teamId: other } : team)), players: reading.players.map((p) => (p.teamId === reading.teams[0]!.teamId ? { ...p, teamId: other, name: p.name.trim() } : p)) } });
    });
    await load(t, noGold(OE_FIXTURE_ROWS));
    expect(Object.values(await goldLeads(t))).toEqual(OE_GAME_1.players.map(() => null));
  });

  test("with the gold figures there, the file's stand and no admin is told", async () => {
    const t = await season();
    await watchedLive(t);
    await load(t, OE_FIXTURE_ROWS);
    expect(await goldLeads(t)).toEqual(fileLeads);
    expect(await goldAlerts(t)).toEqual([]);
  });
});
