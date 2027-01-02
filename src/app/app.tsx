import { ConvexAuthProvider, useAuthActions, type TokenStorage } from "@convex-dev/auth/react";
import { RouterProvider } from "@tanstack/react-router";
import { useConvexAuth, useQueries, useQuery, type ConvexReactClient } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { StrictMode, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import { AT_CHOOSER, REGION_KEY, REGION_SEASON, SITE_REGIONS } from "../../shared/region";
import { SAMPLE_MANAGER } from "../fixtures/sampleManager";
import { LEC_DEADLINE, previewNow, WEEK4_DEADLINE } from "../fixtures/weeks";
import { BirthdayClock, browserStorage, keepTried, NO_SIGN_IN, RegionDeadlinesProvider, rememberView, signedInBack, SignInProvider, stayOnceClosed, tabStorage, unfinishedSignIn, VIEW_KEYS } from "../parts";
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
  const open = useQuery(api.signIn.providers.signInOpen);
  const { isAuthenticated, isLoading } = useConvexAuth();
  // Kept read across pages, so coming back to Home or Points doesn't load again, its top bar a visitor's meanwhile.
  const hasTeam = useQuery(api.signIn.store.hasTeam, isAuthenticated ? REGION_SEASON : "skip");
  // A region with the manager's team in it is the one they last played, where bare flol.gg sends them (spec/16).
  useEffect(() => {
    if (hasTeam === true && !AT_CHOOSER) rememberView(VIEW_KEYS.region, REGION_KEY);
  }, [hasTeam]);
  // No team in this region, whatever it has elsewhere: the top bar's Settings key (spec/16; #1170, #1243).
  const noTeam = hasTeam === undefined ? undefined : !hasTeam;
  // The name and the entry in one read: the top bar's name, My profile under it, and whether the playoffs pop-up is due.
  const team = useQuery(api.signIn.store.myTeam, isAuthenticated ? REGION_SEASON : "skip") ?? null;
  const admin = useQuery(api.admin.access.amAdmin, isAuthenticated ? {} : "skip") ?? false;
  // The zone picked in Settings, read once for every page's times (spec/12, Settings).
  const timeZone = useQuery(api.signIn.store.myTimeZone, isAuthenticated ? {} : "skip");
  const actions = useAuthActions();
  const [unfinished, setUnfinished] = useState(() => (typeof window === "undefined" ? null : unfinishedSignIn(tabStorage(), window.location.search)));
  const [backFromSignIn] = useState(() => typeof window !== "undefined" && signedInBack(window.location.search));
  const [droppingKept, setDroppingKept] = useState(backFromSignIn);
  const signIn = async (provider: string, closed?: AbortSignal) => {
    keepTried(tabStorage(), provider);
    await actions.signIn(provider, { redirectTo: here() });
    // Convex Auth has just sent the browser on its way, so calling it off means stopping the page load.
    stayOnceClosed(closed, tabStorage(), () => window.stop());
  };
  const signedOut = !isLoading && !isAuthenticated;
  return (
    <SignInProvider value={{ open, signedIn: isAuthenticated, signedOut, teamName: team?.teamName ?? null, managerId: team?.entry ?? null, ...(team?.raiseDue && { raiseDue: true }), ...(noTeam !== undefined && { noTeam }), ...(timeZone !== undefined && { timeZone }), admin, unfinished, forgetUnfinished: () => setUnfinished(null), backFromSignIn, droppingKept, signIn, signOut: actions.signOut }}>
      {droppingKept && isAuthenticated && <DropKept onDone={() => setDroppingKept(false)} />}
      {children}
    </SignInProvider>
  );
}

/** Each region's hasTeam and week (null with no team there), built once: useQueries wants the same object every draw (#575). */
const HAS_TEAM_EVERYWHERE = Object.fromEntries(SITE_REGIONS.map(({ key, season }) => [key, { query: api.signIn.store.hasTeam, args: season }]));
const WEEK_EVERYWHERE = Object.fromEntries(SITE_REGIONS.map(({ key, season }) => [key, { query: api.squads.weekStore.myWeek, args: season }]));

type MyWeek = FunctionReturnType<typeof api.squads.weekStore.myWeek>;

/**
 * Back from a sign-in, whichever page it returned to, chooser included, every region where the account has a team drops the
 * guest's kept squad (spec/09, Signing in again), once: the kept invite is every region's, so not on every signed-in load. A
 * new split's team still to pick keeps the squad started for it, and the invite with it. `onDone` once that is done, so the
 * chooser waits before going on to a region.
 */
