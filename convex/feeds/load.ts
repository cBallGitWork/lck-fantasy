// Storing what the feeds send (ARCHITECTURE.md, Data): Oracle's Elixir's rows into teams, players,
// games, lineups and stats, grouped into series, and Leaguepedia's match data joined to them. Each
// load can be run again: it replaces what the same game held, so an admin can re-run a day. A game
// in a final gameweek, or that a corrected date would move into one, is kept as it stood, and one new
// to a final gameweek isn't stored: nothing the file sends moves a final week (Craig, 8 Dec 2026; #758).
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { rawRow } from "./gameTables";
import { raiseAlertOnce } from "../admin/alerts";
import { gameEnd, groupSeries, pairKey } from "../world/series";
import { pairListings } from "../gameweeks/listedSeries";
import { competitionByName, findSeason, shownName } from "../world/season";
import { nationalityOf, showsFlags } from "../world/teams";
import { inFinalGameweek } from "../gameweeks/gameweek";
import { playerGameStats, seriesSettledStats } from "../stats/gameStats";
import { v5Extras } from "./leaguepedia";
import { oeGame, oeGames, oeSeriesGame, rowsFingerprint, rowStart, sides, type OeGame, type OeRow, type OeTeamGame } from "./oraclesElixir";

/** Whether a game, stored or new to the file, is left as it stands: it was played in one of `league`'s final gameweeks, or
 *  its corrected start, when one is given, is in one. */
export async function keptGames(ctx: QueryCtx, league: string): Promise<(game: { startedAt: number }, corrected?: number) => boolean> {
  const competition = await competitionByName(ctx, league);
  if (competition === null) return () => false;
  const inFinal = await inFinalGameweek(ctx, competition._id);
  return (game, corrected = game.startedAt) => inFinal(game.startedAt) || inFinal(corrected);
}

/** Oracle's Elixir's rows for one league (the file's `league`, such as "LCK"). Returns the games
 *  stored, those out of sequence, which wait unplaced for an admin, and those left as they stood. */
export const loadOracleElixir = internalMutation({
  args: { rows: v.array(rawRow), league: v.string() },
  handler: (ctx, { rows, league }) => loadOeRows(ctx, rows, league),
});

/** `loadOracleElixir`'s load, which the sim's feed trouble runs too (convex/admin/simTrouble.ts). */
export async function loadOeRows(ctx: MutationCtx, rows: readonly OeRow[], league: string) {
    // Each pair to regroup, with its games just loaded.
    const pairs = new Map<string, Set<Id<"games">>>();
    // Oldest first, so a name changed between two of them ends as the later one has it.
    const games = oeGames(rows, league).sort((a, b) => a.startedAt - b.startedAt);
    const isKept = await keptGames(ctx, league);
    const kept: string[] = [];
    const stored: Record<string, GameFacts> = {};
    for (const game of games) {
      const existing = await gameByOeId(ctx, game.gameId);
      if (isKept(existing ?? game, game.startedAt)) {
        kept.push(game.gameId);
        if (existing !== null) stored[game.gameId] = gameFacts(existing);
        if (game.startedAt !== existing?.startedAt) await alertFinalWeek(ctx, league, existing, game);
      } else {
        const { pair, gameId, facts } = await storeGame(ctx, league, game, existing);
        pairs.set(pair, (pairs.get(pair) ?? new Set()).add(gameId));
        stored[game.gameId] = facts;
      }
    }
    const unplaced: string[] = [];
    for (const [pair, loaded] of pairs) unplaced.push(...(await regroupPair(ctx, league, pair, loaded)));
    return { games: games.length, unplaced, kept, stored };
}

/** What a fetch needs of a stored game: whether its Leaguepedia page is in, and when it started. */
export interface GameFacts {
  hasPage: boolean;
  startedAt: number;
}

export const gameFacts = (game: Pick<Doc<"games">, "matchDataKey" | "startedAt">): GameFacts => ({ hasPage: game.matchDataKey !== undefined, startedAt: game.startedAt });

/** A corrected date, or a game not stored before, refused for a final gameweek's sake: an admin is told,
 *  once ever for the game. */
