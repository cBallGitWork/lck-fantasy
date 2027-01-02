import {
  CatchBoundary,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Outlet,
  redirect,
  useRouter,
  useRouterState,
  type AsyncRouteComponent,
  type LoaderFnContext,
  type ParsedLocation,
  type RouterHistory,
} from "@tanstack/react-router";
import { Suspense, use, useEffect } from "react";
import { DEV_STATES_PATH, opensLanding, opensPlayoffs } from "./devStates";
import { DevStatesPage } from "./DevStatesPage";
import { ErrorPage, RootErrorPage } from "./ErrorPage";
import { Hold, HOLD_MS, ScriptContext } from "./hold";
import { FirstPage, PageLoading } from "./PageLoading";
import { Rehearsal } from "./Rehearsal";
import { AppFrame, leaveTrail, useSignIn } from "../parts";
import { AT_CHOOSER, REGION_BASE } from "../../shared/region";
import { BARE_COMPARE, canonicalPath, insideRegion, membersOnly, outOfRegion, pageTitle, partsOf, PATHS, PRODUCT, type ScreenKey } from "../paths";
import { NOT_FOUND_TITLE, NotFoundScreen } from "../screens/not-found";
import { ThemeStyle } from "../theme";

// Each screen is its own script, fetched when its route opens, so the first page draws without waiting for
// every other screen's (UI-818). The router fetches it before it draws the route.
const AdminScreen = lazyRouteComponent(() => import("../screens/admin"), "AdminScreen");
const CoachCardScreen = lazyRouteComponent(() => import("../screens/coach-card"), "CoachCardScreen");
const CompareScreen = lazyRouteComponent(() => import("../screens/compare"), "CompareScreen");
const FollowingScreen = lazyRouteComponent(() => import("../screens/following"), "FollowingScreen");
const HelpScreen = lazyRouteComponent(() => import("../screens/help"), "HelpScreen");
const HomeScreen = lazyRouteComponent(() => import("../screens/home"), "HomeScreen");
const PrivacyScreen = lazyRouteComponent(() => import("../screens/legal"), "PrivacyScreen");
const TermsScreen = lazyRouteComponent(() => import("../screens/legal"), "TermsScreen");
const LckHubScreen = lazyRouteComponent(() => import("../screens/lck-hub"), "LckHubScreen");
const LeaguesScreen = lazyRouteComponent(() => import("../screens/leagues"), "LeaguesScreen");
const LiveScreen = lazyRouteComponent(() => import("../screens/live"), "LiveScreen");
const PickTeamScreen = lazyRouteComponent(() => import("../screens/pick-team"), "PickTeamScreen");
const FrontDoorScreen = lazyRouteComponent(() => import("../screens/pick-team-signed-out"), "FrontDoorScreen");
const PlayerCardScreen = lazyRouteComponent(() => import("../screens/player-card"), "PlayerCardScreen");
const PointsScreen = lazyRouteComponent(() => import("../screens/points"), "PointsScreen");
const PriceChangesScreen = lazyRouteComponent(() => import("../screens/price-changes"), "PriceChangesScreen");
const ProfileScreen = lazyRouteComponent(() => import("../screens/profile"), "ProfileScreen");
const SeriesScreen = lazyRouteComponent(() => import("../screens/series"), "SeriesScreen");
const SettingsScreen = lazyRouteComponent(() => import("../screens/settings"), "SettingsScreen");
const StatsScreen = lazyRouteComponent(() => import("../screens/stats"), "StatsScreen");
const TransfersScreen = lazyRouteComponent(() => import("../screens/transfers"), "TransfersScreen");
/** A manager's own page opened signed out (spec/12, Home), with the front door's script. */
export const SignedOutPage = lazyRouteComponent(() => import("../screens/pick-team-signed-out"), "SignedOutPage");

/** What a visitor sees at the region's address, where a manager has Home (spec/09). */
export const LandingScreen = lazyRouteComponent(() => import("../screens/landing"), "LandingScreen");

/** Bare flol.gg on a site of two regions: a visitor picks one, a manager goes on to theirs (spec/16). */
export const ChooserScreen = lazyRouteComponent(() => import("../screens/chooser"), "ChooserScreen");

/** The playoffs pop-up, over the page a manager is on; its script is fetched once there is something to tell (spec/12). */
export const PlayoffsPopup = lazyRouteComponent(() => import("../screens/playoffs-popup"), "PlayoffsPopup") as AsyncRouteComponent<{ mayOpen: boolean }>;

/** Pages the pop-up never opens over: a card or a form is a sheet over the page already, and the front door is for picking a first team. */
const NO_POPUP: readonly (string | undefined)[] = [PATHS.playerCard, PATHS.coachCard, PATHS.compare, PATHS.leagueJoin, PATHS.createTeam, PATHS.invite];

/** Compare's rule, fetched with Compare's script. */
const toStatsWithNoPlayer = async (playerId: string | undefined) => (await import("../screens/compare")).toStatsWithNoPlayer(playerId);

