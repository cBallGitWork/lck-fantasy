// @vitest-environment node
// A page error sent to the server once a load, from the window and React's root (#620).
import { afterEach, expect, test, vi } from "vitest";
import { errorReport, pageErrorReporter, rootErrorOptions, watchPageErrors, type PageError } from "./pageErrors";

afterEach(() => vi.restoreAllMocks());

const reporter = (send = vi.fn<(report: PageError) => Promise<void>>(() => Promise.resolve())) => ({ send, report: pageErrorReporter(send, () => "/points") });

test("an error is sent with its page and stack, a thrown string as it is", () => {
  const { send, report } = reporter();
  const error = new TypeError("x is undefined");
  report(error);
  report("boom");
  expect(send.mock.calls.map(([sent]) => sent)).toEqual([
    { page: "/points", error: error.stack },
    { page: "/points", error: "boom" },
  ]);
  expect(errorReport(Object.assign(new Error("no stack"), { stack: undefined }))).toBe("Error: no stack");
});

test("the same error is sent once a load", () => {
  const { send, report } = reporter();
  report("boom");
  report("boom");
  expect(send).toHaveBeenCalledTimes(1);
});

test("an error that can't be sent is logged, not reported again", async () => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => {});
  const { send, report } = reporter(vi.fn(() => Promise.reject(new Error("offline"))));
  report("boom");
  await vi.waitFor(() => expect(logged).toHaveBeenCalledWith("A page error couldn't be reported.", new Error("offline")));
  expect(send).toHaveBeenCalledTimes(1);
});

test("the window's uncaught errors and unhandled promises are reported", () => {
  const target = new EventTarget();
  const report = vi.fn();
  watchPageErrors(target as unknown as Window, report);
  const error = new Error("render");
  target.dispatchEvent(Object.assign(new Event("error"), { error, message: "render" }));
  target.dispatchEvent(Object.assign(new Event("error"), { error: null, message: "Script error." }));
  target.dispatchEvent(Object.assign(new Event("unhandledrejection"), { reason: "rejected" }));
  expect(report.mock.calls).toEqual([[error], ["Script error."], ["rejected"]]);
});

test("React's render errors, caught or not, are logged and reported", () => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => {});
  const report = vi.fn();
  const { onCaughtError, onUncaughtError } = rootErrorOptions(report);
  onCaughtError!(new Error("caught"), { componentStack: "" });
  onUncaughtError!(new Error("uncaught"), { componentStack: "" });
  expect(report.mock.calls).toEqual([[new Error("caught")], [new Error("uncaught")]]);
  expect(logged).toHaveBeenCalledTimes(2);
});
