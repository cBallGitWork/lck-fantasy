// The Series picture's own made-up data (docs/design/approved/series/series.html), built on the
// shared Split 1 Week 3 at the preview's moment (src/fixtures/weeks.ts, NOW), and every other series
// made up from every page's series points. Points, best 2 and coach lines are the picture's figures as drawn, save
// Baron Steal FC's players', whose games are the shared ones: the backend scores them (#30, #34).

import season from "../../../data/lck/season-2027.json";
import { BEST_OF, COMPETITION, countedGames, kdaText, LINE, LIVE_SERIES_ID, MY_PLAYERS, playedIn, playerId, POINTS_SQUAD, seriesPoints, TEAMS, WEEK1_PLAYED, WEEK1_SERIES, WEEK2_PLAYED, WEEK2_SERIES, WEEK3_SERIES_AT_POINTS, WEEK3_SERIES_FINAL, WEEK4_SERIES, weekGamesOf, winnerOf, type Series, type TeamCode } from "../../fixtures/week3";
import { seriesPointsIn } from "../../fixtures/players";
import { ROSTERS, hangulOf } from "../../fixtures/rosters";
import { playedFromSide, seriesById, weekOfSeries as weekOf } from "../../fixtures/series";
import { recordAfter, recordOf } from "../../fixtures/standings";
import { bestOf } from "../../parts";
import { sum } from "../../../shared/sum";
import { ROLE_KEYS, type RoleKey } from "../../rift";
import type { Kda, LineWord } from "../../fixtures/games";
import { COACH_EVENTS, PLAYER_EVENTS, type CoachCell, type CoachEvent, type CoachLine, type GameCell, type NextSeries, type PlayedSeries, type PlayerEvent, type PlayerLine, type Roster, type SeriesView, type SeriesWhen, type TeamSheet } from "./types";

const FORMAT = bestOf(BEST_OF);
/** Where VOD links go until #36 fetches each game's own (spec/12). */
const VOD = "https://lolesports.com/vods";

const person = (name: string, hangul = hangulOf(name)) => ({ id: playerId(name), name, hangul, mine: MY_PLAYERS.has(name) || undefined });

const side = (code: TeamCode, record: string) => ({ code, name: TEAMS[code], record });

function when(list: Series[], id: string, week: number): SeriesWhen {
  const s = seriesById(list, id);
  return { format: FORMAT, competition: COMPETITION, week, day: s.day, date: s.date, local: s.local };
}

/** Every page's scoring lines (src/fixtures/games.ts) as the Series page's events. */
const EVENT_OF: Record<LineWord, PlayerEvent | CoachEvent> = {
  [LINE.gold]: "gold",
  [LINE.solo]: "solo",
  [LINE.firstBlood]: "firstBlood",
  [LINE.deathless]: "deathless",
  [LINE.steal]: "steal",
  [LINE.firstTower]: "firstTower",
  [LINE.drakes]: "drakes",
  [LINE.baron]: "barons",
};
const isPlayerEvent = (e: PlayerEvent | CoachEvent): e is PlayerEvent => (PLAYER_EVENTS as readonly string[]).includes(e);
const isCoachEvent = (e: PlayerEvent | CoachEvent): e is CoachEvent => (COACH_EVENTS as readonly string[]).includes(e);
const playerEvents = (lines: readonly LineWord[]) => lines.map((l) => EVENT_OF[l]).filter(isPlayerEvent);
const coachEvents = (lines: readonly LineWord[]) => lines.map((l) => EVENT_OF[l]).filter(isCoachEvent);

/** `2/1/7` as kills, deaths and assists. */
function kdaOf(text: string): Kda {
  const [k, d, a] = text.split("/").map(Number);
  if (k === undefined || d === undefined || a === undefined) throw new Error(`${text} is not a K/D/A`);
  return [k, d, a];
}

/** A game: champion, K/D/A, points and the lines he earned; dropped from the best 2 when `counts` is false. */
const g = (champion: string, kda: string, points: number, lines: PlayerEvent[] = [], counts = true, pog?: true): GameCell => ({ champion, kda: kdaOf(kda), lines, points, counts, pog });

const c = (lines: readonly CoachEvent[], points: number, counts = true): CoachCell => ({ lines, points, counts });

