import { Navigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { PATHS, SCREEN_NAME, type ScreenKey } from "../../paths";
import { Empty, Loading } from "../display/States";
import { useSignIn } from "../util/signIn";
import { SEASON_OVER } from "../words";
import { useFocusOnceLoaded } from "./AppFrame";
import { PageFrame } from "./PageFrame";
import { PageHead } from "./PageHead";
import type { TopBarItem } from "./TopBar";

/** The pages a manager has only once they have a team: each one's folder, and its top bar item. */
const TEAM_PAGES = {
  home: { screen: "home", active: "home" },
  pickTeam: { screen: "pick-team", active: "pickTeam" },
  transfers: { screen: "transfers", active: "transfers" },
  points: { screen: "points", active: "points" },
  live: { screen: "live", active: "live" },
  following: { screen: "following" },
  settings: { screen: "settings" },
} as const satisfies Partial<Record<ScreenKey, { screen: string; active?: TopBarItem }>>;

type TeamPage = keyof typeof TEAM_PAGES;

interface NeedsTeamProps {
  page: TeamPage;
  children: ReactNode;
  /** What the page shows someone signed in with no team, in place of sending them to pick one (Settings' Account part, #1170). */
  noTeam?: ReactNode;
}

/** A page only a manager with a team has: one with none is sent to pick one (spec/12: Home, Craig, 8 Dec 2026;
 *  Points and Live, 23 Dec 2026; Following, which follows nobody without one; Pick Team and Transfers, which have no team to show), or shown
 *  its `noTeam` (Settings, which has the account's Sign out and Delete account, Craig, 29 Dec 2026). A visitor never opens one: the router shows him the landing page or the signed-out window. Without Convex there is nobody to ask about, so the page shows its made-up data. */
export function NeedsTeam(props: NeedsTeamProps) {
  if (!import.meta.env.VITE_CONVEX_URL) return props.children;
  return <AskedForTeam {...props} />;
}

/** The page once the sign-in and the server have both answered; until then it loads. */
function AskedForTeam({ page, children, noTeam }: NeedsTeamProps) {
  const { signedIn } = useSignIn();
  const hasTeam = useQuery(api.signIn.store.hasTeam, signedIn ? REGION_SEASON : "skip");
  if (hasTeam === false) return noTeam ?? <Navigate to={PATHS.createTeam} replace />;
  if (hasTeam === undefined) return <LoadingPage page={page} />;
  return children;
}

/** The page before it knows whose it is: the front door's loading bars, and no team's name (plate.md, States). */
export function LoadingPage({ page }: { page: TeamPage }) {
  return (
    <BarePage page={page}>
      <Loading />
    </BarePage>
  );
}

/** A squad page once every deadline of the season has passed: nothing is left to pick or buy for. */
export function SeasonOver({ page }: { page: TeamPage }) {
  return (
    <BarePage page={page}>
      <Empty {...SEASON_OVER} />
    </BarePage>
  );
}

/** A manager's page with only its title, over what stands in for the rest. */
function BarePage({ page, children }: NeedsTeamProps) {
  useFocusOnceLoaded();
  return (
    <PageFrame {...TEAM_PAGES[page]} account={null}>
      <PageHead title={SCREEN_NAME[page]} />
      {children}
    </PageFrame>
  );
}
