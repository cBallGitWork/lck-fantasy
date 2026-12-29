// The scoring held to a second version written from the spec alone (spec/05, 06, 11): random games, series
// and managers' weeks through both, and every real LCK and LEC game of 2025 and 2026.
import { afterEach, describe, expect, test, vi } from "vitest";
import * as ref from "/private/tmp/claude-501/s/430005243856/scratchpad/r4/ref/flol-series-points";
import lck2025 from "../../data/lck/2025/oe-2025-lck.csv?raw";
import lck2026 from "../../data/lck/2026/oe-2026-lck.csv?raw";
import lec2025 from "../../data/lec/2025/oe-2025-lec.csv?raw";
import lec2026 from "../../data/lec/2026/oe-2026-lec.csv?raw";
import { oneOf, seeded } from "../../shared/seeded";
import { sum } from "../../shared/sum";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";
import { scoredWeek } from "../../src/server/myPoints";
import { shownWeek } from "../../src/server/liveWeek";
import { leaguepedia2026Pages } from "../../tests/support/leaguepedia2026";
import { api, internal } from "../_generated/api";
import { asAdmin } from "../admin/access.setup";
import { BRION, DRX, OE_FIXTURE_ROWS } from "../feeds/fixtures/oe.fixture";
import { LIVE_WINDOWS } from "../feeds/fixtures/live.fixture";
import { leaguepediaGameKey, v5Extras, type V5Extras } from "../feeds/leaguepedia";
import { livePlayerStats, liveTeamStats, readWindow, type FeedFrame, type LiveReading } from "../feeds/liveWindow";
import { oeGames, parseOeCsv, type OeGame, type OeRow } from "../feeds/oraclesElixir";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { KRX_OE_ID, world } from "../gameweeks/pointsStore.fixture";
import { pickSeriesPoints, pickWeekPoints, scoreLineup, scoringRulesOf, type PickSeries, type ScoringRules } from "../gameweeks/weekPoints";
import { scoreCoachGame, scorePlayerGame, total } from "../scoring/game";
import { bestGames } from "../scoring/series";
import { refusal } from "../refusal.setup";
import { playerGameStats, seriesSettledStats, teamGameStats } from "../stats/gameStats";
import type { BuffEffect } from "../squads/buffs";
import { pickKey, PLAYER_ROLES, type Pick, type PlayerRole, type Squad } from "../squads/squad";
import { settleTransfers } from "../squads/transfers";
import { signedInAs } from "../test.setup";
import { LCK_2027, LEC_2027 } from "../world/season";
import { LCK } from "../world/season.fixture";
import { groupSeries } from "../world/series";

afterEach(() => vi.unstubAllEnvs());

const SEED = 20261229;
type Random = () => number;
const int = (r: Random, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const chance = (r: Random, p: number) => r() < p;

/** The reference's answer, or its word for a case the spec doesn't settle. */
function orSilent<T>(run: () => T): T | { silent: string } {
  try {
    return run();
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("silent: ")) return { silent: e.message.slice(8) };
    throw e;
  }
}
const isSilent = (v: unknown): v is { silent: string } => typeof v === "object" && v !== null && "silent" in v;

const RULES: ScoringRules = scoringRulesOf(LCK_2027.settings as never);

/** Every difference found, the smallest of each kind printed by the assertion. */
function differences() {
  const found: { size: number; what: string }[] = [];
  return { add: (size: number, what: string) => found.push({ size, what }), smallest: () => found.sort((a, b) => a.size - b.size).slice(0, 5).map((one) => one.what), count: () => found.length };
}

// ---------------------------------------------------------------- one settled game, from the feeds' rows

const POSITION: Record<PlayerRole, string> = { top: "top", jungle: "jng", mid: "mid", bot: "bot", support: "sup" };
const ROLE_OF: Record<string, PlayerRole> = { top: "top", jng: "jungle", mid: "mid", bot: "bot", sup: "support" };
const LENGTHS = [600, 899, 900, 901, 1499, 1500, 1501, 1800, 2400, 3342];
const COUNTS = [0, 0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 14, 15, 16, 20, 25];

/** Twelve rows of a game as Oracle's Elixir sends them, on the fixture's twelve with made-up counts. */
function madeGame(r: Random, { gameid, date, game, blueWon }: { gameid: string; date: string; game: number; blueWon: boolean }): { rows: OeRow[]; extras: Map<number, V5Extras> } {
  const template = OE_FIXTURE_ROWS.slice(0, 12);
  const length = chance(r, 0.6) ? oneOf(LENGTHS, r) : int(r, 1300, 2600);
  const gold = PLAYER_ROLES.map(() => oneOf([0, 1, -1, 300, -300, 1457], r));
  const firstBlood = int(r, 1, 10);
  const firstTower = chance(r, 0.5) ? "Blue" : "Red";
  const rows = template.map((row): OeRow => {
    const blue = row.side === "Blue";
    const base = { ...row, gameid, date, game: String(game), gamelength: String(length), datacompleteness: "complete", result: String(Number(blue === blueWon)), teamid: row.teamid === DRX ? KRX_OE_ID : BRION };
    if (row.position === "team") {
      return { ...base, firsttower: String(Number(row.side === firstTower)), elementaldrakes: String(int(r, 0, 4)), elders: String(oneOf([0, 0, 0, 1, 2], r)), barons: String(int(r, 0, 3)) };
    }
    const at = Number(row.participantid);
    const lead = gold[PLAYER_ROLES.indexOf(ROLE_OF[row.position!]!)]! * (blue ? 1 : -1);
    const penta = Number(chance(r, 0.08));
    const quadra = oneOf([0, 0, 0, 1, 2], r);
    return {
      ...base,
      kills: String(oneOf(COUNTS, r)), deaths: String(oneOf(COUNTS, r)), assists: String(oneOf(COUNTS, r)),
      golddiffat15: length < 900 ? "" : String(lead),
      firstbloodkill: String(Number(at === firstBlood)),
      doublekills: String(int(r, 0, 2)), triplekills: String(int(r, 0, 1)), quadrakills: String(quadra), pentakills: String(penta),
    };
  });
  const extras = new Map(Array.from({ length: 10 }, (_, i) => [i + 1, { soloKills: oneOf([0, 0, 1, 2, 4], r), steals: oneOf([0, 0, 0, 1, 2], r) }]));
  return { rows, extras };
}