// One route per approved screen (docs/design/approved/), each its folder's index.tsx; in dev also /dev/states.
function Root() {
  const routeId = useRouterState({ select: (s) => s.matches.at(-1)?.routeId });
  // The address of the page drawn, not of one still loading, so focus moves once the new page is there.
  const path = useRouterState({ select: (s) => (s.resolvedLocation ?? s.location).pathname });
  // Which page stood at each step of the visit, for `‹ Back` and a card's ✕.
  const step = useRouterState({ select: (s) => (s.resolvedLocation ?? s.location).state.__TSR_index });
  useEffect(() => leaveTrail(step, path), [step, path]);
  const settled = useRouterState({ select: (s) => s.status === "idle" });
  // The deepest route took less than the address (`/pick-team` of `/pick-team/extra`, the root of `/nope`): NotFoundScreen shows.
  // While a page loads the two are of different pages, so nothing is said until it has.
  const matched = useRouterState({ select: (s) => s.matches.at(-1)?.pathname });
  const notFound = settled && partsOf(matched ?? "").length < partsOf(path).length;
  const landing = useLanding(notFound);
  const chooser = AT_CHOOSER && !notFound && routeId === PATHS.home;
  const { signedOut, raiseDue = false } = useSignIn();
  const popupInDev = useRouterState({ select: (s) => import.meta.env.DEV && opensPlayoffs(s.location.search) });
  const visitorPage = landing || (signedOut && membersOnly(routeId));
  const { hold } = rootRoute.useRouteContext();
  return (
    <AppFrame title={notFound ? NOT_FOUND_TITLE : landing || chooser ? PRODUCT : pageTitle(routeId)} path={chooser ? path : insideRegion(path)}>
      <ThemeStyle />
      <Page notFound={notFound} />
      <Rehearsal hold={hold}>
        <Page notFound={false} />
      </Rehearsal>
      {!chooser && (raiseDue || popupInDev) && (
        // News alone: failing, it is left out and said in the console, and the page under it stays.
        <CatchBoundary getResetKey={() => path} errorComponent={() => null} onCatch={(error) => console.error("The playoffs pop-up couldn't open:", error)}>
          <Suspense fallback={null}>
            <PlayoffsPopup mayOpen={!notFound && !visitorPage && !NO_POPUP.includes(routeId)} />
          </Suspense>
        </CatchBoundary>
      )}
    </AppFrame>
  );
}

/** Whether Home's address shows the landing page: to a visitor. */
function useLanding(notFound: boolean): boolean {
  const routeId = useRouterState({ select: (s) => s.matches.at(-1)?.routeId });
  const { signedOut } = useSignIn();
  const landingInDev = useRouterState({ select: (s) => import.meta.env.DEV && opensLanding(s.location.search) });
  return !notFound && routeId === PATHS.home && (signedOut || landingInDev);
}

/** What the address shows: its route's page, or in its place a visitor's own, or the chooser at bare flol.gg. */
function Page({ notFound }: { notFound: boolean }) {
  const routeId = useRouterState({ select: (s) => s.matches.at(-1)?.routeId });
  // A manager's own page opened signed out shows the window instead; Log in comes back to this address.
  const { signedOut } = useSignIn();
  const landing = useLanding(notFound);
  const Other = notFound ? null : AT_CHOOSER && routeId === PATHS.home ? ChooserScreen : landing ? LandingScreen : signedOut && membersOnly(routeId) ? SignedOutPage : null;
  // Read out of sight, the page says which script it waits for; none once it is here.
  const toldOfScript = use(ScriptContext);
  const { routesById } = useRouter();
  if (toldOfScript && routeId) {
    const drawn = (Other ?? routesById[routeId].options.component) as AsyncRouteComponent<unknown> | undefined;
    const script = drawn?.preload?.();
    if (script) toldOfScript(script);
  }
  return Other ? (
    <Suspense fallback={<PageLoading />}>
      <Other />
    </Suspense>
  ) : (
    <Outlet />
  );
}

/** A typed address that isn't its page's one (`/Points/02/`) goes to it (`/points/2`), in place of it in history (spec/12). */
export function toOneAddress({ location }: { location: Pick<ParsedLocation, "pathname" | "searchStr" | "hash"> }) {
  const path = canonicalPath(location.pathname);
  if (path !== location.pathname) throw redirect({ href: `${path}${location.searchStr}${location.hash ? `#${location.hash}` : ""}`, replace: true });
}

const rootRoute = createRootRouteWithContext<{ hold: Hold }>()({ component: Root, notFoundComponent: NotFoundScreen, errorComponent: RootErrorPage, beforeLoad: toOneAddress });

/**
 * Every page's one loader: the page you are on stays up till it settles (`Hold`). It holds nothing itself, so none is kept,
 * and a change on the page itself, a tab or a filter, doesn't run it.
 */
const held = {
  loader: async ({ context, location, abortController, preload }: Pick<LoaderFnContext, "location" | "abortController" | "preload"> & { context: { hold: Hold } }) => {
    if (preload) return;
    const sentTo = await context.hold.untilReady(location, abortController.signal);
    if (sentTo) throw redirect({ to: PATHS[sentTo], replace: true });
  },
  gcTime: 0,
  staleTime: Infinity,
};

const screen = <P extends (typeof PATHS)[ScreenKey]>(path: P, component: AsyncRouteComponent<unknown>) =>
  createRoute({ getParentRoute: () => rootRoute, path, component, ...held });

// Compare with no player, bare or one it has no lines for, goes to Stats.
const compareRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: PATHS.compare,
  component: CompareScreen,
  beforeLoad: ({ params }) => toStatsWithNoPlayer(params.playerId),
  ...held,
});
const bareCompareRoute = createRoute({ getParentRoute: () => rootRoute, path: BARE_COMPARE, beforeLoad: () => toStatsWithNoPlayer(undefined) });

