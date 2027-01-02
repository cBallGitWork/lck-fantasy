// A manager's page (spec/12, Manager profile): public, as in FPL, so anyone may ask, signed in or not. It is named by an
// entry, as a league's row names a manager. Only what a deadline has passed on shows: no team, transfer or buff of a week still open.
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { isSim, now } from "../admin/clock";
import { entryGameweekOf } from "../gameweeks/entryGameweeks";
import { deadlinePassed, splitEnded } from "../gameweeks/gameweek";
import { entryPoints, type MyWeek } from "../gameweeks/myPoints";
import { figuresOf } from "../gameweeks/weekFigures";
import { playedIn } from "../gameweeks/weekStats";
import { receivedIn } from "../following/cheerStore";
import type { CheerKind } from "../following/lines";
import { byKind, leagueOf, membershipsOf } from "../leagues/rows";
import { teamCodeOf } from "../leagues/page";
import { pastSeasonsOf, type PastSeason } from "../leagues/seasonFinishes";
import { entryIn } from "../signIn/store";
import type { Transfer } from "../squads/budget";
import { buffLineup } from "../squads/buffs";
import { pickKey, pickKeysOf, type Pick, type ScoringPick, type StarterSlot } from "../squads/squad";
import { bankAtDeadline, buffPlaysOf, storedWeek, teamFrom, transfersAt, transfersIn, type StoredWeek } from "../squads/storedWeek";
import { swapGains } from "../squads/swapGains";
import { weekRules } from "../squads/weekRules";
import { settledGameweeksOf, type SettledGameweek } from "../world/gameweekSettings";
import { findSeason, pickName, pickOfPrice, seasonArgs } from "../world/season";
import { teamCodesOf } from "../world/teams";

/** A league on a manager's page: its name only, never a private one's code. */
export type ProfileLeague = { id: Id<"leagues"> } & (
  | { kind: "overall" }
  | { kind: "country"; country: string }
  | { kind: "team"; team: string }
  | { kind: "private"; name: string }
);

/** A gameweek past its deadline, as History lists it. Money is in won. */
export interface ProfileWeek {
  gameweek: number;
  final: boolean;
  /** As last stored, hits off; null before the week's first are. */
  points: number | null;
  /** Kept as the week turns final; null until then, and in a week that ended before they were kept. */
  rank: number | null;
  weekRank: number | null;
  move: number | null;
  transfers: number;
  /** The points its transfers took. */
  hit: number;
  /** Null with no budget, and in a week with no team saved for its split. */
  bank: number | null;
  /** The team's value with its bank; null until the week's points are stored, and with no team. */
  value: number | null;
  buff: string | null;
}

export interface ProfileSwap {
  /** Where the pick in stood at the deadline; his role where he was benched, or sold again. */
  slot: StarterSlot;
  out: ProfileSwapPick;
  in: ProfileSwapPick;
  /** What it gained over the week's final series (`swapGains`); null before its figures are in. */
  gained: number | null;
}

interface ProfileSwapPick {
  pick: Pick;
  name: string;
  won: number;
}

/** A gameweek's transfers, the order made. */
export interface ProfileTransfers {
  gameweek: number;
  /** When the last was made; null on the sim, whose clock isn't the real one. */
  at: number | null;
  buff: string | null;
  hits: number;
  /** Free and unlimited that week. */
  unlimited: boolean;
  swaps: ProfileSwap[];
}

export interface ManagerProfile {
  entry: Id<"entries">;
  team: string;
  country: string;
  leagues: ProfileLeague[];
  /** Newest first; none before the team's first deadline. */
  weeks: ProfileWeek[];
  /** Newest first, the weeks with any. */
  transfers: ProfileTransfers[];
  /** Of the split being played, those not played by its latest deadline; none once it has ended. */
  buffsLeft: string[];
  pastSeasons: PastSeason[];
}

type Found = NonNullable<Awaited<ReturnType<typeof findSeason>>>;

