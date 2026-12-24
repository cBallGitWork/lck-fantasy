import { useParams, useSearch } from "@tanstack/react-router";
import { useId, useState } from "react";
import { MADE_UP_MANAGER_IDS } from "../../fixtures/managers";
import { SIGNED_IN } from "../../fixtures/week3";
import { Columns, Flag, HangulBanner, NoSuchPage, OutlinedKey, PageFrame, SponsorNote, TabPanel, Tabs, TierMark, useDevState, useSignIn } from "../../parts";
import { KOREAN } from "../../../shared/region";
import { PATHS, PROFILE_WEEK_SEARCH } from "../../paths";
import { SignedOutWindow } from "../pick-team-signed-out/SignedOutWindow";
import { PROFILE, PROFILES, type FollowState, type ProfileData, type ProfileManager } from "./fixtures";
import "./profile.css";
import { ProfileHistory } from "./ProfileHistory";
import { ProfilePoints } from "./ProfilePoints";
import { ProfileSide } from "./ProfileSide";
import { ProfileTransfers } from "./ProfileTransfers";
import { FOLLOW_LABEL, TAB_NAMES, TABS, WORDS } from "./words";

export type ProfileTab = (typeof TABS)[number];

/** Following unfollows; Follow sends a request; Requested cancels it, with no confirm (spec/14). */
export function nextFollow(state: FollowState): FollowState {
  if (state === "follow") return "requested";
  if (state === "following" || state === "requested") return "follow";
  return state;
}

/**
 * A manager's profile (docs/design/approved/profile/): the hangul banner, then Points, History and
 * Transfers, with her leagues beside each. Fed by props; the fixture feeds it until the backend does.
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
  if (!week) throw new Error(`No Week ${weekNo} on ${data.manager.name}'s profile`);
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

  return (
    <PageFrame screen="profile" account={account} sponsorNoted>
      <Banner manager={data.manager} follow={follow} onFollow={pressFollow} />
      <Tabs id={tabsId} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={tab} onChoose={setTab} label={WORDS.profile} />
      <Columns className="profile__grid">
        <TabPanel id={tabsId} className="profile__main">
          {tab === "Points" && <ProfilePoints week={week} hasPrev={hasWeek(weekNo - 1)} hasNext={hasWeek(weekNo + 1)} onWeek={setWeekNo} />}
          {tab === "History" && <ProfileHistory rows={data.history} buffsLeft={data.buffsLeft} pastSeasons={data.pastSeasons} onOpenWeek={openWeek} />}
          {tab === "Transfers" && <ProfileTransfers weeks={data.transfers} />}
        </TabPanel>
        <aside className="profile__side">
          <ProfileSide leagues={data.leagues} cheers={tab === "Points" ? { week: week.week, list: week.cheers } : undefined} />
        </aside>
      </Columns>
      <SponsorNote />
      {askingIn && <SignedOutWindow onClose={() => setAskingIn(false)} />}
    </PageFrame>
  );
}

/** The hangul banner (spec/13): the team name in hangul in the favourite team's colours, in English, the manager, her Overall tier (spec/08), and the follow key. With no hangul, as in the LEC, the team name alone (Craig, 17 Nov 2026; spec/16). */
function Banner({ manager, follow, onFollow }: { manager: ProfileManager; follow: FollowState; onFollow: () => void }) {
  const hangul = KOREAN && manager.hangul;
  return (
    <header className="profile__banner">
      <h1 className="profile__hangul">{hangul ? <HangulBanner hangul={hangul} team={manager.favouriteTeam} /> : manager.teamName}</h1>
      <p className="profile__team">
        {hangul && <b>{manager.teamName}</b>}
        <span className="profile__name">
          <Flag country={manager.country} className="profile__flag" />
          {manager.name}
        </span>
      </p>
      <TierMark standing={manager.overall} className="profile__tier" />
      {follow !== "self" && (
        <span className="profile__follow">
          <OutlinedKey onClick={onFollow}>{FOLLOW_LABEL[follow]}</OutlinedKey>
        </span>
      )}
    </header>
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
