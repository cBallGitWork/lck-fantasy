// The sign-ins' setup: Discord's sender is expected, or its sign-in fails at the last step (8 Dec 2026).
import { describe, expect, test } from "vitest";
import { convexTest } from "convex-test";
import { internal } from "./_generated/api";
import { DISCORD_ISSUER, PROVIDERS } from "./auth";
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
