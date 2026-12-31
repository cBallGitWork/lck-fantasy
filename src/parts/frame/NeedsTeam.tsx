import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import type { ScreenKey } from "../../paths";
import { Empty } from "../display/States";
import { useSignIn } from "../util/signIn";
import { SEASON_OVER } from "../words";
import { BarePage, LoadingPage } from "./LoadingPage";
import { Redirect } from "./Redirect";

/** The pages a manager has only once they have a team. */
type TeamPage = Extract<ScreenKey, "home" | "pickTeam" | "transfers" | "points" | "live" | "following" | "settings">;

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
  if (hasTeam === false) return noTeam ?? <Redirect to="createTeam" />;
  if (hasTeam === undefined) return <LoadingPage page={page} />;
  return children;
}

/** A squad page once every deadline of the season has passed: nothing is left to pick or buy for. */
export function SeasonOver({ page }: { page: TeamPage }) {
  return (
    <BarePage page={page}>
      <Empty {...SEASON_OVER} />
    </BarePage>
  );
}
