import { useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { cx, FootBar, HEADS, Empty, PageFrame, TabPanel, Tabs, useAddressTab } from "../../parts";
import { PROFILE_WEEK_SEARCH, TAB_SEARCH } from "../../paths";
import { SignedOutWindow } from "../pick-team-signed-out/SignedOutWindow";
import { Cheers, Leagues } from "./columns";
import type { FollowState, ProfileData } from "./fixtures";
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
 * the foot bar. A manager with no week past a deadline has no points, history or transfers yet.
 */
export function ProfilePage({
  data,
  account,
  initialTab = "Points",
  weekNo,
  onFollow,
  signedOut = false,
}: {
  data: Omit<ProfileData, "currentWeek">;
  /** Your team's name, for the account menu; null for a visitor. */
  account: string | null;
  initialTab?: ProfileTab;
  /** The week on show; none before the manager's first. */
  weekNo: number | undefined;
  /** The follow key was pressed, with the state it moves to. */
  onFollow: (next: FollowState) => void;
  /** Known signed out: Follow opens the signed-out window, and Log in comes back here (spec/12, Home). */
  signedOut?: boolean;
}) {
  const [tab, setTab] = useAddressTab<ProfileTab>(TABS, initialTab);
  const navigate = useNavigate();
  const tabsId = useId();
  const { follow } = data.manager;
  const week = data.weeks.find((w) => w.week === weekNo);
  if (weekNo !== undefined && !week) throw new Error(`No Week ${weekNo} on ${data.manager.team}'s profile`);
  const hasWeek = (n: number) => data.weeks.some((w) => w.week === n);

  const [askingIn, setAskingIn] = useState(false);
  const pressFollow = () => (signedOut ? setAskingIn(true) : onFollow(nextFollow(follow)));
  // The address takes the week, as it does a tab, so a reload, or Back from a player's card, shows it again (spec/12, The pages).
  const openWeek = (n: number) =>
    void navigate({
      to: ".",
      search: (now: Record<string, unknown>) => ({ ...now, [PROFILE_WEEK_SEARCH]: n, [TAB_SEARCH]: "Points" satisfies ProfileTab }),
      replace: true,
      resetScroll: false,
    });

  const onPoints = tab === "Points" ? week : undefined;
  return (
    <PageFrame screen="profile" account={account} accountOn={follow === "self"}>
      <ProfileHead manager={data.manager} week={onPoints} follow={follow} onFollow={pressFollow} onWeek={openWeek} hasPrev={week !== undefined && hasWeek(week.week - 1)} hasNext={week !== undefined && hasWeek(week.week + 1)} />
      <div className="page-frame__body page-frame__body--flush">
        <div className="profile__tabs">
          <Tabs display id={tabsId} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={tab} onChoose={setTab} label={WORDS.profile} />
        </div>
        <TabPanel id={tabsId} className="profile__main">
          {!week && tab !== "Transfers" && <Empty title={HEADS.noPoints} />}
          {onPoints && <ProfilePoints week={onPoints} />}
          {week && tab === "History" && <ProfileHistory rows={data.history} buffsLeft={data.buffsLeft} pastSeasons={data.pastSeasons} onOpenWeek={openWeek} />}
          {tab === "Transfers" && <ProfileTransfers weeks={data.transfers} />}
        </TabPanel>
      </div>
      <div className={cx("profile__columns", !onPoints && "profile__columns--alone")}>
        {onPoints?.cheers && <Cheers week={onPoints.week} list={onPoints.cheers} more={onPoints.moreCheers} />}
        <Leagues leagues={data.leagues} />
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
