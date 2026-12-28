// A league's table read from each member's stored gameweeks (spec/08, Tables; The Leagues page):
// rank, movement, team and manager, the week's points and the total, for the season or a split.
// Anyone with the league's address may read it (spec/08, Private leagues); only a member gets its code.
// It reads every member, so it fails on a league of about 1,365 (#762): only Points still reads it, and every
// other page reads one page of the table kept by convex/leagues/tableStore.ts (tablePage.ts).
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { deadlinePassed, gameweekIn, gameweeksOf } from "../gameweeks/gameweek";
import { ENTRIES_PER_PAGE } from "../gameweeks/pointsStore";
import { entryOf, signedInAccount } from "../signIn/store";
import { pickKey } from "../squads/squad";
import { findSeason, marketAt, pickName, seasonArgs } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { teamCodeOf } from "./page";
import { groupOf, legendOf } from "./overallGroups";
import { membersOf } from "./rows";
import { latestStored, rangeOf, tabKey, tableGroup, tabTable, type TabMember, type TabRow, type TableGroup } from "./tabs";
import { chaseTag, groupedSplits, type ChaseTag, type EntryGameweek } from "./tables";
import { captainsOf } from "./tierPicksStore";
import { hasTier } from "./tiers";

/** Who reads a private league's table: its maker, a member, or anyone else by its address. */
type Role = "maker" | "member" | "visitor";

/** The league above its table: what it is, and for a private league its first gameweek, the reader's
 *  role, and its code for a member only. */
export type StandingsLeague =
  /** On the grouped split's tab, the group whose table it is (spec/08, Legend and Rise). */
  | { kind: "overall"; group?: TableGroup }
  | { kind: "country"; country: string }
  | { kind: "team"; team: string }
  | { kind: "private"; name: string; startGameweek: number; role: Role; code?: string };

export interface StandingsRow {
  entry: Id<"entries">;
  rank: number;
  /** Places gained (+) or lost (−) since the table a gameweek earlier; null on the tab's first week
   *  counted, or for a manager who held no rank on that table (their first gameweek is the one counted last). */
  move: number | null;
  teamName: string;
  /** Unset until the account brings one (convex/schema.ts, `managers.name`). */
  manager: string | null;
  country: string;
  /** Points in the table's `week`: 0 from its deadline until it is first scored. */
  week: number;
  total: number;
  /** On Legend's and Rise's tables, where `total` is season points: the split's own points beside it. */
  split?: number;
  mine: boolean;
  /** Their first gameweek is final, so Overall gives them a tier; Unranked until then (spec/08, Overall tiers). */
  hasTier: boolean;
  /** On the reader's own row, outside Overall (spec/08, The Leagues page). */
  chase: ChaseTag | null;
}

/** The table, `week` the gameweek in its Week column, or no table yet (`week` null): before a series is final in any gameweek of the tab from the
 *  league's start, or before a member's first gameweek has one. */
export interface Standings {
  league: StandingsLeague;
  week: number | null;
  rows: StandingsRow[];
}

/** A row stored before the tie chain's steps (#722) reads them as 0 until it is stored again. */
const tableWeek = (row: Doc<"entryGameweeks">): EntryGameweek => ({
  gameweek: row.gameweek,
  points: row.points,
  transfers: row.transfers ?? 0,
  captainPoints: row.captainPoints ?? 0,
  teamValue: row.teamValue ?? 0,
});

/** An entry's stored gameweeks from `from` to `to`, a 0 week for each one before its first that
 *  has no row (a team made after the week was stored). A missing row from its first on stays
 *  missing, so `leagueTable` throws on the data gap rather than show a 0. */
export async function memberOf(ctx: QueryCtx, entry: Doc<"entries">, from: number, to: number): Promise<TabMember> {
  const rows = await ctx.db
    .query("entryGameweeks")
    .withIndex("by_entry", (q) => q.eq("entry", entry._id).gte("gameweek", from).lte("gameweek", to))
    .collect();
  const stored = new Map(rows.map((row) => [row.gameweek, tableWeek(row)]));
  const gameweeks: EntryGameweek[] = [];
  for (let gameweek = from; gameweek <= to; gameweek++) {
    const week = stored.get(gameweek) ?? (gameweek < entry.firstGameweek ? { gameweek, points: 0, transfers: 0, captainPoints: 0, teamValue: 0 } : undefined);
    if (week !== undefined) gameweeks.push(week);
  }
  return { entryId: entry._id, gameweeks, madeAt: entry._creationTime, firstGameweek: entry.firstGameweek };
}

