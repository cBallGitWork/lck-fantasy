import { ConvexAuthProvider, useAuthActions, type TokenStorage } from "@convex-dev/auth/react";
import { RouterProvider } from "@tanstack/react-router";
import { useConvexAuth, useQuery, type ConvexReactClient } from "convex/react";
import { StrictMode, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import { AT_CHOOSER, REGION_KEY, REGION_SEASON } from "../../shared/region";
import { BirthdayClock, browserStorage, keepTried, rememberView, signedInBack, SignInProvider, tabStorage, unfinishedSignIn, VIEW_KEYS } from "../parts";
import { forgetKept } from "../screens/pick-team-signed-out/guestSquad";
import { useClock } from "../server/useClock";
import { needsNewTeam } from "../server/week";
import { KeepingClient } from "./keepingClient";
import { router } from "./router";

/** Said once when the app starts without Convex. */
export const NO_CONVEX_WARNING = "VITE_CONVEX_URL is not set, so the app runs without Convex: run `npx convex dev` once to create .env.local.";

/** The app's Convex client when its URL is set; without one it warns, and the app runs on its made-up data. */
export function convexClient(convexUrl: string | undefined): ConvexReactClient | null {
  if (!convexUrl) {
    console.warn(NO_CONVEX_WARNING);
    return null;
  }
  return new KeepingClient(convexUrl);
}

/** Where a sign-in comes back to: the page it left from. */
const here = () => window.location.pathname + window.location.search;

/** Convex Auth's sign-in, handed to the screens (`useSignIn`): the providers open, and whether this
 *  browser is signed in, which it stays until Sign out (spec/09, Signing in again). */
function ConvexSignIn({ children }: { children: ReactNode }) {
  const open = useQuery(api.signIn.providers.signInOpen) ?? [];
  const { isAuthenticated, isLoading } = useConvexAuth();
  // Kept read across pages, so coming back to Home or Points doesn't load again, its top bar a visitor's meanwhile.
  const hasTeam = useQuery(api.signIn.store.hasTeam, isAuthenticated ? REGION_SEASON : "skip");
  // A region with the manager's team in it is the one they last played, where bare flol.gg sends them (spec/16).
  useEffect(() => {
    if (hasTeam === true && !AT_CHOOSER) rememberView(VIEW_KEYS.region, REGION_KEY);
  }, [hasTeam]);
  // No team here: whether the account has none anywhere, for the top bar's Settings key (#1170).
  const noTeamRead = useQuery(api.settings.page.mySignIn, isAuthenticated && hasTeam === false ? {} : "skip");
  const noTeam = hasTeam === true ? false : noTeamRead ? !noTeamRead.teamElsewhere : undefined;
  const teamName = useQuery(api.signIn.store.myTeamName, isAuthenticated ? REGION_SEASON : "skip") ?? null;
  const admin = useQuery(api.admin.access.amAdmin, isAuthenticated ? {} : "skip") ?? false;
  const actions = useAuthActions();
  const [unfinished, setUnfinished] = useState(() => (typeof window === "undefined" ? null : unfinishedSignIn(tabStorage(), window.location.search)));
  const [backFromSignIn] = useState(() => typeof window !== "undefined" && signedInBack(window.location.search));
  // Back from a sign-in to an account with a team, whichever page it returned to, the guest's kept squad is dropped (spec/09, Signing in again),
  // once: the kept invite is every region's, so not on every signed-in load. A new split's team still to pick keeps the squad started for it.
  const keptChecked = useRef(false);
  const week = useQuery(api.squads.weekStore.myWeek, backFromSignIn && hasTeam === true ? REGION_SEASON : "skip");
  const now = useClock(week?.simNow ?? null);
  useEffect(() => {
    if (keptChecked.current || week === undefined) return;
    keptChecked.current = true;
    if (!(week && needsNewTeam(week, now()))) forgetKept();
  }, [week, now]);
  const signIn = async (provider: string) => {
    keepTried(tabStorage(), provider);
    await actions.signIn(provider, { redirectTo: here() });
  };
  const signedOut = !isLoading && !isAuthenticated;
  return <SignInProvider value={{ open, signedIn: isAuthenticated, signedOut, teamName, ...(noTeam !== undefined && { noTeam }), admin, unfinished, forgetUnfinished: () => setUnfinished(null), backFromSignIn, signIn, signOut: actions.signOut }}>{children}</SignInProvider>;
}

/** The sim's moment for the cakes on every page, so a birthday follows the sim's week; the real time on the real site (spec/13, Birthday week). */
function SimBirthdays({ children }: { children: ReactNode }) {
  const clock = useClock(useQuery(api.admin.clock.simMoment) ?? null);
  return <BirthdayClock.Provider value={clock}>{children}</BirthdayClock.Provider>;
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
          <ConvexSignIn>
            <SimBirthdays>{app}</SimBirthdays>
          </ConvexSignIn>
        </ConvexAuthProvider>
      ) : (
        app
      )}
    </StrictMode>
  );
}
