// @vitest-environment node
import type { ParsedLocation } from "@tanstack/react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { PlainPage } from "../parts";
import { Hold, HOLD_MS } from "./hold";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const AT = { pathname: "/stats" } as ParsedLocation;

/** A hold whose pages are read by the test: `ready` says one can draw, `stopped` counts those let go. */
function held() {
  const hold = new Hold();
  const read = { ready: (() => {}) as (sentTo?: PlainPage) => void, stopped: 0 };
  hold.readBy((_, ready) => {
    read.ready = ready;
    return () => void (read.stopped += 1);
  });
  const left = new AbortController();
  const settled = vi.fn();
  void hold.untilReady(AT, left.signal).then(settled);
  return { read, left, settled };
}

test("the page is held until the next can draw", async () => {
  const { read, settled } = held();
  await vi.advanceTimersByTimeAsync(HOLD_MS - 1);
  expect(settled).not.toHaveBeenCalled();
  read.ready();
  await vi.advanceTimersByTimeAsync(0);
  expect(settled).toHaveBeenCalledWith(undefined);
  expect(read.stopped).toBe(1);
});

test("a server slower than the hold lets the page go when it is up", async () => {
  const { read, settled } = held();
  await vi.advanceTimersByTimeAsync(HOLD_MS);
  expect(settled).toHaveBeenCalledTimes(1);
  expect(read.stopped).toBe(1);
});

test("another link followed lets it go at once, and a late answer does nothing more", async () => {
  const { read, left, settled } = held();
  left.abort();
  await vi.advanceTimersByTimeAsync(0);
  read.ready("createTeam");
  expect(settled).toHaveBeenCalledWith(undefined);
  expect(read.stopped).toBe(1);
});

test("a page that sends the browser on says where", async () => {
  const { read, settled } = held();
  read.ready("createTeam");
  await vi.advanceTimersByTimeAsync(0);
  expect(settled).toHaveBeenCalledWith("createTeam");
});

test("with nothing to read pages, as on a first visit, nothing is held", async () => {
  await expect(new Hold().untilReady(AT, new AbortController().signal)).resolves.toBeUndefined();
});
