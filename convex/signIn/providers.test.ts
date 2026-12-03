// Which sign-ins are open (Craig, 2 Dec 2026): none until the keys are set, then each provider whose two are.
import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import schema from "../schema";
import { modules } from "../test.setup";
import { CONVEX_AUTH_SETTINGS, providerSettings } from "./providers";

const setAll = (settings: readonly string[]) => settings.forEach((setting) => vi.stubEnv(setting, "set"));
const open = () => convexTest(schema, modules).query(api.signIn.providers.signInOpen, {});

describe("sign-in opens as its keys are set", () => {
  afterEach(() => vi.unstubAllEnvs());

  test("names Auth.js's settings: AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET, the same for Discord", () => {
    expect(providerSettings("google")).toEqual(["AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET"]);
    expect(providerSettings("discord")).toEqual(["AUTH_DISCORD_ID", "AUTH_DISCORD_SECRET"]);
  });

  test("with no keys set, neither Google nor Discord is open", async () => {
    expect(await open()).toEqual([]);
  });

  test("Google's two keys open Google only; Discord waits for its own", async () => {
    setAll([...CONVEX_AUTH_SETTINGS, ...providerSettings("google")]);
    expect(await open()).toEqual(["google"]);
  });

  test("an empty key is no key: Google with its secret blank stays shut", async () => {
    setAll([...CONVEX_AUTH_SETTINGS, ...providerSettings("discord")]);
    vi.stubEnv("AUTH_GOOGLE_ID", "set");
    vi.stubEnv("AUTH_GOOGLE_SECRET", "");
    expect(await open()).toEqual(["discord"]);
  });

  test("all four keys open both, once Convex Auth's own settings are there too", async () => {
    setAll([...providerSettings("google"), ...providerSettings("discord")]);
    expect(await open()).toEqual([]);
    setAll(CONVEX_AUTH_SETTINGS);
    expect(await open()).toEqual(["google", "discord"]);
  });
});
