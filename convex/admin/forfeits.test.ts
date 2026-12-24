import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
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

/** `world`'s gameweek 1, with DNS and BFX stored. */
async function forfeitWorld() {
  const stored = await world();
  await stored.t.run(async (ctx) => {
    for (const code of ["DNS", "BFX"]) await storeTeam(ctx, code);
  });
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
    await expect(asAdmin(t).mutation(api.admin.forfeits.enterForfeit, DNS_2_0)).rejects.toThrow("already entered");
    expect(await t.run((ctx) => ctx.db.query("series").withIndex("by_forfeitAt", (q) => q.eq("forfeitAt", DNS_2_0.at)).collect())).toHaveLength(1);
  });
});
