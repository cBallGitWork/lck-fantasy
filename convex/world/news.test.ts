// A player's or a coach's news as an admin writes it (spec/12, News; Craig, 28 Dec 2026).
import { afterEach, describe, expect, test, vi } from "vitest";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";
import { api, internal } from "../_generated/api";
import { asAdmin } from "../admin/access.setup";
import { SIM_SETTING } from "../admin/clock";
import { OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { world } from "../gameweeks/pointsStore.fixture";
import { refusal } from "../refusal.setup";
import { signedInAs } from "../test.setup";
import { LCK } from "./season.fixture";
import type { NewNews } from "./news";

afterEach(() => vi.unstubAllEnvs());

const START = OE_GAME_1.startedAt;
const PICK = { id: "Clozer", teamId: "BRO", role: "mid" } as const;
const COACH = { id: "KRX", teamId: "KRX", role: "coach" } as const;
/** BRO v KRX, `world`'s one series. */
const FLAG = { teams: ["BRO", "KRX"], startsAt: START };
const BENCHED: NewNews = { pick: PICK, line: " Benched for the Wednesday series ", flag: FLAG };

/** `world` on the sim, its clock just before its series. */
async function setUp() {
  const w = await world();
  vi.stubEnv(SIM_SETTING, "true");
  await w.t.mutation(internal.admin.clock.startSimClock, { at: START - 1 });
  const admin = asAdmin(w.t);
  const list = () => w.t.query(api.world.news.newsList, LCK);
  const set = (news: NewNews, competition = LCK.competition) => admin.mutation(api.world.news.setNews, { competition, news });
  const setClock = (now: number) => w.t.run(async (ctx) => ctx.db.patch((await ctx.db.query("simClock").unique())!._id, { now }));
  return { ...w, admin, list, set, setClock };
}

describe("news (spec/12, News)", () => {
  test("an admin writes a player's line and flag, trimmed, then changes it, then clears it", async () => {
    const { admin, list, set } = await setUp();
    await set(BENCHED);
    expect(await list()).toEqual([{ key: "player:Clozer", pick: PICK, line: "Benched for the Wednesday series", flag: FLAG }]);
    await set({ pick: PICK, line: "Back for the weekend" });
    expect(await list()).toEqual([{ key: "player:Clozer", pick: PICK, line: "Back for the weekend" }]);
    await admin.mutation(api.world.news.clearNews, { competition: LCK.competition, pick: PICK });
    expect(await list()).toEqual([]);
  });

  test("a coach has news as a player does", async () => {
    const { list, set } = await setUp();
    await set({ pick: COACH, line: "Out for Wednesday's series", flag: FLAG });
    expect(await list()).toEqual([{ key: "coach:KRX", pick: COACH, line: "Out for Wednesday's series", flag: FLAG }]);
  });

  test("the flag ends once its series is played; the line stays", async () => {
    const { list, set, setClock } = await setUp();
    await set(BENCHED);
    await setClock(START + MS_PER_HOUR);
    expect((await list())[0]?.flag).toEqual(FLAG);
    await setClock(START + MS_PER_DAY);
    expect(await list()).toEqual([{ key: "player:Clozer", pick: PICK, line: "Benched for the Wednesday series" }]);
  });

  test("no line, a team of another region or a series not his team's is refused", async () => {
    const { set } = await setUp();
    expect(await refusal(set({ ...BENCHED, line: "  " }))).toEqual({ rule: "noLine" });
    expect(await refusal(set({ ...BENCHED, pick: { id: "Caps", teamId: "G2", role: "mid" }, flag: undefined }))).toEqual({ rule: "notInRegion" });
    expect(await refusal(set({ ...BENCHED, flag: { teams: ["T1", "KRX"], startsAt: START } }))).toEqual({ rule: "notHisSeries" });
  });

  test("a flag for a series not on the schedule is refused, as it would never show or end", async () => {
    const { list, set } = await setUp();
    expect(await refusal(set({ ...BENCHED, flag: { ...FLAG, startsAt: START + MS_PER_DAY } }))).toEqual({ rule: "noSuchSeries" });
    expect(await list()).toEqual([]);
  });

  test("a manager who isn't an admin can't write news", async () => {
    const { t } = await setUp();
    const me = signedInAs(t, "manager-account");
    expect(await refusal(me.mutation(api.world.news.setNews, { competition: LCK.competition, news: BENCHED }))).toMatchObject({ rule: "notAdmin" });
  });
});
