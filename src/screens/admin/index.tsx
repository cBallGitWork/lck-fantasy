import { useMutation, useQueries } from "convex/react";
import { ConvexError } from "convex/values";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import type { AdminRefusal } from "../../../convex/admin/access";
import type { SeasonReport } from "../../../convex/admin/seasonReport";
import type { SimState } from "../../../convex/admin/sim";
import { browserZone, Empty } from "../../parts";
import { REGION } from "../../../shared/region";
import { AdminFrame, AdminPage, PasswordForm, type Alert, type Press, type Read } from "./AdminPage";
import { WORDS } from "./words";

/** Why an admin read was refused, if it was refused for its password. */
function refusalOf(read: unknown): AdminRefusal["rule"] | undefined {
  return read instanceof ConvexError ? (read.data as AdminRefusal).rule : undefined;
}

/** The admin section, once the password is typed: the Sim tab's state, the alerts and the two presses. */
export function Opened({ password, onRefused }: { password: string; onRefused: (rule: AdminRefusal["rule"]) => void }) {
  // `useQueries` resubscribes whenever its object is a new one, so it is made once a password (#575).
  const queries = useMemo(
    () => ({
      sim: { query: api.admin.sim.simState, args: { password } },
      alerts: { query: api.admin.alerts.alertList, args: { password } },
      report: { query: api.admin.seasonReport.seasonReport, args: { password, competition: REGION.name } },
    }),
    [password],
  );
  const reads = useQueries(queries);
  const nextDay = useMutation(api.admin.sim.nextDay);
  const playToEnd = useMutation(api.admin.sim.playToEnd);
  const closeAlert = useMutation(api.admin.alerts.closeAlert);
  const sim = reads.sim as Read<SimState>;
  const refused = refusalOf(sim);
  // A refused password goes back to the password form, saying why.
  useEffect(() => {
    if (refused !== undefined) onRefused(refused);
  }, [refused, onRefused]);
  const press = (which: Press) => (which === "nextDay" ? nextDay : playToEnd)({ password, competition: REGION.name });
  return (
    <AdminPage
      sim={sim}
      alerts={reads.alerts as Read<Alert[]>}
      report={reads.report as Read<SeasonReport>}
      onPress={press}
      onClose={(alert) => closeAlert({ password, alert: alert as Id<"alerts"> })}
      zone={browserZone()}
    />
  );
}

function Admin() {
  const [password, setPassword] = useState<string>();
  const [refused, setRefused] = useState<string>();
  const onRefused = useCallback((rule: AdminRefusal["rule"]) => {
    setRefused(WORDS.refused[rule]);
    setPassword(undefined);
  }, []);
  if (password === undefined)
    return (
      <AdminFrame>
        <PasswordForm
          refused={refused}
          onPassword={(typed) => {
            setRefused(undefined);
            setPassword(typed);
          }}
        />
      </AdminFrame>
    );
  return <Opened password={password} onRefused={onRefused} />;
}

/** The admin section (`/admin`): the password form, then Sim, Alerts and Report; without Convex it says so. */
export function AdminScreen() {
  if (!import.meta.env.VITE_CONVEX_URL)
    return (
      <AdminFrame>
        <Empty title={WORDS.noConvex} />
      </AdminFrame>
    );
  return <Admin />;
}
