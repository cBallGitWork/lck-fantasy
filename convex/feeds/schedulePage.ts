// lolesports.com's league page (spec/11, Live): each series of a league with its scheduled start and
// every game's feed id, which the page carries before the game starts. The page is Next.js: its data
// sits in Apollo's server-rendered pushes, plain JSON but for `undefined` where a query is loading.
// Riot's schedule API is never called (SPEC.md, Out of scope).
import type { Infer } from "convex/values";
import type { listedSeries } from "./liveTables";

/** One series of a league, as `storeSchedule` is sent it. */
export type ScheduledSeries = Infer<typeof listedSeries>;

const PUSH_START = 'window[Symbol.for("ApolloSSRDataTransport")] ??= []).push(';
const PUSH_END = ")</script>";
const EVENT_MATCH = "EventMatch";
const COMPLETED = "completed";
/** A game's states once it will never be played again: played, or not needed as the series was won. */
const DONE_GAME_STATES = new Set([COMPLETED, "unneeded"]);
const WON = "win";
/** The code the page gives a side whose team isn't settled yet. */
const UNDECIDED = "TBD";
/** The sides of a series. */
const SIDES = [0, 1] as const;

interface PageGame {
  id: string;
  number: number;
  state: string;
}

interface PageEvent {
  id: string;
  startTime: string;
  state: string;
  league: { slug: string };
  matchTeams?: { code?: string | null; result?: { outcome?: string | null; gameWins?: number | null } | null }[] | null;
  match: { state: string; games: PageGame[]; strategy?: { count?: number | null } | null };
}

/** Every series of the league with `leagueSlug` (such as `lck`) on a saved or fetched page, each once.
 *  Throws when the page holds no schedule data or a series isn't in the shape it was read in. */
export function readSchedulePage(html: string, leagueSlug: string): ScheduledSeries[] {
  const pushes = apolloPushes(html);
  if (pushes.length === 0) throw new Error("the page holds no schedule data");
  const events = new Map<string, unknown>();
  for (const push of pushes) collectEvents(push, events);
  const series: ScheduledSeries[] = [];
  for (const [id, event] of events) {
    if (!isPageEvent(event)) throw new Error(`series ${id} isn't in the shape the page was read in`);
    if (event.league.slug !== leagueSlug) continue;
    series.push(seriesOf(event));
  }
  return series.sort((a, b) => a.startsAt - b.startsAt);
}

function seriesOf(event: PageEvent): ScheduledSeries {
  const { games } = event.match;
  const won = event.matchTeams?.some((team) => team.result?.outcome === WON) ?? false;
  const wins = SIDES.map((side) => event.matchTeams?.[side]?.result?.gameWins);
  const over =
    event.state === COMPLETED || event.match.state === COMPLETED || won || (games.length > 0 && games.every((game) => DONE_GAME_STATES.has(game.state)));
  return {
    matchId: event.id,
    teams: SIDES.map((side) => teamCode(event.matchTeams?.[side]?.code)),
    startsAt: Date.parse(event.startTime),
    ...(wins.every((won) => typeof won === "number") && { wins }),
    ...(typeof event.match.strategy?.count === "number" && { bestOf: event.match.strategy.count }),
    over,
    games: games.map((game) => ({ esportsGameId: game.id, number: game.number })),
  };
}

/** A side's team code, or null while its team isn't settled. */
const teamCode = (code: string | null | undefined): string | null => (code === undefined || code === UNDECIDED ? null : code);

/** Each Apollo push on the page, parsed. */
function apolloPushes(html: string): unknown[] {
  const pushes: unknown[] = [];
  for (let at = html.indexOf(PUSH_START); at !== -1; at = html.indexOf(PUSH_START, at + 1)) {
    const from = at + PUSH_START.length;
    const to = html.indexOf(PUSH_END, from);
    if (to === -1) throw new Error("the page's schedule data is cut off");
    pushes.push(JSON.parse(undefinedAsNull(html.slice(from, to))));
  }
  return pushes;
}

/** The push's text with each bare `undefined` (outside a string) written as `null`, so it reads as JSON. */
function undefinedAsNull(text: string): string {
  const UNDEFINED = "undefined";
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      out += c;
      if (c === "\\") out += text[++i] ?? "";
      else if (c === '"') inString = false;
    } else if (c === '"') {
      inString = true;
      out += c;
    } else if (text.startsWith(UNDEFINED, i)) {
      out += "null";
      i += UNDEFINED.length - 1;
    } else out += c;
  }
  return out;
}

/** Every series object anywhere in `value`, by id: the page holds each in more than one place. */
function collectEvents(value: unknown, into: Map<string, unknown>): void {
  if (Array.isArray(value)) {
    for (const item of value) collectEvents(item, into);
    return;
  }
  if (value === null || typeof value !== "object") return;
  const record = value as Record<string, unknown>;
  if (record.__typename === EVENT_MATCH && typeof record.id === "string") into.set(record.id, record);
  for (const item of Object.values(record)) collectEvents(item, into);
}

const isText = (value: unknown): value is string => typeof value === "string";

function isPageEvent(value: unknown): value is PageEvent {
  const event = value as Partial<PageEvent>;
  return (
    isText(event.id) &&
    isText(event.startTime) &&
    !Number.isNaN(Date.parse(event.startTime)) &&
    isText(event.state) &&
    isText(event.league?.slug) &&
    event.match !== undefined &&
    isText(event.match.state) &&
    Array.isArray(event.match.games) &&
    event.match.games.every((game) => isText(game?.id) && typeof game.number === "number" && isText(game.state))
  );
}
