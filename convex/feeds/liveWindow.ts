// Riot's unofficial live feed (spec/11, Live): its 10-second windows folded into one running
// reading per game. Points from it are provisional; solo kills and steals come only when final.
// The feed's shape: docs/research/live-data-sources.md, section 3.
import { coachGameStats, type PlayerGameStats, type TeamGameStats } from "../scoring/game";
import { v, type Infer } from "convex/values";
import { PLAYER_ROLES, type PlayerRole } from "../squads/squad";
import { literals } from "../helpers";
import { MS_PER_MINUTE, MS_PER_SECOND } from "../../shared/time";
import { championName } from "./champions";

interface FeedParticipant {
  participantId: number;
  totalGold: number;
  kills: number;
  deaths: number;
  assists: number;
}

export interface FeedTeam {
  totalGold: number;
  towers: number;
  barons: number;
  dragons: string[];
  participants: FeedParticipant[];
}

export interface FeedFrame {
  rfc460Timestamp: string;
  gameState: string;
  blueTeam: FeedTeam;
  redTeam: FeedTeam;
}

interface FeedTeamMetadata {
  esportsTeamId: string;
  participantMetadata: { participantId: number; esportsPlayerId: string; summonerName: string; championId: string; role: string }[];
}

export interface LiveWindow {
  esportsGameId: string;
  gameMetadata: { blueTeamMetadata: FeedTeamMetadata; redTeamMetadata: FeedTeamMetadata };
  frames: FeedFrame[];
}

/** The feed's role names. A source's spelling, not a rule. */
export const FEED_ROLES: Record<string, PlayerRole> = { top: "top", jungle: "jungle", mid: "mid", bottom: "bot", support: "support" };
const PLAYERS_PER_TEAM = 5;
export const ELDER = "elder";
export const FINISHED = "finished";
/** The feed's state for a paused game: its clock stops, so a paused stretch isn't game time. */
export const PAUSED = "paused";
/** LoL's own multikill timers: each kill within 10 s of the last, a penta within 30 s of the quadra. */
const MULTIKILL_GAP_MS = 10_000;
const PENTA_GAP_MS = 30_000;
const PENTA = 5;
/** Frames further apart than this mean the feed skipped a stretch, so kills seen then have no
 *  known time and can't make a multikill. */
export const FRAME_GAP_MS = 5_000;

const nullableNumber = v.union(v.number(), v.null());

/** A player's running reading. These validators are `liveFrames`' (convex/schema.ts), so the
 *  stored row and the type are one shape. */
const livePlayer = v.object({
  participantId: v.number(),
  esportsPlayerId: v.string(),
  name: v.string(),
  /** The handle his picks name him by, matched on the game's first reading (livePlayers.ts); unset on a
   *  reading stored before then, and on a team we don't know. */
  handle: v.optional(v.string()),
  champion: v.string(),
  teamId: v.string(),
  role: literals(PLAYER_ROLES),
  kills: v.number(),
  deaths: v.number(),
  assists: v.number(),
  totalGold: v.number(),
  /** Total gold at the gold lead's mark (the scoring table's `atMinutes`), once the game has reached it. */
  goldAt: nullableNumber,
  firstBlood: v.boolean(),
  /** When each kill was seen, for multikills; null when the feed skipped the moment. */
  killTimes: v.array(nullableNumber),
});
export type LivePlayer = Infer<typeof livePlayer>;

const liveTeam = v.object({
  teamId: v.string(),
  side: v.union(v.literal("blue"), v.literal("red")),
  towers: v.number(),
  barons: v.number(),
  drakes: v.number(),
  elders: v.number(),
  firstTower: v.boolean(),
});
type LiveTeam = Infer<typeof liveTeam>;

export const liveReading = v.object({
  gameId: v.string(),
  /** The first frame with any gold: the game clock's 0:00. Null while the game loads. */
  startedAt: nullableNumber,
  lastFrameAt: v.number(),
  /** Time spent paused since the start, so game time is `lastFrameAt - startedAt - pausedMs`.
   *  Optional for readings stored before it was kept: those count no pause. */
  pausedMs: v.optional(v.number()),
  /** Whether the last frame was paused. */
  paused: v.optional(v.boolean()),
  finished: v.boolean(),
  players: v.array(livePlayer),
  /** Blue, then red. */
  teams: v.array(liveTeam),
  /** What an admin is told about this game: a player with no same-role opponent (spec/11, Live). */
  alerts: v.array(v.string()),
});
export type LiveReading = Infer<typeof liveReading>;

/** The window as the feed sent it, checked. Throws on an unexpected shape, so a changed feed is
 *  an admin alert, never a silent gap (#34). */
