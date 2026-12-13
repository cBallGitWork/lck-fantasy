// A league's table read from each member's stored gameweeks (spec/08, Tables; The Leagues page):
// rank, movement, team and manager, the week's points and the total, for the season or a split.
// Anyone with the league's address may read it (spec/08, Private leagues); only a member gets its code.
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { gameweeksOf } from "../gameweeks/gameweek";
import { findSeason, seasonArgs } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { myEntry } from "./page";
import { chaseTag, leagueTable, rankMovement, type ChaseTag, type EntryGameweek, type LeagueMember, type TableRow } from "./tables";
import { isRanked } from "./tiers";

/** Who reads a private league's table: its maker, a member, or anyone else by its address. */
type Role = "maker" | "member" | "visitor";

/** The league above its table: what it is, and for a private league its first gameweek, the reader's
 *  role, and its code for a member only. */
export type StandingsLeague =
  | { kind: "overall" }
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
  /** Points in the gameweek counted last. */
  week: number;
  total: number;
  mine: boolean;
  /** On the reader's own row, outside Overall (spec/08, The Leagues page). */
  chase: ChaseTag | null;
}

/** The table, or no table yet (`week` null): before any gameweek in the tab is stored from the
 *  league's start, or before a member holds a rank. */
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
async function memberOf(ctx: QueryCtx, entry: Doc<"entries">, from: number, to: number): Promise<LeagueMember> {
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
  return { entryId: entry._id, gameweeks, madeAt: entry._creationTime };
}

/** A team league names its team by code, as `myLeagues` does. */
async function leagueOf(ctx: QueryCtx, competition: string, league: Doc<"leagues">, reader: Id<"entries"> | null, isMember: boolean): Promise<StandingsLeague> {
  switch (league.kind) {
    case "overall":
      return { kind: "overall" };
    case "country":
      return { kind: "country", country: league.country };
    case "team": {
      const team = (await teamCodesOf(ctx, competition)).get(league.team);
      if (team === undefined) throw new Error(`League ${league._id}'s team ${league.team} isn't one of its competition's.`);
      return { kind: "team", team };
    }
    case "private": {
      const role: Role = league.maker === reader ? "maker" : isMember ? "member" : "visitor";
      const base = { kind: "private" as const, name: league.name, startGameweek: league.startGameweek, role };
      return role === "visitor" ? base : { ...base, code: league.code };
    }
  }
}

/** The latest gameweek stored in `season` up to `last`, or null before any is. */
async function latestStored(ctx: QueryCtx, season: Id<"seasons">, last: number): Promise<number | null> {
  const row = await ctx.db
    .query("entryGameweeks")
    .withIndex("by_gameweek", (q) => q.eq("season", season).lte("gameweek", last))
    .order("desc")
    .first();
  return row?.gameweek ?? null;
}

/**
 * A league's table on a tab: the season, or split `split` (Road to MSI inside Split 1's), from a
 * private league's first gameweek, up to the latest gameweek stored. Ranked on total points and the
 * tie chain (`leagueTable`); a manager holds a rank only once their first gameweek is final, so
 * before gameweek 1 is final a league has no table (spec/08, Overall tiers; `isRanked`). Movement is
 * against the same table a gameweek earlier. Null when the address names none of the season's leagues.
 */
export const leagueStandings = query({
  args: { ...seasonArgs, league: v.string(), split: v.optional(v.number()) },
  handler: async (ctx, { league: address, split, ...args }): Promise<Standings | null> => {
    const found = await findSeason(ctx, args.competition, args.year);
    // The id comes from the page's address, so one naming no league reads as none, never a thrown error.
    const leagueId = ctx.db.normalizeId("leagues", address);
    const league = leagueId === null ? null : await ctx.db.get(leagueId);
    if (found === null || league === null || league.season !== found.season._id) return null;
    const season = found.season._id;
    const mine = await myEntry(ctx, args);
    const reader = mine?.entry._id ?? null;
    const memberRows = await ctx.db.query("leagueEntries").withIndex("by_league", (q) => q.eq("league", league._id)).collect();
    const isMember = reader !== null && memberRows.some((row) => row.entry === reader);
    const noTable = { league: await leagueOf(ctx, found.competition.name, league, reader, isMember), week: null, rows: [] };

    const gameweeks = await gameweeksOf(ctx, season);
    const tab = gameweeks.filter((gameweek) => split === undefined || gameweek.split === split).map((gameweek) => gameweek.number);
    if (tab.length === 0) throw new Error(`Season ${season} has no split ${split}.`);
    const range = { first: Math.min(...tab), last: Math.max(...tab) };
    const from = Math.max(range.first, league.kind === "private" ? league.startGameweek : range.first);
    const upTo = await latestStored(ctx, season, range.last);
    if (upTo === null || upTo < from) return noTable;

    const finals = gameweeks.filter((gameweek) => gameweek.state === "final").map((gameweek) => gameweek.number);
    const lastFinal = finals.length > 0 ? Math.max(...finals) : null;
    const entries = (await Promise.all(memberRows.map((row) => ctx.db.get(row.entry)))).filter((entry) => entry !== null);
    const ranked = entries.filter((entry) => isRanked(entry.firstGameweek, lastFinal));
    if (ranked.length === 0) return noTable;
    const byId = new Map(ranked.map((entry) => [entry._id as string, entry]));
    const members = await Promise.all(ranked.map((entry) => memberOf(ctx, entry, from, upTo)));
    const table = leagueTable(members, range, from, upTo);
    // The table a gameweek earlier holds those ranked on it: a manager whose first gameweek is `upTo`
    // wasn't, so has no movement; one whose first gameweek is before it was.
    const earlier = members.filter((member) => isRanked(byId.get(member.entryId)!.firstGameweek, upTo - 1));
    const before: TableRow[] = upTo > from ? leagueTable(earlier, range, from, upTo - 1) : [];
    const moves = rankMovement(before, table);
    const rows = await Promise.all(
      table.map(async (row): Promise<StandingsRow> => {
        const entry = byId.get(row.entryId)!;
        const manager = await ctx.db.get(entry.manager);
        if (manager === null) throw new Error(`Entry ${entry._id}'s manager ${entry.manager} isn't stored.`);
        const isMine = entry._id === reader;
        return {
          entry: entry._id,
          rank: row.rank,
          move: moves.get(row.entryId) ?? null,
          teamName: entry.teamName,
          manager: manager.name ?? null,
          country: manager.country,
          week: row.gameweekPoints,
          total: row.total,
          mine: isMine,
          chase: isMine && league.kind !== "overall" ? chaseTag(table, row.entryId) : null,
        };
      }),
    );
    return { ...noTable, week: upTo, rows };
  },
});
