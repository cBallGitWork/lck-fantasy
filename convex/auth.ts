// Google and Discord sign-in, through Convex Auth (ARCHITECTURE.md, Sign-in; spec/09). Convex Auth
// wants this file at `convex/auth.ts`: its React client calls `auth:signIn` and `auth:signOut`.
// Each provider reads its keys from the deployment's settings (`convex/signIn/providers.ts` names them).
import Discord from "@auth/core/providers/discord";
import Google from "@auth/core/providers/google";
import { convexAuth } from "@convex-dev/auth/server";

/**
 * Discord names itself as the sender (`iss`) when it sends a manager back, and the sign-in library
 * refuses a sender it wasn't told to expect: without this, Discord sign-in failed on staging (8 Dec 2026).
 */
export const DISCORD_ISSUER = "https://discord.com";

/** The sign-ins, as Convex Auth configures them. */
export const PROVIDERS = [Google, Discord({ issuer: DISCORD_ISSUER })];

/**
 * Google and Discord also send the person's name and picture, which Convex Auth would keep. Flol keeps the
 * email and account id alone (docs/legal/privacy.md; Craig, 24 Dec 2026), so both are cleared in the same
 * transaction that saves them, and from an account saved before this at its next sign-in.
 */
export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: PROVIDERS,
  callbacks: {
    afterUserCreatedOrUpdated: (ctx, { userId }) => ctx.db.patch(userId, { name: undefined, image: undefined }),
  },
});