/** The manager an address names and their team in this region's season; null for an address naming nobody, and for one with no team here. */
async function namedIn(ctx: QueryCtx, { competition, year, manager: address }: { competition: string; year: number; manager: string }): Promise<{ found: Found; manager: Doc<"managers">; entry: Doc<"entries"> } | null> {
  const found = await findSeason(ctx, competition, year);
  const id = ctx.db.normalizeId("entries", address);
  const named = id && (await ctx.db.get(id));
  const manager = named && (await ctx.db.get(named.manager));
  const entry = found && (await entryIn(ctx, manager, found.season._id));
  return found && manager && entry ? { found, manager, entry } : null;
}

const profileArgs = { ...seasonArgs, manager: v.string() };

/** The page's head, its leagues, History and Transfers; null where the address names no manager here. */
export const managerProfile = query({
  args: profileArgs,
  handler: async (ctx, args): Promise<ManagerProfile | null> => {
    const named = await namedIn(ctx, args);
    if (named === null) return null;
    const { found, manager, entry } = named;
    const at = await now(ctx);
    const gameweeks = await settledGameweeksOf(ctx, found.season);
    const passed = gameweeks.filter((one) => one.number >= entry.firstGameweek && deadlinePassed(one.deadline, at)).reverse();
    const plays = new Map((await buffPlaysOf(ctx, entry._id)).map((play) => [play.gameweek, play.buff]));
    const made = await Promise.all(passed.map((week) => transfersOf(ctx, found, gameweeks, entry, week, plays.get(week.number) ?? null)));
    const latest = passed[0];
    const playedInSplit = new Set(passed.filter((one) => one.split === latest?.split).map((one) => plays.get(one.number)));
    // A split's unplayed buffs are lost once it ends, so none is left in the break before the next one's first deadline.
    const ended = latest !== undefined && splitEnded(found.season, gameweeks, latest);
    return {
      entry: entry._id,
      team: entry.teamName,
      country: manager.country,
      leagues: await leaguesOf(ctx, found, entry),
      weeks: await Promise.all(passed.map((week, i) => historyOf(ctx, found, gameweeks, entry, week, made[i]!))),
      transfers: made.filter((week) => week.swaps.length > 0),
      buffsLeft: ended ? [] : (latest ?? gameweeks[0])?.runsUnder.settings.buffs.map((buff) => buff.name).filter((name) => !playedInSplit.has(name)) ?? [],
      pastSeasons: await pastSeasonsOf(ctx, manager._id, found.competition._id),
    };
  },
});

/** A gameweek's team as it stood at its deadline; null for one still to come, or an address naming no manager here. */
export const managerWeek = query({
  args: { ...profileArgs, gameweek: v.number() },
  handler: async (ctx, { gameweek, ...args }): Promise<MyWeek | null> => {
    const named = await namedIn(ctx, args);
    return named && (await entryPoints(ctx, named.found, named.entry, gameweek)).week;
  },
});

/** A gameweek's cheers and jeers on a profile: the newest first, each with its sender's team. */
export interface ProfileCheers {
  list: { kind: CheerKind; text: string; from: string }[];
  /** More were sent than `list` holds. */
  more: boolean;
}

/** The cheers and jeers parked on a manager's gameweek (spec/14). */
export const weekCheers = query({
  args: { ...profileArgs, gameweek: v.number() },
  handler: async (ctx, { gameweek, ...args }): Promise<ProfileCheers> => {
    const named = await namedIn(ctx, args);
    if (named === null) return { list: [], more: false };
    const season = named.found.season._id;
    const { rows, more } = await receivedIn(ctx, named.manager._id, season, gameweek);
    const cheers = await Promise.all(rows.map(async ({ kind, text, from }) => {
      const sender = await entryIn(ctx, await ctx.db.get(from), season);
      return sender === null ? [] : [{ kind, text, from: sender.teamName }];
    }));
    return { list: cheers.flat(), more };
  },
});

/** A week's History row. Its bank and value add the week's stage raise, as Transfers does: the stored bank is
 *  measured against the season's budget, so a knockout week's spent raise would read as missing (spec/10, Knockouts). */
