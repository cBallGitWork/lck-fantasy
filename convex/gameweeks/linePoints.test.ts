import { expect, test } from "vitest";
import { playerGame, SPEC_COACH_TABLE, SPEC_PLAYER_TABLE, SPEC_SERIES_RULES } from "../scoring/scoring.fixture";
import { linePointsOf } from "./linePoints";
import type { ScoringRules } from "./weekPoints";

const RULES: ScoringRules = { player: SPEC_PLAYER_TABLE, coach: SPEC_COACH_TABLE, series: SPEC_SERIES_RULES, captainMultiplier: 1.5, hitPoints: 4 };

test("a line's points are the counted games' alone: a dropped game's deaths take nothing off (spec/05)", () => {
  // Game 1: 6 kills (+2), deathless (+1) is 3. Game 2: 3 kills (+1), 3 deaths (−1) is 0, dropped. Game 3: 9 kills (+3),
  // first blood (+1), deathless (+1) is 5.
  const games = [playerGame({ role: "mid", kills: 6 }), playerGame({ role: "mid", kills: 3, deaths: 3 }), playerGame({ role: "mid", kills: 9, firstBlood: true })];
  expect(linePointsOf([{ games }], RULES)).toEqual({ kills: 5, deathless: 2, firstBlood: 1 });
});

test("a coach's lines are keyed as Stats keys them; the series win is no line", () => {
  const game = { won: true, lengthSeconds: 1200, firstTower: true, drakes: 3, barons: 1, elders: 0, opponent: { drakes: 1, barons: 1, elders: 0 } };
  expect(linePointsOf([{ games: [game, game], wonSeries: true }], RULES)).toEqual({ firstTower: 2, drakes: 2, quickWins: 2 });
});

test("no series, no points", () => {
  expect(linePointsOf([], RULES)).toEqual({});
});
