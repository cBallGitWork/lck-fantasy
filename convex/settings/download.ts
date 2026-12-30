// Download my data (spec/12, Settings, Your data): the manager's team, squads, transfers, leagues, follows and settings,
// in every region, walking the rows Delete account erases (./deleting.ts). Ids stay out: a team, league or manager is
// named as a page names it, and another manager by their teams' names, never their own (spec/08).
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { followsOf } from "../following/page";
import { leagueOf, membershipsOf } from "../leagues/rows";
import { entriesOf } from "../leagues/store";
import { teamCodesOf } from "../world/teams";

type Codes = ReadonlyMap<Id<"teams">, string>;

/** A team's code among its competition's, or its stored name for one the competition doesn't list. */
async function codeOf(ctx: QueryCtx, codes: Codes, team: Id<"teams">): Promise<string> {
  const code = codes.get(team) ?? (await ctx.db.get(team))?.name;
  if (code === undefined) throw new Error(`Team ${team} isn't stored.`);
  return code;
}

/** Another manager, as Following names them: by their teams. Delete account erases a follow both ways, so one whose
 *  manager is gone is a broken store. */
async function namedBy(ctx: QueryCtx, manager: Id<"managers">): Promise<string[]> {
  const row = await ctx.db.get(manager);
  if (row === null) throw new Error(`Manager ${manager}, in a follow, isn't stored.`);
  return (await entriesOf(ctx, row)).map((entry) => entry.teamName);
}

/** A league as the manager sees it in the region: its kind and what names it, and for a private one its code, first
 *  gameweek and whether the manager made it. */
async function leagueRow(ctx: QueryCtx, league: Doc<"leagues">, entry: Id<"entries">, codes: Codes) {
  switch (league.kind) {
    case "overall":
      return { kind: league.kind };
    case "country":
      return { kind: league.kind, country: league.country };
    case "team":
      return { kind: league.kind, team: await codeOf(ctx, codes, league.team) };
    case "private":
      return { kind: league.kind, name: league.name, code: league.code, startGameweek: league.startGameweek, made: league.maker === entry };
  }
}

/** One pick as stored, its slot and price, without its row's ids. */
function pickOf({ slot, benchOrder, team, role, handle, captain, buyPrice }: Omit<Doc<"picks">, "_id" | "_creationTime">) {
  return { slot, ...(benchOrder !== undefined && { benchOrder }), team, role, ...(handle !== undefined && { handle }), captain, buyPrice };
}

/** Rows by gameweek, in order. */
function byWeek<R extends { gameweek: number }>(rows: readonly R[]): Map<number, R[]> {
  const weeks = new Map<number, R[]>();
  for (const row of [...rows].sort((a, b) => a.gameweek - b.gameweek)) weeks.set(row.gameweek, [...(weeks.get(row.gameweek) ?? []), row]);
  return weeks;
}

/** One region's team and its rows, each part tagged with its region and year. */
async function teamData(ctx: QueryCtx, entry: Doc<"entries">) {
  const season = await ctx.db.get(entry.season);
  if (season === null) throw new Error(`Entry ${entry._id}'s season ${entry.season} isn't stored.`);
  const competition = await ctx.db.get(season.competition);
  if (competition === null) throw new Error(`Season ${season._id}'s competition ${season.competition} isn't stored.`);
  const codes = await teamCodesOf(ctx, competition.name);
  const where = { region: competition.name, year: season.year };
  const [picks, limitless, transfers, fixes, buffs, weeks] = await Promise.all([
    ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect(),
    ctx.db.query("limitlessPicks").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect(),
    ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect(),
    ctx.db.query("capFixes").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect(),
    ctx.db.query("buffPlays").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect(),
    ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect(),
  ]);
  const pickWeeks = byWeek(picks);
  const limitlessWeeks = byWeek(limitless);
  const buffWeeks = byWeek(buffs);
  // A week can hold a Limitless squad or a buff with no saved squad (Limitless writes limitlessPicks alone), so every
  // week any of the three holds is a squad's week.
  const squadWeeks = [...new Set([...pickWeeks.keys(), ...limitlessWeeks.keys(), ...buffWeeks.keys()])].sort((a, b) => a - b);
  const leagues = await Promise.all((await membershipsOf(ctx, entry._id)).map((row) => leagueOf(ctx, row)));
  return {
    team: {
      ...where,
      name: entry.teamName,
      favouriteTeam: await codeOf(ctx, codes, entry.favouriteTeam),
      firstGameweek: entry.firstGameweek,
      bank: entry.bank,
      weeks: weeks.map(({ gameweek, points, hitPoints, state }) => ({ gameweek, points, hitPoints, state })),
    },
    squads: squadWeeks.map((gameweek) => ({
      ...where,
      gameweek,
      ...(pickWeeks.has(gameweek) && { picks: pickWeeks.get(gameweek)!.map(pickOf) }),
      ...(limitlessWeeks.has(gameweek) && { limitlessPicks: limitlessWeeks.get(gameweek)!.map(pickOf) }),
      buffs: (buffWeeks.get(gameweek) ?? []).map((play) => play.buff),
    })),
    transfers: transfers.map(({ gameweek, confirm, out, in: bought, outPrice, inPrice, limitless: inLimitless }) => ({
      ...where,
      gameweek,
      confirm,
      out,
      in: bought,
      outPrice,
      inPrice,
      ...(inLimitless && { limitless: true }),
    })),
    // Flol's fix at a cap drop (spec/03) changed the squad and bank as a transfer does, so it is a transfer here too,
    // marked as Flol's and with no confirm: the manager made none.
    fixes: fixes.map(({ gameweek, out, in: bought, outPrice, inPrice }) => ({ ...where, gameweek, out, in: bought, outPrice, inPrice, flol: true as const })),
    leagues: await Promise.all(leagues.map(async (league) => ({ ...where, ...(await leagueRow(ctx, league, entry._id, codes)) }))),
  };
}

/**
 * Everything Download my data holds for `manager`, with the sign-in's email and provider (`signIn`): the six parts
 * spec/12 names, team, squads, transfers, leagues, follows and settings, each team's from every region.
 */
export async function dataOf(ctx: QueryCtx, manager: Doc<"managers">, signIn: { email: string | null; provider: string | null }) {
  const teams = await Promise.all((await entriesOf(ctx, manager)).map((entry) => teamData(ctx, entry)));
  const followers = await ctx.db.query("follows").withIndex("by_followed", (q) => q.eq("followed", manager._id)).collect();
  return {
    team: teams.map((one) => one.team),
    squads: teams.flatMap((one) => one.squads),
    transfers: teams.flatMap((one) => [...one.transfers, ...one.fixes]),
    leagues: teams.flatMap((one) => one.leagues),
    follows: {
      following: await Promise.all((await followsOf(ctx, manager._id)).map(async (row) => ({ teams: await namedBy(ctx, row.followed), accepted: row.accepted }))),
      followers: await Promise.all(followers.map(async (row) => ({ teams: await namedBy(ctx, row.follower), accepted: row.accepted }))),
    },
    settings: {
      ...signIn,
      country: manager.country,
      timeZone: manager.timeZone ?? null,
      deadlineReminder: manager.emails?.deadlineReminder ?? false,
      weeklyRecap: manager.emails?.weeklyRecap ?? false,
      agreed: manager.agreed,
    },
  };
}