/** The reference's games straight from the raw rows, so the code's reading of the file is checked too. */
const refPlayer = (row: OeRow, extra: V5Extras): ref.PlayerGame => ({
  role: ROLE_OF[row.position!]!, kills: Number(row.kills), deaths: Number(row.deaths), assists: Number(row.assists),
  goldDiffAtMark: row.golddiffat15 ? Number(row.golddiffat15) : null, soloKills: extra.soloKills, steals: extra.steals,
  firstBloodKill: Number(row.firstbloodkill) === 1, quadras: Number(row.quadrakills), pentas: Number(row.pentakills), won: row.result === "1", seconds: Number(row.gamelength),
});
const refSide = (row: OeRow): ref.Objectives => ({ drakes: Number(row.elementaldrakes), elders: Number(row.elders), barons: Number(row.barons) });
const refCoach = (row: OeRow, other: OeRow): ref.CoachGame => ({ firstTower: Number(row.firsttower) === 1, own: refSide(row), opponent: refSide(other), won: row.result === "1", seconds: Number(row.gamelength) });

const PLAYER_LINE = { kills: "kills", assists: "assists", deaths: "deaths", goldLeadAt: "goldLead", soloKill: "soloKills", firstBlood: "firstBlood", deathless: "deathless", multikill: "multikill", steal: "steals" } as const;
const inRefWords = (lines: Record<keyof typeof PLAYER_LINE, number>) => Object.fromEntries(Object.entries(PLAYER_LINE).map(([ours, theirs]) => [theirs, lines[ours as keyof typeof PLAYER_LINE]]));
/** The code's reading of a drake: an Elder is counted apart. Only used where the spec is silent. */
const eldersApart = (g: ref.CoachGame): ref.CoachGame => ({ ...g, own: { ...g.own, elders: 0 }, opponent: { ...g.opponent, elders: 0 } });
const refCoachLines = (g: ref.CoachGame): ref.CoachLines => {
  const lines = orSilent(() => ref.coachGameLines(g));
  return isSilent(lines) ? { ...ref.coachGameLines(eldersApart(g)), mostElders: g.own.elders > g.opponent.elders ? 1 : 0 } : lines;
};

/** One game through both, its differences and what the spec leaves unsaid. */
function holdGame(game: OeGame, rows: readonly OeRow[], extras: ReadonlyMap<number, V5Extras>, rules: ScoringRules, found: ReturnType<typeof differences>, unsaid: Map<string, number>) {
  let compared = 0;
  for (const player of game.players) {
    const row = rows.find((one) => one.position !== "team" && Number(one.participantid) === player.participantId)!;
    const ours = inRefWords(scorePlayerGame(playerGameStats(game, player, extras), rules.player));
    const g = refPlayer(row, extras.get(player.participantId)!);
    const theirs = orSilent(() => ref.playerGameLines(g));
    compared++;
    if (isSilent(theirs)) {
      unsaid.set(theirs.silent, (unsaid.get(theirs.silent) ?? 0) + 1);
      expect(ours.goldLead).toBe(0); // what the code does there
    } else if (JSON.stringify(ours) !== JSON.stringify(theirs)) found.add(g.kills + g.deaths + g.assists, `${player.playerName} ${JSON.stringify(g)}: code ${JSON.stringify(ours)}, spec ${JSON.stringify(theirs)}`);
  }
  const teams = rows.filter((one) => one.position === "team");
  for (const row of teams) {
    const g = refCoach(row, teams.find((one) => one !== row)!);
    const ours = scoreCoachGame(teamGameStats(game, row.teamid!), rules.coach);
    const theirs = orSilent(() => ref.coachGameLines(g));
    compared++;
    if (isSilent(theirs)) unsaid.set(theirs.silent, (unsaid.get(theirs.silent) ?? 0) + 1);
    const held = refCoachLines(g);
    if (JSON.stringify(ours) !== JSON.stringify(held)) found.add(g.own.drakes + g.opponent.drakes, `${row.teamname} ${JSON.stringify(g)}: code ${JSON.stringify(ours)}, spec ${JSON.stringify(held)}`);
  }
  return compared;
}

const dateOf = (at: number) => new Date(at).toISOString().slice(0, 19).replace("T", " ");

