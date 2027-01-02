import { describe, expect, test } from "vitest";
import {
  byPick, CARRY_MULTIPLIER, chovy, faker, gumayusi, keria, ktCoach, oner, ruler, showmaker, validSquad, withStarter, zeus,
} from "../squads/squads.fixture";
import { pickKey, type Pick, type ScoringPick } from "../squads/squad";
import { feed, type FeedSettings, type FinishedSeries, type ManagerWeek } from "./feed";
import { LINE_SETTINGS } from "./following.fixture";

const SETTINGS: FeedSettings = { bigCaptainPoints: LINE_SETTINGS.bigCaptainPoints };
const DEADLINE = 1_000;

const lineup: ScoringPick[] = validSquad().starters;

function series(id: string, finishedAt: number, points: [Pick, number][]): FinishedSeries {
  return { id, finishedAt, points: byPick(points) };
}

function week(managerId: string, changes: Partial<ManagerWeek> = {}): ManagerWeek {
  return { managerId, lineup, multipliers: new Map([[pickKey(chovy), CARRY_MULTIPLIER]]), transfers: [], buff: null, ...changes };
}

describe("feed (spec/14, The feed)", () => {
  // spec/14-following.md:38: "A deadline with no transfers and no buff has no row".
  test("a deadline with no transfers and no buff has no row; a buff alone has one (AC-094)", () => {
    const gameweek = { deadline: DEADLINE, series: [] };
    expect(feed(gameweek, [week("minji")], SETTINGS)).toEqual([]);
    expect(feed(gameweek, [week("minji", { buff: "benchBoost" })], SETTINGS)).toEqual([
      { kind: "moves", managerId: "minji", at: DEADLINE, buff: "benchBoost", swaps: [] },
    ]);
  });

  test("each followed manager's points at the end of each series, newest first", () => {
    const gameweek = {
      deadline: DEADLINE,
      series: [
        series("hle-t1", 3_000, [[zeus, 5], [gumayusi, 4], [oner, 6], [keria, 2]]),
        series("gen-kt", 2_000, [[chovy, 8], [ruler, 3], [ktCoach, -1]]),
        series("dk-bro", 4_000, [[showmaker, 9]]),
      ],
    };
    const items = feed(gameweek, [week("minji")], SETTINGS);
    expect(items).toMatchObject([
      { kind: "seriesPoints", managerId: "minji", at: 3_000, seriesId: "hle-t1", points: 17, bigCaptain: false },
      // Chovy's 8 as the Captain is 12.
      { kind: "seriesPoints", managerId: "minji", at: 2_000, seriesId: "gen-kt", points: 14, bigCaptain: false },
    ]);
  });

  test("a series names who of the line-up played in it, the Captain with his points before the multiplier", () => {
    const gameweek = { deadline: DEADLINE, series: [series("gen-kt", 2_000, [[chovy, 8], [ruler, 3]])] };
    const [item] = feed(gameweek, [week("minji")], SETTINGS);
    expect(item).toMatchObject({ picks: expect.arrayContaining([{ pick: chovy, points: 12, multiplied: { before: 8, by: CARRY_MULTIPLIER } }, { pick: ruler, points: 3 }]) });
  });

  /** Whether the week's one series has a big Captain. */
  const isBig = (points: [Pick, number][], changes: Partial<ManagerWeek> = {}, settings = SETTINGS) => {
    const items = feed({ deadline: DEADLINE, series: [series("gen-kt", 2_000, points)] }, [week("minji", changes)], settings);
    return items.some((item) => item.kind === "seriesPoints" && item.bigCaptain);
  };

  test("a big Captain is 20 or more after the ×1.5: 14 makes 21, 13 makes 19", () => {
    expect(isBig([[chovy, 14]])).toBe(true);
    expect(isBig([[chovy, 13]])).toBe(false);
  });

  test("a Captain on exactly 20 is big, and the 20 is data", () => {
    const doubled = { multipliers: new Map([[pickKey(chovy), 2]]) };
    expect(isBig([[chovy, 10]], doubled)).toBe(true);
    expect(isBig([[chovy, 10]], doubled, { bigCaptainPoints: 21 })).toBe(false);
  });

  test("under Double Captain either Captain at ×2 can be big; the coach at ×3 under Coach Diff never is", () => {
    expect(isBig([[keria, 10], [ktCoach, 10]], { multipliers: new Map([[pickKey(chovy), 2], [pickKey(keria), 2]]), buff: "doubleCaptain" })).toBe(true);
    expect(isBig([[keria, 10], [ktCoach, 10]], { multipliers: new Map([[pickKey(chovy), CARRY_MULTIPLIER], [pickKey(ktCoach), 3]]), buff: "coachMultiplier" })).toBe(false);
  });

  test("only a Captain counts: the same points on another player are no big Captain", () => {
    expect(isBig([[zeus, 30]])).toBe(false);
  });

  test("at the deadline, transfers and buff, then each swap's points so far: Chovy → Faker, +6", () => {
    const moved = week("minji", { lineup: withStarter(validSquad(), "mid", faker).starters, transfers: [{ out: chovy, in: faker }], buff: "benchBoost" });
    const gameweek = {
      deadline: DEADLINE,
      series: [series("gen-kt", 2_000, [[chovy, 4]]), series("t1-dk", 3_000, [[faker, 10]])],
    };
    expect(feed(gameweek, [moved], SETTINGS).at(-1)).toEqual({
      kind: "moves", managerId: "minji", at: DEADLINE, buff: "benchBoost", swaps: [{ out: chovy, in: faker, soFar: 6 }],
    });
  });

  test("a player bought who isn't scoring adds nothing to his swap, as on a profile (Craig, 2 Jan 2027)", () => {
    const benched = week("minji", { lineup: withStarter(validSquad(), "mid", showmaker).starters, transfers: [{ out: chovy, in: faker }] });
    const gameweek = { deadline: DEADLINE, series: [series("gen-kt", 2_000, [[chovy, 4]]), series("t1-dk", 3_000, [[faker, 10]])] };
    expect(feed(gameweek, [benched], SETTINGS).at(-1)).toMatchObject({ kind: "moves", swaps: [{ soFar: -4 }] });
  });
});
