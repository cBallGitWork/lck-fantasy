import { ConvexAuthProvider, useAuthActions } from "@convex-dev/auth/react";
import { RouterProvider } from "@tanstack/react-router";
import { ConvexReactClient, useConvexAuth, useQuery } from "convex/react";
import { StrictMode, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import { SignInProvider } from "../parts";
import { router } from "./router";

/** Said once when the app starts without Convex. */
export const NO_CONVEX_WARNING = "VITE_CONVEX_URL is not set, so the app runs without Convex: run `npx convex dev` once to create .env.local.";

/** The app's Convex client when its URL is set; without one it warns, and the app runs on its made-up data. */
export function convexClient(convexUrl: string | undefined): ConvexReactClient | null {
  if (!convexUrl) {
    console.warn(NO_CONVEX_WARNING);
    return null;
  }
  return new ConvexReactClient(convexUrl);
}

/** Where a sign-in comes back to: the page it left from. */
const here = () => window.location.pathname + window.location.search;

/** Convex Auth's sign-in, handed to the screens (`useSignIn`): the providers open, and whether this
 *  browser is signed in, which it stays until Sign out (spec/09, Signing in again). */
function ConvexSignIn({ children }: { children: ReactNode }) {
  const open = useQuery(api.signIn.providers.signInOpen) ?? [];
  const { isAuthenticated } = useConvexAuth();
  const actions = useAuthActions();
  const signIn = (provider: string) =>
    void actions.signIn(provider, { redirectTo: here() }).catch((error: unknown) => console.error(`Sign-in with ${provider} failed:`, error));
  const signOut = () => void actions.signOut().catch((error: unknown) => console.error("Sign out failed:", error));
  return <SignInProvider value={{ open, signedIn: isAuthenticated, signIn, signOut }}>{children}</SignInProvider>;
}

/** The app, inside Convex and its sign-in when it has a client. */
export function appTree(client: ConvexReactClient | null) {
  const app = <RouterProvider router={router} />;
  return (
    <StrictMode>
      {client ? (
        <ConvexAuthProvider client={client}>
          <ConvexSignIn>{app}</ConvexSignIn>
        </ConvexAuthProvider>
      ) : (
        app
      )}
    </StrictMode>
  );
}