export function parseLiveWindow(json: unknown): LiveWindow {
  const window = json as Partial<LiveWindow> | null;
  const metadata = window?.gameMetadata;
  if (typeof window?.esportsGameId !== "string" || !metadata?.blueTeamMetadata || !metadata.redTeamMetadata || !Array.isArray(window.frames)) {
    throw new Error("Live feed window has an unexpected shape.");
  }
  for (const frame of window.frames) {
    if (Number.isNaN(Date.parse(frame.rfc460Timestamp))) throw new Error(`Live feed frame time "${frame.rfc460Timestamp}" can't be read.`);
    for (const team of [frame.blueTeam, frame.redTeam]) {
      if (!Array.isArray(team?.participants) || team.participants.length !== PLAYERS_PER_TEAM || !Array.isArray(team.dragons)) {
        throw new Error(`Live feed frame ${frame.rfc460Timestamp} has an unexpected shape.`);
      }
    }
  }
  return window as LiveWindow;
}

/** The reading after one more window: every frame folded in, in order. Gold is read
 *  `goldAtMinutes` of game time in, pauses left out (spec/11, Live): the scoring table's
 *  `goldLeadAt.atMinutes`. */
export function readWindow(previous: LiveReading | null, window: LiveWindow, goldAtMinutes: number): LiveReading {
  let reading = previous ?? emptyReading(window);
  for (const frame of window.frames) reading = readFrame(reading, frame, goldAtMinutes * MS_PER_MINUTE);
  return reading;
}

/** The other team's player in the same role: the lane opponent gold lead is read against. */
function opponentOf(players: readonly LivePlayer[], player: LivePlayer): LivePlayer | undefined {
  return players.find((p) => p.teamId !== player.teamId && p.role === player.role);
}

function emptyReading(window: LiveWindow): LiveReading {
  const { blueTeamMetadata: blue, redTeamMetadata: red } = window.gameMetadata;
  const players = [blue, red].flatMap((team) =>
    team.participantMetadata.map((p): LivePlayer => {
      const role = FEED_ROLES[p.role];
      if (role === undefined) throw new Error(`Unknown live feed role "${p.role}".`);
      return {
        participantId: p.participantId, esportsPlayerId: p.esportsPlayerId, name: p.summonerName, champion: championName(p.championId),
        teamId: team.esportsTeamId, role, kills: 0, deaths: 0, assists: 0, totalGold: 0, goldAt: null, firstBlood: false, killTimes: [],
      };
    }),
  );
  // A player with no lane opponent shows 0 for gold lead, and an admin is told, never silence.
  const alerts = players
    .filter((p) => opponentOf(players, p) === undefined)
    .map((p) => `Live game ${window.esportsGameId}: ${p.name} (${p.role}) has no ${p.role} on the other team, so his gold lead shows 0.`);
  const team = (meta: FeedTeamMetadata, side: "blue" | "red"): LiveTeam => ({ teamId: meta.esportsTeamId, side, towers: 0, barons: 0, drakes: 0, elders: 0, firstTower: false });
  return { gameId: window.esportsGameId, startedAt: null, lastFrameAt: 0, finished: false, players, teams: [team(blue, "blue"), team(red, "red")], alerts };
}

