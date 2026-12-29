// A competition's season as data (docs/data-model.md, The real world and Gameweeks): its settings,
// splits, gameweeks and prices, loaded from its region's data/<region>/. A load run again updates each row in place.
import { v, type Infer } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, internalQuery, type MutationCtx, type QueryCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import { now } from "../admin/clock";
import { deadlinePassed, findGameweek, gameweeksOf, splitStart, type SplitWeek } from "../gameweeks/gameweek";
import { followFirstReads, seriesStarts } from "../gameweeks/movedDeadline";
import { requireOeGoldMark } from "../feeds/oraclesElixir";
import { competitionFields, gameweekState, pricedPick } from "../schema";
import { seasonSettings, split, splitPriceLine, stage } from "./seasonSettings";
import { keepSettings, keptSettings, settledGameweeksOf, type RanUnder } from "./gameweekSettings";
import type { Prices } from "../squads/budget";
import { transferWeek } from "../squads/storedWeek";
import { pickKey, type Pick, type Roster } from "../squads/squad";
import { headCoachOf } from "./teams";
import season2027 from "../../data/lck/season-2027.json";
import lecSeason2027 from "../../data/lec/season-2027.json";

/** A season file in data/<region>/, such as data/lck/season-2027.json. */
const seasonFile = v.object({
  note: v.optional(v.string()),
  madeUp: v.boolean(),
  competition: v.object(competitionFields),
  year: v.number(),
  /** How many splits the season has, those with no dates yet counted; unset where `splits` holds them all. Read by the pages, not stored. */
  splitCount: v.optional(v.number()),
  splits: v.array(split),
  settings: seasonSettings,
  stages: v.optional(v.array(stage)),
  /** Each deadline in ISO 8601 UTC, such as 2027-01-20T07:45:00Z; its stage, where the season has stages. */
  gameweeks: v.array(v.object({ number: v.number(), split: v.number(), deadline: v.string(), state: gameweekState, stage: v.optional(v.string()) })),
  /** Each pick's price from a gameweek; `academy` marks an academy player (spec/02). */
  prices: v.array(v.object({ fromGameweek: v.number(), picks: v.array(v.object({ ...pricedPick, won: v.number(), academy: v.optional(v.boolean()) })) })),
  /** Each split's price line, where its first prices came from the formula. */
  priceLines: v.optional(v.array(splitPriceLine)),
});
export type SeasonFile = Infer<typeof seasonFile>;

/** The LCK's 2027 season as data/lck holds it. The tables' validators check it as it is written. */
export const LCK_2027 = season2027 as SeasonFile;
/** The LEC's 2027 season as data/lec holds it: the Winter split, January's closed test (spec/16). */
export const LEC_2027 = lecSeason2027 as SeasonFile;

/** Store a season file, or by default data/lck's 2027 season. Run again, it updates each row in place:
 *  a competition by name, a season by year, a gameweek by number, a price by pick and gameweek, and
 *  removes a price the file no longer has (`upsertPrices`). */
export const loadSeason = internalMutation({
  args: { data: v.optional(seasonFile) },
  handler: (ctx, { data = LCK_2027 }) => storeSeason(ctx, data),
});

/** A season file stored, each row updated in place. */
export async function storeSeason(ctx: MutationCtx, data: SeasonFile): Promise<Id<"seasons">> {
  requireOeGoldMark(data.settings.scoring.player.goldLeadAt.atMinutes);
  const competition = await upsertCompetition(ctx, data.competition);
  const { season, before } = await upsertSeason(ctx, competition, data);
  await upsertGameweeks(ctx, season, data, before);
  await upsertPrices(ctx, season, data);
  return season;
}

/** A season as a call names it: its competition and year. */
export const seasonArgs = { competition: v.string(), year: v.number() };

