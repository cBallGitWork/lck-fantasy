import { useParams } from "@tanstack/react-router";
import { MADE_UP_MANAGER_IDS } from "../../fixtures/managers";
import { SIGNED_IN } from "../../fixtures/week3";
import { ArrowLink, Empty, PageFrame, useDevState } from "../../parts";
import { PATHS } from "../../paths";
import { PROFILE, PROFILES } from "./fixtures";
import { ProfilePage } from "./ProfilePage";
import type { ProfileTab } from "./rules";
import { WORDS } from "./words";

/**
 * The route (`/manager/$managerId`), on the made-up Week 3 until the backend feeds it: the manager's own profile where one is made up,
 * else Minji's for a made-up manager without one; an id naming nobody says so, never another manager's profile (plate.md, States: Empty).
 * `?state=history` or `transfers` opens that tab, in dev.
 */
export function ProfileScreen() {
  const { managerId = "" } = useParams({ strict: false });
  const initialTab = useDevState<ProfileTab>({ history: "History", transfers: "Transfers" });
  if (!MADE_UP_MANAGER_IDS.has(managerId))
    return (
      <PageFrame screen="profile" account={SIGNED_IN}>
        <Empty title={WORDS.noSuchManager}>
          <ArrowLink go={{ to: PATHS.leagues }}>{WORDS.leagues}</ArrowLink>
        </Empty>
      </PageFrame>
    );
  const data = PROFILES[managerId] ?? PROFILE;
  return <ProfilePage key={data.manager.id} data={data} account={SIGNED_IN} initialTab={initialTab} />;
}
