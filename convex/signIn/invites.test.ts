import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { LCK_2027, LEC_2027, type SeasonFile } from "../world/season";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { refusal } from "../refusal.setup";
import { signedInAs } from "../test.setup";
import { INVITE_CAP } from "./invites";
import type { SaveRefusal } from "./store";
import { season, stored, world } from "./store.setup";
import { LCK } from "../world/season.fixture";
import { storeTeam } from "../world/teams.fixture";

describe("a closed test signs up only those Craig invites (spec/10, The road to launch, step 2)", () => {
  const invites = internal.signIn.invites;
  /** The season, run as a closed test, under `competition`'s name. */
  const closed = (competition = LCK.competition): SeasonFile => {
    const data = season();
    return { ...data, competition: { ...data.competition, name: competition }, settings: { ...data.settings, signUpOpen: false } };
  };

  beforeEach(() => void vi.stubEnv("SITE_URL", "https://flol.example"));
  afterEach(() => void vi.unstubAllEnvs());

  test("an unused invite's link signs up, any case, and the invite shows as used", async () => {
    const { t, save, hasTeam } = await world(closed());
    const { code } = await t.mutation(invites.makeInvite, { for: "Sam from Discord" });
    expect(await t.query(invites.invites, {})).toEqual([{ for: "Sam from Discord", link: `https://flol.example/invite/${code}`, usedAt: null }]);
    await save({ invite: code.toLowerCase() });
    expect(await hasTeam()).toBe(true);
    expect((await t.query(invites.invites, {}))[0]!.usedAt).toEqual(expect.any(Number));
  });

  test("making one gives the personal link to send; with no site address set it says so and makes none", async () => {
    const { t } = await world(closed());
    const { code, link } = await t.mutation(invites.makeInvite, { for: "Sam" });
    expect(link).toBe(`https://flol.example/invite/${code}`);
    vi.stubEnv("SITE_URL", "");
    await expect(t.mutation(invites.makeInvite, { for: "Jo" })).rejects.toThrow("SITE_URL is empty");
    vi.stubEnv("SITE_URL", "https://flol.example");
    expect(await t.query(invites.invites, {})).toHaveLength(1);
  });

  test("January's two tests, the LEC's Winter split and the LCK Cup, are by invite only (#741)", () => {
    expect(LEC_2027.settings.signUpOpen).toBe(false);
    expect(LCK_2027.settings.signUpOpen).toBe(false);
  });

  test("with no invite, or a code that isn't one, sign-up is closed and nothing is stored", async () => {
    const { t, save } = await world(closed());
    expect(await refusal<SaveRefusal>(save())).toEqual({ rule: "closed" });
    expect(await refusal<SaveRefusal>(save({ invite: "NOPE-NOPE" }))).toEqual({ rule: "noInvite", code: "NOPE-NOPE" });
    expect(await stored(t)).toEqual({ managers: [], entries: [], picks: [] });
  });

  test("an open season signs up anyone and ignores an invite code", async () => {
    const { save, hasTeam } = await world();
    await save({ invite: "NOPE-NOPE" });
    expect(await hasTeam()).toBe(true);
  });

  test("an invite someone else used turns a second person away", async () => {
    const { t, save } = await world(closed());
    const { code } = await t.mutation(invites.makeInvite, { for: "Sam" });
    await save({ invite: code });
    expect(await refusal<SaveRefusal>(save({ invite: code, account: "jo" }))).toEqual({ rule: "inviteUsed" });
  });

  test("Delete account frees its invite: the same person gets back in on a new account, and a second still can't (#1180)", async () => {
    const { t, save, hasTeam } = await world(closed());
    const { code } = await t.mutation(invites.makeInvite, { for: "Sam from Discord" });
    await save({ account: "sam", invite: code });
    await signedInAs(t, "sam").mutation(api.settings.page.deleteAccount, {});
    const [invite] = await t.run((ctx) => ctx.db.query("invites").collect());
    expect(invite!.used).toBeUndefined();
    await save({ account: "sam-again", invite: code });
    expect(await hasTeam(LCK, "sam-again")).toBe(true);
    expect(await refusal<SaveRefusal>(save({ invite: code, account: "jo" }))).toEqual({ rule: "inviteUsed" });
  });

  test("one invite lets its person into both regions' tests", async () => {
    const { t, save, hasTeam } = await world(closed());
    await t.mutation(internal.world.season.loadSeason, { data: closed("LEC") });
    const { code } = await t.mutation(invites.makeInvite, { for: "Sam" });
    await save({ invite: code });
    const g2 = await t.run((ctx) => storeTeam(ctx, "G2"));
    await save({ competition: "LEC", favouriteTeam: g2 });
    expect(await hasTeam({ competition: "LEC", year: 2027 })).toBe(true);
  });

  test("someone already let in uses up nobody else's invite", async () => {
    const { t, save, hasTeam } = await world(closed());
    await t.mutation(internal.world.season.loadSeason, { data: closed("LEC") });
    const { code: sams } = await t.mutation(invites.makeInvite, { for: "Sam" });
    const { code: jos } = await t.mutation(invites.makeInvite, { for: "Jo" });
    await save({ account: "sam", invite: sams });
    const g2 = await t.run((ctx) => storeTeam(ctx, "G2"));
    await save({ account: "sam", invite: jos, competition: "LEC", favouriteTeam: g2 });
    expect(await t.query(invites.invites, {})).toMatchObject([{ for: "Sam", usedAt: expect.any(Number) }, { for: "Jo", usedAt: null }]);
    await save({ account: "jo", invite: jos });
    expect(await hasTeam(LCK, "jo")).toBe(true);
  });

  test("a refused Save leaves the invite unused", async () => {
    const { t, save } = await world(closed());
    const { code } = await t.mutation(invites.makeInvite, { for: "Sam" });
    await refusal(save({ invite: code, teamName: " " }));
    expect((await t.query(invites.invites, {}))[0]!.usedAt).toBeNull();
  });

  test(`Craig makes up to the cap's ${INVITE_CAP} invites, then no more`, async () => {
    const { t } = await world(closed());
    for (let i = 0; i < INVITE_CAP; i++) await t.mutation(invites.makeInvite, { for: `Tester ${i}` });
    await expect(t.mutation(invites.makeInvite, { for: "One too many" })).rejects.toThrow(`All ${INVITE_CAP} invites are made`);
  });
});
