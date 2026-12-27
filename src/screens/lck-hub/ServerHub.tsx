import { useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { browserZone, Empty, Loading, PageFrame, useSignIn } from "../../parts";
import { useBetweenSplits } from "../../server/betweenSplits";
import { useClock } from "../../server/useClock";
import { useShownWeek } from "../../server/useShownWeek";
import { lineupOf } from "../home/server";
import { keptSquad } from "../pick-team-signed-out/keptSquad";
import { LckHub } from "./LckHub";
import { hubOf } from "./server";
import type { LckHubData } from "./types";
import { useHubView } from "./useHubView";
import { WORDS } from "./words";

/** Schedule on the server (spec/12, LCK hub), moving as each series ends. Open to a visitor; a manager's starters are marked
 *  on their series where Home shows his lineup. */
export function ServerHub() {
  const { signedIn } = useSignIn();
  const read = useQuery(api.gameweeks.seasonSchedule.seasonSchedule, REGION_SEASON);
  const rosters = useQuery(api.gameweeks.seasonSchedule.teamRosters, REGION_SEASON);
  const lineup = useLineup(signedIn);
  const now = useClock(read?.simNow ?? null);
  const data = useMemo(() => read && rosters && lineup && hubOf(read, rosters, now(), browserZone(), lineup.lineup), [read, rosters, lineup, now]);
  const account = lineup?.teamName ?? null;
  if (data === undefined || lineup === undefined) return <Bare account={account} />;
  if (data === null || data.teams.length === 0) return <Bare account={account} title={WORDS.noSeries} />;
  return <Hub data={data} account={account} now={now} />;
}

/** The signed-in manager's team name and Home's lineup (`lineupOf`), read as Home reads them; both none for a visitor or a
 *  manager with no team here. Undefined while loading. */
function useLineup(signedIn: boolean): { teamName: string | null; lineup: ReturnType<typeof lineupOf> } | undefined {
  const args = signedIn ? REGION_SEASON : "skip";
  const mine = useQuery(api.gameweeks.myPoints.myWeekPoints, args);
  const games = useShownWeek(mine?.week);
  const open = useQuery(api.squads.weekStore.myWeek, args);
  const market = useQuery(api.signIn.frontDoor.frontDoor, args);
  const between = useBetweenSplits(browserZone());
  if (!signedIn) return { teamName: null, lineup: null };
  if (mine === undefined || open === undefined || market === undefined || between === undefined || (mine?.week && !games)) return undefined;
  if (mine === null) return { teamName: null, lineup: null };
  const lineup = lineupOf({
    played: mine.week && games ? { week: mine.week, games, figures: null } : null,
    // The marks need no opponents, so the week's own series aren't read.
    open: open && { week: open, schedule: [] },
    onSale: market?.picks ?? [],
    ...(open?.startsAnew && { kept: keptSquad() }),
    between,
  });
  return { teamName: mine.teamName, lineup };
}

function Hub({ data, account, now }: { data: LckHubData; account: string | null; now: () => number }) {
  return <LckHub data={data} account={account} now={now} {...useHubView(data)} />;
}

/** The page while it loads, or with no season to show. */
function Bare({ account, title }: { account: string | null; title?: string }) {
  return (
    <PageFrame screen="lck-hub" active="hub" account={account}>
      {title ? <Empty wholePage title={title} /> : <Loading />}
    </PageFrame>
  );
}