/** A team league names its team by code, as `myLeagues` does. */
export async function leagueOf(ctx: QueryCtx, competition: string, league: Doc<"leagues">, reader: Id<"entries"> | null, isMember: boolean, group: TableGroup | undefined): Promise<StandingsLeague> {
  switch (league.kind) {
    case "overall":
      return group === undefined ? { kind: "overall" } : { kind: "overall", group };
    case "country":
      return { kind: "country", country: league.country };
    case "team":
      return { kind: "team", team: teamCodeOf(league, await teamCodesOf(ctx, competition)) };
    case "private": {
      const role: Role = league.maker === reader ? "maker" : isMember ? "member" : "visitor";
      const base = { kind: "private" as const, name: league.name, startGameweek: league.startGameweek, role };
      return role === "visitor" ? base : { ...base, code: league.code };
    }
  }
}

/** The gameweek the Week column shows on a table counted up to `upTo`: the latest up to `last` whose deadline has
 *  passed, scored or not (spec/08, The Leagues page). */
export const weekShown = (gameweeks: readonly Doc<"gameweeks">[], upTo: number, last: number, at: number): number =>
  Math.max(upTo, ...gameweeks.filter((gameweek) => gameweek.number <= last && deadlinePassed(gameweek.deadline, at)).map((gameweek) => gameweek.number));

/** What a table's rows are drawn with: the gameweek its Week column shows and the one it counts up to, the latest final
 *  one, who reads it, and whether a chase tag goes on their row. */
export interface RowsShown {
  week: number;
  upTo: number;
  lastFinal: number | null;
  reader: Id<"entries"> | null;
  chases: boolean;
}

/** The latest final gameweek, or null before one is. */
export const lastFinalOf = (gameweeks: readonly Doc<"gameweeks">[]): number | null => gameweeks.filter((gameweek) => gameweek.state === "final").at(-1)?.number ?? null;

/** A table's row as the page draws it, with its team and manager; `chase` is worked out only for the reader's own row. */
export async function shownRow(ctx: QueryCtx, row: TabRow, entry: Doc<"entries">, shown: RowsShown, chase: () => Promise<ChaseTag | null>): Promise<StandingsRow> {
  const manager = await ctx.db.get(entry.manager);
  if (manager === null) throw new Error(`Entry ${entry._id}'s manager ${entry.manager} isn't stored.`);
  const isMine = entry._id === shown.reader;
  return {
    entry: entry._id,
    rank: row.rank,
    move: row.move,
    teamName: entry.teamName,
    manager: manager.name ?? null,
    country: manager.country,
    week: shown.week === shown.upTo ? row.week : 0,
    total: row.total,
    ...(row.split === undefined ? {} : { split: row.split }),
    mine: isMine,
    hasTier: hasTier(entry.firstGameweek, shown.lastFinal),
    chase: isMine && shown.chases ? await chase() : null,
  };
}

/**
 * A league's table on a tab, worked out from every member's stored gameweeks (`tabTable`): the season, or split `split`
 * (Road to MSI inside Split 1's), from a private league's first gameweek, up to the latest gameweek stored. Its tier waits
 * for the week to be final (`hasTier`). From a deadline until that gameweek is first scored the week shown is the new one
 * at 0, on the table as it stood. Null when the address names none of the season's leagues. Overall on its grouped split's
 * tab is `group`'s table, the reader's own group's when not given (Legend for a reader with no entry): Legend's and Rise's
 * rank on season points with the split's beside them, `all` is the split's whole table (spec/08, Legend and Rise).
 */
