// A game whose settled stats have no gold figures takes its gold leads from the live reading caught at
// 15:00, or 0 where there is none, and an admin is told either way (spec/11, Live; Craig, 30 Dec 2026, #1353).
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { raiseAlertOnce } from "../admin/alerts";
import { competitionByName, findSeason } from "../world/season";
import { codesByOeId } from "../world/teams";
import { MS_PER_HOUR, MS_PER_MINUTE, SECONDS_PER_MINUTE } from "../../shared/time";
import { liveRow } from "./live";
import { knownTeams } from "./livePlayers";
import { livePlayerStats, type LiveReading } from "./liveWindow";
import { OE_GOLD_MINUTES, rowSent, type OeGame } from "./oraclesElixir";

/** How far a live reading's start may be from the file's start for the game: a series' games are further apart. */
const LIVE_MATCH_MINUTES = 20;

/** The gold lead at 15 of each player the file has no gold figures for, in a game past the mark, by his
 *  Oracle's Elixir id: the live reading's, caught at 15:00 during the game. One with no such reading isn't in it,
 *  so his gold lead is 0. An admin is told either way, once for the game. */
export async function liveGoldLeads(ctx: MutationCtx, league: string, game: OeGame): Promise<Map<string, number>> {
  const blank = game.players.filter((p) => p.goldLeadAt === null);
  const leads = new Map<string, number>();
  if (blank.length === 0 || game.lengthSeconds < OE_GOLD_MINUTES * SECONDS_PER_MINUTE) return leads;
  const home = await competitionByName(ctx, league);
  if (home === null) throw new Error(`No competition ${league}, so game ${game.gameId}'s missing gold figures can't be told to an admin.`);
  const codes = codesByOeId(league);
  const season = (await findSeason(ctx, league, Number(rowSent(game.teams[0].raw).year)))?.season;
  const reading = await liveReadingOf(ctx, game, season, codes);
  const live = new Map(
    reading === null
      ? []
      : knownTeams(reading, codes).flatMap(({ code, players }) => players.map((p) => [`${code} ${p.role}`, livePlayerStats(reading, p.participantId).goldLeadAt] as const)),
  );
  for (const p of blank) {
    const lead = live.get(`${codes.get(p.teamId)} ${p.role}`);
    if (lead !== undefined && lead !== null) leads.set(p.playerId, lead);
  }
  await raiseAlertOnce(ctx, { kind: "noGoldFigures", message: alertLine(league, game, blank, leads), names: [game.gameId], season: season?._id }, home, "ever");
  return leads;
}

/** The admin's line: which gold leads came from the live reading, and which are 0. */
function alertLine(league: string, game: OeGame, blank: OeGame["players"], leads: ReadonlyMap<string, number>): string {
  const signed = (lead: number) => (lead > 0 ? `+${lead}` : String(lead));
  const taken = blank.flatMap((p) => (leads.has(p.playerId) ? [`${p.playerName} ${signed(leads.get(p.playerId)!)}`] : []));
  const zero = blank.flatMap((p) => (leads.has(p.playerId) ? [] : [p.playerName]));
  return (
    `${league}: Oracle's Elixir's file has no gold figures at ${OE_GOLD_MINUTES} for game ${game.gameId}.` +
    (taken.length === 0 ? "" : ` From the live reading at ${OE_GOLD_MINUTES}:00: ${taken.join(", ")}.`) +
    (zero.length === 0 ? "" : ` No live reading at ${OE_GOLD_MINUTES}:00, so a gold lead of 0: ${zero.join(", ")}.`)
  );
}

/** A stored game's live reading: on the sim its replay's, read by the game's own id; else the season's
 *  reading of the same two teams that started nearest the game, within `LIVE_MATCH_MINUTES`. Null for none. */
async function liveReadingOf(ctx: QueryCtx, game: OeGame, season: Doc<"seasons"> | undefined, codes: ReadonlyMap<string, string>): Promise<LiveReading | null> {
  const replay = (await liveRow(ctx, game.gameId))?.reading;
  if (replay) return replay;
  if (season === undefined) return null;
  const window = LIVE_MATCH_MINUTES * MS_PER_MINUTE;
  const watchedFrom = game.startedAt - season.settings.live.stopAfterHours * MS_PER_HOUR;
  const rows = await ctx.db
    .query("liveFrames")
    .withIndex("by_season", (q) => q.eq("season", season._id).gte("since", watchedFrom).lte("since", game.startedAt + window))
    .collect();
  const teams = new Set(game.teams.map((t) => codes.get(t.teamId)));
  const gap = (reading: LiveReading) => Math.abs((reading.startedAt ?? Infinity) - game.startedAt);
  const near = rows.flatMap(({ reading }) => {
    if (reading === null || gap(reading) > window) return [];
    const codesIn = knownTeams(reading, codes).map(({ code }) => code);
    return codesIn.length === teams.size && codesIn.every((code) => teams.has(code)) ? [reading] : [];
  });
  return near.sort((a, b) => gap(a) - gap(b))[0] ?? null;
}
