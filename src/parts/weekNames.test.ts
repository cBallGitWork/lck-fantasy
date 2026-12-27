// A week's name across the splits (spec/10, Gameweeks): the season counts on, a player reads each split from Week 1.
import { expect, test } from "vitest";
import simulated from "../../data/lck/2026/season-2026.json";
import live from "../../data/lck/season-2027.json";
import { weekBeside, weekLine, weekName, weekNo, weekOfSeason } from "./words";

/** The simulated season's last week of Split 1, and Split 2's first. */
const LAST = 11;
const FIRST = 12;

test("Split 2 starts at Week 1 again, and Split 1's weeks keep their numbers", () => {
  expect(simulated.gameweeks.find(({ split }) => split === 2)?.number).toBe(FIRST);
  expect(weekName(1, simulated)).toBe("Week 1");
  expect(weekName(LAST, simulated)).toBe("Week 11");
  expect(weekName(FIRST, simulated)).toBe("Week 1");
  expect(weekNo(FIRST + 2, simulated)).toBe(3);
  expect(weekLine("Split 2", FIRST, simulated)).toBe("Split 2 Week 1");
});

test("where weeks of both splits can stand together the split is named, so no two weeks read the same", () => {
  expect(weekOfSeason(1, simulated)).toBe("Split 1 Week 1");
  expect(weekOfSeason(FIRST, simulated)).toBe("Split 2 Week 1");
  const names = simulated.gameweeks.map(({ number }) => weekOfSeason(number, simulated));
  expect(new Set(names).size).toBe(simulated.gameweeks.length);
});

test("a page about Split 2's first week names Split 1's last with its split, and its own week without", () => {
  expect(weekBeside(LAST, FIRST, simulated)).toBe("Split 1 Week 11");
  expect(weekBeside(FIRST, FIRST, simulated)).toBe("Week 1");
  expect(weekBeside(LAST, LAST - 1, simulated)).toBe("Week 11");
});

test("a season whose weeks are one split's so far says the week alone, and a week it doesn't list keeps its number", () => {
  expect(live.splits.length).toBeGreaterThan(1);
  expect(new Set(live.gameweeks.map(({ split }) => split)).size).toBe(1);
  expect(weekOfSeason(3, live)).toBe("Week 3");
  expect(weekName(99, live)).toBe("Week 99");
});
