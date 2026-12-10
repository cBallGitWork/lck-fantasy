// Google and Discord sign-in, through Convex Auth (ARCHITECTURE.md, Sign-in; spec/09). Convex Auth
// wants this file at `convex/auth.ts`: its React client calls `auth:signIn` and `auth:signOut`.
// Each provider reads its keys from the deployment's settings (`convex/signIn/providers.ts` names them).
import Discord, { type DiscordProfile } from "@auth/core/providers/discord";
import Google from "@auth/core/providers/google";
import { convexAuth } from "@convex-dev/auth/server";

/**
 * Discord names itself as the sender (`iss`) when it sends a manager back, and the sign-in library
 * refuses a sender it wasn't told to expect: without this, Discord sign-in failed on staging (8 Dec 2026).
 */
export const DISCORD_ISSUER = "https://discord.com";

/** Why a Discord sign-in is turned away, in the deployment's log. */
export const UNVERIFIED_DISCORD = "This Discord account's email isn't verified, so it can't sign in.";

const discord = Discord({ issuer: DISCORD_ISSUER });

/**
 * Discord's profile, with whether its email is verified. One email is one account, whichever way in
 * (Craig, 8 Dec 2026): Convex Auth links a sign-in to the account already holding its verified email,
 * so a Discord login with a Google account's email opens the same team. A Discord account with no
 * verified email can't sign in at all (spec/09, Signing in again), so it never takes another's team.
 */
export function discordProfile(profile: DiscordProfile, tokens: Parameters<NonNullable<typeof discord.profile>>[1]) {
  if (profile.verified !== true) throw new Error(UNVERIFIED_DISCORD);
  return { ...discord.profile!(profile, tokens), emailVerified: true };
}

/** The sign-ins, as Convex Auth configures them. */
export const PROVIDERS = [Google, Discord({ issuer: DISCORD_ISSUER, profile: discordProfile })];

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({ providers: PROVIDERS });