/** A player's line; a sub off every roster brings his own hangul. */
const player = (role: RoleKey, name: string, games: (GameCell | null)[], total: number, sub?: true, hangul?: string): PlayerLine => ({
  ...person(name, hangul),
  role,
  games,
  total,
  sub,
});

/**
 * A Baron Steal FC player's line: his games as every page shows them (src/fixtures/games.ts), the
 * points his squad gives them, at Points' moment or once final. `pog` marks his player-of-the-game games.
 */
function squadLine(role: RoleKey, name: string, seriesId: string, final: boolean, pog: number[] = []): PlayerLine {
  const played = playedIn(name, seriesId, final);
  const counted = countedGames(played.games);
  const games = weekGamesOf(name, seriesId, final).map((d, i) => {
    if (!d.champion || !d.kda) throw new Error(`${name}'s game ${i + 1} in ${seriesId} has no champion or K/D/A`);
    return g(d.champion, kdaText(d.kda), played.games[i] ?? 0, playerEvents(d.lines), counted.has(i), pog.includes(i) || undefined);
  });
  return player(role, name, games, seriesPoints(played.games));
}

/** A Baron Steal FC coach's games: his lines as every page shows them, the points his squad gives them. */
function squadCoachGames(name: string, seriesId: string, final: boolean): CoachCell[] {
  const played = playedIn(name, seriesId, final);
  const counted = countedGames(played.games);
  return weekGamesOf(name, seriesId, final).map((d, i) => c(coachEvents(d.lines), played.games[i] ?? 0, counted.has(i)));
}

/**
 * A played series with its line: You as the picture adds it up from the page, your players' and
 * your coach's series totals (Baron Steal FC's bench, KT's, plays in none of these), and the
 * picture's made-up Average.
 */
function withLine(series: Omit<PlayedSeries, "line">, average: number): PlayedSeries {
  const mine = [series.home, series.away].flatMap((team) => [...team.players, team.coach]).filter((one) => one.mine);
  return { ...series, line: { you: sum(mine.map((one) => one.total)), average } };
}

const TOWER_DRAKES_BARON: CoachEvent[] = ["firstTower", "drakes", "barons"];

/** T1 v DK, Week 3, Saturday, once T1 have won 2–0: the picture of a later moment, so it counts in both records. */
const T1_DK_FINAL = withLine({
  id: LIVE_SERIES_ID,
  when: when(WEEK3_SERIES_FINAL, LIVE_SERIES_ID, 3),
  games: [
    { winner: "T1", length: "31:42", vod: VOD },
    { winner: "T1", length: "27:10", vod: VOD },
  ],
  home: {
    ...side("T1", recordAfter("T1", true)),
    players: [
      player("top", "Doran", [g("K'Sante", "2/1/7", 3, ["gold"]), g("Rumble", "3/0/6", 4, ["gold", "deathless"])], 7),
      player("jng", "Oner", [g("Viego", "3/2/9", 3, ["gold"]), g("Xin Zhao", "2/2/8", 3, ["gold", "steal"])], 6),
      squadLine("mid", "Faker", LIVE_SERIES_ID, true, [0, 1]),
      player("bot", "Peyz", [g("Kalista", "6/1/5", 4, ["gold"]), g("Varus", "5/0/7", 4, ["gold", "deathless"])], 8),
      player("sup", "Keria", [g("Rell", "0/3/12", 2), g("Nautilus", "1/2/13", 3, ["gold"])], 5),
    ],
    coach: { ...person("kkOma"), games: squadCoachGames("kkOma", LIVE_SERIES_ID, true), total: 8, result: 3 },
  },
  away: {
    ...side("DK", recordAfter("DK", false)),
    players: [
      squadLine("top", "Siwoo", LIVE_SERIES_ID, true),
      player("jng", "Lucid", [g("Sejuani", "1/3/4", -1), g("Maokai", "0/5/2", -1)], -2),
      player("mid", "ShowMaker", [g("Taliyah", "2/2/3", 0), g("Azir", "1/4/2", -1)], -1),
      player("bot", "Aiming", [g("Ezreal", "3/3/2", 0), g("Zeri", "2/4/1", -1)], -1),
      player("sup", "BeryL", [g("Braum", "0/5/5", 0), g("Alistar", "0/3/4", 0)], 0),
    ],
    coach: { ...person("cvMax"), games: [c([], 0), c([], 0)], total: -1, result: -1 },
  },
}, 14);

