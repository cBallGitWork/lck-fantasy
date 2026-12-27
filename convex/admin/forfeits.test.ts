import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { world, type Row } from "../gameweeks/pointsStore.fixture";
import { refusal } from "../refusal.setup";
import { storeTeam } from "../world/teams.fixture";
import { signedInAs } from "../test.setup";
import { SPEC_FINAL_AFTER_MS } from "../world/world.fixture";
import { asAdmin } from "./access.setup";
import { SIM_SETTING } from "./clock";
import { MS_PER_HOUR } from "../../shared/time";

afterEach(() => vi.unstubAllEnvs());

/** BFX's five and a DNS flex, Rich and Sponge of KRX on the bench, and `coach`'s coach. */
const squad = (coach: "BFX" | "DNS"): Row[] => [
  ["top", "BFX", "top", "Clear"],
  ["jungle", "BFX", "jungle", "Raptor"],
  ["mid", "BFX", "mid", "VicLa", true],
  ["bot", "BFX", "bot", "Diable"],
  ["support", "BFX", "support", "Kellin"],
  ["flex", "DNS", "mid", "BuLLDoG"],
  ["coach", coach, "coach"],
  ["bench", "KRX", "top", "Rich"],
  ["bench", "KRX", "jungle", "Sponge"],
];

/** `world`'s gameweek 1, in play, with DNS and BFX stored. */
async function forfeitWorld() {
  const stored = await world();
  await stored.t.run(async (ctx) => {
    for (const code of ["DNS", "BFX"]) await storeTeam(ctx, code);
  });
  await patchGameweek(stored.t, stored.season, 1, { state: "live" });
  return stored;
}

/** DNS given a 2-0 over BFX in gameweek 1, after BRION v DRX. */
const DNS_2_0 = { competition: "LCK", winner: "DNS", loser: "BFX", winnerGames: 2, at: OE_GAME_1.startedAt + 6 * MS_PER_HOUR };

describe("a forfeit (SC-621; spec/05, The coach; Craig, 8 Dec 2026; #661)", () => {
  test("BFX can't field five and DNS is given a 2-0: DNS's coach scores 3 with no games, BFX's −1", async () => {
    const { t, season, entry } = await forfeitWorld();
    const ace = await entry("Ace", squad("BFX"));
    const bea = await entry("Bea", squad("DNS"));
    await asAdmin(t).mutation(api.admin.forfeits.enterForfeit, DNS_2_0);
    const week = (one: typeof ace) => t.action(internal.gameweeks.pointsStore.weekPointsOf, { season, gameweek: 1, entry: one });
    const coach = async (one: typeof ace) => (await week(one)).mine!.picks.find((pick) => pick.pick.role === "coach")!;
    expect(await coach(ace)).toMatchObject({ pick: { team: "BFX" }, series: [{ games: [], points: -1 }], points: -1 });
    expect(await coach(bea)).toMatchObject({ pick: { team: "DNS" }, series: [{ games: [], points: 3 }], points: 3 });
  });

  test("both teams' players played no game: they score nothing and the bench comes on for them", async () => {
    const { t, season, entry } = await forfeitWorld();
    const ace = await entry("Ace", squad("BFX"));
    await asAdmin(t).mutation(api.admin.forfeits.enterForfeit, DNS_2_0);
    // The bench comes on once the week is final.
    await patchGameweek(t, season, 1, { state: "final" });
    const week = await t.action(internal.gameweeks.pointsStore.weekPointsOf, { season, gameweek: 1, entry: ace });
    for (const handle of ["Clear", "VicLa", "BuLLDoG"]) expect(week.mine!.picks.find((pick) => pick.pick.handle === handle)).toMatchObject({ series: [], points: 0 });
    // Rich 4 comes on for Clear and Sponge 2 for Raptor; VicLa, Captain, takes nothing; the coach −1.
    expect(week.mine!.total).toBe(4 + 2 - 1);
  });

  test("entered before it was due to start, it ends then and scores 3 hours later, as any series does", async () => {
    const { t, season, entry } = await forfeitWorld();
    const bea = await entry("Bea", squad("DNS"));
    await asAdmin(t).mutation(api.admin.forfeits.enterForfeit, DNS_2_0);
    vi.stubEnv(SIM_SETTING, "true");
    const coachAt = async (at: number) => {
      await t.mutation(internal.admin.clock.startSimClock, { at });
      const week = await t.action(internal.gameweeks.pointsStore.weekPointsOf, { season, gameweek: 1, entry: bea });
      return week.mine!.picks.find((pick) => pick.pick.role === "coach")!.points;
    };
    expect(await coachAt(DNS_2_0.at + SPEC_FINAL_AFTER_MS - 1)).toBe(0);
    expect(await coachAt(DNS_2_0.at + SPEC_FINAL_AFTER_MS)).toBe(3);
  });

  test("only an admin enters one, and only once", async () => {
    const { t } = await forfeitWorld();
    asAdmin(t);
    expect(await refusal(signedInAs(t, "manager").mutation(api.admin.forfeits.enterForfeit, DNS_2_0))).toEqual({ rule: "notAdmin", account: "manager" });
    await asAdmin(t).mutation(api.admin.forfeits.enterForfeit, DNS_2_0);
    expect(await refusal(asAdmin(t).mutation(api.admin.forfeits.enterForfeit, DNS_2_0))).toEqual({ rule: "seriesIn", winner: "DNS", loser: "BFX" });
    // Its schedule moved an hour, it is still the same series.
    expect(await refusal(asAdmin(t).mutation(api.admin.forfeits.enterForfeit, { ...DNS_2_0, at: DNS_2_0.at + MS_PER_HOUR }))).toMatchObject({ rule: "seriesIn" });
    expect(await t.run((ctx) => ctx.db.query("series").withIndex("by_forfeitAt", (q) => q.eq("forfeitAt", DNS_2_0.at)).collect())).toHaveLength(1);
  });
});