/** A season's settings, splits, gameweeks in number order and prices; null before it is loaded. */
export const seasonOf = internalQuery({
  args: seasonArgs,
  handler: async (ctx, args) => {
    const found = await findSeason(ctx, args.competition, args.year);
    if (found === null) return null;
    const { competition, season } = found;
    const gameweeks = await gameweeksOf(ctx, season._id);
    const prices = await priceRowsOf(ctx, season._id);
    return {
      competition: {
        name: competition.name,
        region: competition.region,
        timeZone: competition.timeZone,
        currency: competition.currency,
        weekStartsOn: competition.weekStartsOn,
      },
      year: season.year,
      madeUp: season.madeUp,
      splits: season.splits,
      settings: season.settings,
      stages: season.stages,
      gameweeks: gameweeks.map(({ number, split, deadline, state, stage }) => ({ number, split, deadline, state, stage })),
      prices: prices.map(({ team, role, handle, fromGameweek, won }) => ({ team, role, handle, fromGameweek, won })),
    };
  },
});

/** A competition's season by name and year; null before it is loaded. */
export async function findSeason(ctx: QueryCtx, name: string, year: number): Promise<{ competition: Doc<"competitions">; season: Doc<"seasons"> } | null> {
  const competition = await competitionByName(ctx, name);
  if (competition === null) return null;
  const season = await ctx.db
    .query("seasons")
    .withIndex("by_competition", (q) => q.eq("competition", competition._id).eq("year", year))
    .unique();
  return season === null ? null : { competition, season };
}

/** A competition's season by name and year; throws when it isn't stored. */
export async function requireSeason(ctx: QueryCtx, name: string, year: number) {
  const found = await findSeason(ctx, name, year);
  if (found === null) throw new Error(`No ${name} ${year} season is stored.`);
  return found;
}

/** A season and its competition by the season's id; `what` names the reader, so a missing season says who lost it. */
export async function requireSeasonById(ctx: QueryCtx, seasonId: Id<"seasons">, what: string) {
  const season = await ctx.db.get(seasonId);
  const competition = season === null ? null : await ctx.db.get(season.competition);
  if (season === null || competition === null) throw new Error(`${what}'s season ${seasonId} is gone.`);
  return { season, competition };
}

/** A competition by name; null before it is loaded. */
export function competitionByName(ctx: QueryCtx, name: string) {
  return ctx.db.query("competitions").withIndex("by_name", (q) => q.eq("name", name)).unique();
}

async function upsertCompetition(ctx: MutationCtx, competition: SeasonFile["competition"]): Promise<Id<"competitions">> {
  const existing = await competitionByName(ctx, competition.name);
  if (existing === null) return ctx.db.insert("competitions", competition);
  await ctx.db.patch(existing._id, competition);
  return existing._id;
}

/** The season stored, and the settings it held before: null for a new one. */
async function upsertSeason(ctx: MutationCtx, competition: Id<"competitions">, data: SeasonFile): Promise<{ season: Id<"seasons">; before: RanUnder | null }> {
  const fields = { competition, year: data.year, splits: data.splits, settings: data.settings, stages: data.stages, madeUp: data.madeUp, priceLines: data.priceLines };
  const existing = await ctx.db
    .query("seasons")
    .withIndex("by_competition", (q) => q.eq("competition", competition).eq("year", data.year))
    .unique();
  if (existing === null) return { season: await ctx.db.insert("seasons", fields), before: null };
  await ctx.db.patch(existing._id, fields);
  return { season: existing._id, before: { settings: existing.settings, stages: existing.stages } };
}

/** Each gameweek stored with the file's settings and deadline, but one whose deadline has passed keeps
 *  those it ran under and its deadline: a setting changes only before a gameweek's deadline, and a
 *  deadline moves with its week's first series only until it passes (spec/10, Stages and their
 *  settings; Gameweeks, Craig, 8 Dec 2026). One the league has moved keeps its deadline while the file
 *  still has the one it was moved from; a deadline changed in the file since is a correction, and is
 *  stored. A new gameweek opens earlier where the league page already lists an earlier first series. */
