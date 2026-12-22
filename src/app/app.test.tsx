// @vitest-environment node
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { afterEach, expect, test, vi } from "vitest";
import { given } from "../testing/steps";
import { denyStorage } from "../testing/storage";
import { appTree, convexClient, NO_CONVEX_WARNING } from "./app";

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