/** GEN v HLE, Week 3, Saturday: GEN 2–1, final. Zeka sat out game 3; Kael, a sub, played it. */
const GEN_HLE_FINAL = withLine({
  id: "w3-sat-1",
  when: when(WEEK3_SERIES_FINAL, "w3-sat-1", 3),
  games: [
    { winner: "GEN", length: "29:05", vod: VOD },
    { winner: "HLE", length: "34:48", vod: VOD },
    { winner: "GEN", length: "26:31", vod: VOD },
  ],
  home: {
    ...side("GEN", recordOf("GEN")),
    players: [
      player("top", "Kiin", [g("Rumble", "3/1/5", 3, ["gold"]), g("Jax", "0/4/2", -1, [], false), g("K'Sante", "2/2/7", 2)], 5),
      squadLine("jng", "Canyon", "w3-sat-1", true, [2]),
      player("mid", "Chovy", [g("Azir", "4/0/6", 4, ["firstBlood", "deathless"], true, true), g("Orianna", "1/4/3", -1, [], false), g("Sylas", "7/1/5", 4, ["gold"])], 8),
      squadLine("bot", "Ruler", "w3-sat-1", true),
      player("sup", "Duro", [g("Rell", "1/2/12", 2), g("Braum", "0/5/5", 0, [], false), g("Rakan", "1/2/15", 3)], 5),
    ],
    coach: { ...person("Ryu"), games: [c(TOWER_DRAKES_BARON, 3), c([], 0, false), c(TOWER_DRAKES_BARON, 3)], total: 9, result: 3 },
  },
  away: {
    ...side("HLE", recordOf("HLE")),
    players: [
      squadLine("top", "Zeus", "w3-sat-1", true, [1]),
      player("jng", "Kanavi", [g("Xin Zhao", "1/4/3", -1), g("Viego", "4/2/8", 3, ["gold"]), g("Maokai", "1/6/3", -2, [], false)], 2),
      player("mid", "Zeka", [g("Taliyah", "2/3/2", -1), g("Ahri", "5/1/7", 3, ["gold"]), null], 2),
      player("mid", "Kael", [null, null, g("Azir", "2/4/3", -1)], -1, true, "김태율"),
      player("bot", "Gumayusi", [g("Ezreal", "1/3/3", -1), g("Varus", "5/1/6", 3, ["gold"]), g("Zeri", "2/4/2", -1, [], false)], 2),
      squadLine("sup", "Delight", "w3-sat-1", true),
    ],
    coach: { ...person("Homme"), games: [c([], 0, false), c(TOWER_DRAKES_BARON, 3), c(["drakes"], 1)], total: 3, result: -1 },
  },
}, 19);

/** T1 v DK at the preview's moment: T1 1–0, game 2 at 14:20. */
const T1_DK_LIVE = withLine({
  id: T1_DK_FINAL.id,
  when: T1_DK_FINAL.when,
  games: [T1_DK_FINAL.games[0]!, { clock: "14:20" }],
  home: {
    ...side("T1", recordOf("T1")),
    players: [
      player("top", "Doran", [g("K'Sante", "2/1/7", 3, ["gold"]), g("Rumble", "1/0/1", 0)], 3),
      player("jng", "Oner", [g("Viego", "3/2/9", 3, ["gold"]), g("Xin Zhao", "1/0/2", 0)], 3),
      squadLine("mid", "Faker", LIVE_SERIES_ID, false, [0]),
      player("bot", "Peyz", [g("Kalista", "6/1/5", 4, ["gold"]), g("Varus", "1/0/3", 0)], 4),
      player("sup", "Keria", [g("Rell", "0/3/12", 2), g("Nautilus", "0/1/4", 0)], 2),
    ],
    coach: { ...person("kkOma"), games: squadCoachGames("kkOma", LIVE_SERIES_ID, false), total: 2 },
  },
  away: {
    ...side("DK", recordOf("DK")),
    players: [
      squadLine("top", "Siwoo", LIVE_SERIES_ID, false),
      player("jng", "Lucid", [g("Sejuani", "1/3/4", -1), g("Maokai", "0/2/1", 0)], -1),
      player("mid", "ShowMaker", [g("Taliyah", "2/2/3", 0), g("Azir", "0/2/1", 0)], 0),
      player("bot", "Aiming", [g("Ezreal", "3/3/2", 0), g("Zeri", "0/1/0", 0)], 0),
      player("sup", "BeryL", [g("Braum", "0/5/5", 0), g("Alistar", "0/1/2", 0)], 0),
    ],
    coach: { ...person("cvMax"), games: [c([], 0), c([], 0)], total: 0 },
  },
}, 6);

