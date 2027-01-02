// @vitest-environment node
import { createMemoryHistory } from "@tanstack/react-router";
import { expect, test, vi } from "vitest";
import { closeOnBack, dropSheetStep } from "./backCloses";

const PAGE = "/create-team?buy=faker";
/** Pick your squad, opened from the page before. */
const onPage = () => createMemoryHistory({ initialEntries: ["/hub", PAGE], initialIndex: 1 });

test("F5: Back with a full-screen sheet open closes it and stays on the page; the next Back leaves", () => {
  const history = onPage();
  const close = vi.fn();
  const stop = closeOnBack(history, close);
  expect([history.location.href, history.location.state.__TSR_index]).toEqual([PAGE, 2]);
  expect(close).not.toHaveBeenCalled();
  history.back();
  expect(close).toHaveBeenCalledTimes(1);
  expect(history.location.href).toBe(PAGE);
  stop();
  dropSheetStep(history);
  expect(history.location.href).toBe(PAGE);
  history.back();
  expect(history.location.href).toBe("/hub");
});

test("shut by its own keys, the sheet's step goes with it, so the next Back leaves the page", () => {
  const history = onPage();
  const stop = closeOnBack(history, vi.fn());
  stop();
  dropSheetStep(history);
  expect([history.location.href, history.location.state.__TSR_index]).toEqual([PAGE, 1]);
  history.back();
  expect(history.location.href).toBe("/hub");
});

test("a sheet has one step however often it listens, and a page that sends on with it open isn't told to close it", () => {
  const history = onPage();
  const close = vi.fn();
  closeOnBack(history, close)();
  closeOnBack(history, close);
  expect(history.location.state.__TSR_index).toBe(2);
  history.replace("/pick-team");
  expect(close).not.toHaveBeenCalled();
});
