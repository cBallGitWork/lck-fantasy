// @vitest-environment node
import { expect, test } from "vitest";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../../shared/time";
import { text } from "../../testing/render";
import { RegionDeadlinesProvider, timeLeft } from "..";
import { useTimesLeft } from "./regionDeadlines";

const NOW = Date.parse("2027-01-16T12:10:00Z");
const at = (days: number, hours: number, minutes: number) => NOW + days * MS_PER_DAY + hours * MS_PER_HOUR + minutes * MS_PER_MINUTE;

test("a region's time left is its two biggest parts, and under a day it is in its last", () => {
  expect(timeLeft([at(3, 19, 35)], NOW)).toEqual({ text: "3d 19h", soon: false });
  expect(timeLeft([at(1, 0, 0)], NOW)).toEqual({ text: "1d 0h", soon: false });
  expect(timeLeft([at(0, 5, 20)], NOW)).toEqual({ text: "5h 20m", soon: true });
});

test("once a deadline passes it counts to the next, and past the last there is nothing to say", () => {
  const weeks = [at(0, 0, 1), at(7, 0, 0)];
  expect(timeLeft(weeks, at(0, 0, 1))?.text).toBe("6d 23h");
  expect(timeLeft(weeks, at(7, 0, 0))).toBeUndefined();
  expect(timeLeft([], NOW)).toBeUndefined();
});

test("each region has its own, by the page's clock, and one not read yet has none", () => {
  function Says() {
    const left = useTimesLeft();
    return <>{`${left("lck")?.text} ${left("lec")?.text}`}</>;
  }
  expect(text(<RegionDeadlinesProvider value={{ of: { lck: [at(3, 19, 35)] }, now: () => NOW }}><Says /></RegionDeadlinesProvider>)).toBe("3d 19h undefined");
});
