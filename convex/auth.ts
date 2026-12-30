// Google and Discord sign-in, through Convex Auth (ARCHITECTURE.md, Sign-in; spec/09). Convex Auth
// wants this file at `convex/auth.ts`: its React client calls `auth:signIn` and `auth:signOut`.
// Each provider reads its keys from the deployment's settings (`convex/signIn/providers.ts` names them).
import Discord, { type DiscordProfile } from "@auth/core/providers/discord";
import Google from "@auth/core/providers/google";
import { convexAuth } from "@convex-dev/auth/server";
import { MS_PER_DAY } from "../shared/time";

/**
 * Discord names itself as the sender (`iss`) when it sends a manager back, and the sign-in library
 * refuses a sender it wasn't told to expect: without this, Discord sign-in failed on staging (8 Dec 2026).
 */
export const DISCORD_ISSUER = "https://discord.com";

/** Why a Discord sign-in is turned away, in the deployment's log; the browser comes back signed out, and the sign-in sheet says what to do. */
export const UNVERIFIED_DISCORD = "This Discord account's email isn't verified, so it can't sign in.";

const discord = Discord({ issuer: DISCORD_ISSUER });

/**
 * Discord's profile, its email known to be verified. One email is one account, whichever way in (Craig, 8 Dec 2026): Convex
 * Auth opens the account already holding a verified email. One that isn't verified can't sign in at all (spec/09, Signing in
 * again), so it never takes another's team.
 */
export function discordProfile(profile: DiscordProfile, tokens: Parameters<NonNullable<typeof discord.profile>>[1]) {
  if (profile.verified !== true) throw new Error(UNVERIFIED_DISCORD);
  return { ...discord.profile!(profile, tokens), emailVerified: true };
}

/** The sign-ins, as Convex Auth configures them. */
export const PROVIDERS = [Google, Discord({ issuer: DISCORD_ISSUER, profile: discordProfile })];

/**
 * How long a sign-in lasts, and how long it may sit unused: a manager stays signed in on that device until they
 * sign out (spec/09, Signing in again), so both are ten years, where Convex Auth would end each at 30 days.
 * A sign-in made before this keeps its 30-day end, so ends once more (#1291).
 */
export const SESSION_TOTAL_MS = 10 * 365 * MS_PER_DAY;
export const SESSION_INACTIVE_MS = SESSION_TOTAL_MS;

/**
 * Google and Discord also send the person's name and picture, which Convex Auth would keep. Flol keeps the
 * email and account id alone (docs/legal/privacy.md; Craig, 24 Dec 2026), so both are cleared in the same
 * transaction that saves them, and from an account saved before this at its next sign-in.
 */
export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: PROVIDERS,
  session: { totalDurationMs: SESSION_TOTAL_MS, inactiveDurationMs: SESSION_INACTIVE_MS },
  callbacks: {
    afterUserCreatedOrUpdated: (ctx, { userId }) => ctx.db.patch(userId, { name: undefined, image: undefined }),
  },
});
