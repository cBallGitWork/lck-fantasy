import { useId, useState } from "react";
import { Columns, Flag, HangulBanner, OutlinedKey, PageFrame, SponsorNote, TabPanel, Tabs, TierMark } from "../../parts";
import { KOREAN } from "../../../shared/region";
import { SignedOutWindow } from "../pick-team-signed-out/SignedOutWindow";
import type { FollowState, ProfileData, ProfileManager } from "./fixtures";
import "./profile.css";
import { ProfileHistory } from "./ProfileHistory";
import { ProfilePoints } from "./ProfilePoints";
import { ProfileSide } from "./ProfileSide";
import { ProfileTransfers } from "./ProfileTransfers";
import { nextFollow } from "./rules";
import { FOLLOW_LABEL, TAB_NAMES, TABS, WORDS } from "./words";

export type ProfileTab = (typeof TABS)[number];

/**
 * A manager's profile (docs/design/approved/profile/): the hangul banner, then Points, History and
 * Transfers, with her leagues beside each. Fed by props; the fixture feeds it until the backend does.
 */
export function ProfilePage({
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