export const leagueStandings = query({
  args: { ...seasonArgs, league: v.string(), split: v.optional(v.number()), group: v.optional(tableGroup) },
  handler: async (ctx, { league: address, split, group: asked, ...args }): Promise<Standings | null> => {
    const found = await findSeason(ctx, args.competition, args.year);
    // The id comes from the page's address, so one naming no league reads as none, never a thrown error.
    const leagueId = ctx.db.normalizeId("leagues", address);
    const league = leagueId === null ? null : await ctx.db.get(leagueId);
    if (found === null || league === null || league.season !== found.season._id) return null;
    const season = found.season._id;
    const account = await signedInAccount(ctx);
    const reader = account === null ? null : ((await entryOf(ctx, account, season))?._id ?? null);
    const memberRows = await membersOf(ctx, league._id);
    const isMember = reader !== null && memberRows.some((row) => row.entry === reader);
    const grouped = league.kind === "overall" && split !== undefined && groupedSplits(found.season)?.grouped === split;
    const legend = grouped ? await legendOf(ctx, season) : new Set<string>();
    const group: TableGroup | undefined = grouped ? (asked ?? (reader === null ? "legend" : groupOf(legend, reader))) : undefined;
    const noTable = { league: await leagueOf(ctx, found.competition.name, league, reader, isMember, group), week: null, rows: [] };

    const gameweeks = await gameweeksOf(ctx, season);
    const range = rangeOf(gameweeks, split);
    const upTo = latestStored(gameweeks, range.last);
    if (upTo === null) return noTable;
    const entries = (await Promise.all(memberRows.map((row) => ctx.db.get(row.entry)))).filter((entry) => entry !== null && entry.firstGameweek <= upTo) as Doc<"entries">[];
    const byId = new Map(entries.map((entry) => [entry._id as string, entry]));
    const members = await Promise.all(entries.map((entry) => memberOf(ctx, entry, rangeOf(gameweeks).first, upTo)));
    const tab = { key: tabKey(split, group), split, ...(group === "legend" || group === "rise" ? { group } : {}) };
    const table = tabTable(members, gameweeks, tab, league.kind === "private" ? league.startGameweek : range.first, legend);
    if (table.upTo === null || table.rows.length === 0) return noTable;
    const week = weekShown(gameweeks, upTo, range.last, await now(ctx));
    const shown = { week, upTo, lastFinal: lastFinalOf(gameweeks), reader, chases: league.kind !== "overall" };
    const rows = await Promise.all(table.rows.map((row) => shownRow(ctx, row, byId.get(row.entryId)!, shown, async () => chaseTag(table.rows, row.entryId))));
    return { ...noTable, week, rows };
  },
});

/** An entry's Captains in a gameweek: two under Double Captain, none with no team saved for the split. */
export interface EntryCaptains {
  entry: Id<"entries">;
  /** `id` is the pick's own, his first handle; `name` his as shown (`pickName`). */
  captains: { team: string; id: string; name: string }[];
}

/** The Captain column of one page of a table (spec/08, The Leagues page): each entry's Captains for `gameweek`, read
 *  apart from the table so a big league's costs no more. Null until the gameweek's deadline has passed. */
export const weekCaptains = query({
  args: { ...seasonArgs, gameweek: v.number(), entries: v.array(v.id("entries")) },
  handler: async (ctx, { competition, year, gameweek, entries }): Promise<EntryCaptains[] | null> => {
    if (entries.length > ENTRIES_PER_PAGE) throw new Error(`${entries.length} entries' Captains asked for at once: the most is ${ENTRIES_PER_PAGE}.`);
    const season = (await findSeason(ctx, competition, year))?.season._id;
    if (season === undefined) return null;
    const gameweeks = await gameweeksOf(ctx, season);
    if (!deadlinePassed(gameweekIn(gameweeks, season, gameweek).deadline, await now(ctx))) return null;
    const { roster } = await marketAt(ctx, season, gameweek);
    const read = await Promise.all(
      entries.map(async (id): Promise<EntryCaptains[]> => {
        const entry = await ctx.db.get(id);
        if (entry === null || entry.season !== season) return [];
        const captains = await captainsOf(ctx, entry, gameweeks, gameweek);
        const named = (captains ?? []).map(async (pick) => ({ team: roster.get(pickKey(pick))?.teamId ?? pick.teamId, id: pick.id, name: await pickName(ctx, { competition, year }, pick) }));
        return [{ entry: id, captains: await Promise.all(named) }];
      }),
    );
    return read.flat();
  },
});