describe("one game", () => {
  test("both seasons' loaded tables are spec/05's", () => {
    for (const { settings } of [LCK_2027, LEC_2027]) {
      const { player, coach, series } = settings.scoring;
      const t = ref.TABLE;
      const on = true;
      expect(player).toEqual({
        kills: { on, per: t.killsPerPoint, max: t.killsMax }, assists: { on, per: t.assistsPerPoint, max: t.assistsMax }, deaths: { on, per: t.deathsPerPoint, max: t.deathsMax },
        goldLeadAt: { on, points: t.goldLead, atMinutes: t.goldMarkSeconds / 60 }, soloKill: { on, points: t.soloKill }, firstBlood: { on, points: t.firstBlood }, deathless: { on, points: t.deathless },
        multikill: { on, points: { 4: t.quadra, 5: t.penta } }, steal: { on, points: t.steal },
      });
      expect(coach).toEqual({
        firstTower: { on, points: t.firstTower }, mostDrakes: { on, points: t.mostDrakes }, mostBarons: { on, points: t.mostBarons }, mostElders: { on, points: t.mostElders },
        quickWin: { on, points: t.quickWin, underMinutes: t.quickWinUnderSeconds / 60 },
      });
      expect(series).toEqual({ bestGames: t.bestGames, coachSeriesWin: t.seriesWin, coachSeriesLoss: t.seriesLoss });
      expect(settings.carryMultiplier).toBe(t.captain);
      expect(settings.transfers.hitPoints).toBe(t.hit);
      expect(settings.buffs.find((buff) => buff.effect === "doubleCaptain")!.multiplier).toBe(t.doubleCaptain);
    }
  });

  test("3,000 made-up games off the feeds' rows, all ten players and both coaches", () => {
    const r = seeded(SEED);
    const found = differences();
    const unsaid = new Map<string, number>();
    let compared = 0;
    for (let i = 0; i < 3000; i++) {
      const { rows, extras } = madeGame(r, { gameid: `g${i}`, date: "2027-01-20 08:00:00", game: 1, blueWon: chance(r, 0.5) });
      compared += holdGame(oeGames(rows, "LCK")[0]!, rows, extras, RULES, found, unsaid);
    }
    console.log(`made-up games: ${compared} scores, ${found.count()} differ; the spec is silent on`, Object.fromEntries(unsaid));
    expect(found.smallest()).toEqual([]);
  });

  test("every real LCK and LEC game of 2025 and 2026", () => {
    const pages = leaguepedia2026Pages();
    const none: ReadonlyMap<number, V5Extras> = new Map(Array.from({ length: 10 }, (_, i) => [i + 1, { soloKills: 0, steals: 0 }]));
    for (const [name, league, file] of [["LCK 2025", "LCK", lck2025], ["LCK 2026", "LCK", lck2026], ["LEC 2025", "LEC", lec2025], ["LEC 2026", "LEC", lec2026]] as const) {
      const all = parseOeCsv(file);
      const byGame = Map.groupBy(all, (row) => row.gameid!);
      const found = differences();
      const unsaid = new Map<string, number>();
      const blank: string[] = [];
      let compared = 0;
      for (const game of oeGames(all, league)) {
        const page = pages.get(leaguepediaGameKey(game.gameId));
        compared += holdGame(game, byGame.get(game.gameId)!, page === undefined ? none : v5Extras(page), RULES, found, unsaid);
        if (game.lengthSeconds >= 900 && game.players.every((one) => one.goldLeadAt === null)) blank.push(`${game.gameId} ${dateOf(game.startedAt)} ${game.teams.map((one) => one.teamName).join(" v ")}, complete: ${game.complete}`);
      }
      console.log(`${name}: ${compared} scores, ${found.count()} differ; the spec is silent on`, Object.fromEntries(unsaid), blank);
      expect(found.smallest()).toEqual([]);
    }
  });
});

// ---------------------------------------------------------------- a series, a week, a manager

/** A pick's one series, in both shapes: a player misses some games, a coach none; a forfeit has none. */
function madePickSeries(r: Random, coach: boolean, coachGames: { stats: ReturnType<typeof teamGameStats>; g: ref.CoachGame }[], players: { stats: ReturnType<typeof playerGameStats>; g: ref.PlayerGame }[]): { code: PickSeries | null; ref: number; shown: readonly number[] } {
  const bestOf = oneOf([3, 5] as const, r);
  const need = (bestOf + 1) / 2;
  const won = chance(r, 0.5);
  if (chance(r, 0.12)) {
    const outcome = won ? "won" : "lost";
    return coach
      ? { code: { games: [], wonSeries: won }, ref: ref.coachSeriesPoints([], outcome, "forfeit"), shown: [] }
      : { code: null, ref: ref.playerSeriesPoints([], "forfeit"), shown: [] };
  }
  const length = need + int(r, 0, need - 1);
  if (coach) {
    const mine = Array.from({ length }, () => oneOf(coachGames, r));
    const points = mine.map(({ g }) => ref.linesTotal(refCoachLines(g)));
    const lost = length - need;
    return { code: { games: mine.map((one) => one.stats), wonSeries: won }, ref: ref.coachSeriesPoints(points, ref.seriesOutcome(bestOf, won ? need : lost, won ? lost : need)), shown: points };
  }
  const mine = Array.from({ length }, () => oneOf(players, r)).filter(() => chance(r, 0.85));
  if (mine.length === 0) return { code: null, ref: 0, shown: [] };
  const points = mine.map(({ g }) => ref.playerGamePoints(g));
  return { code: { games: mine.map((one) => one.stats) }, ref: ref.playerSeriesPoints(points), shown: points };
}

/** Games to deal out, in both shapes. */
function pool(r: Random) {
  const players: { stats: ReturnType<typeof playerGameStats>; g: ref.PlayerGame }[] = [];
  const coaches: { stats: ReturnType<typeof teamGameStats>; g: ref.CoachGame }[] = [];
  for (let i = 0; i < 150; i++) {
    const { rows, extras } = madeGame(r, { gameid: `p${i}`, date: "2027-01-20 08:00:00", game: 1, blueWon: chance(r, 0.5) });
    const game = oeGames(rows, "LCK")[0]!;
    for (const player of game.players) players.push({ stats: playerGameStats(game, player, extras), g: refPlayer(rows.find((row) => Number(row.participantid) === player.participantId && row.position !== "team")!, extras.get(player.participantId)!) });
    const [blue, red] = rows.filter((row) => row.position === "team") as [OeRow, OeRow];
    coaches.push({ stats: teamGameStats(game, blue.teamid!), g: refCoach(blue, red) }, { stats: teamGameStats(game, red.teamid!), g: refCoach(red, blue) });
  }
  return { players, coaches };
}

