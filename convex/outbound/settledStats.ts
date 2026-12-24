// Fetching settled stats (spec/11, Final; Craig, 2 Dec 2026, #618): for each season in play, every
// `settled.fetchEveryHours`, Oracle's Elixir's file from Google Drive, its league's new and
// corrected games loaded, then Leaguepedia's "V5 data:" page for each game still without one. The
// loaders keep each row and page as sent; the file itself isn't kept. Whatever fails, or never comes,
// raises an admin alert.
import { internal } from "../_generated/api";
import { internalAction, type ActionCtx } from "../_generated/server";
import { isSim } from "../admin/clock";
import type { GameFacts } from "../feeds/load";
import type { DueSeason, FetchAlertKind, FileGame } from "../feeds/settled";
import { leaguepediaGameKey } from "../feeds/leaguepedia";
import { markedComplete, parseOeCsv, rowsFingerprint, type OeRow } from "../feeds/oraclesElixir";
import { errorText } from "../helpers";
import { fetchOk } from "./fetchOk";
import { JOB_CHECKS, watchedJob } from "./healthchecks";
import { addTo } from "../../shared/addTo";
import { MS_PER_MINUTE, MS_PER_SECOND } from "../../shared/time";

/** Google Drive's download for a file by id; `confirm` skips the page Drive shows before a big file. */
const DRIVE_DOWNLOAD = "https://drive.usercontent.google.com/download";
const LEAGUEPEDIA_API = "https://lol.fandom.com/api.php";
const LEAGUEPEDIA_PAGE = "V5 data:";
/** Politely, as scripts/fetch-leaguepedia.mjs: 20 pages a request, 3 seconds apart, our own User-Agent. */
const PAGES_PER_REQUEST = 20;
const PAUSE_MS = 3000;
const USER_AGENT = "flol-settled-stats/1.0";
/** The longest a source may take, its whole answer read; then the fetch fails, and alerts. Drive's file
 *  is a whole year's, about 80 MB. Two seasons' files both hanging still end well inside the 30
 *  minutes Convex gives a run, so each alerts. */
const DRIVE_TIMEOUT_MS = 4 * MS_PER_MINUTE;
const LEAGUEPEDIA_TIMEOUT_MS = 30 * MS_PER_SECOND;
/** The most games one query checks: Convex refuses one past 16 MiB or a second of its own work. A stored
 *  game, with no page or stats, is about 10 KB, and each is checked by its fingerprint. */
const GAMES_PER_READ = 100;

/** The cron's hourly run (convex/crons.ts): each season due is fetched. The sim fetches nothing: its
 *  games are stored rows, replayed (convex/feeds/replay.ts). */
export const fetchDueSeasons = internalAction({
  args: {},
  handler: (ctx) =>
    watchedJob(JOB_CHECKS.settledStats, async () => {
      if (isSim()) return;
      const due = await ctx.runMutation(internal.feeds.settled.claimDueSeasons, {});
      for (const season of due) await fetchSeason(ctx, season);
    }),
});

/** Raises a fetch's alert, naming the season unless told otherwise. */
type Alert = (kind: FetchAlertKind, message: string, names?: string[]) => Promise<unknown>;

async function fetchSeason(ctx: ActionCtx, s: DueSeason) {
  const alert: Alert = (kind, message, names = [s.label]) =>
    ctx.runMutation(internal.feeds.settled.alertFetch, { home: s.home, season: s.season, kind, message, names });
  if (s.oeFileId === null) {
    return alert("fetchFailed", `${s.label}: no Oracle's Elixir file is set, so nothing was loaded. Set its Drive id with feeds/settled:setOeFile.`);
  }
  let byGame: Map<string, OeRow[]>;
  try {
    byGame = groupByGame(await leagueRows(s.oeFileId, s.league));
  } catch (e) {
    return alert("fetchFailed", `${s.label}: Oracle's Elixir's file couldn't be fetched, so nothing was loaded (${errorText(e)}).`);
  }
  const gameIds = [...byGame.keys()];
  const toLoad: string[] = [];
  // Each stored game's facts, from the check, then as each load leaves it.
  const stored: Record<string, GameFacts> = {};
  for (const batch of batchesOf(GAMES_PER_READ, gameIds)) {
    const games = batch.map((gameId) => fileGame(gameId, byGame.get(gameId)!));
    const checked = await ctx.runQuery(internal.feeds.settled.gamesToLoad, { league: s.league, games });
    toLoad.push(...checked.toLoad);
    Object.assign(stored, checked.stored);
  }
  for (const gameId of toLoad) {
    try {
      const loaded = await ctx.runMutation(internal.feeds.load.loadOracleElixir, { rows: byGame.get(gameId)!, league: s.league });
      Object.assign(stored, loaded.stored);
    } catch (e) {
      await alert("fetchFailed", `${s.label}: game ${gameId} couldn't be loaded (${errorText(e)}).`, [s.label, gameId]);
    }
  }
  await ctx.runMutation(internal.feeds.settled.alertUnplacedGames, { competition: s.league, year: s.year });
  await loadPages(ctx, s, alert, gameIds.filter((id) => stored[id]?.hasPage === false));
  const gameStarts = Object.values(stored).map((game) => game.startedAt);
  await ctx.runMutation(internal.feeds.settled.checkMatchDays, { season: s.season, label: s.label, home: s.home, gameStarts });
}