async function alertFinalWeek(ctx: MutationCtx, league: string, existing: Doc<"games"> | null, game: OeGame) {
  const home = await competitionByName(ctx, league);
  if (home === null) throw new Error(`No competition ${league}, so none of its gameweeks is final.`);
  const sent = game.teams[0].raw;
  const season = (await findSeason(ctx, league, Number((existing?.blue.raw ?? sent).year)))?.season._id;
  const message =
    existing === null
      ? `${league}: Oracle's Elixir's file has a new game ${game.gameId}, played ${sent.date} (UTC). That is in a final gameweek, so the game isn't stored and scores for nobody.`
      : `${league}: Oracle's Elixir's file moved game ${game.gameId} from ${existing.blue.raw.date} to ${sent.date} (UTC). ` +
        `One of those dates is in a final gameweek, so the game is kept as it was.`;
  await raiseAlertOnce(ctx, { kind: "fetchFailed", message, names: [game.gameId], season }, home, "ever");
}

/** One game's Leaguepedia match data, from the page `key`: solo kills and steals join its stats.
 *  Returns whether the game was kept as it stood instead, in one of `league`'s final gameweeks. */
export const loadLeaguepedia = internalMutation({
  args: { gameId: v.string(), key: v.string(), payload: v.any(), league: v.string() },
  handler: (ctx, page) => loadPage(ctx, page),
});

/** `loadLeaguepedia`'s load, which the sim's feed trouble runs too (convex/admin/simTrouble.ts). */
export async function loadPage(ctx: MutationCtx, { gameId, key, payload, league }: { gameId: string; key: string; payload: unknown; league: string }) {
    const game = await gameByOeId(ctx, gameId);
    if (game === null) throw new Error(`No game ${gameId}: load Oracle's Elixir's rows first.`);
    if ((await keptGames(ctx, league))(game)) return { kept: true };
    await joinMatchData(ctx, game, payload);
    const page = await pageRow(ctx, game._id);
    if (page === null) await ctx.db.insert("gamePages", { game: game._id, page: payload });
    else await ctx.db.patch(page._id, { page: payload });
    await ctx.db.patch(game._id, { matchDataKey: key, matchData: undefined });
    const { series } = game;
    if (series !== undefined) {
      const games = await ctx.db.query("games").withIndex("by_series", (q) => q.eq("series", series)).collect();
      await settleSeries(ctx, series, games);
    }
    return { kept: false };
}

async function storeGame(ctx: MutationCtx, league: string, game: OeGame, existing: Doc<"games"> | null): Promise<{ pair: string; gameId: Id<"games">; facts: GameFacts }> {
  oeSeriesGame(game); // throws on a game with no single winner
  const [blueSide, redSide] = sides(game);
  const blue = await teamLine(ctx, blueSide, game, existing);
  const red = await teamLine(ctx, redSide, game, existing);
  const fields = {
    oeId: game.gameId,
    pair: pairKey([blue.team, red.team]),
    gameNumber: game.gameNumber,
    startedAt: game.startedAt,
    patch: game.patch,
    lengthSeconds: game.lengthSeconds,
    complete: game.complete,
    winner: blue.won ? blue.team : red.team,
    blue,
    red,
    rowsFingerprint: rowsFingerprint([...game.players.map((p) => p.raw), ...game.teams.map((t) => t.raw)]),
  };
  const gameId = existing?._id ?? (await ctx.db.insert("games", fields));
  if (existing !== null) {
    await ctx.db.patch(existing._id, fields);
    for (const table of ["gameLineups", "gameStats"] as const) {
      const old = await ctx.db.query(table).withIndex("by_game", (q) => q.eq("game", gameId)).collect();
      for (const row of old) await ctx.db.delete(row._id);
    }
  }
  const teams = new Map([[blueSide.teamId, blue.team], [redSide.teamId, red.team]]);
  for (const p of game.players) {
    const player = await playerRow(ctx, league, p.playerId, p.playerName, game.startedAt);
    await ctx.db.insert("gameLineups", { game: gameId, player, team: teams.get(p.teamId)!, role: p.role, champion: p.champion });
    await ctx.db.insert("gameStats", {
      game: gameId,
      player,
      participantId: p.participantId,
      kills: p.kills,
      deaths: p.deaths,
      assists: p.assists,
      goldLeadAt: p.goldLeadAt,
      firstBlood: p.firstBlood,
      biggestMultikill: p.biggestMultikill,
      raw: p.raw,
    });
  }
  const page = existing === null ? null : await pageOf(ctx, existing);
  if (page !== null) await joinMatchData(ctx, (await ctx.db.get(gameId))!, page);
  return { pair: fields.pair, gameId, facts: gameFacts({ ...fields, matchDataKey: existing?.matchDataKey }) };
}

const pageRow = (ctx: QueryCtx, game: Id<"games">) => ctx.db.query("gamePages").withIndex("by_game", (q) => q.eq("game", game)).unique();

