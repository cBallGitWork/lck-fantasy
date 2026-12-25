import { useParams, useSearch } from "@tanstack/react-router";
import { MADE_UP_MANAGER_IDS } from "../../fixtures/managers";
import { SIGNED_IN } from "../../fixtures/week3";
import { NoSuchPage, useDevState, useSignIn } from "../../parts";
import { PATHS, PROFILE_WEEK_SEARCH } from "../../paths";
import { PROFILE, PROFILES } from "./fixtures";
import { ProfilePage } from "./ProfilePage";
import type { ProfileTab } from "./ProfileView";
import { ServerProfile } from "./ServerProfile";
import { WORDS } from "./words";

/**
 * The route (`/manager/$managerId`): the server's manager, else a made-up one where there is no server.
 * `?week=2` opens that week's Points, as Highest links it.
 */
export function ProfileScreen() {
  const { managerId = "" } = useParams({ strict: false });
  const search: Record<string, unknown> = useSearch({ strict: false });
  const week = Number(search[PROFILE_WEEK_SEARCH]);
  // Keyed by the week too, so Highest on this manager's own profile opens its week.
  if (import.meta.env.VITE_CONVEX_URL) return <ServerProfile key={`${managerId}-${week}`} managerId={managerId} asked={week} />;
  return <MadeUpProfile key={`${managerId}-${week}`} managerId={managerId} asked={week} />;
}

/** The manager's own made-up profile, else Minji's for a made-up manager without one; an id naming nobody says so, never
 *  another manager's profile (plate.md, States: Empty). `?state=history` or `transfers` opens that tab, in dev. */
function MadeUpProfile({ managerId, asked }: { managerId: string; asked: number }) {
  const initialTab = useDevState<ProfileTab>({ history: "History", transfers: "Transfers" });
  const { signedOut } = useSignIn();
  if (!MADE_UP_MANAGER_IDS.has(managerId))
    return <NoSuchPage screen="profile" account={SIGNED_IN} title={WORDS.noSuchManager} go={{ to: PATHS.leagues }} word={WORDS.leagues} />;
  const data = PROFILES[managerId] ?? PROFILE;
  const initialWeek = data.weeks.some((w) => w.week === asked) ? asked : data.currentWeek;
  return <ProfilePage data={data} account={SIGNED_IN} initialTab={initialTab} initialWeek={initialWeek} signedOut={signedOut} />;
}
