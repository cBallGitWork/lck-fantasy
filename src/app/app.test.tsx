// @vitest-environment node
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { createMemoryHistory } from "@tanstack/react-router";
import { afterEach, expect, test, vi } from "vitest";
import { given } from "../testing/steps";
import { denyStorage } from "../testing/storage";
import { appTree, convexClient, NO_CONVEX_WARNING } from "./app";
import { mendStep, router } from "./router";

afterEach(() => vi.restoreAllMocks());

test("without VITE_CONVEX_URL the app still builds its tree, and says so once", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(appTree(convexClient(undefined))).toBeTruthy();
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn).toHaveBeenCalledWith(NO_CONVEX_WARNING);
});

test("with a Convex URL it says nothing", () => {
  const warn = vi.spyOn(console, "warn");
  expect(appTree(convexClient("https://example.convex.cloud"))).toBeTruthy();
  expect(warn).not.toHaveBeenCalled();
});

test("where the browser blocks storage, sign-in keeps its tokens on the page: given none, Convex Auth reads window.localStorage and the whole site fails", () => {
  denyStorage();
  const { storage } = given(appTree(convexClient("https://example.convex.cloud")), ConvexAuthProvider);
  void storage?.setItem("token", "kept");
  expect(storage?.getItem("token")).toBe("kept");
  void storage?.removeItem("token");
  expect(storage?.getItem("token")).toBeUndefined();
});

test("F30: back from a sign-in, its code leaves the address and the visit's step number stays, so Close and Back know the page before", async () => {
  const history = createMemoryHistory({ initialEntries: ["/stats", "/pick-team?code=123&swap=faker"], initialIndex: 1 });
  router.update({ ...router.options, history });
  const { replaceURL } = given(appTree(convexClient("https://example.convex.cloud")), ConvexAuthProvider);
  await replaceURL?.("/pick-team?swap=faker");
  expect(history.location.href).toBe("/pick-team?swap=faker");
  expect(history.location.state.__TSR_index).toBe(1);
  history.push("/player/faker");
  expect(history.location.state.__TSR_index).toBe(2);
});

test("F30: a visit whose step number was wiped before counts from this page again; any other is left alone", () => {
  const mended = (state: unknown) => {
    const replaceState = vi.fn();
    mendStep({ state, replaceState });
    return replaceState.mock.calls.map(([to]) => to as unknown);
  };
  expect(mended({ key: "a", __TSR_index: NaN })).toEqual([{ key: "a", __TSR_index: 0 }]);
  expect(mended({})).toEqual([{ __TSR_index: 0 }]);
  expect(mended({ key: "a", __TSR_index: 3 })).toEqual([]);
  expect(mended(null)).toEqual([]);
});
