// Who a team plays this week, as a slot and the list each show it by a player.

/** One of a team's series this week: who against, and the day. */
export interface Fixture {
  opponent: string;
  day: string;
}

/** `DK, NS`: both of a team's opponents this week, in the order played (Craig, 26 Nov 2026), or nothing. */
export const weekAgainst = (fixtures: Record<string, Fixture[]>, team: string): string => (fixtures[team] ?? []).map((f) => f.opponent).join(", ");
