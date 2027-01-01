// @vitest-environment happy-dom
// Following on a phone (approved/following/, What binds 15): a deadline row's swaps are shut until Show.
import { RouterContextProvider } from "@tanstack/react-router";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, test, vi } from "vitest";
import { routerAt } from "../../testing/render";
import { FOLLOWING } from "./fixtures";
import { FollowingPage } from ".";

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

test("Show opens a deadline row's swaps, all of them, and Hide shuts them", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
  const box = document.body.appendChild(document.createElement("div"));
  const router = routerAt("/following");
  await router.load();
  await act(async () =>
    createRoot(box).render(
      <RouterContextProvider router={router}>
        <FollowingPage data={FOLLOWING} />
      </RouterContextProvider>,
    ),
  );
  const key = () => box.querySelector<HTMLButtonElement>('button[aria-label$="Chovy Was Right There\'s transfers"]')!;
  const swaps = () => box.querySelectorAll(".following__swap").length;
  expect(swaps()).toBe(0);
  expect(box.textContent).not.toContain("more ›");
  expect([key().textContent, key().getAttribute("aria-expanded")]).toEqual(["Show ▾", "false"]);
  await act(async () => key().click());
  expect(swaps()).toBe(5);
  expect([key().textContent, key().getAttribute("aria-expanded")]).toEqual(["Hide ▴", "true"]);
  await act(async () => key().click());
  expect(swaps()).toBe(0);
});
