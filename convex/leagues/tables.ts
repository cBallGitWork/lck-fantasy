// League tables (spec/08-leagues.md, Tables; Legend and Rise). Every league ranks on total points
// over a run of gameweeks: the season, or one split, from the league's start.
import { sum } from "../../shared/sum";

/** How many members a page of `membersOffTable` (page.ts) is asked for: up to three reads each, so a page stays well
 *  inside the 4,096 reads Convex allows a call however big the league (#1169). Here, as the page imports it. */
export const OFF_TABLE_PAGE = 500;

export interface EntryGameweek {
  gameweek: number;
  points: number;
  /** Regular transfers made, the tie chain's first step (spec/08, Tables). */
  transfers: number;
  /** The Captains' points, the multiplier included (Faker 10 → 15); under Double Captain both count. */
  captainPoints: number;
  /** Squad plus bank at the gameweek's deadline, in won: the lower ranks higher when still level. */
  teamValue: number;
}

export interface LeagueMember {
  entryId: string;
  /** A gameweek with no row counts 0: right for one before a late joiner's first deadline. Settling
   *  a gameweek must write a row for every entry, so a data gap fails there, not here. */
  gameweeks: EntryGameweek[];
  /** When the team was made (its entry's creation time): the tie chain's last step, first ahead. */
  madeAt: number;
}

/** First to last gameweek, both counted: the season, or a split (Road to MSI inside Split 1). */
interface GameweekRange {
  first: number;
  last: number;
}

export interface TableRow {
  entryId: string;
  rank: number;
  /** Points in the last gameweek counted. */
  gameweekPoints: number;
  total: number;
  transfers: number;
}

/** A member's row for gameweek `to`. Every member needs one (a late joiner's is 0 points), so a
 *  missing row is a data gap and throws, rather than show as a real 0. */
function latestRow(member: LeagueMember, to: number): EntryGameweek {
  const row = member.gameweeks.find((gw) => gw.gameweek === to);
  if (row === undefined) throw new Error(`No points row for ${member.entryId} in gameweek ${to}.`);
  return row;
}

/** A table up to `upTo`: total points over `range` from `startGameweek` (a private league's own
 *  start). Level on points, the tie chain over the same weeks: fewer transfers, as in FPL; then more
 *  Captain points; then the lower team value at `upTo`; then the team made first. No two managers
 *  ever share a rank (#651). */
export function leagueTable(
  members: readonly LeagueMember[],
  range: GameweekRange,
  startGameweek: number,
  upTo: number,
): TableRow[] {
  const from = Math.max(range.first, startGameweek);
  const to = Math.min(range.last, upTo);
  const rows = members.map((member) => {
    const counted = member.gameweeks.filter((gw) => gw.gameweek >= from && gw.gameweek <= to);
    const latest = latestRow(member, to);
    return {
      entryId: member.entryId,
      gameweekPoints: latest.points,
      total: sum(counted.map((gw) => gw.points)),
      transfers: sum(counted.map((gw) => gw.transfers)),
      captainPoints: sum(counted.map((gw) => gw.captainPoints)),
      teamValue: latest.teamValue,
      madeAt: member.madeAt,
    };
  });
  rows.sort(
    (a, b) =>
      b.total - a.total ||
      a.transfers - b.transfers ||
      b.captainPoints - a.captainPoints ||
      a.teamValue - b.teamValue ||
      a.madeAt - b.madeAt,
  );
  return rows.map(({ entryId, gameweekPoints, total, transfers }, index) => ({ entryId, rank: index + 1, gameweekPoints, total, transfers }));
}

/** How each entry's rank moved since the previous table: up is positive. New entries have none. */
export function rankMovement(previous: readonly TableRow[], current: readonly TableRow[]): Map<string, number | null> {
  const before = new Map(previous.map((row) => [row.entryId, row.rank]));
  return new Map(current.map((row) => {
    const was = before.get(row.entryId);
    return [row.entryId, was === undefined ? null : was - row.rank];
  }));
}

/** Legend's or Rise's table on the Split 2 tab: ranked on season points, Split 1 included, with
 *  each manager's Split 2 points beside the total (spec/08, Legend and Rise). */
export function legendRiseTable(
  members: readonly LeagueMember[],
  season: GameweekRange,
  split2: GameweekRange,
  upTo: number,
): (TableRow & { splitTotal: number })[] {
  const split = new Map(leagueTable(members, split2, split2.first, upTo).map((row) => [row.entryId, row.total]));
  return leagueTable(members, season, season.first, upTo).map((row) => ({ ...row, splitTotal: split.get(row.entryId) ?? 0 }));
}

/** The chase tag on a manager's own row: points to the rank above, or the lead when 1st. */
export type ChaseTag = { kind: "chasing"; points: number; rank: number } | { kind: "clear"; points: number };

/** spec/08, The Leagues page: the points to the nearest rank above ("16 pts to 1st"), the lead
 *  over 2nd when alone in 1st ("+16 clear"), and none when level with the row it is measured to. */