describe("the forfeits an admin can enter (#1015; AC-895, AC-896)", () => {
  const LCK = { competition: "LCK" };

  /** Lists a series on the league's schedule in `season`, `hours` after BRION v DRX starts. */
  const list = (t: Awaited<ReturnType<typeof forfeitWorld>>["t"], season: Id<"seasons">, teams: (string | null)[], hours: number, bestOf?: number) =>
    t.run((ctx) =>
      ctx.db.insert("scheduledSeries", { season, matchId: `${teams.join("-")}-${hours}`, teams, startsAt: OE_GAME_1.startedAt + hours * MS_PER_HOUR, bestOf, games: [], state: "toCome", started: [] }),
    );

  /** The world's schedule: DNS v BFX as `DNS_2_0` has it, the played series, and one with a team not known. */
  async function listedWorld() {
    const stored = await forfeitWorld();
    await list(stored.t, stored.season, ["DNS", "BFX"], 6, 3);
    await list(stored.t, stored.season, ["KRX", "BRO"], 0, 3);
    await list(stored.t, stored.season, ["DNS", null], 30, 3);
    return stored;
  }

  test("a series is listed by its teams, start and length until it has a result; one played, or with a team not known, isn't", async () => {
    const { t } = await listedWorld();
    const admin = asAdmin(t);
    expect(await admin.query(api.admin.forfeits.forfeits, LCK)).toEqual({ season: "LCK 2027", series: [{ matchId: "DNS-BFX-6", teams: ["DNS", "BFX"], startsAt: DNS_2_0.at, bestOf: 3 }], more: false });
    await admin.mutation(api.admin.forfeits.enterForfeit, DNS_2_0);
    expect((await admin.query(api.admin.forfeits.forfeits, LCK)).series).toEqual([]);
  });

  test("a series whose games are stored can't be forfeited too", async () => {
    const { t } = await listedWorld();
    const played = { competition: "LCK", winner: "KRX", loser: "BRO", winnerGames: 2, at: OE_GAME_1.startedAt - MS_PER_HOUR };
    expect(await refusal(asAdmin(t).mutation(api.admin.forfeits.enterForfeit, played))).toEqual({ rule: "seriesIn", winner: "KRX", loser: "BRO" });
  });

  test("a final week's series isn't listed, and its forfeit is refused: its points never move (spec/11, Final)", async () => {
    const { t, season } = await listedWorld();
    await patchGameweek(t, season, 1, { state: "final" });
    expect((await asAdmin(t).query(api.admin.forfeits.forfeits, LCK)).series.map((one) => one.matchId)).not.toContain("DNS-BFX-6");
    expect(await refusal(asAdmin(t).mutation(api.admin.forfeits.enterForfeit, DNS_2_0))).toEqual({ rule: "weekFinal" });
  });

  test("a long schedule is cut to 30, the earliest first, and only an admin reads it", async () => {
    const { t, season } = await listedWorld();
    for (let i = 0; i < 40; i++) await list(t, season, ["T1", "GEN"], 40 + i, 3);
    const { series, more } = await asAdmin(t).query(api.admin.forfeits.forfeits, LCK);
    expect(more).toBe(true);
    // 30 read, the played one and the one with a team not known among them.
    expect(series).toHaveLength(28);
    expect(series[0]!.matchId).toBe("DNS-BFX-6");
    expect(await refusal(signedInAs(t, "manager").query(api.admin.forfeits.forfeits, LCK))).toMatchObject({ rule: "notAdmin" });
  });
});