/** Each game's Leaguepedia page loaded; a game with none yet is named, once a day, until it comes. */
async function loadPages(ctx: ActionCtx, s: DueSeason, alert: Alert, gameIds: string[]) {
  for (const [i, batch] of batchesOf(PAGES_PER_REQUEST, gameIds).entries()) {
    if (i > 0) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    let pages: Map<string, string>;
    try {
      pages = await leaguepediaPages(batch.map((id) => leaguepediaGameKey(id)));
    } catch (e) {
      await alert("fetchFailed", `${s.label}: Leaguepedia couldn't be read, so solo kills and steals wait (${errorText(e)}).`);
      return;
    }
    for (const gameId of batch) {
      const key = leaguepediaGameKey(gameId);
      const page = pages.get(key);
      if (page === undefined) {
        await alert("noMatchData", `${s.label}: game ${gameId} has no Leaguepedia page yet (${LEAGUEPEDIA_PAGE}${key}), so its series stays provisional.`, [gameId]);
        continue;
      }
      try {
        // Parsed here, so a page that isn't JSON fails its own game only.
        await ctx.runMutation(internal.feeds.load.loadLeaguepedia, { gameId, key, payload: JSON.parse(page), league: s.league });
      } catch (e) {
        await alert("fetchFailed", `${s.label}: game ${gameId}'s Leaguepedia page couldn't be loaded (${errorText(e)}).`, [s.label, gameId]);
      }
    }
  }
}

/** One of the file's games as the check reads it: a few bytes, not its rows. */
const fileGame = (gameId: string, rows: readonly OeRow[]): FileGame => ({ gameId, fingerprint: rowsFingerprint(rows), date: rows[0]!.date!, complete: markedComplete(rows) });

function batchesOf<T>(size: number, items: readonly T[]): T[][] {
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += size) batches.push(items.slice(i, i + size));
  return batches;
}

/** The league's rows of the file, read as it streams in: only lines naming the league are kept, so a
 *  whole year's file never sits in memory. Throws on a refusal, a page in place of the file, or a file
 *  that isn't Oracle's Elixir's. */
async function leagueRows(fileId: string, league: string): Promise<OeRow[]> {
  const query = new URLSearchParams({ id: fileId, export: "download", confirm: "t" });
  const response = await fetchOk(`${DRIVE_DOWNLOAD}?${query}`, "Drive", DRIVE_TIMEOUT_MS);
  if (response.headers.get("content-type")?.includes("text/html")) throw new Error("Drive sent a page, not the file: its quota may be exceeded");
  if (response.body === null) throw new Error("Drive sent nothing");
  const marker = `,${league},`;
  let header: string | null = null;
  const kept: string[] = [];
  const keep = (line: string) => {
    if (header === null) header = line;
    else if (line.includes(marker)) kept.push(line);
  };
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    rest += decoder.decode(value, { stream: !done });
    const lines = rest.split(/\r?\n/);
    rest = done ? "" : lines.pop()!;
    for (const line of lines) if (line !== "") keep(line);
    if (done) break;
  }
  if (header === null || !["gameid", "league"].every((column) => header!.split(",").includes(column))) {
    throw new Error("the file isn't Oracle's Elixir's: it has no gameid and league columns");
  }
  return parseOeCsv([header, ...kept].join("\n")).filter((row) => row.league === league);
}

function groupByGame(rows: readonly OeRow[]): Map<string, OeRow[]> {
  const byGame = new Map<string, OeRow[]>();
  for (const row of rows) addTo(byGame, row.gameid!, row);
  return byGame;
}

interface LeaguepediaAnswer {
  query?: { pages?: { title: string; missing?: boolean; revisions?: { slots: { main: { content: string } } }[] }[] };
}

/** Each page found, as sent, by key; a key with no page yet is left out. Throws when Leaguepedia can't be read. */
async function leaguepediaPages(keys: readonly string[]): Promise<Map<string, string>> {
  const query = new URLSearchParams({
    action: "query",
    prop: "revisions",
    titles: keys.map((key) => LEAGUEPEDIA_PAGE + key).join("|"),
    rvprop: "content",
    rvslots: "main",
    format: "json",
    formatversion: "2",
  });
  const response = await fetchOk(`${LEAGUEPEDIA_API}?${query}`, "Leaguepedia", LEAGUEPEDIA_TIMEOUT_MS, { headers: { "User-Agent": USER_AGENT } });
  const pages = ((await response.json()) as LeaguepediaAnswer).query?.pages;
  if (pages === undefined) throw new Error("Leaguepedia's answer has no pages");
  const found = new Map<string, string>();
  for (const page of pages) {
    const content = page.revisions?.[0]?.slots.main.content;
    if (page.missing === true || content === undefined) continue;
    found.set(page.title.slice(LEAGUEPEDIA_PAGE.length), content);
  }
  return found;
}