async function historyOf(ctx: QueryCtx, { season }: Found, gameweeks: readonly SettledGameweek[], entry: Doc<"entries">, week: SettledGameweek, made: ProfileTransfers): Promise<ProfileWeek> {
  const row = await entryGameweekOf(ctx, entry._id, week.number);
  const hasTeam = (await teamFrom(ctx, entry._id, gameweeks, week.number)) !== null;
  const raised = (won: number | null) => (won === null ? null : won + (weekRules(week).raise ?? 0));
  return {
    gameweek: week.number,
    final: week.state === "final",
    points: row?.points ?? null,
    rank: row?.rank ?? null,
    weekRank: row?.weekRank ?? null,
    move: row?.rankMove ?? null,
    transfers: made.swaps.length,
    hit: made.hits * week.runsUnder.settings.transfers.hitPoints,
    bank: hasTeam ? raised(await bankAtDeadline(ctx, season, gameweeks, entry, week.number)) : null,
    value: hasTeam ? raised(row?.teamValue ?? null) : null,
    buff: made.buff,
  };
}

async function transfersOf(ctx: QueryCtx, { season, competition }: Found, gameweeks: readonly SettledGameweek[], entry: Doc<"entries">, week: SettledGameweek, buff: string | null): Promise<ProfileTransfers> {
  const gameweek = week.number;
  const rows = await transfersIn(ctx, entry._id, gameweek);
  if (rows.length === 0) return { gameweek, at: null, buff, hits: 0, unlimited: false, swaps: [] };
  const { hits, unlimited } = await transfersAt(ctx, gameweeks, entry, gameweek, competition.timeZone);
  const team = await storedWeek(ctx, entry._id, gameweeks, gameweek);
  const slotOf = new Map(team?.squad.starters.map(({ slot, pick }) => [pickKey(pick), slot]));
  const figures = await figuresOf(ctx, { season: season._id, gameweek });
  const points = new Map(figures?.picks.map((one) => [one.key, one.points]));
  // The figures hold every pick a manager has or who scored, so one they leave out played nothing.
  const transfers = rows.map((row) => ({ out: pickOfPrice(row.out), in: pickOfPrice(row.in) }));
  const gains = figures === null ? null : swapGains(transfers, team === null ? [] : await lineupOf(ctx, season._id, week, team, buff, transfers, points), points);
  const swapPick = async (pick: Pick, won: number): Promise<ProfileSwapPick> => ({ pick, name: await pickName(ctx, { competition: competition.name, year: season.year }, pick), won });
  const swaps = await Promise.all(rows.map(async (row, i): Promise<ProfileSwap> => {
    const { out, in: into } = transfers[i]!;
    return {
      slot: slotOf.get(pickKey(into)) ?? into.role,
      out: await swapPick(out, row.outPrice),
      in: await swapPick(into, row.inPrice),
      gained: gains && gains[i]!,
    };
  }));
  return { gameweek, at: isSim() ? null : rows.at(-1)!._creationTime, buff, hits, unlimited, swaps };
}

/** Who scored in a team's gameweek, as its points were stored: until it is final each starter stands. Who played is read,
 *  one row, only where an auto-sub could change a gain: someone bought sits on a final week's bench with points. */
async function lineupOf(ctx: QueryCtx, season: Id<"seasons">, { number: gameweek, state, runsUnder: { settings } }: SettledGameweek, { squad, armband }: StoredWeek, buff: string | null, transfers: readonly Transfer[], points: ReadonlyMap<string, number>): Promise<ScoringPick[]> {
  const bench = new Set(squad.bench.map(pickKey));
  const waiting = state === "final" && transfers.some((one) => bench.has(pickKey(one.in)) && points.get(pickKey(one.in)));
  const played = waiting ? await playedIn(ctx, { season, gameweek }) : pickKeysOf(squad);
  return buffLineup(settings.buffs.find((one) => one.name === buff) ?? null, squad, armband, played, settings.carryMultiplier).lineup;
}

async function leaguesOf(ctx: QueryCtx, { competition }: Found, entry: Doc<"entries">): Promise<ProfileLeague[]> {
  const codes = await teamCodesOf(ctx, competition.name);
  const leagues = await Promise.all((await membershipsOf(ctx, entry._id)).map((row) => leagueOf(ctx, row)));
  return leagues
    .map((league): ProfileLeague => {
      const id = league._id;
      switch (league.kind) {
        case "overall":
          return { id, kind: "overall" };
        case "country":
          return { id, kind: "country", country: league.country };
        case "team":
          return { id, kind: "team", team: teamCodeOf(league, codes) };
        case "private":
          return { id, kind: "private", name: league.name };
      }
    })
    .sort(byKind);
}
