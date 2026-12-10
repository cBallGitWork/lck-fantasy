// The sign-ins' setup: Discord's sender is expected, or its sign-in fails at the last step (8 Dec 2026),
// and a Discord account with no verified email is turned away.
import type { DiscordProfile } from "@auth/core/providers/discord";
import { describe, expect, test } from "vitest";
import { DISCORD_ISSUER, discordProfile, PROVIDERS, UNVERIFIED_DISCORD } from "./auth";

describe("sign-in providers", () => {
  test("Discord expects https://discord.com as the sender of its reply", () => {
    const discord = PROVIDERS.find((provider) => typeof provider !== "function" && provider.id === "discord");
    expect(discord).toMatchObject({ issuer: DISCORD_ISSUER });
    expect(DISCORD_ISSUER).toBe("https://discord.com");
  });
});

// spec/09-onboarding.md (Signing in again): "A Discord account with no verified email can't sign up",
// and "One email is one account, whichever way in" (Craig, 8 Dec 2026).
describe("a Discord account's email", () => {
  const minji = { id: "8213", username: "minji", global_name: "Minji", discriminator: "0", avatar: null, email: "minji@example.com" } as DiscordProfile;
  const tokens = { access_token: "token", token_type: "bearer" as const };

  test("verified: it signs in with that email, verified, so it opens the account already holding it", () => {
    expect(discordProfile({ ...minji, verified: true }, tokens)).toMatchObject({ id: "8213", email: "minji@example.com", emailVerified: true });
  });

  test("not verified: it can't sign in, so it never makes an account or takes another's", () => {
    expect(() => discordProfile({ ...minji, verified: false }, tokens)).toThrow(UNVERIFIED_DISCORD);
  });
});