async function upsertGameweeks(ctx: MutationCtx, season: Id<"seasons">, data: SeasonFile, before: RanUnder | null) {
  const stages = data.stages ?? [];
  const fresh: RanUnder = { settings: data.settings, stages: data.stages };
  let at: number | undefined;
  const added = new Set<number>();
  for (const { number, split, deadline, state, stage } of data.gameweeks) {
    if (stage !== undefined && !stages.some((s) => s.name === stage && s.split === split)) {
      throw new Error(`Gameweek ${number}'s stage ${stage} isn't one of split ${split}'s stages.`);
    }
    const fields = { season, number, split, deadline: utcMs(deadline), state, stage };
    const existing = await findGameweek(ctx, season, number);
    if (existing === null) {
      await ctx.db.insert("gameweeks", fields);
      await keepSettings(ctx, season, number, fresh);
      added.add(number);
      continue;
    }
    // Read only on a reload: a sim's season is first loaded before its clock starts.
    at ??= await now(ctx);
    const closed = deadlinePassed(existing.deadline, at);
    const moved = existing.movedFrom === fields.deadline;
    const kept = closed ? ((await keptSettings(ctx, existing)) ?? before ?? fresh) : fresh;
    await ctx.db.patch(existing._id, {
      ...fields,
      state: laterState(existing.state, state),
      ...(closed || moved ? { deadline: existing.deadline } : { movedFrom: undefined }),
      ranUnder: undefined,
    });
    await keepSettings(ctx, season, number, kept);
  }
  const listed = added.size === 0 ? [] : await seriesStarts(ctx, season);
  if (listed.length === 0) return;
  const weeks = (await gameweeksOf(ctx, season)).filter(({ number }) => added.has(number));
  await followFirstReads(ctx, weeks, listed, data.settings.deadlineMinutesBefore, data.competition.timeZone, at ?? (await now(ctx)));
}

type GameweekState = Doc<"gameweeks">["state"];

/** A gameweek's states in the order it moves through them. */
const STATE_ORDER: readonly GameweekState[] = gameweekState.members.map((member) => member.value);

/** The later of the stored state and the file's: a reload never moves a gameweek back, so a final
 *  one's points never move (spec/10, Stages and their settings). */
const laterState = (stored: GameweekState, file: GameweekState): GameweekState =>
  STATE_ORDER.indexOf(file) > STATE_ORDER.indexOf(stored) ? file : stored;

/**
 * The file's prices stored, each in place by pick and gameweek. The file is the truth for its own rows
 * (spec/02, First prices; Craig, 8 and 9 Dec 2026): a stored row it no longer has is removed, but one
 * for a gameweek whose deadline has passed is kept, with an admin alert. The server's own rows, a
 * deadline's move or an admin's player move, are never the file's, except that before the season opens
 * a player the file has dropped goes, moved or not. An admin's player move stands (Craig, 23 Dec 2026):
 * the file still sets his price, never his team, for the rest of that split. A player new to a stored season
 * is on sale from the next transfer window, never from a gameweek whose window has opened (`transferWeek`):
 * a later split's first week takes him until its window opens, `reopenDays` before its first deadline.
 */
