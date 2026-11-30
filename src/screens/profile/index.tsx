import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { useDevState } from "../../parts";
import { PROFILE } from "./fixtures";
import { ProfilePage, type ProfileTab } from "./ProfilePage";

/** The route (`/manager/$managerId`), on the made-up Week 3 until the backend feeds it. `?state=history` or `transfers` opens that tab, in dev. */
export function ProfileScreen() {
  return <ProfilePage data={PROFILE} account={SAMPLE_MANAGER.teamName} initialTab={useDevState<ProfileTab>({ history: "History", transfers: "Transfers" })} />;
}