/** A team's roster before a series: its five in role order, then its coach, from the shared rosters. */
function roster(code: TeamCode, record: string): Roster {
  const people = ROSTERS[code].map(([name, hangul]) => person(name, hangul));
  const at = (i: number) => {
    const p = people[i];
    if (!p) throw new Error(`${code}'s roster has no place ${i}`);
    return p;
  };
  return { ...side(code, record), players: ROLE_KEYS.map((role, i) => ({ ...at(i), role })), coach: at(ROLE_KEYS.length) };
}

/** HLE v DK, Week 4, Wednesday, before it starts. */
const HLE_DK_NEXT: NextSeries = {
  id: "w4-wed-1",
  when: when(WEEK4_SERIES, "w4-wed-1", 4),
  home: roster("HLE", recordOf("HLE")),
  away: roster("DK", recordOf("DK")),
};

/** Each state the picture folder draws: `1440.png`, `1440-21.png`, `1440-live.png`, `1440-next.png`. */
export const SERIES_VIEWS = {
  final: { state: "final", series: T1_DK_FINAL },
  final21: { state: "final", series: GEN_HLE_FINAL },
  live: { state: "live", series: T1_DK_LIVE },
  next: { state: "next", series: HLE_DK_NEXT },
} as const satisfies Record<string, SeriesView>;

// Every other series, so each row anywhere opens one: made up from every page's series points
// (src/fixtures/players.ts), Baron Steal FC's players' from their games. Champions, K/D/A, lengths
// and Average are made up here.

/** Each role's champions a made-up game picks from. */
const CHAMPIONS: Record<RoleKey, readonly string[]> = {
  top: ["K'Sante", "Rumble", "Jax", "Gnar", "Aatrox", "Renekton"],
  jng: ["Vi", "Sejuani", "Xin Zhao", "Maokai", "Lee Sin", "Viego"],
  mid: ["Azir", "Orianna", "Taliyah", "Sylas", "Ahri", "Galio"],
  bot: ["Kai'Sa", "Varus", "Ezreal", "Jinx", "Kalista", "Zeri"],
  sup: ["Rell", "Nautilus", "Braum", "Alistar", "Rakan", "Leona"],
};

/** The coach lines a made-up game's points are drawn as, in order. */
const COACH_LINES = TOWER_DRAKES_BARON;

/** A coach's series result: the season's +3 for a win, −1 for a loss (spec/05). */
const COACH_WON = season.settings.scoring.series.coachSeriesWin;
const COACH_LOST = season.settings.scoring.series.coachSeriesLoss;

/** The made-up Average a made-up series' line shows. */
const MADE_UP_AVERAGE = 10;

/** A steady number from a key, so a made-up game reads the same every time. */
function steady(key: string, mod: number): number {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return h % mod;
}

/** A series' games' points from its total: the best 2 add up to it, a third one dropped below them. */
function gamesFrom(total: number, count: number): number[] {
  const first = Math.ceil(total / 2);
  const second = Math.floor(total / 2);
  return count < 3 ? [first, second].slice(0, count) : [first, second - 1, second];
}


/** A series' games' winners: each page's where it has them, else the score's, the winner's last. */
function winnersOf(s: Series): TeamCode[] {
  const [home, away] = s.score ?? [0, 0];
  const count = home + away;
  const known = Array.from({ length: count }, (_, i) => winnerOf(s.id, i));
  if (known.every((w): w is TeamCode => w !== undefined)) return known;
  const winner = home > away ? s.home : s.away;
  const loser = home > away ? s.away : s.home;
  return count === 3 ? [winner, loser, winner] : [winner, winner];
}

/** A squad member's games in a series, from his squad's Weeks 1 to 3; none for anyone else. */
const squadGames = (name: string, id: string) =>
  [WEEK1_PLAYED[name], WEEK2_PLAYED[name], POINTS_SQUAD.find((p) => p.name === name)?.series].flatMap((list) => list ?? []).find((s) => s.id === id);

