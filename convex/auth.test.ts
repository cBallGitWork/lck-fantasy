// The sign-ins' setup: Discord's sender is expected, or its sign-in fails at the last step (8 Dec 2026), and a Discord
// account with no verified email is turned away, and a sign-in lasts until Sign out.
import type { DiscordProfile } from "@auth/core/providers/discord";
import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { convexTest } from "convex-test";
import { MS_PER_DAY } from "../shared/time";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { DISCORD_ISSUER, discordProfile, PROVIDERS, UNVERIFIED_DISCORD } from "./auth";
import schema from "./schema";
import { modules } from "./test.setup";

describe("sign-in providers", () => {
  test("Discord expects https://discord.com as the sender of its reply", () => {
    const discord = PROVIDERS.find((provider) => typeof provider !== "function" && provider.id === "discord");
    expect(discord).toMatchObject({ issuer: DISCORD_ISSUER });
    expect(DISCORD_ISSUER).toBe("https://discord.com");
  });
});

describe("what a sign-in keeps (docs/legal/privacy.md)", () => {
  /** A sign-in's last step, as Convex Auth runs it once `provider` has sent the person back. */
  async function signedIn(t: ReturnType<typeof convexTest>, provider: string) {
    await t.run((ctx) => ctx.db.insert("authVerifiers", { signature: "sent" }));
    const profile = { email: "minji@example.com", name: "Minji Kim", image: "https://example.com/minji.png" };
    await t.mutation(internal.auth.store, { args: { type: "userOAuth", provider, providerAccountId: `${provider}-1`, profile, signature: "sent" } });
    return t.run((ctx) => ctx.db.query("users").collect());
  }

  test.each(["google", "discord"])("%s's name and picture aren't kept, the email is", async (provider) => {
    const users = await signedIn(convexTest(schema, modules), provider);
    expect(users).toHaveLength(1);
    expect(users[0]).toMatchObject({ email: "minji@example.com" });
    expect(users[0]).not.toHaveProperty("name");
    expect(users[0]).not.toHaveProperty("image");
  });

  test("an account saved with them loses both at its next sign-in", async () => {
    const t = convexTest(schema, modules);
    const [before] = await signedIn(t, "google");
    await t.run((ctx) => ctx.db.patch(before!._id, { name: "Minji Kim", image: "https://example.com/minji.png" }));
    const [after, ...others] = await signedIn(t, "google");
    expect(others).toEqual([]);
    expect(after!._id).toBe(before!._id);
    expect(after).not.toHaveProperty("name");
    expect(after).not.toHaveProperty("image");
  });
});

// spec/09-onboarding.md (Signing in again): "A Discord account with no verified email can't sign up", and "One email is one
// account, whichever way in" (Craig, 8 Dec 2026).
describe("a Discord account's email", () => {
  const minji = { id: "8213", username: "minji", global_name: "Minji", discriminator: "0", avatar: null, email: "minji@example.com" } as DiscordProfile;
  const tokens = { access_token: "token", token_type: "bearer" as const };

  test("verified: it signs in with that email, verified, so it opens the account already holding it", () => {
    expect(discordProfile({ ...minji, verified: true }, tokens)).toMatchObject({ id: "8213", email: "minji@example.com", emailVerified: true });
  });

  test("not verified: it can't sign in, so it never makes an account or takes another's", () => {
    expect(() => discordProfile({ ...minji, verified: false }, tokens)).toThrow(UNVERIFIED_DISCORD);
  });

  test("the sign-in uses that check", () => {
    const discord = PROVIDERS.find((provider) => typeof provider !== "function" && provider.id === "discord");
    expect(JSON.stringify(Object.entries(discord!).map(([key, value]) => (value === discordProfile ? "checked" : key)))).toContain("checked");
  });
});

// spec/09-onboarding.md (Signing in again): "A manager stays signed in on that device until they sign out, as in FPL" (#1291).
describe("how long a sign-in lasts", () => {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-21T07:00:00Z"));
    vi.stubEnv("JWT_PRIVATE_KEY", privateKey.export({ type: "pkcs8", format: "pem" }).toString());
    vi.stubEnv("CONVEX_SITE_URL", "https://flol.example.com");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  /** What Convex Auth's store returns for a renewal; its declared type is the union of every step's. */
  type Tokens = { token: string; refreshToken: string } | null;

  /** Minji, signed in on her phone: her account, her sign-in and the token its next renewal sends. */
  async function signedIn() {
    const t = convexTest(schema, modules);
    const userId = await t.run((ctx) => ctx.db.insert("users", { email: "minji@example.com" }));
    const signIn = (await t.mutation(internal.auth.store, { args: { type: "signIn", userId, generateTokens: true } })) as {
      userId: Id<"users">;
      sessionId: Id<"authSessions">;
      tokens: Tokens;
    };
    return { t, userId, sessionId: signIn.sessionId, refreshToken: signIn.tokens!.refreshToken };
  }

  /** The browser renews the sign-in `days` on: new tokens, or null once it has ended. */
  async function renewAfter(t: ReturnType<typeof convexTest>, refreshToken: string, days: number) {
    vi.setSystemTime(Date.now() + days * MS_PER_DAY);
    return (await t.mutation(internal.auth.store, { args: { type: "refreshSession", refreshToken } })) as Tokens;
  }

  test("one renewed every few days lasts past 30 days, to a year", async () => {
    const minji = await signedIn();
    let refreshToken = minji.refreshToken;
    for (let day = 0; day < 365; day += 5) {
      const renewed = await renewAfter(minji.t, refreshToken, 5);
      expect(renewed).not.toBeNull();
      refreshToken = renewed!.refreshToken;
    }
  });

  test("one left unused for 60 days still renews", async () => {
    const { t, refreshToken } = await signedIn();
    expect(await renewAfter(t, refreshToken, 60)).not.toBeNull();
  });

  test("Sign out ends it", async () => {
    const { t, userId, sessionId, refreshToken } = await signedIn();
    await t.withIdentity({ subject: `${userId}|${sessionId}` }).mutation(internal.auth.store, { args: { type: "signOut" } });
    expect(await renewAfter(t, refreshToken, 1)).toBeNull();
  });
});
