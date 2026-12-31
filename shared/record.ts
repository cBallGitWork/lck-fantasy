// A team's record, as Schedule's Fixtures and the Series page both count it (spec/12; #1081): series won and lost
// over the whole split so far, the playoffs included, each counted once it is over.

/** Series won and lost so far in the split. */
export type SeriesRecord = [number, number];

/** A series over, as a record counts it: its teams' codes, one not known yet null, and the games each has won. */
export type Played = { teams: readonly (string | null)[]; score: readonly number[] };

/** A team's record over `played`. */
export function recordOf(played: readonly Played[], team: string): SeriesRecord {
  const won = played.flatMap(({ teams, score }) => {
    const at = teams.indexOf(team);
    return at === -1 ? [] : [score[at]! > score[1 - at]!];
  });
  return [won.filter(Boolean).length, won.filter((one) => !one).length];
}