async function upsertPrices(ctx: MutationCtx, season: Id<"seasons">, data: SeasonFile) {
  const stored = await priceRowsOf(ctx, season);
  const rowKey = (row: PriceRow) => `${row.fromGameweek} ${pricedPickKey(row)}`;
  const byRow = new Map(stored.map((row) => [rowKey(row), row]));
  const priced = new Set(stored.map(pricedPickKey));
  const gameweeks = await settledGameweeksOf(ctx, (await requireSeasonById(ctx, season, "A price load")).season);
  // Read only on a reload: a sim's season is first loaded before its clock starts.
  const at = stored.length === 0 ? Number.NEGATIVE_INFINITY : await now(ctx);
  const played = (gameweek: number) => gameweeks.some((one) => one.number === gameweek && deadlinePassed(one.deadline, at));
  /** Whether `gameweek`'s transfers have opened; the season's first week's are open from sign-up, so it counts from its deadline. */
  const windowOpened = (gameweek: number) => {
    const week = gameweeks.find((one) => one.number === gameweek);
    if (week === undefined) return false;
    const { opensAt, deadline } = transferWeek(gameweeks, week, null, data.competition.timeZone);
    return deadlinePassed(opensAt === Number.NEGATIVE_INFINITY ? deadline : opensAt, at);
  };
  const splitOf = new Map(gameweeks.map((gameweek) => [gameweek.number, gameweek.split]));
  const movedByAdmin = stored.filter((row) => row.setBy === "admin").sort((a, b) => b.fromGameweek - a.fromGameweek);
  /** The team an admin last moved the pick to by that gameweek, in its split. */
  const movedTo = (key: string, fromGameweek: number) =>
    movedByAdmin.find((row) => pricedPickKey(row) === key && row.fromGameweek <= fromGameweek && splitOf.get(row.fromGameweek) === splitOf.get(fromGameweek))?.team;
  const inFile = new Set<string>();
  const named = new Set<string>();
  for (const { fromGameweek, picks } of data.prices) {
    for (const pick of picks) {
      const key = pricedPickKey(pick);
      const row = { fromGameweek, ...pick, team: movedTo(key, fromGameweek) ?? pick.team };
      named.add(key);
      if ((pick.role === "coach") !== (pick.handle === undefined)) throw new Error(`Price ${key}: a coach has no handle and a player has one.`);
      if (inFile.has(rowKey(row))) throw new Error(`Price ${key} is twice in gameweek ${fromGameweek}.`);
      inFile.add(rowKey(row));
      const held = byRow.get(rowKey(row));
      if (held !== undefined) {
        // A mark the file dropped is dropped too, and a deadline's move the file prices is the file's from now on.
        await ctx.db.patch(held._id, { academy: undefined, weeklyMove: undefined, ...row, setBy: held.setBy === "admin" ? "admin" : undefined });
        continue;
      }
      if (stored.length > 0 && !priced.has(key) && windowOpened(fromGameweek)) {
        throw new Error(`${key} is new from gameweek ${fromGameweek}, whose transfers have opened: price him from the next gameweek.`);
      }
      await ctx.db.insert("prices", { season, ...row });
    }
  }
  const { name, region, timeZone } = data.competition;
  const opened = gameweeks.some((gameweek) => played(gameweek.number));
  for (const row of stored) {
    const byServer = row.setBy !== undefined;
    if (inFile.has(rowKey(row)) || (byServer && named.has(pricedPickKey(row)))) continue;
    if (!played(row.fromGameweek)) {
      if (!byServer || !opened) await ctx.db.delete(row._id);
      continue;
    }
    if (row.setBy === "move") continue;
    const key = pricedPickKey(row);
    const message = `${name} ${data.year}'s season file no longer has ${key}'s price from gameweek ${row.fromGameweek}, a week already played, so it is kept.`;
    const names = [season, key, String(row.fromGameweek)];
    await ctx.scheduler.runAfter(0, internal.admin.alerts.raiseAlertOnceRun, { kind: "priceKept", message, names, season, home: { region, timeZone }, scope: "ever" });
  }
}

/** Whether a weekly move set a price row's price, an admin having moved the player's team on it since or not. */
export const isWeeklyMove = ({ setBy, weeklyMove }: { setBy?: string; weeklyMove?: boolean }): boolean => setBy === "move" || weeklyMove === true;

/** A price row's academy mark, carried to a row stored from it. */
export const academyOf = (row: { academy?: boolean }) => (row.academy === true ? { academy: true } : {});

type PricedPick = { team: string; role: Pick["role"]; handle?: string };

/** A price row's pick as a squad holds it: a player by handle, a coach by its team's code (spec/01). */
export const pickOfPrice = ({ team, role, handle }: PricedPick): Pick => ({ id: handle ?? team, teamId: team, role });

/** A price row's `pickKey`. */
export const pricedPickKey = (row: PricedPick): string => pickKey(pickOfPrice(row));

/** A player's name as screens show it: the feed's latest, after a rename; else the handle his picks
 *  name him by (Craig, 8 Dec 2026, #685: renamed, he keeps his picks, shown under the new name). */
export const shownName = (player: { handle: string; name?: string }): string => player.name ?? player.handle;

/** A pick's name as screens show it: a player's `shownName`, his handle before the feed has stored
 *  him; a coach by his name that season (spec/01), his team's code where the data names none. Where two players were stored under
 *  one handle (a newcomer took a renamed player's old one), the pick can't tell them apart, so it
 *  shows the handle, and says so in the log. */
