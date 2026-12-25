import { ConvexAuthProvider, useAuthActions, type TokenStorage } from "@convex-dev/auth/react";
import { RouterProvider } from "@tanstack/react-router";
import { ConvexReactClient, useConvexAuth, useQuery } from "convex/react";
import { StrictMode, useState, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import { REGION_SEASON } from "../../shared/region";
import { browserStorage, keepTried, SignInProvider, unfinishedSignIn } from "../parts";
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

/** This tab's storage; undefined where the browser blocks it, so a sign-in turned away isn't explained but still works. */
function tabStorage(): Storage | undefined {
  try {
    return typeof sessionStorage === "undefined" ? undefined : sessionStorage;
  } catch (error) {
    console.error("This browser blocks the tab's storage:", error);
    return undefined;
  }
}

/** Convex Auth's sign-in, handed to the screens (`useSignIn`): the providers open, and whether this
 *  browser is signed in, which it stays until Sign out (spec/09, Signing in again). */
function ConvexSignIn({ children }: { children: ReactNode }) {
  const open = useQuery(api.signIn.providers.signInOpen) ?? [];
  const { isAuthenticated, isLoading } = useConvexAuth();
  // Kept read across pages, so coming back to Home or Points doesn't load again, its top bar a visitor's meanwhile.
  useQuery(api.signIn.store.hasTeam, isAuthenticated ? REGION_SEASON : "skip");
  const teamName = useQuery(api.signIn.store.myTeamName, isAuthenticated ? REGION_SEASON : "skip") ?? null;
  const admin = useQuery(api.admin.access.amAdmin, isAuthenticated ? {} : "skip") ?? false;
  const actions = useAuthActions();
  const [unfinished, setUnfinished] = useState(() => (typeof window === "undefined" ? null : unfinishedSignIn(tabStorage(), window.location.search)));
  const signIn = async (provider: string) => {
    keepTried(tabStorage(), provider);
    await actions.signIn(provider, { redirectTo: here() });
  };
  const signedOut = !isLoading && !isAuthenticated;
  return <SignInProvider value={{ open, signedIn: isAuthenticated, signedOut, teamName, admin, unfinished, forgetUnfinished: () => setUnfinished(null), signIn, signOut: actions.signOut }}>{children}</SignInProvider>;
}

/** Where Convex Auth keeps the sign-in: this browser's storage, or, where that is blocked, this page until it closes, so the app still opens. */
function signInStorage(): TokenStorage {
  const onThisPage = new Map<string, string>();
  return (
    browserStorage() ?? {
      getItem: (key) => onThisPage.get(key),
      setItem: (key, value) => void onThisPage.set(key, value),
      removeItem: (key) => void onThisPage.delete(key),
    }
  );
}

/** The app, inside Convex and its sign-in when it has a client. */
export function appTree(client: ConvexReactClient | null) {
  const app = <RouterProvider router={router} />;
  return (
    <StrictMode>
      {client ? (
        <ConvexAuthProvider client={client} storage={signInStorage()}>
          <ConvexSignIn>{app}</ConvexSignIn>
        </ConvexAuthProvider>
      ) : (
        app
      )}
    </StrictMode>
  );
}