const REF_BUFF: Record<BuffEffect, ref.BuffEffect> = { benchBoost: "benchScores", doubleCaptain: "doubleCaptain", coachMultiplier: "coachTriple", freeTransfers: "freeTransfers", limitless: "limitless" };

describe("a series and a manager's week", () => {
  test("10,000 picks' series: the best 2 of a Bo3 or Bo5, a coach's result, a forfeit, and which games count", () => {
    const r = seeded(SEED + 1);
    const { players, coaches } = pool(r);
    const found = differences();
    for (let i = 0; i < 10_000; i++) {
      const made = madePickSeries(r, chance(r, 0.4), coaches, players);
      if (made.code === null) continue;
      const ours = pickSeriesPoints(made.code, RULES);
      if (ours.points !== made.ref || ours.games.join() !== made.shown.join()) found.add(made.shown.length, `${JSON.stringify(made)}: code ${JSON.stringify(ours)}`);
      const counted = orSilent(() => ref.countedGameIndexes(made.shown));
      const ourCounted = [...bestGames(ours.games, RULES.series)].sort((a, b) => a - b);
      if (!isSilent(counted) && counted.join() !== ourCounted.join()) found.add(made.shown.length, `counted ${made.shown}: code ${ourCounted}, spec ${counted}`);
    }
    expect(found.smallest()).toEqual([]);
  });

  test("6,000 managers' weeks: several series, auto-subs, Captains, every buff and hits, stored and as Points shows it", () => {
    const r = seeded(SEED + 2);
    const { players, coaches } = pool(r);
    const found = differences();
    const { transfers } = LCK_2027.settings;
    for (let i = 0; i < 6000; i++) {
      const pickOf = (id: string, role: Pick["role"]): Pick => ({ id, teamId: role === "coach" ? id : oneOf(["T1", "GEN", "HLE"], r), role });
      const starters = [...PLAYER_ROLES.map((role) => ({ slot: role, pick: pickOf(role, role) })), { slot: "flex" as const, pick: pickOf("flex", oneOf(PLAYER_ROLES, r)) }, { slot: "coach" as const, pick: pickOf("T1", "coach") }];
      const squad: Squad = { starters, bench: [pickOf("bench1", oneOf(PLAYER_ROLES, r)), pickOf("bench2", oneOf(PLAYER_ROLES, r))] };
      const games = new Map<string, PickSeries[]>();
      const refWeek = new Map<string, { points: number; played: boolean }>();
      for (const pick of [...starters.map((one) => one.pick), ...squad.bench]) {
        const series = Array.from({ length: oneOf([0, 0, 1, 1, 2, 3], r) }, () => madePickSeries(r, pick.role === "coach", coaches, players));
        const stored = series.flatMap((one) => one.code ?? []);
        if (stored.length > 0) games.set(pickKey(pick), stored);
        refWeek.set(pickKey(pick), { points: ref.weekPoints(series.map((one) => one.ref)), played: ref.playedInWeek(series.map((one) => one.shown.length)) });
      }
      const effect = oneOf([null, null, "doubleCaptain", "freeTransfers", "limitless", "coachMultiplier", "benchBoost"] as const, r);
      const ids = starters.filter((one) => one.slot !== "coach").map((one) => one.pick.id);
      const captain = oneOf(ids, r);
      const second = effect === "doubleCaptain" ? oneOf(ids.filter((id) => id !== captain), r) : undefined;
      const free = int(r, 1, 3);
      const made = effect === "limitless" ? int(r, 0, 4) : int(r, 0, 6);
      const window = { opensAt: 0, deadline: 1, unlimited: false, opensSplit: false, remade: effect === "freeTransfers", toppedUp: false };
      const hits = settleTransfers(free, Array(made).fill(null) as never, window, transfers).hit / transfers.hitPoints;
      const subsMade = chance(r, 0.7);
      const armband = second === undefined ? { captain } : { captain, secondCaptain: second };
      const buff = effect === null ? null : { effect, multiplier: effect === "coachMultiplier" ? 3 : effect === "doubleCaptain" ? 2 : undefined };
      const week = { manager: "m", gameweek: 1, squad, armband, buff, hits };
      const scored = pickWeekPoints(games, RULES);
      const ours = scoreLineup(week, scored, RULES, subsMade);
      // Until the week is final nobody comes on, as if the bench hadn't played; a bench that scores is there all along.
      const seat = (pick: Pick, onBench: boolean): ref.Pick => {
        const one = refWeek.get(pickKey(pick))!;
        return { id: pick.id, role: pick.role as PlayerRole, points: one.points, played: one.played && (!onBench || subsMade || effect === "benchBoost") };
      };
      const refSquad: ref.Squad = {
        starters: Object.fromEntries(starters.filter((one) => one.slot !== "coach").map((one) => [one.slot, seat(one.pick, false)])) as ref.Squad["starters"],
        coachPoints: refWeek.get("coach:T1")!.points, bench: squad.bench.map((pick) => seat(pick, true)), captainId: captain, secondCaptainId: second,
      };
      const theirs = ref.managerWeek(refSquad, Math.max(0, made - free), effect === null ? null : REF_BUFF[effect]);
      // Points' page, on the same games as the server tells them.
      const shown = shownWeek({ final: subsMade, series: [{ id: "s" as never, startedAt: 0, endedAt: 1, teams: ["T1", "GEN"], score: [2, 0], final: true, picks: [...games].map(([key, all]) => ({ key, team: "T1", points: sum(all.map((one) => pickSeriesPoints(one, RULES).points)), games: [] })) }] }, [], [], 2);
      const page = scoredWeek({ ...week, split: 1, names: [], rules: { captainMultiplier: RULES.captainMultiplier, hitPoints: RULES.hitPoints, bestGames: 2 } }, shown);
      const [a, b, c] = [[ours.total, ours.captainPoints], [theirs.total, theirs.captainPoints], page.total];
      if (a.join() !== b.join() || c !== theirs.total) found.add(games.size, `${JSON.stringify({ effect, captain, second, made, free, subsMade, refSquad })}: code ${a}, page ${c}, spec ${b}`);
    }
    expect(found.smallest()).toEqual([]);
  });

  test("3,000 pairs' games with remakes: only the remake counts", () => {
    const r = seeded(SEED + 3);
    const found = differences();
    for (let i = 0; i < 3000; i++) {
      const bestOf = oneOf([3, 5] as const, r);
      const need = (bestOf + 1) / 2;
      let at = Date.UTC(2027, 0, 20, 8);
      const wins = [0, 0];
      const games: { id: string; replaces?: string; gameId: string; startedAt: number; gameNumber: number; lengthSeconds: number; teamIds: [string, string]; winnerId: string }[] = [];
      for (let number = 1; Math.max(...wins) < need; number++) {
        let replaces: string | undefined;
        const times = chance(r, 0.15) ? (chance(r, 0.2) ? 3 : 2) : 1;
        for (let k = 1; k <= times; k++) {
          const winner = int(r, 0, 1);
          if (k === times) wins[winner]!++;
          const id = `${number}-${k}`;
          games.push({ id, replaces, gameId: id, startedAt: at, gameNumber: number, lengthSeconds: k === times ? 1800 : int(r, 120, 900), teamIds: chance(r, 0.5) ? ["A", "B"] : ["B", "A"], winnerId: ["A", "B"][winner]! });
          replaces = id;
          at += int(r, 20, 60) * MS_PER_MINUTE;
        }
      }
      const { series } = groupSeries([...games].sort(() => r() - 0.5));
      const theirs = ref.gamesThatCount(games).map((one) => one.id);
      const score = series[0] && Object.fromEntries(series[0].teamIds.map((team, k) => [team, series[0]!.score[k]]));
      if (series.length !== 1 || series[0]!.games.map((one) => one.id).join() !== theirs.join() || score!.A !== wins[0] || score!.B !== wins[1]) found.add(games.length, `${JSON.stringify(games)}: code ${JSON.stringify(series.map((one) => one.games.map((g) => g.id)))}, spec ${theirs}`);
    }
    expect(found.smallest()).toEqual([]);
  });
});

