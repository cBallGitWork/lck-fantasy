import { useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "../../../convex/_generated/api";
import type { PriceChanges } from "../../../convex/squads/priceChanges";
import { REGION_SEASON } from "../../../shared/region";
import { LoadingPage, useSignIn, useZone } from "../../parts";
import { heldKeys } from "../../server/card";
import { PriceWeeks } from "./PriceWeeks";
import { priceWeeksOf } from "./server";

/** A season not stored has no moves, from Week 1. */
const NO_MOVES: PriceChanges = { current: 1, weeks: [] };

/** Price changes on the server (spec/12, Price changes): the real weekly moves, open to a visitor; a manager's own
 *  squad for the open week stands first. */
export function ServerPriceChanges() {
  const { signedIn } = useSignIn();
  const mine = signedIn ? REGION_SEASON : "skip";
  const read = useQuery(api.squads.priceChanges.priceChanges, REGION_SEASON);
  const team = useQuery(api.gameweeks.myPoints.myWeekPoints, mine);
  const week = useQuery(api.squads.weekStore.myWeek, mine);
  const account = team?.teamName ?? null;
  const zone = useZone();
  const held = useMemo(() => heldKeys(week ?? null), [week]);
  const weeks = useMemo(() => (read === undefined ? undefined : priceWeeksOf(read ?? NO_MOVES, held, zone)), [read, held, zone]);
  if (weeks === undefined || (signedIn && (team === undefined || week === undefined))) return <LoadingPage page="priceChanges" account={account} />;
  return <PriceWeeks account={account} hasSquad={held.size > 0} weeks={weeks} />;
}