export function chaseTag(table: readonly Pick<TableRow, "entryId" | "rank" | "total">[], entryId: string): ChaseTag | null {
  const index = table.findIndex((row) => row.entryId === entryId);
  const own = table[index];
  if (own === undefined) throw new Error(`${entryId} is not in this table.`);
  const above = table[index - 1];
  if (above !== undefined) {
    const gap = above.total - own.total;
    return gap > 0 ? { kind: "chasing", points: gap, rank: above.rank } : null;
  }
  const below = table[index + 1];
  if (below === undefined) return null;
  const lead = own.total - below.total;
  return lead > 0 ? { kind: "clear", points: lead } : null;
}

/** How a long table's first page is cut: its rows a page, the top rows it keeps, and the rows either
 *  side of the manager's own. Data, as the page size is (spec/08, The Leagues page). */
export interface FirstPageCut {
  pageSize: number;
  top: number;
  around: number;
}

/** A table's first page as runs of ranks, first to last, a gap between runs (spec/08, The Leagues page; Craig,
 *  28 Nov 2026): where the table runs past one page and the manager's row is not among its top rows,
 *  the top rows, then the rows round theirs; one run where the two meet. Otherwise the page as it is.
 *  Example: 86 managers, yours 14th, top 5 and 2 either side: 1st to 5th, then 12th to 16th.
 *  `size` is the table's rows and `mine` the manager's rank, 0 with none. */
export function firstPageRanks(size: number, mine: number, cut: FirstPageCut): { first: number; last: number }[] {
  const page = [{ first: 1, last: Math.min(size, cut.pageSize) }];
  if (size <= cut.pageSize || mine <= cut.top) return page;
  const from = mine - cut.around;
  const to = Math.min(size, mine + cut.around);
  return from <= cut.top + 1 ? [{ first: 1, last: to }] : [{ first: 1, last: cut.top }, { first: from, last: to }];
}

/** The ranks on page `page` past the first, `pageSize` rows each. */
export const pageRanks = (page: number, cut: Pick<FirstPageCut, "pageSize">) => ({ first: (page - 1) * cut.pageSize + 1, last: page * cut.pageSize });

/** Whether a season's Overall splits into Legend and Rise: the LCK's does, the LEC's stays whole
 *  (spec/16, Leagues in the LEC). Data per season; a season stored before it was data splits. */
export function overallSplits(settings: { overallSplits?: boolean }): boolean {
  return settings.overallSplits !== false;
}

/** One of Overall's groups in Split 2 (spec/08, Legend and Rise). */
export type OverallGroup = "legend" | "rise";

/** Where a season's Overall splits: the split whose table makes the groups, its first, and the split they
 *  play in, its second (spec/08: "Split the global league from split 1 into legend and rise"), a closed
 *  test's split, the LCK Cup's, left out. Null where Overall stays whole, or the season has one such split. */
export function groupedSplits(season: GroupingSeason): { from: number; grouped: number } | null {
  if (!overallSplits(season.settings)) return null;
  const [first, second] = openSplits(season);
  return first !== undefined && second !== undefined ? { from: first, grouped: second } : null;
}

type GroupingSeason = { splits: readonly { number: number; closedTest?: boolean }[]; settings: { overallSplits?: boolean } };

/** A season's splits that aren't closed tests, by number, first first. */
const openSplits = (season: GroupingSeason): number[] => season.splits.filter((split) => split.closedTest !== true).map((split) => split.number).sort((a, b) => a - b);

/** The split whose table makes Overall's groups, where another split follows it: one named, or one the
 *  season's `splitCount` counts before its name is loaded (#1196). Null where Overall stays whole or none follows. */
export function groupingSplit(season: GroupingSeason, splitCount: number | undefined): number | null {
  const [from] = overallSplits(season.settings) ? openSplits(season) : [];
  if (from === undefined) return null;
  return Math.max(splitCount ?? 0, ...season.splits.map((split) => split.number)) > from ? from : null;
}

/** Split 2's Overall groups: the top half of Split 1's Overall table goes to Legend, the rest to
 *  Rise, and anyone not in it (joined in Split 2) to Rise. The half rounds up, so on an odd count
 *  the middle manager is Legend: 10,001 managers, ranks 1 to 5,001 (#651). Ranks are never shared,
 *  so Legend is never over the half. */
export function legendAndRise(
  split1Overall: readonly TableRow[],
  split2Entries: readonly string[],
): { legend: string[]; rise: string[] } {
  const legend = new Set(split1Overall.filter((row) => inLegend(row.rank, split1Overall.length)).map((row) => row.entryId));
  return {
    legend: split2Entries.filter((id) => legend.has(id)),
    rise: split2Entries.filter((id) => !legend.has(id)),
  };
}

/** Whether Split 1's Overall rank `rank` of `managers` goes into Legend: the top half, rounded up. */
export const inLegend = (rank: number, managers: number) => rank <= Math.ceil(managers / 2);

/** The group Overall's Split 2 tab opens on for a manager: their own, Legend or Rise (Craig,
 *  9 Dec 2026). One who joined in Split 2 isn't on Split 1's table, so is Rise. */
export function ownGroup(split1Overall: readonly TableRow[], entryId: string): OverallGroup {
  return legendAndRise(split1Overall, [entryId]).legend.length > 0 ? "legend" : "rise";
}