export async function pickName(ctx: QueryCtx, { competition, year }: { competition: string; year: number }, pick: Pick): Promise<string> {
  return pick.role === "coach" ? (headCoachOf(competition, year, pick.id) ?? pick.id) : playerName(ctx, pick.id);
}

/** `pickName` for a player, by his handle alone. */
export async function playerName(ctx: QueryCtx, handle: string): Promise<string> {
  const players = await ctx.db.query("players").withIndex("by_handle", (q) => q.eq("handle", handle)).collect();
  if (players.length > 1) console.error(`${players.length} players are stored under the handle ${handle}; shown by the handle.`);
  return players.length === 1 ? shownName(players[0]!) : handle;
}

/** A squad's pick as a price row names it: the reverse of `pickOfPrice`. */
export const pricedPickOf = (pick: Pick): PricedPick =>
  pick.role === "coach" ? { team: pick.teamId, role: pick.role } : { team: pick.teamId, role: pick.role, handle: pick.id };

type PriceRow = PricedPick & { fromGameweek: number; won: number };

/** Each pick's row for `gameweek`, keyed by `pickKey`: its row from the latest gameweek up to it, none
 *  before `from`. */
export function latestRows<Row extends PriceRow>(rows: readonly Row[], gameweek: number, from = 1): Map<string, Row> {
  const latest = new Map<string, Row>();
  for (const row of rows) {
    if (row.fromGameweek > gameweek || row.fromGameweek < from) continue;
    const key = pricedPickKey(row);
    const held = latest.get(key);
    if (held === undefined || row.fromGameweek > held.fromGameweek) latest.set(key, row);
  }
  return latest;
}

/** Each pick's price in won for `gameweek`: its row from the latest gameweek up to it. */
export function pricesFor(rows: readonly PriceRow[], gameweek: number): Prices {
  return new Map([...latestRows(rows, gameweek)].map(([key, row]) => [key, row.won]));
}

/** Every price row a season holds, each gameweek's moves included. */
export const priceRowsOf = (ctx: QueryCtx, season: Id<"seasons">): Promise<Doc<"prices">[]> =>
  ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", season)).collect();

/** A season's prices for `gameweek`. */
export async function pricesAt(ctx: QueryCtx, season: Id<"seasons">, gameweek: number): Promise<Prices> {
  return pricesFor(await priceRowsOf(ctx, season), gameweek);
}

/** The picks on sale in `gameweek`, each his latest row: only those priced in its split, as each split
 *  starts from a fresh set of prices (spec/02, Price moves), so one an earlier split priced and this one
 *  didn't has left. */
export const onSaleRows = <Row extends PriceRow>(rows: readonly Row[], gameweeks: readonly SplitWeek[], gameweek: number): Map<string, Row> =>
  latestRows(rows, gameweek, splitStart(gameweeks, gameweek));

/** A season's market for `gameweek`: the picks on sale (`onSaleRows`) as its prices and its roster, so
 *  only its split's prices count, never an earlier split's (spec/02, Price moves; #1237): a held pick
 *  with none sells at what was paid. And its academy players on sale, by `pickKey` (spec/02). */
export async function marketAt(ctx: QueryCtx, season: Id<"seasons">, gameweek: number): Promise<{ prices: Prices; roster: Roster; academy: ReadonlySet<string> }> {
  const onSale = [...onSaleRows(await priceRowsOf(ctx, season), await gameweeksOf(ctx, season), gameweek)];
  return {
    prices: new Map(onSale.map(([key, row]) => [key, row.won])),
    roster: new Map(onSale.map(([key, row]) => [key, pickOfPrice(row)])),
    academy: new Set(onSale.flatMap(([key, row]) => (row.academy === true ? [key] : []))),
  };
}

/** An ISO 8601 time with its zone as ms since the epoch; throws on one that isn't. */
function utcMs(iso: string): number {
  const ms = Date.parse(iso);
  if (!/(Z|[+-]\d\d:\d\d)$/.test(iso) || Number.isNaN(ms)) throw new Error(`Deadline ${iso} is not an ISO time with its zone.`);
  return ms;
}
