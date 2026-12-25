import { useState } from "react";
import { OVERALL_LEAGUE, type FollowState, type ProfileData } from "./fixtures";
import { ProfileView, type ProfileTab } from "./ProfileView";

/** The profile on made-up data, where there is no server: its week and its follow key are kept here. */
export function ProfilePage({
  data,
  account,
  initialTab,
  initialWeek = data.currentWeek,
  onFollow,
  signedOut,
}: {
  data: ProfileData;
  account: string | null;
  initialTab?: ProfileTab;
  initialWeek?: number;
  onFollow?: (next: FollowState) => void;
  signedOut?: boolean;
}) {
  const [weekNo, setWeekNo] = useState(initialWeek);
  const [follow, setFollow] = useState(data.manager.follow);
  const press = (next: FollowState) => {
    setFollow(next);
    onFollow?.(next);
  };
  // Overall is the head's line, so the list holds the rest (What binds 2 and 10).
  const shown = { ...data, manager: { ...data.manager, follow }, leagues: data.leagues.filter((league) => league.id !== OVERALL_LEAGUE) };
  return <ProfileView data={shown} account={account} initialTab={initialTab} weekNo={weekNo} onWeek={setWeekNo} onFollow={press} signedOut={signedOut} />;
}
