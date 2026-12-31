// @vitest-environment node
// spec/12, Pick Team and Transfers (Craig, 8 Dec 2026): when a deadline passes on an open page, it moves on
// without a reload: the countdown turns to the next gameweek's and the locked week can't be saved.
import { expect, test } from "vitest";
import { MS_PER_MINUTE, MS_PER_SECOND } from "../../shared/time";
import { WEEK4_DEADLINE, WEEK5_DEADLINE } from "../fixtures/weeks";
import { text } from "../testing/render";
import { deadlineAt, untilChange, useDeadline } from "./util/deadline";

const week4 = Date.parse(WEEK4_DEADLINE.at);

test("before the deadline, its own time and what is left, a part-minute counted as a minute", () => {
  expect(deadlineAt(WEEK4_DEADLINE, WEEK5_DEADLINE, week4 - 9 * 60 * MS_PER_MINUTE - 45 * MS_PER_MINUTE)).toEqual({ passed: false, local: "Wed 20 Jan 7:45am", countdown: "9h 45m", left: { days: 0, hours: 9, minutes: 45 } });
  expect(deadlineAt(WEEK4_DEADLINE, WEEK5_DEADLINE, week4 - 30 * MS_PER_SECOND)).toMatchObject({ passed: false, local: "Wed 20 Jan 7:45am", countdown: "0h 1m" });
});

test("at the deadline, the week locks and the countdown turns to the next gameweek's", () => {
  expect(WEEK5_DEADLINE.local).toBe("Wed 27 Jan 7:45am");
  expect(deadlineAt(WEEK4_DEADLINE, WEEK5_DEADLINE, week4)).toMatchObject({ passed: true, local: WEEK5_DEADLINE.local, countdown: "7d 0h 0m" });
  expect(deadlineAt(WEEK4_DEADLINE, WEEK5_DEADLINE, week4 + MS_PER_MINUTE).countdown).toBe("6d 23h 59m");
});

test("the page wakes when the countdown's minute turns, and at the deadline itself", () => {
  expect(untilChange(WEEK4_DEADLINE, WEEK5_DEADLINE, week4 - 90 * MS_PER_SECOND)).toBe(30 * MS_PER_SECOND);
  expect(untilChange(WEEK4_DEADLINE, WEEK5_DEADLINE, week4 - MS_PER_MINUTE)).toBe(MS_PER_MINUTE);
  expect(untilChange(WEEK4_DEADLINE, WEEK5_DEADLINE, week4 - 1)).toBe(1);
  expect(untilChange(WEEK4_DEADLINE, WEEK5_DEADLINE, week4 + 1)).toBe(MS_PER_MINUTE - 1);
  expect(untilChange(WEEK4_DEADLINE, WEEK5_DEADLINE, Date.parse(WEEK5_DEADLINE.at))).toBeNull();
});

function Shown({ now }: { now?: () => number }) {
  const { passed, local, countdown } = useDeadline(WEEK4_DEADLINE, WEEK5_DEADLINE, now);
  return <p>{`${passed ? "locked" : "open"} ${local} ${countdown}`}</p>;
}

test("with no clock, as a test or a picture draws it, the deadline stands as the data gives it", () => {
  expect(text(<Shown />)).toBe(`open ${WEEK4_DEADLINE.local} ${WEEK4_DEADLINE.countdown}`);
});

test("with a clock, the page draws the deadline at its moment", () => {
  expect(text(<Shown now={() => week4 + MS_PER_MINUTE} />)).toBe(`locked ${WEEK5_DEADLINE.local} 6d 23h 59m`);
});

test("after the season's last deadline its time stands, locked, with no countdown and nothing more to wait for", () => {
  expect(deadlineAt(WEEK4_DEADLINE, null, week4)).toEqual({ passed: true, local: WEEK4_DEADLINE.local, countdown: "" });
  expect(untilChange(WEEK4_DEADLINE, null, week4)).toBeNull();
  expect(untilChange(WEEK4_DEADLINE, null, week4 - 1)).toBe(1);
});
