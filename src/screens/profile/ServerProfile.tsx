import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { useRef, useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { FollowRefusal } from "../../../convex/following/page";
import { REGION_SEASON } from "../../../shared/region";
import { browserZone, Loading, NoSuchPage, PageFrame, savedOrRefused, useFocusOnceLoaded, useSignIn, useToast } from "../../parts";
import { PATHS } from "../../paths";
import { useSeasonTables } from "../../server/leagues";
import { useShownWeek } from "../../server/useShownWeek";
import { useWeekFigures } from "../../server/weekFigures";
import type { FollowState } from "./fixtures";
import { ProfileView } from "./ProfileView";
import { dataOf, refusedLine } from "./server";
import { WORDS } from "./words";

/**
 * A manager's profile on the server (spec/12, Manager profile): anyone's, signed in or not, by the entry its address
 * names. It opens on the week `asked`, or the latest past its deadline, and each week's team is read as it is shown.
 */
export function ServerProfile({ managerId, asked }: { managerId: string; asked: number }) {
  const { signedIn, teamName = null } = useSignIn();
  const navigate = useNavigate();
  const [weekNo, setWeekNo] = useState(asked);
  const { toast, say } = useToast();

  const who = { ...REGION_SEASON, manager: managerId };
  const profile = useQuery(api.profile.page.managerProfile, who);
  const shown = profile?.weeks.find((week) => week.gameweek === weekNo)?.gameweek ?? profile?.weeks[0]?.gameweek;
  const inWeek = shown === undefined ? "skip" : { ...who, gameweek: shown };
  const week = useQuery(api.profile.page.managerWeek, inWeek) ?? undefined;
  const games = useShownWeek(week);
  const figures = useWeekFigures(week);
  const cheers = useQuery(api.profile.page.weekCheers, inWeek);
  const tableOf = useSeasonTables(profile?.leagues);

  const entry = profile?.entry;
  const state = useQuery(api.following.page.followState, signedIn && entry ? { entry } : "skip");
  const ask = useMutation(api.following.page.askToFollow);
  const stop = useMutation(api.following.page.stopFollowing);
  // One press at a time: the key changes only once the server has answered.
  const sending = useRef(false);

  if (profile === null) return <NoSuchPage screen="profile" account={teamName} title={WORDS.noSuchManager} go={{ to: PATHS.leagues }} word={WORDS.leagues} />;
  if (profile === undefined || (signedIn && state === undefined)) return <LoadingProfile account={teamName} />;

  const onFollow = async (next: FollowState) => {
    // Signed in with no team yet: following starts from one, as the Following page does.
    if (state === null) return navigate({ to: PATHS.createTeam });
    if (sending.current) return;
    sending.current = true;
    const answer = await savedOrRefused<FollowRefusal>(() => (next === "requested" ? ask({ ...REGION_SEASON, entry: profile.entry }) : stop({ entry: profile.entry })), refusedLine, WORDS.followFailed);
    sending.current = false;
    if ("refused" in answer) say(answer.refused);
  };
  const data = dataOf({ profile, follow: state ?? "follow", shown, week, games, figures, cheers, tableOf, zone: browserZone() });
  return (
    <>
      <ProfileView data={data} account={teamName} weekNo={shown} onWeek={setWeekNo} onFollow={(next) => void onFollow(next)} signedOut={!signedIn} />
      {toast}
    </>
  );
}

function LoadingProfile({ account }: { account: string | null }) {
  useFocusOnceLoaded();
  return (
    <PageFrame screen="profile" account={account}>
      <Loading />
    </PageFrame>
  );
}