/** A game's Leaguepedia page, null before it is in. */
async function pageOf(ctx: QueryCtx, game: Doc<"games">): Promise<unknown> {
  if (game.matchDataKey === undefined) return null;
  // A game stored before #785 holds its page itself until convex/feeds/movePages.ts moves it.
  return (await pageRow(ctx, game._id))?.page ?? game.matchData ?? null;
}

async function teamLine(ctx: MutationCtx, team: OeTeamGame, game: OeGame, stored: Doc<"games"> | null) {
  const id = await upsertTeam(ctx, team, game, stored);
  const { won, firstTower, drakes, barons, elders, raw } = team;
  return { team: id, won, firstTower, drakes, barons, elders, raw };
}

const byOeId = <T extends "teams" | "players">(ctx: QueryCtx, table: T, oeId: string) =>
  ctx.db.query(table).withIndex("by_oeId", (q) => q.eq("oeId", oeId as never)).unique();

/** A team by the feed's id, under the name its latest game gives it: an older game corrected leaves it
 *  (spec/11, Final). `stored` is the game as it stood before this load. */
async function upsertTeam(ctx: MutationCtx, { teamId: oeId, teamName: name }: OeTeamGame, game: OeGame, stored: Doc<"games"> | null): Promise<Id<"teams">> {
  const existing = await byOeId(ctx, "teams", oeId);
  if (existing === null) return await ctx.db.insert("teams", { name, oeId });
  if (existing.name !== name && !(await teamPlayedLater(ctx, existing._id, game, stored))) await ctx.db.patch(existing._id, { name });
  return existing._id;
}

/** Whether a team has a series, or a game of this one, that ended after `game`. Read from the series,
 *  fewer than the games. A forfeit has no game to take a name from. */
async function teamPlayedLater(ctx: QueryCtx, team: Id<"teams">, game: OeGame, stored: Doc<"games"> | null): Promise<boolean> {
  for await (const series of ctx.db.query("series").order("desc")) {
    if (series.firstGame === undefined || !series.teams.includes(team)) continue;
    // Its own series' end was worked out from the game as it was stored.
    const end = gameEnd(stored !== null && series._id === stored.series ? stored : game);
    if (series.endedAt > end) return true;
  }
  return false;
}

/** A player by the feed's id. He keeps the handle he was first stored under, which his picks and
 *  prices name him by, so a rename in the feed leaves his old games and new his owners' (#577); the
 *  feed's name in his latest game is kept beside it, for screens to show (Craig, 8 Dec 2026, #685).
 *  His nationality is his `league`'s roster's; an admin is told, once ever, of one it has none for (spec/16, Flags). */
async function playerRow(ctx: MutationCtx, league: string, oeId: string, name: string, startedAt: number): Promise<Id<"players">> {
  const existing = await byOeId(ctx, "players", oeId);
  const nationality = nationalityOf(league, existing?.handle ?? name) ?? nationalityOf(league, name);
  if (nationality === undefined && existing?.nationality === undefined && showsFlags(league)) await alertNoNationality(ctx, league, existing?.handle ?? name, startedAt);
  if (existing === null) return await ctx.db.insert("players", { handle: name, oeId, ...(nationality === undefined ? {} : { nationality }) });
  if (nationality !== undefined && existing.nationality !== nationality) await ctx.db.patch(existing._id, { nationality });
  if (shownName(existing) !== name && !(await playedLater(ctx, existing._id, startedAt))) await ctx.db.patch(existing._id, { name });
  return existing._id;
}

async function alertNoNationality(ctx: MutationCtx, league: string, handle: string, startedAt: number) {
  const home = await competitionByName(ctx, league);
  if (home === null) return; // no such region on this site, so no page to show a flag on
  const season = (await findSeason(ctx, league, new Date(startedAt).getUTCFullYear()))?.season._id;
  await raiseAlertOnce(ctx, { kind: "noNationality", message: `${league}: ${handle} has no nationality in the rosters file, so he shows no flag. Add it to data/${league.toLowerCase()}.`, names: [handle], season }, home, "ever");
}

/** Whether a player has a stored game that started after `startedAt`. */
async function playedLater(ctx: QueryCtx, player: Id<"players">, startedAt: number): Promise<boolean> {
  for await (const { raw } of ctx.db.query("gameStats").withIndex("by_player", (q) => q.eq("player", player)).order("desc")) {
    if (rowStart(raw) > startedAt) return true;
  }
  return false;
}

