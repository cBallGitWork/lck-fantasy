import { useParams, useSearch } from "@tanstack/react-router";
import { MADE_UP_MANAGER_IDS } from "../../fixtures/managers";
import { SIGNED_IN } from "../../fixtures/week3";
import { ArrowLink, Empty, PageFrame, useDevState, useSignIn } from "../../parts";
import { PATHS, PROFILE_WEEK_SEARCH } from "../../paths";
import { PROFILE, PROFILES } from "./fixtures";
import { ProfilePage } from "./ProfilePage";
import type { ProfileTab } from "./rules";
import { WORDS } from "./words";

/**
 * The route (`/manager/$managerId`), on the made-up Week 3 until the backend feeds it: the manager's own profile where one is made up,
 * else Minji's for a made-up manager without one; an id naming nobody says so, never another manager's profile (plate.md, States: Empty).
 * `?week=2` opens that week's Points, as Highest links it; `?state=history` or `transfers` opens that tab, in dev.
 */
export function ProfileScreen() {
  const { managerId = "" } = useParams({ strict: false });
  const initialTab = useDevState<ProfileTab>({ history: "History", transfers: "Transfers" });
  const search: Record<string, unknown> = useSearch({ strict: false });
  const { signedOut } = useSignIn();
  if (!MADE_UP_MANAGER_IDS.has(managerId))
    return (
      <PageFrame screen="profile" account={SIGNED_IN}>
        <Empty title={WORDS.noSuchManager}>
          <ArrowLink go={{ to: PATHS.leagues }}>{WORDS.leagues}</ArrowLink>
        </Empty>
      </PageFrame>
    );
  const data = PROFILES[managerId] ?? PROFILE;
  // `?week=2` opens that week's team, as Highest links it; a week the profile hasn't, its current.
  const week = Number(search[PROFILE_WEEK_SEARCH]);
  const initialWeek = data.weeks.some((w) => w.week === week) ? week : data.currentWeek;
  return <ProfilePage key={data.manager.id} data={data} account={signedOut ? null : SIGNED_IN} initialTab={initialTab} initialWeek={initialWeek} signedOut={signedOut} />;
}
