// Fetching settled stats (spec/11, Final; Craig, 2 Dec 2026, #618): for each season in play, every
// `settled.fetchEveryHours`, Oracle's Elixir's file from Google Drive, its league's new games loaded,
// then Leaguepedia's "V5 data:" page for each game still without one. The loaders keep each row and
// page as sent; the file itself isn't kept. Whatever fails, or never comes, raises an admin alert.
import { internal } from "../_generated/api";
import { internalAction, type ActionCtx } from "../_generated/server";
import { isSim } from "../admin/clock";
import type { DueSeason, FetchAlertKind } from "../feeds/settled";
import { leaguepediaGameKey } from "../feeds/leaguepedia";
import { parseOeCsv, type OeRow } from "../feeds/oraclesElixir";
import { errorText } from "../helpers";
import { JOB_CHECKS, watchedJob } from "./healthchecks";

/** Google Drive's download for a file by id; `confirm` skips the page Drive shows before a big file. */
const DRIVE_DOWNLOAD = "https://drive.usercontent.google.com/download";
const LEAGUEPEDIA_API = "https://lol.fandom.com/api.php";
const LEAGUEPEDIA_PAGE = "V5 data:";
/** Politely, as scripts/fetch-leaguepedia.mjs: 20 pages a request, 3 seconds apart, our own User-Agent. */
const PAGES_PER_REQUEST = 20;
const PAUSE_MS = 3000;
const USER_AGENT = "flol-settled-stats/1.0";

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
    ctx.runMutation(internal.feeds.settled.alertFetch, { home: s.home, kind, message, names });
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
  const before = await ctx.runQuery(internal.feeds.settled.storedGames, { gameIds });
  // A game stored complete is left; a new one, or one the file marked partial, is loaded again.
  for (const gameId of gameIds.filter((id) => before[id]?.complete !== true)) {
    try {
      await ctx.runMutation(internal.feeds.load.loadOracleElixir, { rows: byGame.get(gameId)!, league: s.league });
    } catch (e) {
      await alert("fetchFailed", `${s.label}: game ${gameId} couldn't be loaded (${errorText(e)}).`, [s.label, gameId]);
    }
  }
  const stored = await ctx.runQuery(internal.feeds.settled.storedGames, { gameIds });
  // Read once the whole file is in, so a game 2 that came before its game 1 isn't named (spec/11, Live).
  for (const gameId of gameIds.filter((id) => stored[id]?.placed === false)) {
    await alert("unplacedGame", `${s.label}: game ${gameId} couldn't be placed in a series, so it scores for nobody: a remade game, or one whose earlier games are missing.`, [gameId]);
  }
  await loadPages(ctx, s, alert, gameIds.filter((id) => stored[id]?.hasPage === false));
  const gameStarts = Object.values(stored).map((game) => game.startedAt);
  await ctx.runMutation(internal.feeds.settled.checkMatchDays, { season: s.season, label: s.label, home: s.home, gameStarts });
}

/** Each game's Leaguepedia page loaded; a game with none yet is named, once a day, until it comes. */
async function loadPages(ctx: ActionCtx, s: DueSeason, alert: Alert, gameIds: string[]) {
  for (let i = 0; i < gameIds.length; i += PAGES_PER_REQUEST) {
    if (i > 0) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    const batch = gameIds.slice(i, i + PAGES_PER_REQUEST);
    let pages: Map<string, unknown>;
    try {
      pages = await leaguepediaPages(batch.map((id) => leaguepediaGameKey(id)));
    } catch (e) {
      await alert("fetchFailed", `${s.label}: Leaguepedia couldn't be read, so solo kills and steals wait (${errorText(e)}).`);
      return;
    }
    for (const gameId of batch) {
      const key = leaguepediaGameKey(gameId);
      const payload = pages.get(key);
      if (payload === undefined) {
        await alert("noMatchData", `${s.label}: game ${gameId} has no Leaguepedia page yet (${LEAGUEPEDIA_PAGE}${key}), so its series stays provisional.`, [gameId]);
        continue;
      }
      try {
        await ctx.runMutation(internal.feeds.load.loadLeaguepedia, { gameId, key, payload, league: s.league });
      } catch (e) {
        await alert("fetchFailed", `${s.label}: game ${gameId}'s Leaguepedia page couldn't be loaded (${errorText(e)}).`, [s.label, gameId]);
      }
    }
  }
}

/** The league's rows of the file, read as it streams in: only lines naming the league are kept, so a
 *  whole year's file never sits in memory. Throws on a refusal, a page in place of the file, or a file
 *  that isn't Oracle's Elixir's. */
async function leagueRows(fileId: string, league: string): Promise<OeRow[]> {
  const response = await fetch(`${DRIVE_DOWNLOAD}?${new URLSearchParams({ id: fileId, export: "download", confirm: "t" })}`);
  if (!response.ok) throw new Error(`Drive answered ${response.status}`);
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
  for (const row of rows) byGame.set(row.gameid!, [...(byGame.get(row.gameid!) ?? []), row]);
  return byGame;
}

interface LeaguepediaAnswer {
  query?: { pages?: { title: string; missing?: boolean; revisions?: { slots: { main: { content: string } } }[] }[] };
}

/** Each page found, by key; a key with no page yet is left out. Throws when Leaguepedia can't be read. */
async function leaguepediaPages(keys: readonly string[]): Promise<Map<string, unknown>> {
  const query = new URLSearchParams({
    action: "query",
    prop: "revisions",
    titles: keys.map((key) => LEAGUEPEDIA_PAGE + key).join("|"),
    rvprop: "content",
    rvslots: "main",
    format: "json",
    formatversion: "2",
  });
  const response = await fetch(`${LEAGUEPEDIA_API}?${query}`, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) throw new Error(`Leaguepedia answered ${response.status}`);
  const pages = ((await response.json()) as LeaguepediaAnswer).query?.pages;
  if (pages === undefined) throw new Error("Leaguepedia's answer has no pages");
  const found = new Map<string, unknown>();
  for (const page of pages) {
    const content = page.revisions?.[0]?.slots.main.content;
    if (page.missing === true || content === undefined) continue;
    found.set(page.title.slice(LEAGUEPEDIA_PAGE.length), JSON.parse(content));
  }
  return found;
}