export function gameByOeId(ctx: QueryCtx, oeId: string) {
  return ctx.db.query("games").withIndex("by_oeId", (q) => q.eq("oeId", oeId)).unique();
}

/** A stored game as Oracle's Elixir sent it, rebuilt from the rows kept. */
export async function storedOeGame(ctx: QueryCtx, game: Doc<"games">) {
  const stats = await ctx.db.query("gameStats").withIndex("by_game", (q) => q.eq("game", game._id)).collect();
  stats.sort((a, b) => a.participantId - b.participantId);
  return { oe: oeGame(game.oeId, [...stats.map((s) => s.raw), game.blue.raw, game.red.raw]), stats };
}

/** Solo kills and steals from match data, joined to each player's stats by participant id. */
async function joinMatchData(ctx: MutationCtx, game: Doc<"games">, payload: unknown) {
  const extras = v5Extras(payload);
  const { oe, stats } = await storedOeGame(ctx, game);
  for (const row of stats) {
    const { soloKills, steals } = playerGameStats(oe, oe.players.find((p) => p.participantId === row.participantId)!, extras);
    await ctx.db.patch(row._id, { soloKills, steals });
  }
}

/** A pair's games grouped into series again, after a load. Only a game whose series changed is written,
 *  and only a series that is new, gained or lost a game, or holds one of `loaded` is settled again, so
 *  a load's cost stays inside Convex's limits as the pair's seasons add up. A game left out on a later day is
 *  grouped again with the league page's listings of the pair before it, which may list it as its series'
 *  (#1171). Returns the games left unplaced. */
async function regroupPair(ctx: MutationCtx, league: string, pair: string, loaded: ReadonlySet<Id<"games">>): Promise<string[]> {
  const games = await ctx.db.query("games").withIndex("by_pair", (q) => q.eq("pair", pair)).collect();
  const before = new Set(games.flatMap((g) => (g.series === undefined ? [] : [g.series])));
  const seriesGames = games.map((g) => ({ ...g, gameId: g._id, teamIds: [g.blue.team, g.red.team] as const, winnerId: g.winner }));
  const grouped = groupSeries(seriesGames);
  const { series, unplaced } = grouped.unplaced.length === 0 ? grouped : groupSeries(seriesGames, await pairListings(ctx, league, grouped.unplaced));
  for (const s of series) {
    const { _id: firstGame, startedAt, blue, red } = s.games[0]!;
    const fields = { firstGame, startedAt, teams: [blue.team, red.team], score: s.score, endedAt: s.endedAt };
    const existing = await ctx.db.query("series").withIndex("by_firstGame", (q) => q.eq("firstGame", firstGame)).unique();
    const id = existing?._id ?? (await ctx.db.insert("series", { ...fields, settledStatsIn: false, waiting: [] }));
    if (existing !== null) await ctx.db.patch(id, fields);
    before.delete(id);
    const gained = s.games.filter((g) => g.series !== id);
    const lost = games.filter((g) => g.series === id).length > s.games.length - gained.length;
    for (const g of gained) await ctx.db.patch(g._id, { series: id });
    if (gained.length > 0 || lost || s.games.some((g) => loaded.has(g._id))) await settleSeries(ctx, id, s.games);
  }
  for (const g of unplaced.filter((one) => one.series !== undefined)) await ctx.db.patch(g._id, { series: undefined });
  for (const stale of before) await ctx.db.delete(stale);
  return unplaced.map((g) => g.oeId);
}

/** Whether every game of a series has its settled stats, and if not which wait and why (spec/11, Final);
 *  its `version` goes up, so an open week that counted it stores its points again.
 *  `held` is its games as already read. */
async function settleSeries(ctx: MutationCtx, seriesId: Id<"series">, held: readonly Doc<"games">[]) {
  const games = [...held].sort((a, b) => a.gameNumber - b.gameNumber);
  const oeGamesStored = await Promise.all(games.map(async (g) => (await storedOeGame(ctx, g)).oe));
  const withPages = games.filter((g) => g.matchDataKey !== undefined);
  const stats = seriesSettledStats(
    oeGamesStored,
    new Map(await Promise.all(withPages.map(async (g) => [g.matchDataKey!, await pageOf(ctx, g)] as const))),
    new Map(withPages.map((g) => [g.oeId, g.matchDataKey!])),
  );
  const { version = 0 } = (await ctx.db.get(seriesId))!;
  await ctx.db.patch(seriesId, { settledStatsIn: stats.settled, waiting: stats.settled ? [] : stats.waiting, version: version + 1 });
}