// ---------------------------------------------------------------- live

describe("live", () => {
  test("600 live games read a frame at a time, some paused, with multikills on LoL's own timers", () => {
    const r = seeded(SEED + 4);
    const found = differences();
    let compared = 0;
    let multikills = 0;
    for (let i = 0; i < 600; i++) {
      const meta = LIVE_WINDOWS.start.gameMetadata;
      const start = Date.UTC(2027, 0, 20, 8);
      const tally = new Map(Array.from({ length: 10 }, (_, k) => [k + 1, { kills: 0, deaths: 0, assists: 0, gold: 500, at15: null as number | null, times: [] as number[], fb: false }]));
      const teams = { blue: { towers: 0, barons: 0, dragons: [] as string[], first: false }, red: { towers: 0, barons: 0, dragons: [] as string[], first: false } };
      let reading: LiveReading | null = null;
      let clock = 0; // seconds of game time
      let wall = start;
      const end = oneOf([600, 899, 900, 1000, 1499, 1700, 2400], r);
      let pauseAt = chance(r, 0.3) ? int(r, 100, end - 1) : null;
      let resumed = false;
      let hot: { killer: number; until: number } | null = null;
      let anyKill = false;
      while (true) {
        const finished = clock >= end;
        if (clock > 0 && !finished && !resumed) {
          const streak = hot !== null && clock < hot.until;
          if (chance(r, streak ? 0.12 : 0.015)) {
            // One killer a frame, some of them on a streak.
            const killer = streak ? hot!.killer : int(r, 1, 10);
            if (!streak) hot = { killer, until: clock + int(r, 0, 60) };
            const victims = (killer <= 5 ? [6, 7, 8, 9, 10] : [1, 2, 3, 4, 5]);
            const one = tally.get(killer)!;
            one.kills++;
            one.times.push(wall);
            one.fb ||= !anyKill;
            anyKill = true;
            tally.get(oneOf(victims, r))!.deaths++;
            for (const mate of [1, 2, 3, 4, 5].map((k) => (killer <= 5 ? k : k + 5)).filter((k) => k !== killer)) if (chance(r, 0.4)) tally.get(mate)!.assists++;
          }
          for (const side of ["blue", "red"] as const) {
            if (chance(r, 0.002)) {
              teams[side].first ||= teams.blue.towers + teams.red.towers === 0;
              teams[side].towers++;
            }
            if (chance(r, 0.001)) teams[side].barons++;
            if (chance(r, 0.002)) teams[side].dragons.push(oneOf(["ocean", "infernal", "cloud", "elder"], r));
          }
        }
        if (!resumed) for (const one of tally.values()) one.gold += int(r, 5, 25);
        if (clock >= 900) for (const one of tally.values()) one.at15 ??= one.gold;
        const side = (from: number, team: (typeof teams)["blue"]) => ({ totalGold: 2500, towers: team.towers, barons: team.barons, dragons: [...team.dragons], participants: [0, 1, 2, 3, 4].map((k) => { const one = tally.get(from + k)!; return { participantId: from + k, totalGold: one.gold, kills: one.kills, deaths: one.deaths, assists: one.assists }; }) });
        const paused = clock === pauseAt;
        const frame: FeedFrame = { rfc460Timestamp: new Date(wall).toISOString(), gameState: finished ? "finished" : paused ? "paused" : "in_game", blueTeam: side(1, teams.blue), redTeam: side(6, teams.red) };
        reading = readWindow(reading, { esportsGameId: "g", gameMetadata: meta, frames: [frame] }, 15);
        if (finished || chance(r, 0.01)) {
          const role = (id: number) => PLAYER_ROLES[(id - 1) % 5]!;
          for (const [id, one] of tally) {
            const other = tally.get(id <= 5 ? id + 5 : id - 5)!;
            // LoL's own multikill rule, worked here on its own: 10 s from kill to kill, 30 s to the fifth.
            let [quadras, pentas] = [0, 0];
            for (let run = 1, k = 1; k <= one.times.length; k++) {
              const gap = k < one.times.length ? one.times[k]! - one.times[k - 1]! : Infinity;
              const joined = run < 5 && gap <= (run === 4 ? 30_000 : 10_000);
              if (joined) run++;
              else {
                if (run === 4) quadras++;
                if (run === 5) pentas++;
                run = 1;
              }
            }
            const g: ref.PlayerGame = { role: role(id), kills: one.kills, deaths: one.deaths, assists: one.assists, goldDiffAtMark: one.at15 === null ? null : one.at15 - other.at15!, soloKills: null, steals: null, firstBloodKill: one.fb, quadras, pentas, won: finished ? false : null, seconds: clock };
            const ours = inRefWords(scorePlayerGame(livePlayerStats(reading, id), RULES.player));
            const theirs = ref.livePlayerGameLines(g);
            compared++;
            multikills += theirs.multikill;
            if (JSON.stringify(ours) !== JSON.stringify(theirs)) found.add(clock, `${id} at ${clock}: ${JSON.stringify(g)}: code ${JSON.stringify(ours)}, spec ${JSON.stringify(theirs)}`);
          }
          for (const [team, mine, theirs] of [[meta.blueTeamMetadata, teams.blue, teams.red], [meta.redTeamMetadata, teams.red, teams.blue]] as const) {
            const counts = (t: typeof mine) => ({ drakes: t.dragons.filter((d) => d !== "elder").length, elders: t.dragons.filter((d) => d === "elder").length, barons: t.barons });
            const held = refCoachLines({ firstTower: mine.first, own: counts(mine), opponent: counts(theirs), won: null, seconds: clock });
            const ours = scoreCoachGame(liveTeamStats(reading, team.esportsTeamId), RULES.coach);
            compared++;
            if (JSON.stringify(ours) !== JSON.stringify(held)) found.add(clock, `${team.esportsTeamId} at ${clock}: code ${JSON.stringify(ours)}, spec ${JSON.stringify(held)}`);
          }
        }
        if (finished) break;
        // A pause stops the game clock: the same second comes again two minutes later.
        wall += paused ? 120_000 : 1000;
        resumed = paused;
        if (paused) pauseAt = null;
        else clock += 1;
      }
    }
    console.log(`live: ${compared} scores, ${multikills} multikill points among them, ${found.count()} differ`);
    expect(found.smallest()).toEqual([]);
  }, 60_000);
});

