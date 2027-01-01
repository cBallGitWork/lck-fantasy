// The Captains' points a week stores for the tie chain (spec/08, Tables; #38).
import { describe, expect, test } from "vitest";
import { playerGame } from "../scoring/scoring.fixture";
import { multiplied } from "../squads/carry";
import { bdd, chovy, ruler, validSquad } from "../squads/squads.fixture";
import { pickKey, type Pick, type PlayerRole } from "../squads/squad";
import { LCK_2027 } from "../world/season";
import { pickWeekPoints, scoreWeek, scoringRulesOf, type ManagerWeek, type PickSeries, type WeekGames } from "./weekPoints";

const RULES = scoringRulesOf(LCK_2027.settings);
const DOUBLE_CAPTAIN = LCK_2027.settings.buffs.find((buff) => buff.effect === "doubleCaptain")!;

/** One won series for each pick named, a game of `kills` kills. */
const gamesFor = (...played: [Pick, number][]): WeekGames =>
  new Map<string, PickSeries[]>(played.map(([pick, kills]) => [pickKey(pick), [{ games: [playerGame({ role: pick.role as PlayerRole, kills, won: true })] }]]));

const week = (armband: ManagerWeek["armband"], buff: ManagerWeek["buff"] = null): ManagerWeek => ({ manager: "Ace", gameweek: 1, squad: validSquad(), armband, buff, hits: 0 });

/** A pick's week points before any multiplier. */
const base = (games: WeekGames, pick: Pick) => pickWeekPoints(games, RULES).weekPoints.get(pickKey(pick))!;

describe("the Captains' points (spec/08, Tables)", () => {
  test("the Captain's points with the multiplier: what he brought in", () => {
    const games = gamesFor([chovy, 4], [ruler, 2]);
    expect(scoreWeek(week({ captain: chovy.id }), games, RULES, true).captainPoints).toBe(multiplied(base(games, chovy), RULES.captainMultiplier));
  });

  test("under Double Captain both Captains count, each at the buff's multiplier", () => {
    const games = gamesFor([chovy, 4], [ruler, 2]);
    const both = scoreWeek(week({ captain: chovy.id, secondCaptain: ruler.id }, DOUBLE_CAPTAIN), games, RULES, true).captainPoints;
    expect(both).toBe(multiplied(base(games, chovy), DOUBLE_CAPTAIN.multiplier!) + multiplied(base(games, ruler), DOUBLE_CAPTAIN.multiplier!));
  });

  test("a Captain who played no game brings 0", () => {
    expect(scoreWeek(week({ captain: chovy.id }), gamesFor([ruler, 2]), RULES, true).captainPoints).toBe(0);
  });
});

describe("auto-subs settle once the gameweek is final (spec/10, Gameweeks; #758)", () => {
  test("Bdd, bench 1, played and his mid hasn't yet: his points count only once the subs are made", () => {
    const games = gamesFor([bdd, 4]);
    expect(scoreWeek(week({ captain: chovy.id }), games, RULES, false).total).toBe(0);
    expect(scoreWeek(week({ captain: chovy.id }), games, RULES, true).total).toBe(base(games, bdd));
  });

  test("his jungler played no game and the bench that played is a mid: the jungle slot scores nothing (spec/01, Auto-subs)", () => {
    const games = gamesFor([bdd, 4], [chovy, 2], [ruler, 2]);
    const { total } = scoreWeek(week({ captain: ruler.id }), games, RULES, true);
    expect(base(games, bdd)).toBeGreaterThan(0);
    expect(total).toBe(base(games, chovy) + multiplied(base(games, ruler), RULES.captainMultiplier));
  });
});