const routeTree = rootRoute.addChildren([
  screen(PATHS.home, HomeScreen),
  screen(PATHS.pickTeam, PickTeamScreen),
  screen(PATHS.createTeam, FrontDoorScreen),
  screen(PATHS.invite, FrontDoorScreen),
  screen(PATHS.transfers, TransfersScreen),
  screen(PATHS.points, PointsScreen),
  screen(PATHS.pointsWeek, PointsScreen),
  screen(PATHS.leagues, LeaguesScreen),
  screen(PATHS.league, LeaguesScreen),
  screen(PATHS.leagueJoin, LeaguesScreen),
  screen(PATHS.stats, StatsScreen),
  screen(PATHS.live, LiveScreen),
  screen(PATHS.series, SeriesScreen),
  compareRoute,
  bareCompareRoute,
  screen(PATHS.priceChanges, PriceChangesScreen),
  screen(PATHS.priceChangesWeek, PriceChangesScreen),
  screen(PATHS.settings, SettingsScreen),
  screen(PATHS.hub, LckHubScreen),
  screen(PATHS.playerCard, PlayerCardScreen),
  screen(PATHS.coachCard, CoachCardScreen),
  screen(PATHS.profile, ProfileScreen),
  screen(PATHS.following, FollowingScreen),
  screen(PATHS.privacy, PrivacyScreen),
  screen(PATHS.terms, TermsScreen),
  screen(PATHS.help, HelpScreen),
  screen(PATHS.admin, AdminScreen),
  // Dev only: a build drops it with the page.
  ...(import.meta.env.DEV ? [createRoute({ getParentRoute: () => rootRoute, path: DEV_STATES_PATH, component: DevStatesPage })] : []),
]);

/**
 * Puts the typed address right before the first load: in its region (`/points` goes to `/lck/points`), then to the page's one
 * address. toOneAddress can't for one off only by its last slash (`/stats/`): the router takes the two as the same place, so
 * it loads the old address again, for ever.
 */
function startAtOneAddress({ history }: { history?: RouterHistory }, base: string) {
  // The app's own router has no history outside a browser.
  if (!history) return;
  const { pathname, search, hash } = history.location;
  const path = insideRegion(canonicalPath(outOfRegion(pathname, base)), base);
  if (path !== pathname) history.replace(`${path}${search}${hash}`);
}

/** Counts a visit's steps from this page again where a sign-in once wiped them (`replaceURL`, app.tsx): the browser keeps the wiped number through a reload. */
export function mendStep(history: Pick<History, "state" | "replaceState"> | undefined) {
  const state = history?.state as { __TSR_index?: number } | null | undefined;
  if (history && state && !Number.isInteger(state.__TSR_index)) history.replaceState({ ...state, __TSR_index: 0 }, "");
}

/** The address with this path, its query and hash kept. */
function moved(url: URL, path: string): URL {
  url.pathname = path;
  return url;
}

/** When a page whose script isn't here shows its loading layout: just after the hold ends, so one whose script is here opens on its own. */
const SCRIPT_WAIT_MS = HOLD_MS + 50;

/** The app's router, every address inside its region's; tests pass a memory history. */
export function makeRouter(history?: RouterHistory, base = REGION_BASE) {
  // Not the router's own basepath, which writes the region's Home as `/lck/`: each page has one address, with no last slash.
  const rewrite = base !== "" && {
    input: ({ url }: { url: URL }) => moved(url, outOfRegion(url.pathname, base)),
    output: ({ url }: { url: URL }) => moved(url, insideRegion(url.pathname, base)),
  };
  const made = createRouter({
    routeTree,
    history,
    ...(rewrite && { rewrite }),
    context: { hold: new Hold() },
    defaultErrorComponent: ErrorPage,
    // For a page whose script is slower still than the hold.
    defaultPendingComponent: PageLoading,
    defaultPendingMs: SCRIPT_WAIT_MS,
    defaultPendingMinMs: 0,
    InnerWrap: FirstPage,
  });
  startAtOneAddress(made, base);
  return made;
}

mendStep(typeof window === "undefined" ? undefined : window.history);
export const router = makeRouter();

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