// ---------------------------------------------------------------- through the real load, store and pages

const D1 = Date.UTC(2025, 1, 5, 7, 45);
const WEEK = 7 * MS_PER_DAY;

describe("loaded, stored and read as the site does", () => {
  test("8 seasons of three weeks: remakes, forfeits, stand-ins, two series a week, one before the season", async () => {
    const found = differences();
    let compared = 0;
    for (let i = 0; i < 8; i++) {
      const r = seeded(SEED + 100 + i);
      const { t, season } = await world();
      await t.run(async (ctx) => {
        for (const table of ["series", "games", "gameLineups", "gameStats"] as const) for (const row of await ctx.db.query(table).collect()) await ctx.db.delete(row._id);
      });
      for (const number of [1, 2, 3, 4]) await patchGameweek(t, season, number, { deadline: D1 + (number - 1) * WEEK, state: "live" });
      const rows: OeRow[] = [];
      const extras = new Map<string, Map<number, V5Extras>>();
      const forfeits: { at: number; winner: string; loser: string }[] = [];
      const refSeries: { week: number | null; player: Map<string, number[]>; coach: Map<string, { points: number[]; won: boolean }>; forfeit: boolean }[] = [];
      const weekStarts = [1, 2, 3].map((week) => ({ week, startsAt: D1 + (week - 1) * WEEK }));
      // A pair's series a day apart or more, from the day before the season's first deadline.
      for (let day = -1; day < 20; day += int(r, 1, 4)) {
        const at0 = D1 + day * MS_PER_DAY + 15 * MS_PER_MINUTE;
        const week = ref.weekOfSeries([at0], weekStarts, D1);
        if (chance(r, 0.2) && week !== null) {
          const [winner, loser] = chance(r, 0.5) ? ["BRO", "KRX"] : ["KRX", "BRO"];
          forfeits.push({ at: at0, winner, loser });
          refSeries.push({ week, forfeit: true, player: new Map(), coach: new Map([[winner, { points: [], won: true }], [loser, { points: [], won: false }]]) });
          continue;
        }
        const need = chance(r, 0.3) ? 3 : 2;
        const wins = { BRO: 0, KRX: 0 };
        const player = new Map<string, number[]>();
        const coach = new Map([["BRO", { points: [] as number[], won: false }], ["KRX", { points: [] as number[], won: false }]]);
        let at = at0;
        for (let number = 1; Math.max(wins.BRO, wins.KRX) < need; number++) {
          const times = chance(r, 0.15) ? 2 : 1;
          for (let k = 1; k <= times; k++) {
            const blueWon = chance(r, 0.5);
            const made = madeGame(r, { gameid: `S${day}_${number}_${k}`, date: dateOf(at), game: number, blueWon });
            // A stand-in some days, and two of a team trading lanes others.
            for (const row of made.rows) if (row.position !== "team" && chance(r, 0.15)) Object.assign(row, { playername: `Stand${row.participantid}`, playerid: `oe:player:stand${row.participantid}` });
            const [one, two] = [made.rows[0]!, made.rows[2]!];
            if (chance(r, 0.15)) [one.position, two.position] = [two.position!, one.position!];
            rows.push(...made.rows);
            extras.set(`S${day}_${number}_${k}`, made.extras);
            if (k === times) {
              wins[blueWon ? "BRO" : "KRX"]++;
              const teams = made.rows.filter((row) => row.position === "team");
              for (const row of made.rows.filter((one) => one.position !== "team")) player.set(row.playername!, [...(player.get(row.playername!) ?? []), ref.playerGamePoints(refPlayer(row, made.extras.get(Number(row.participantid))!))]);
              for (const row of teams) coach.get(row.teamid === BRION ? "BRO" : "KRX")!.points.push(ref.linesTotal(refCoachLines(refCoach(row, teams.find((other) => other !== row)!))));
            }
            at += int(r, 45, 60) * MS_PER_MINUTE;
          }
        }
        coach.get("BRO")!.won = wins.BRO === need;
        coach.get("KRX")!.won = wins.KRX === need;
        refSeries.push({ week, forfeit: false, player, coach });
      }
      await t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: "LCK" });
      for (const [gameId, one] of extras) await t.mutation(internal.feeds.load.loadLeaguepedia, { gameId, key: gameId, league: "LCK", payload: { participants: [...one].map(([participantId, { soloKills, steals }]) => ({ participantId, objectivesStolen: steals, challenges: { soloKills } })) } });
      for (const { at, winner, loser } of forfeits) await asAdmin(t).mutation(api.admin.forfeits.enterForfeit, { competition: "LCK", winner, loser, winnerGames: 2, at });

      /** The reference's points for a pick's week. */
      const weekOf = (week: number, key: string) => {
        const series = refSeries.filter((one) => one.week === week);
        const [kind, id] = key.split(":") as [string, string];
        if (kind === "coach") return { played: true, points: ref.weekPoints(series.map((one) => { const c = one.coach.get(id)!; return ref.coachSeriesPoints(c.points, c.won ? "won" : "lost", one.forfeit ? "forfeit" : "played"); })) };
        const games = series.map((one) => one.player.get(id) ?? []);
        return { played: ref.playedInWeek(games.map((one) => one.length)), points: ref.weekPoints(games.map((one) => ref.playerSeriesPoints(one))) };
      };

      const squadRows = [["top", "BRO", "top", "Morgan"], ["jungle", "BRO", "jungle", "HamBak"], ["mid", "BRO", "mid", "Clozer"], ["bot", "BRO", "bot", "Hype"], ["support", "BRO", "support", "Pollu"], ["flex", "KRX", "mid", "Ucal"], ["coach", oneOf(["BRO", "KRX"], r), "coach", undefined], ["bench", "KRX", "top", "Rich"], ["bench", "KRX", "jungle", "Sponge"]] as const;
      const buff = oneOf([undefined, "Double Captain", "Remake"], r);
      const captain = int(r, 0, 5);
      const second = (captain + int(r, 1, 5)) % 6;
      const paidFor = int(r, 0, 5);
      const entry = await t.run(async (ctx) => {
        const manager = await ctx.db.insert("managers", { account: "ace", country: "South Korea", agreed: { at: 0, version: "test" } });
        const team = (await ctx.db.query("teams").first())!._id;
        const id = await ctx.db.insert("entries", { manager, season, teamName: "Ace", favouriteTeam: team, firstGameweek: 1, bank: 0 });
        for (const gameweek of [1, 2]) {
          let bench = 0;
          for (const [at, [slot, code, role, handle]] of squadRows.entries()) {
            await ctx.db.insert("picks", { entry: id, gameweek, slot, benchOrder: slot === "bench" ? ++bench : undefined, team: code, role, handle, captain: at === captain || (gameweek === 2 && buff === "Double Captain" && at === second), buyPrice: 0 });
          }
        }
        if (buff !== undefined) await ctx.db.insert("buffPlays", { entry: id, gameweek: 2, buff });
        for (let n = 1; n <= paidFor; n++) await ctx.db.insert("transfers", { entry: id, gameweek: 2, confirm: n, out: { team: "BRO", role: "top", handle: "Morgan" }, in: { team: "KRX", role: "top", handle: "Rich" }, outPrice: 0, inPrice: 0, outBuyPrice: 0 });
        return id;
      });
      for (const final of [false, true]) {
        if (final) for (const number of [1, 2, 3]) await patchGameweek(t, season, number, { state: "final" });
        for (const week of [1, 2, 3]) {
          const read = (await t.query(api.gameweeks.myPoints.playedGames, { ...LCK, gameweek: week }))!;
          const points = new Map<string, number>();
          for (const one of read.series) for (const pick of one.picks) points.set(pick.key, (points.get(pick.key) ?? 0) + pick.points);
          if (read.series.length !== refSeries.filter((one) => one.week === week).length) found.add(0, `season ${i} week ${week}: ${read.series.length} series stored`);
          for (const [key, ours] of points) {
            compared++;
            const theirs = weekOf(week, key).points;
            if (ours !== theirs) found.add(1, `season ${i} week ${week} ${key}: code ${ours}, spec ${theirs}`);
          }
        }
        // Week 2 for a manager: the row the tables rank on, and his Points page.
        const seat = (at: number): ref.Pick => { const [slot, , role, handle] = squadRows[at]!; const w = weekOf(2, `player:${handle}`); return { id: handle!, role: role as PlayerRole, points: w.points, played: w.played && (slot !== "bench" || final) }; };
        const theirs = ref.managerWeek(
          { starters: { top: seat(0), jungle: seat(1), mid: seat(2), bot: seat(3), support: seat(4), flex: seat(5) }, coachPoints: weekOf(2, `coach:${squadRows[6][1]}`).points, bench: [seat(7), seat(8)], captainId: seat(captain).id, secondCaptainId: seat(second).id },
          Math.max(0, paidFor - LCK_2027.settings.transfers.freeAfterUnlimited), buff === "Double Captain" ? "doubleCaptain" : buff === "Remake" ? "freeTransfers" : null,
        );
        await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek: 2, cursor: null, last: final });
        const row = await t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", 2)).unique());
        const mine = (await signedInAs(t, "ace").query(api.gameweeks.myPoints.myWeekPoints, { ...LCK, gameweek: 2 }))!.week!;
        const page = scoredWeek(mine, shownWeek((await t.query(api.gameweeks.myPoints.playedGames, { ...LCK, gameweek: 2 }))!, [], [], 2));
        compared += 3;
        if (row!.points !== theirs.total || row!.captainPoints !== theirs.captainPoints || page.total !== theirs.total || row!.hitPoints !== 0 - theirs.hits) found.add(2, `season ${i} final ${final} ${buff}: stored ${row!.points}/${row!.captainPoints}/${row!.hitPoints}, page ${page.total}, spec ${JSON.stringify(theirs)}`);
      }
    }
    console.log(`through the load: ${compared} compared, ${found.count()} differ`);
    expect(found.smallest()).toEqual([]);
  }, 60_000);
});

