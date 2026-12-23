// Who a team plays this week, as the Rift, the List view and the list each show it by a player.

import { against } from "../../parts";

/** One of a team's series this week: who against, and the day. */
export interface Fixture {
  opponent: string;
  day: string;
}

/** `v DK, NS`: both of a team's opponents this week, in the order played (Craig, 26 Nov 2026), or nothing. */
export function weekAgainst(fixtures: Record<string, Fixture[]>, team: string): string {
  const opponents = (fixtures[team] ?? []).map((f) => f.opponent);
  return opponents.length > 0 ? against(opponents) : "";
}
