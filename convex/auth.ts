// Google and Discord sign-in, through Convex Auth (ARCHITECTURE.md, Sign-in; spec/09). Convex Auth
// wants this file at `convex/auth.ts`: its React client calls `auth:signIn` and `auth:signOut`.
// Each provider reads its keys from the deployment's settings (`convex/signIn/providers.ts` names them).
import Discord from "@auth/core/providers/discord";
import Google from "@auth/core/providers/google";
import { convexAuth } from "@convex-dev/auth/server";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({ providers: [Google, Discord] });
