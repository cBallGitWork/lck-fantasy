// The server's weekly price moves as Price changes' weeks (spec/12, Price changes). Pure, so it is tested without a deployment.
import type { PriceChange, PriceChanges } from "../../../convex/squads/priceChanges";
import { pickKey } from "../../../convex/squads/squad";
import { WON_PER_M } from "../../../shared/money";
import { momentIn } from "../../parts";
import { RIFT_SLOT_OF } from "../../rift";
import { pageId } from "../../server/week";
import type { PriceMove, PriceWeek } from "./types";

/** A move as a row; `mine` is your squad, by `pickKey`. */
const moveOf = (change: PriceChange, mine: ReadonlySet<string>): PriceMove => ({
  id: pageId(change),
  name: change.name,
  team: change.teamId,
  role: RIFT_SLOT_OF[change.role],
  wasM: change.was / WON_PER_M,
  nowM: change.now / WON_PER_M,
  ownedPct: change.owned === null ? null : Math.round(change.owned * 100),
  mine: mine.has(pickKey(change)),
});

/** Each week with prices set by a weekly move, by number, set in `zone`; before the first, the current week alone, with no moves. */
export function priceWeeksOf({ current, weeks }: PriceChanges, mine: ReadonlySet<string>, zone: string): Map<number, PriceWeek> {
  if (weeks.length === 0) return new Map([[current, { week: current, rises: [], falls: [] }]]);
  return new Map(
    weeks.map(({ gameweek, at, changes }) => {
      const rows = changes.map((change) => moveOf(change, mine));
      return [gameweek, { week: gameweek, set: { local: momentIn(at, zone, { date: true, dayName: false }) }, rises: rows.filter((row) => row.nowM > row.wasM), falls: rows.filter((row) => row.nowM < row.wasM) }];
    }),
  );
}
