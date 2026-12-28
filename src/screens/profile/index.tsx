import { useParams, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { MADE_UP_MANAGER_IDS } from "../../fixtures/managers";
import { SIGNED_IN } from "../../fixtures/week3";
import { NoSuchPage, useDevState, useSignIn } from "../../parts";
import { PATHS, PROFILE_WEEK_SEARCH } from "../../paths";
import { OVERALL_LEAGUE, PROFILE, PROFILES, type FollowState, type ProfileData } from "./fixtures";
import { ProfilePage, type ProfileTab } from "./ProfilePage";
import { ServerProfile } from "./ServerProfile";
import { WORDS } from "./words";

export { nextFollow, type ProfileTab } from "./ProfilePage";

/** The profile on made-up data, where there is no server: its follow key is kept here. */
export function Profile({
  data,
  account,
  initialTab,
  weekNo = data.currentWeek,
  onFollow,
  signedOut,
}: {
  data: ProfileData;
  account: string | null;
  initialTab?: ProfileTab;
  weekNo?: number;
  onFollow?: (next: FollowState) => void;
  signedOut?: boolean;
}) {
  const [follow, setFollow] = useState(data.manager.follow);
  const press = (next: FollowState) => {
    setFollow(next);
    onFollow?.(next);
  };
  // Overall is the head's line, so the list holds the rest (What binds 2 and 10).
  const shown = { ...data, manager: { ...data.manager, follow }, leagues: data.leagues.filter((league) => league.id !== OVERALL_LEAGUE) };
  return <ProfilePage data={shown} account={account} initialTab={initialTab} weekNo={weekNo} onFollow={press} signedOut={signedOut} />;
}

/**
 * The route (`/manager/$managerId`): the server's manager, else a made-up one where there is no server.
 * `?week=2` shows that week's Points, as Highest links it and the week's own keys put it.
 */
export function ProfileScreen() {
  const { managerId = "" } = useParams({ strict: false });
  const search: Record<string, unknown> = useSearch({ strict: false });
  const week = Number(search[PROFILE_WEEK_SEARCH]);
  if (import.meta.env.VITE_CONVEX_URL) return <ServerProfile key={managerId} managerId={managerId} asked={week} />;
  return <MadeUpProfile key={managerId} managerId={managerId} asked={week} />;
}

/** The manager's own made-up profile, else Minji's for a made-up manager without one; an id naming nobody says so, never
 *  another manager's profile (plate.md, States: Empty). `?state=history` or `transfers` opens that tab, in dev. */
function MadeUpProfile({ managerId, asked }: { managerId: string; asked: number }) {
  const initialTab = useDevState<ProfileTab>({ history: "History", transfers: "Transfers" });
  const { signedOut } = useSignIn();
  if (!MADE_UP_MANAGER_IDS.has(managerId))
    return <NoSuchPage screen="profile" account={SIGNED_IN} title={WORDS.noSuchManager} go={{ to: PATHS.leagues }} word={WORDS.leagues} />;
  const data = PROFILES[managerId] ?? PROFILE;
  const weekNo = data.weeks.some((w) => w.week === asked) ? asked : data.currentWeek;
  return <Profile data={data} account={SIGNED_IN} initialTab={initialTab} weekNo={weekNo} signedOut={signedOut} />;
}
