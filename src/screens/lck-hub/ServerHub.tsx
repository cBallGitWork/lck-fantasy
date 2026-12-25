import { useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { browserZone, Empty, Loading, PageFrame, useSignIn } from "../../parts";
import { useClock } from "../../server/useClock";
import { LckHubPage } from "./LckHubPage";
import { hubOf } from "./server";
import type { LckHubData } from "./types";
import { useHubView } from "./useHubView";
import { WORDS } from "./words";

/** Schedule on the server (spec/12, LCK hub), moving as each series ends. Open to a visitor. */
export function ServerHub() {
  const { signedIn } = useSignIn();
  const read = useQuery(api.gameweeks.seasonSchedule.seasonSchedule, REGION_SEASON);
  const rosters = useQuery(api.gameweeks.seasonSchedule.teamRosters, REGION_SEASON);
  const team = useQuery(api.gameweeks.myPoints.myWeekPoints, signedIn ? REGION_SEASON : "skip");
  const now = useClock(read?.simNow ?? null);
  const data = useMemo(() => read && rosters && hubOf(read, rosters, now(), browserZone()), [read, rosters, now]);
  const account = team?.teamName ?? null;
  if (data === undefined || (signedIn && team === undefined)) return <Bare account={account} />;
  if (data === null || data.teams.length === 0) return <Bare account={account} title={WORDS.noSeries} />;
  return <Hub data={data} account={account} now={now} />;
}

function Hub({ data, account, now }: { data: LckHubData; account: string | null; now: () => number }) {
  return <LckHubPage data={data} account={account} now={now} {...useHubView(data)} />;
}

/** The page while it loads, or with no season to show. */
function Bare({ account, title }: { account: string | null; title?: string }) {
  return (
    <PageFrame screen="lck-hub" active="hub" account={account}>
      {title ? <Empty wholePage title={title} /> : <Loading />}
    </PageFrame>
  );
}