function readFrame(reading: LiveReading, frame: FeedFrame, goldAtMs: number): LiveReading {
  const at = Date.parse(frame.rfc460Timestamp);
  if (at <= reading.lastFrameAt) return reading;
  const startedAt = reading.startedAt ?? (frame.blueTeam.totalGold + frame.redTeam.totalGold > 0 ? at : null);
  // A stretch that began paused isn't game time: a 2-minute pause at 10:00 reads gold 2 minutes later.
  const pausedMs = (reading.pausedMs ?? 0) + (reading.paused && startedAt !== null ? at - reading.lastFrameAt : 0);
  // Any kill already seen, credited or not, means the next isn't first blood (spec/05): after a
  // reading started mid-game, or two first kills at once, the final stats settle it.
  const firstBloodTaken = reading.players.some((p) => p.kills > 0);
  const reachesMark = startedAt !== null && at - startedAt - pausedMs >= goldAtMs;
  const byId = new Map([...frame.blueTeam.participants, ...frame.redTeam.participants].map((p) => [p.participantId, p]));
  // A reading's first frame is its baseline: kills and towers already there when it started
  // mid-game have no known order, so first blood and first tower wait for the final stats.
  const baseline = reading.lastFrameAt === 0;
  const timed = !baseline && at - reading.lastFrameAt <= FRAME_GAP_MS;
  // First blood is credited only when one player's kills rose in the frame; two at once (after a
  // skipped stretch) leave it to the final stats.
  const scorers = baseline ? 0 : reading.players.filter((p) => (byId.get(p.participantId)?.kills ?? 0) > p.kills).length;
  const players = reading.players.map((player) => {
    const now = byId.get(player.participantId);
    if (now === undefined) throw new Error(`Live feed frame ${frame.rfc460Timestamp} has no participant ${player.participantId}.`);
    const gained = Math.max(0, now.kills - player.kills);
    return {
      ...player,
      kills: now.kills, deaths: now.deaths, assists: now.assists, totalGold: now.totalGold,
      goldAt: player.goldAt ?? (reachesMark ? now.totalGold : null),
      firstBlood: player.firstBlood || (!firstBloodTaken && scorers === 1 && gained > 0),
      killTimes: [...player.killTimes, ...Array<number | null>(gained).fill(timed ? at : null)],
    };
  });
  const fedTeam = (team: LiveTeam) => (team.side === "blue" ? frame.blueTeam : frame.redTeam);
  // First tower, like first blood, goes to one team only; both taking one in the same frame
  // (after a skipped stretch) leaves it to the final stats.
  const noTowerYet = !baseline && reading.teams.every((t) => t.towers === 0);
  const towerTakers = reading.teams.filter((t) => fedTeam(t).towers > 0).length;
  const teamNow = (team: LiveTeam): LiveTeam => {
    const fed = fedTeam(team);
    const elders = fed.dragons.filter((d) => d === ELDER).length;
    const firstTower = team.firstTower || (noTowerYet && towerTakers === 1 && fed.towers > 0);
    return { ...team, towers: fed.towers, barons: fed.barons, elders, drakes: fed.dragons.length - elders, firstTower };
  };
  return { ...reading, startedAt, lastFrameAt: at, pausedMs, paused: frame.gameState === PAUSED, finished: frame.gameState === FINISHED, players, teams: reading.teams.map(teamNow) };
}

/** The biggest multikill in a run of kill times: each kill within 10 s of the last, a penta 30 s. */
export function biggestMultikill(killTimes: readonly (number | null)[]): number {
  let biggest = 0;
  let run = 0;
  killTimes.forEach((at, i) => {
    const before = killTimes[i - 1];
    const gap = at === null || before === null || before === undefined ? Infinity : at - before;
    const limit = run === PENTA - 1 ? PENTA_GAP_MS : MULTIKILL_GAP_MS;
    run = gap <= limit && run < PENTA ? run + 1 : 1;
    biggest = Math.max(biggest, run);
  });
  return biggest >= 2 ? biggest : 0;
}

/** The game's length so far: its first frame with gold to its last, pauses left out, as the game clock counts it. */
export function liveLengthSeconds({ startedAt, lastFrameAt, pausedMs = 0 }: LiveReading): number {
  return startedAt === null ? 0 : Math.round((lastFrameAt - startedAt - pausedMs) / MS_PER_SECOND);
}

/** A player's live stats in the scoring's shape. Gold lead at 15 is against the other team's
 *  player in the same role; with none, it is 0 and the reading carries an alert. Solo kills and
 *  steals are 0 until the series is final, and Deathless waits for the game's end (spec/11). The
 *  feed names no winner, so `won` is false and a game over before the gold mark gives its winners
 *  the gold line only at final. */
export function livePlayerStats(reading: LiveReading, participantId: number): PlayerGameStats {
  const player = reading.players.find((p) => p.participantId === participantId);
  if (player === undefined) throw new Error(`No participant ${participantId} in live game ${reading.gameId}.`);
  const opponent = opponentOf(reading.players, player);
  const theirs = opponent === undefined ? player.goldAt : opponent.goldAt;
  const goldLeadAt = player.goldAt === null || theirs === null ? null : player.goldAt - theirs;
  return {
    role: player.role, kills: player.kills, deaths: player.deaths, assists: player.assists, goldLeadAt,
    won: false, lengthSeconds: liveLengthSeconds(reading),
    soloKills: 0, firstBlood: player.firstBlood, biggestMultikill: biggestMultikill(player.killTimes), steals: 0,
    // Unset once finished, so a finished game's stats are the settled stats' shape.
    ...(reading.finished ? {} : { playing: true }),
  };
}

/** A team's live lines for its coach. The feed names no winner, so `won` is false and a quick
 *  win waits for the final stats. */
export function liveTeamStats(reading: LiveReading, teamId: string): TeamGameStats {
  const ours = reading.teams.find((t) => t.teamId === teamId);
  const theirs = reading.teams.find((t) => t.teamId !== teamId);
  if (ours === undefined || theirs === undefined) throw new Error(`Team ${teamId} isn't in live game ${reading.gameId}.`);
  return coachGameStats({ ...ours, won: false }, theirs, liveLengthSeconds(reading));
}
