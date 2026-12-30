import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { REGION_SEASON } from "../../shared/region";
import type { ServerWeek } from "./week";

/** The manager's week as the squad pages and the cards read it (spec/03, Between the splits): the open one, or, with
 *  every stored deadline passed, the locked last one until its last series finishes. Undefined while either loads,
 *  null with neither; `locked` once the locked one answers. */
export function useMyWeek(args: typeof REGION_SEASON | "skip"): { week: ServerWeek | null | undefined; locked: boolean } {
  const open = useQuery(api.squads.weekStore.myWeek, args);
  const locked = useQuery(api.squads.weekStore.myWeek, args !== "skip" && open === null ? { ...args, locked: true } : "skip");
  return { week: open ?? locked, locked: !!locked };
}