// ---------------------------------------------------------------- where the spec is silent

describe("cases the spec leaves unsaid, as the code settles them", () => {
  test("Movistar KOI v Vitality, 16 Feb 2026: no gold in the file, so nobody scores the gold lead and the series still turns final", () => {
    const rows = parseOeCsv(lec2026).filter((row) => row.gameid === "LOLTMNT05_176711");
    const game = oeGames(rows, "LEC")[0]!;
    const page = { participants: game.players.map(({ participantId }) => ({ participantId, objectivesStolen: 0, challenges: { soloKills: 0 } })) };
    const settled = seriesSettledStats([game], new Map([[leaguepediaGameKey(game.gameId), page]]));
    if (!settled.settled) throw new Error(settled.waiting.join());
    const gold = settled.games[0]!.players.map(({ stats }) => scorePlayerGame(stats, RULES.player).goldLeadAt);
    console.log(`${game.lengthSeconds} s, complete ${game.complete}, settled ${settled.settled}, gold lead points: ${gold.join(" ")}`);
    expect(gold).toEqual(Array(10).fill(0));
    expect(orSilent(() => ref.goldLeadPoints({ goldDiffAtMark: null, won: true, seconds: game.lengthSeconds }))).toHaveProperty("silent");
  });

  test("BRO win game 1 and are then given the series: the forfeit is refused and the week never turns final", async () => {
    const { t, season } = await world();
    const at = D1 + MS_PER_DAY;
    await t.run(async (ctx) => {
      for (const table of ["series", "games", "gameLineups", "gameStats"] as const) for (const row of await ctx.db.query(table).collect()) await ctx.db.delete(row._id);
      await ctx.db.insert("scheduledSeries", { season, matchId: "m", teams: ["BRO", "KRX"], startsAt: at, wins: [2, 0], bestOf: 3, games: [], started: [], state: "stopped" });
    });
    for (const number of [1, 2, 3, 4]) await patchGameweek(t, season, number, { deadline: D1 + (number - 1) * WEEK, state: "live" });
    const { rows, extras } = madeGame(seeded(1), { gameid: "one", date: dateOf(at), game: 1, blueWon: true });
    await t.mutation(internal.feeds.load.loadOracleElixir, { rows, league: "LCK" });
    await t.mutation(internal.feeds.load.loadLeaguepedia, { gameId: "one", key: "one", league: "LCK", payload: { participants: [...extras].map(([participantId, one]) => ({ participantId, objectivesStolen: one.steals, challenges: { soloKills: one.soloKills } })) } });
    const refused = await refusal(asAdmin(t).mutation(api.admin.forfeits.enterForfeit, { competition: "LCK", winner: "BRO", loser: "KRX", winnerGames: 2, at }));
    const step = await t.mutation(internal.gameweeks.finishWeek.startWeek, { season, gameweek: 1 });
    const week = (await t.query(api.gameweeks.myPoints.playedGames, { ...LCK, gameweek: 1 }))!;
    const alerts = await t.run(async (ctx) => (await ctx.db.query("alerts").collect()).map((one) => one.message));
    console.log(JSON.stringify({ refused, step, weekFinal: week.final, series: week.series.map(({ score, final, picks }) => ({ score, final, coaches: picks.filter((one) => one.key.startsWith("coach")).map(({ key, points, coachResult }) => ({ key, points, coachResult })) })), alerts }));
    expect(refused).toMatchObject({ rule: "seriesIn" });
    expect(week.series[0]!.final).toBe(false);
  });
});
