import { useParams, useSearch } from "@tanstack/react-router";
import { useId, useState } from "react";
import { MADE_UP_MANAGER_IDS } from "../../fixtures/managers";
import { SIGNED_IN } from "../../fixtures/week3";
import { FootBar, NoSuchPage, PageFrame, TabPanel, Tabs, useDevState, useSignIn } from "../../parts";
import { PATHS, PROFILE_WEEK_SEARCH } from "../../paths";
import { SignedOutWindow } from "../pick-team-signed-out/SignedOutWindow";
import { Cheers, Leagues } from "./columns";
import { OVERALL_LEAGUE, PROFILE, PROFILES, type FollowState, type ProfileData } from "./fixtures";
import { FollowKey, ProfileHead } from "./head";
import "./profile.css";
import { ProfileHistory } from "./ProfileHistory";
import { ProfilePoints } from "./ProfilePoints";
import { ProfileTransfers } from "./ProfileTransfers";
import { TAB_NAMES, TABS, WORDS } from "./words";

export type ProfileTab = (typeof TABS)[number];

/** Following unfollows; Follow sends a request; Requested cancels it, with no confirm (spec/14). */
export function nextFollow(state: FollowState): FollowState {
  if (state === "follow") return "requested";
  if (state === "following" || state === "requested") return "follow";
  return state;
}

/**
 * A manager's profile (docs/design/approved/profile/): the head, its left side whose page it is and their Overall
 * line, its right the week's figures, on Points alone, and Follow; under a heavy rule the tabs, Points, History and
 * Transfers; then the week's cheers and jeers beside their leagues. No side column. On a phone it is one column and Follow is pinned in
 * the foot bar. Fed by props; the fixture feeds it until the backend does.
 */
export function Profile({
  data,
  account,
  initialTab = "Points",
  initialWeek = data.currentWeek,
  onFollow,
  signedOut = false,
}: {
  data: ProfileData;
  /** Your team's name, for the account menu; null for a visitor. */
  account: string | null;
  initialTab?: ProfileTab;
  initialWeek?: number;
  /** Tells the backend the follow key was pressed, with the state it moves to. */
  onFollow?: (next: FollowState) => void;
  /** Known signed out: Follow opens the signed-out window, and Log in comes back here (spec/12, Home). */
  signedOut?: boolean;
}) {
  const [tab, setTab] = useState<ProfileTab>(initialTab);
  const [weekNo, setWeekNo] = useState(initialWeek);
  const [follow, setFollow] = useState(data.manager.follow);
  const tabsId = useId();
  const week = data.weeks.find((w) => w.week === weekNo);
  if (!week) throw new Error(`No Week ${weekNo} on ${data.manager.team}'s profile`);
  const hasWeek = (n: number) => data.weeks.some((w) => w.week === n);

  const [askingIn, setAskingIn] = useState(false);
  const pressFollow = () => {
    if (signedOut) return setAskingIn(true);
    const next = nextFollow(follow);
    setFollow(next);
    onFollow?.(next);
  };
  const openWeek = (n: number) => {
    setWeekNo(n);
    setTab("Points");
  };

  // Overall is the head's line, so the list holds the rest (What binds 2 and 10).
  const leagues = data.leagues.filter((league) => league.id !== OVERALL_LEAGUE);
  return (
    <PageFrame screen="profile" account={account}>
      <ProfileHead manager={data.manager} week={tab === "Points" ? week : undefined} follow={follow} onFollow={pressFollow} onWeek={setWeekNo} hasPrev={hasWeek(weekNo - 1)} hasNext={hasWeek(weekNo + 1)} />
      <div className="profile__body">
        <div className="profile__tabs">
          <Tabs display id={tabsId} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={tab} onChoose={setTab} label={WORDS.profile} />
        </div>
        <TabPanel id={tabsId} className="profile__main">
          {tab === "Points" && <ProfilePoints week={week} />}
          {tab === "History" && <ProfileHistory rows={data.history} buffsLeft={data.buffsLeft} pastSeasons={data.pastSeasons} onOpenWeek={openWeek} />}
          {tab === "Transfers" && <ProfileTransfers weeks={data.transfers} />}
        </TabPanel>
      </div>
      <div className={tab === "Points" ? "profile__columns" : "profile__columns profile__columns--alone"}>
        {tab === "Points" && <Cheers week={week.week} list={week.cheers} />}
        <Leagues leagues={leagues} />
      </div>
      {follow !== "self" && (
        <FootBar label={data.manager.team}>
          <FollowKey follow={follow} onFollow={pressFollow} />
        </FootBar>
      )}
      {askingIn && <SignedOutWindow onClose={() => setAskingIn(false)} />}
    </PageFrame>
  );
}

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
    return <NoSuchPage screen="profile" account={SIGNED_IN} title={WORDS.noSuchManager} go={{ to: PATHS.leagues }} word={WORDS.leagues} />;
  const data = PROFILES[managerId] ?? PROFILE;
  // `?week=2` opens that week's team, as Highest links it; a week the profile hasn't, its current.
  const week = Number(search[PROFILE_WEEK_SEARCH]);
  const initialWeek = data.weeks.some((w) => w.week === week) ? week : data.currentWeek;
  // Keyed by week too, so Highest on this manager's own profile opens its week.
  return <Profile key={`${data.manager.id}-${initialWeek}`} data={data} account={SIGNED_IN} initialTab={initialTab} initialWeek={initialWeek} signedOut={signedOut} />;
}
