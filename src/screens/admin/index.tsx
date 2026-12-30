import { useMutation, useQueries } from "convex/react";
import { ConvexError } from "convex/values";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import type { AdminRefusal } from "../../../convex/admin/access";
import type { SeasonReport } from "../../../convex/admin/seasonReport";
import type { Played, SimState } from "../../../convex/admin/sim";
import type { TopUps } from "../../../convex/admin/topUps";
import type { CheerLine } from "../../../convex/following/lines";
import type { StoredStream } from "../../../convex/world/streams";
import { Empty, type SignIn, useSignIn, useZone } from "../../parts";
import { REGION, REGION_SEASON } from "../../../shared/region";
import { AdminFrame, AdminPage, asError, Shut, type Alert, type Press, type Read } from "./AdminPage";
import { useJobs } from "./jobs";
import type { NewsReads } from "./NewsTab";
import { WORDS } from "./words";

/** Why an admin read was refused, if it was refused for who is signed in. */
function refusalOf(read: unknown): AdminRefusal | undefined {
  return read instanceof ConvexError ? (read.data as AdminRefusal) : undefined;
}

/** The Report's read: the picked season's, else the season being played's (spec/15). */
const reportArgs = (year: number | undefined): Record<string, string | number> =>
  year === undefined ? { competition: REGION.name } : { competition: REGION.name, year };

/** The admin section for a signed-in account: the Sim tab's state, the alerts and its presses. An
 *  account that isn't an admin is handed back to `onRefused`, once. */
export function Opened({ onRefused }: { onRefused: (refusal: AdminRefusal) => void }) {
  // The Report's season: none picked opens the season being played (spec/15).
  const [year, setYear] = useState<number>();
  // `useQueries` resubscribes whenever its object is a new one, so it is made once per picked season (#575).
  const queries = useMemo(
    () => ({
      sim: { query: api.admin.sim.simState, args: {} },
      alerts: { query: api.admin.alerts.alertList, args: {} },
      report: { query: api.admin.seasonReport.seasonReport, args: reportArgs(year) },
      lines: { query: api.following.lineStore.adminLines, args: {} },
      topUps: { query: api.admin.topUps.topUps, args: { competition: REGION.name } },
      streams: { query: api.world.streams.streamList, args: { competition: REGION.name } },
      rosters: { query: api.gameweeks.seasonSchedule.teamRosters, args: REGION_SEASON },
      schedule: { query: api.gameweeks.seasonSchedule.seasonSchedule, args: REGION_SEASON },
      news: { query: api.world.news.newsList, args: REGION_SEASON },
    }),
    [year],
  );
  const reads = useQueries(queries);
  const presses: Record<Press, (args: { competition: string; at: number }) => Promise<Played>> = {
    nextDay: useMutation(api.admin.sim.nextDay),
    weekEnd: useMutation(api.admin.sim.weekEnd),
    playToEnd: useMutation(api.admin.sim.playToEnd),
  };
  const start = useMutation(api.admin.sim.start);
  const wipe = useMutation(api.admin.sim.wipe);
  const closeAlert = useMutation(api.admin.alerts.closeAlert);
  const drafts = useMutation(api.following.lineStore.loadDrafts);
  const addLine = useMutation(api.following.lineStore.addCheerLine);
  const approve = useMutation(api.following.lineStore.approveCheerLine);
  const topUp = useMutation(api.admin.topUps.topUp);
  const addStream = useMutation(api.world.streams.addStream);
  const editStream = useMutation(api.world.streams.editStream);
  const removeStream = useMutation(api.world.streams.removeStream);
  const setNews = useMutation(api.world.news.setNews);
  const clearNews = useMutation(api.world.news.clearNews);
  const jobs = useJobs();
  const zone = useZone();
  const sim = reads.sim as Read<SimState>;
  const refused = refusalOf(sim);
  useEffect(() => {
    if (refused !== undefined) onRefused(refused);
  }, [refused, onRefused]);
  const press = (which: Press, at: number) => presses[which]({ competition: REGION.name, at });
  return (
    <AdminPage
      sim={sim}
      alerts={reads.alerts as Read<Alert[]>}
      report={reads.report as Read<SeasonReport>}
      lines={reads.lines as Read<CheerLine[]>}
      topUps={reads.topUps as Read<TopUps>}
      onTopUp={(gameweek) => topUp({ competition: REGION.name, gameweek })}
      streams={reads.streams as Read<StoredStream[]>}
      onAddStream={(stream) => addStream({ competition: REGION.name, stream })}
      onEditStream={(id, stream) => editStream({ id: id as Id<"streams">, stream })}
      onRemoveStream={(id) => removeStream({ id: id as Id<"streams"> })}
      onDrafts={() => drafts({})}
      onAdd={(line) => addLine(line)}
      onApprove={(id) => approve({ id })}
      onSeason={setYear}
      onPress={press}
      onStart={(managers) => start({ managers })}
      onWipe={() => wipe({})}
      onClose={(alert) => closeAlert({ alert: alert as Id<"alerts"> })}
      zone={zone}
      jobs={jobs}
      newsDesk={{
        rosters: reads.rosters as NewsReads["rosters"],
        schedule: reads.schedule as NewsReads["schedule"],
        news: reads.news as NewsReads["news"],
        onSetNews: (news) => setNews({ competition: REGION.name, news }),
        onClearNews: (pick) => clearNews({ competition: REGION.name, pick }),
      }}
    />
  );
}

/** Leaves for the provider's sign-in; what went wrong when it can't, for the page to say. */
export async function signInError(signIn: SignIn["signIn"], provider: string): Promise<Error | undefined> {
  try {
    await signIn(provider);
    return undefined;
  } catch (error) {
    console.error(`Sign-in with ${provider} failed:`, error);
    return asError(error);
  }
}

function Admin() {
  const { signedIn, open, signIn } = useSignIn();
  const [failed, setFailed] = useState<Error>();
  const onSignIn = (provider: string) => void signInError(signIn, provider).then(setFailed);
  const [refused, setRefused] = useState<AdminRefusal>();
  const onRefused = useCallback((refusal: AdminRefusal) => setRefused(refusal), []);
  if (!signedIn)
    return (
      <AdminFrame>
        <Shut line={WORDS.refused({ rule: "signedOut" })} providers={open} failed={failed} onSignIn={onSignIn} />
      </AdminFrame>
    );
  if (refused !== undefined)
    return (
      <AdminFrame>
        <Shut
          line={WORDS.refused(refused)}
          providers={refused.rule === "signedOut" ? open : []}
          failed={failed}
          onSignIn={onSignIn}
        />
      </AdminFrame>
    );
  return <Opened onRefused={onRefused} />;
}

/** The admin section (`/admin`): sign in as an admin, then Sim, Alerts and Report; without Convex it says so. */
export function AdminScreen() {
  if (!import.meta.env.VITE_CONVEX_URL)
    return (
      <AdminFrame>
        <Empty title={WORDS.noConvex} />
      </AdminFrame>
    );
  return <Admin />;
}
