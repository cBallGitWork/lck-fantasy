import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { asAdmin } from "../admin/access.setup";
import { refusal } from "../refusal.setup";
import schema from "../schema";
import { modules, signedInAs } from "../test.setup";
import type { NewStream } from "./streams";

afterEach(() => vi.unstubAllEnvs());

const LCK_EN: NewStream = { name: "LCK", language: "English", lang: "en", platform: "Twitch", channel: "lck", official: true };
const CAEDREL: NewStream = { name: "Caedrel", language: "English", lang: "en", platform: "Twitch", channel: "caedrel", official: false };
const LCK_KO: NewStream = { name: "LCK", language: "한국어", lang: "ko", platform: "YouTube", channel: "UCabcdefghijklmnopqrstuv", official: true };

const setUp = () => {
  const t = convexTest(schema, modules);
  const admin = asAdmin(t);
  const list = (competition = "LCK") => t.query(api.world.streams.streamList, { competition });
  const add = (stream: NewStream, competition = "LCK") => admin.mutation(api.world.streams.addStream, { competition, stream });
  return { t, admin, list, add };
};

describe("a competition's streams (spec/12, Live)", () => {
  test("an admin adds streams, each at the end of its competition's list, and the LEC's list never shows the LCK's", async () => {
    const { list, add } = setUp();
    await add(LCK_EN);
    await add(LCK_KO);
    await add({ ...CAEDREL, channel: " caedrel " }, "LEC");
    expect((await list()).map((s) => [s.name, s.language, s.platform, s.channel])).toEqual([
      ["LCK", "English", "Twitch", "lck"],
      ["LCK", "한국어", "YouTube", "UCabcdefghijklmnopqrstuv"],
    ]);
    expect((await list("LEC")).map((s) => [s.name, s.channel])).toEqual([["Caedrel", "caedrel"]]);
  });

  test("an admin edits a stream in its place, and removes one", async () => {
    const { admin, list, add } = setUp();
    const en = (await add(LCK_EN)) as Id<"streams">;
    const caedrel = (await add(CAEDREL)) as Id<"streams">;
    await admin.mutation(api.world.streams.editStream, { id: en, stream: { ...LCK_EN, platform: "YouTube", channel: "UCabcdefghijklmnopqrstuv" } });
    expect((await list()).map((s) => [s.name, s.platform])).toEqual([
      ["LCK", "YouTube"],
      ["Caedrel", "Twitch"],
    ]);
    await admin.mutation(api.world.streams.removeStream, { id: caedrel });
    expect((await list()).map((s) => s.name)).toEqual(["LCK"]);
  });

  test("a stream with no name, no language or a channel its platform can't embed is refused", async () => {
    const { add } = setUp();
    expect(await refusal(add({ ...CAEDREL, name: " " }))).toEqual({ rule: "noName" });
    expect(await refusal(add({ ...CAEDREL, lang: "" }))).toEqual({ rule: "noLanguage" });
    expect(await refusal(add({ ...CAEDREL, channel: "twitch.tv/caedrel" }))).toEqual({ rule: "badChannel", platform: "Twitch" });
    expect(await refusal(add({ ...LCK_KO, channel: "@LCK" }))).toEqual({ rule: "badChannel", platform: "YouTube" });
  });

  test("a manager who isn't an admin can't change the list", async () => {
    const { t } = setUp();
    const me = signedInAs(t, "manager-account");
    expect(await refusal(me.mutation(api.world.streams.addStream, { competition: "LCK", stream: LCK_EN }))).toMatchObject({ rule: "notAdmin" });
  });
});
