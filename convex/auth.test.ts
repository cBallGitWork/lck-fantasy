// The sign-ins' setup: Discord's sender is expected, or its sign-in fails at the last step (8 Dec 2026).
import { describe, expect, test } from "vitest";
import { DISCORD_ISSUER, PROVIDERS } from "./auth";

describe("sign-in providers", () => {
  test("Discord expects https://discord.com as the sender of its reply", () => {
    const discord = PROVIDERS.find((provider) => typeof provider !== "function" && provider.id === "discord");
    expect(discord).toMatchObject({ issuer: DISCORD_ISSUER });
    expect(DISCORD_ISSUER).toBe("https://discord.com");
  });
});
