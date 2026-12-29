// A gameweek's name as a manager reads it (spec/10, Gameweeks: each split starts at Week 1 again; Craig, 26 Dec 2026),
// for the pages (src/parts/words.ts, which reads the site's season) and the server's admin alerts alike.

/** What a season says of its splits: their names, and each gameweek's. */
export type SeasonSplits = { splits: readonly { number: number; name: string; closedTest?: boolean }[]; gameweeks: readonly { number: number; split: number }[] };

/** A gameweek's number as a player reads it: each split starts at Week 1 again, where the season counts on. One the season doesn't list keeps its own. */
export function weekNo(week: number, { gameweeks }: Pick<SeasonSplits, "gameweeks">): number {
  const split = gameweeks.find(({ number }) => number === week)?.split;
  return split === undefined ? week : gameweeks.filter((one) => one.split === split && one.number <= week).length;
}

/** A week's name, from its number in the season: `Week 3`. */
export const weekName = (week: number, season: Pick<SeasonSplits, "gameweeks">) => `Week ${weekNo(week, season)}`;

/** A week with its competition or split: `LCK Week 3`. */
export const weekLine = (competition: string, week: number, season: Pick<SeasonSplits, "gameweeks">) => `${competition} ${weekName(week, season)}`;

/** A week's name where weeks of more than one split can stand together: `Split 2 Week 1`, or `Week 1` in a season
 *  whose weeks are one split's so far, such as the LCK's 2027 while only the Cup has weeks. */
export function weekOfSeason(week: number, season: SeasonSplits): string {
  const split = season.gameweeks.find(({ number }) => number === week)?.split;
  const withWeeks = new Set(season.gameweeks.map((gameweek) => gameweek.split));
  const name = withWeeks.size > 1 ? season.splits.find(({ number }) => number === split)?.name : undefined;
  return name === undefined ? weekName(week, season) : weekLine(name, week, season);
}