function DropKept({ onDone }: { onDone: () => void }) {
  const teams = useQueries(HAS_TEAM_EVERYWHERE);
  const weeks = useQueries(WEEK_EVERYWHERE);
  const withTeam = SITE_REGIONS.filter(({ key }) => teams[key] === true);
  const failed = [...Object.values(teams), ...Object.values(weeks)].find((read): read is Error => read instanceof Error);
  const read = SITE_REGIONS.every(({ key }) => teams[key] !== undefined && weeks[key] !== undefined);
  const done = useRef(false);
  useEffect(() => {
    if (done.current || !(read || failed)) return;
    done.current = true;
    // Said, and the squads left kept: the manager still goes on, and the next sign-in tries again.
    if (failed) console.error("Back from the sign-in, the kept guest squads can't be checked:", failed);
    else {
      const picking = (week: MyWeek | Error | undefined) => Boolean(week && !(week instanceof Error) && needsNewTeam(week, week.simNow ?? Date.now()));
      const keep = withTeam.some(({ key }) => picking(weeks[key]));
      for (const { key, name } of withTeam) if (!picking(weeks[key])) forgetKept(name, !keep);
    }
    onDone();
  });
  return null;
}

/** Each region's deadlines, for the switcher on every page; nothing to ask where the site opens one region. Built once, as HAS_TEAM_EVERYWHERE is. */
const DEADLINES_EVERYWHERE = SITE_REGIONS.length < 2 ? {} : Object.fromEntries(SITE_REGIONS.map(({ key, season }) => [key, { query: api.gameweeks.seasonSchedule.seasonDeadlines, args: season }]));

/** What every page reads by the clock, the sim's moment or the real time: the cakes, so a birthday follows the sim's week (spec/13,
 *  Birthday week), and each region's time left in the switcher. A region whose deadlines can't be read is said in the console and shows its name alone. */
function SiteClock({ children }: { children: ReactNode }) {
  const moment = useQuery(api.admin.clock.simMoment);
  const now = useClock(moment ?? null);
  const reads = useQueries(DEADLINES_EVERYWHERE);
  const failed = Object.values(reads).find((read): read is Error => read instanceof Error)?.message;
  useEffect(() => {
    if (failed !== undefined) console.error("A region's deadlines couldn't be read, so the switcher leaves its time out:", failed);
  }, [failed]);
  // Before the sim's moment is read there is no telling whose clock to count by.
  const deadlines = moment === undefined ? {} : Object.fromEntries(Object.entries(reads).flatMap(([region, read]: [string, { deadline: number }[] | Error | undefined]) => (Array.isArray(read) ? [[region, read.map(({ deadline }) => deadline)]] : [])));
  return (
    <BirthdayClock.Provider value={now}>
      <RegionDeadlinesProvider value={{ of: deadlines, now }}>{children}</RegionDeadlinesProvider>
    </BirthdayClock.Provider>
  );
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

/** No server: the pages' made-up manager, whose own page My profile opens. */
const MADE_UP_SIGN_IN = { ...NO_SIGN_IN, managerId: SAMPLE_MANAGER.id };

/** No server: each region's made-up deadline by the preview's clock, the LEC's in its last day, as the picture has them. */
const MADE_UP_DEADLINES = { of: { lck: [Date.parse(WEEK4_DEADLINE.at)], lec: [Date.parse(LEC_DEADLINE)] }, now: previewNow };

/** Takes a sign-in's code out of the address, keeping the router's own state: Convex Auth's way wipes the step number Close and `‹ Back` count by. */
const replaceURL = (url: string) => router.history.replace(url, router.history.location.state, { ignoreBlocker: true });

/** The app, inside Convex and its sign-in when it has a client. */
export function appTree(client: ConvexReactClient | null) {
  const app = <RouterProvider router={router} />;
  return (
    <StrictMode>
      {client ? (
        <ConvexAuthProvider client={client} storage={signInStorage()} replaceURL={replaceURL}>
          <ConvexSignIn>
            <SiteClock>{app}</SiteClock>
          </ConvexSignIn>
        </ConvexAuthProvider>
      ) : (
        <SignInProvider value={MADE_UP_SIGN_IN}>
          <RegionDeadlinesProvider value={MADE_UP_DEADLINES}>{app}</RegionDeadlinesProvider>
        </SignInProvider>
      )}
    </StrictMode>
  );
}