/** A made-up game cell from its points. */
function madeUpGame(role: RoleKey, name: string, id: string, i: number, points: number, counts: boolean): GameCell {
  const pool = CHAMPIONS[role];
  const champion = pool[steady(`${name}${id}${i}`, pool.length)] ?? pool[0] ?? "";
  const kills = Math.max(0, points);
  const deaths = 1 + steady(`${id}${name}${i}`, 4);
  return g(champion, `${kills}/${deaths}/${kills + 3 + steady(name + i, 6)}`, points, [], counts);
}

/** A rostered player's line in a played series: his games' points, or a dash a game when he sat it out. */
function madeUpLine(role: RoleKey, name: string, s: Series, count: number): PlayerLine {
  if (MY_PLAYERS.has(name) && weekOf(s.id) === 3 && squadGames(name, s.id)) return squadLine(role, name, s.id, false);
  const games = squadGames(name, s.id)?.games ?? (seriesPointsIn(name, s.id) === undefined ? undefined : gamesFrom(seriesPointsIn(name, s.id) ?? 0, count));
  if (!games) return player(role, name, Array.from({ length: count }, () => null), 0);
  const counted = countedGames(games);
  return player(role, name, games.map((p, i) => madeUpGame(role, name, s.id, i, p, counted.has(i))), seriesPoints(games));
}

/** A team's coach in a played series: his lines a game, and the series result once over. */
function madeUpCoach(name: string, s: Series, team: TeamCode, count: number): CoachLine {
  const won = playedFromSide(s, team).score;
  const result = won[0] > won[1] ? COACH_WON : COACH_LOST;
  const squad = squadGames(name, s.id);
  const games = squad?.games ?? gamesFrom((seriesPointsIn(name, s.id) ?? result) - result, count);
  const counted = countedGames(games);
  return {
    ...person(name),
    games: games.map((p, i) => c(COACH_LINES.slice(0, Math.max(0, p)), p, counted.has(i))),
    total: seriesPoints(games, squad?.coachResult ?? result),
    result: squad?.coachResult ?? result,
  };
}

/** A played series made up from every page's series points. */
function madeUpPlayed(s: Series): SeriesView {
  const winners = winnersOf(s);
  const sheet = (team: TeamCode): TeamSheet => {
    const people = ROSTERS[team];
    const coach = people[ROLE_KEYS.length]?.[0];
    if (!coach) throw new Error(`${team}'s roster has no coach`);
    return {
      ...side(team, recordOf(team)),
      players: ROLE_KEYS.map((role, i) => madeUpLine(role, people[i]?.[0] ?? "", s, winners.length)),
      coach: madeUpCoach(coach, s, team, winners.length),
    };
  };
  const games = winners.map((winner, i) => ({ winner, length: `${26 + steady(`${s.id}${i}`, 12)}:${String(steady(`${i}${s.id}`, 60)).padStart(2, "0")}`, vod: VOD }));
  const list = [WEEK1_SERIES, WEEK2_SERIES, WEEK3_SERIES_AT_POINTS][weekOf(s.id) - 1] ?? [];
  return { state: "final", series: withLine({ id: s.id, when: when(list, s.id, weekOf(s.id)), games, home: sheet(s.home), away: sheet(s.away) }, MADE_UP_AVERAGE) };
}

/** A series to come: both rosters. */
const madeUpNext = (list: Series[], s: Series): SeriesView => ({
  state: "next",
  series: { id: s.id, when: when(list, s.id, weekOf(s.id)), home: roster(s.home, recordOf(s.home)), away: roster(s.away, recordOf(s.away)) },
});

/** The series the pictures draw, at the preview's moment: GEN v HLE over, T1 v DK live, HLE v DK to come. */
const DRAWN: Record<string, SeriesView> = Object.fromEntries([SERIES_VIEWS.final21, SERIES_VIEWS.live, SERIES_VIEWS.next].map((v) => [v.series.id, v]));

/** The series a link opens, at the preview's moment (src/fixtures/weeks.ts, NOW): every series of Weeks 1 to 4. */
export const SERIES_BY_ID: Record<string, SeriesView> = Object.fromEntries(
  [WEEK1_SERIES, WEEK2_SERIES, WEEK3_SERIES_AT_POINTS, WEEK4_SERIES].flatMap((list) =>
    list.map((s) => [s.id, DRAWN[s.id] ?? (s.state === "next" ? madeUpNext(list, s) : madeUpPlayed(s))]),
  ),
);
