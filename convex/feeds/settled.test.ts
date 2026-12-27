import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { asAdmin } from "../admin/access.setup";
import { refusal } from "../refusal.setup";
import schema from "../schema";
import { modules, signedInAs } from "../test.setup";
import { LCK } from "../world/season.fixture";

afterEach(() => vi.unstubAllEnvs());

const ID = "1hnpbrUpBMS1TZI7IovfpKeZfWJH1Aptm";
const COMPETITION = { competition: LCK.competition };

async function world() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, {});
  const admin = asAdmin(t);
  return { t, set: (file: string) => admin.mutation(api.feeds.settled.setOeFile, { ...LCK, file }), read: () => admin.query(api.feeds.settled.oeFile, COMPETITION) };
}

describe("the season's stats file (spec/11, Final; #1016; AC-900 to AC-902)", () => {
  test("none is set at first; a whole Drive link stores its id, and a new id takes its place", async () => {
    const { set, read } = await world();
    expect(await read()).toEqual({ season: { label: "LCK 2027", year: 2027 }, driveId: null });
    await set(`https://drive.google.com/file/d/${ID}/view?usp=sharing`);
    expect((await read()).driveId).toBe(ID);
    const next = ID.replace("1h", "2h");
    await set(` ${next} `);
    expect((await read()).driveId).toBe(next);
  });

  test("an empty value or one with no file in it is refused, and the file set stays", async () => {
    const { set, read } = await world();
    await set(ID);
    for (const file of ["", "  ", "2027", `https://drive.google.com/drive/folders/${ID}`]) expect(await refusal(set(file))).toEqual({ rule: "notDriveFile" });
    expect((await read()).driveId).toBe(ID);
  });

  test("only an admin reads or sets it", async () => {
    const { t, read } = await world();
    const manager = signedInAs(t, "manager");
    expect(await refusal(manager.query(api.feeds.settled.oeFile, COMPETITION))).toEqual({ rule: "notAdmin", account: "manager" });
    expect(await refusal(manager.mutation(api.feeds.settled.setOeFile, { ...LCK, file: ID }))).toEqual({ rule: "notAdmin", account: "manager" });
    expect(await refusal(t.mutation(api.feeds.settled.setOeFile, { ...LCK, file: ID }))).toEqual({ rule: "signedOut" });
    expect((await read()).driveId).toBeNull();
  });

  test("a competition with no season has no file to set", async () => {
    const t = convexTest(schema, modules);
    expect(await asAdmin(t).query(api.feeds.settled.oeFile, COMPETITION)).toEqual({ season: null, driveId: null });
  });
});
