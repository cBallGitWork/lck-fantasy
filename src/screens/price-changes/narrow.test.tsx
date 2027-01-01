// @vitest-environment happy-dom
// Price changes where the window has no room for two lists (approved/price-changes/, What binds 4 and 9): one at a time, under two tabs.
import { RouterProvider } from "@tanstack/react-router";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { PATHS } from "../../paths";
import { expectInOrder, routerAt } from "../../testing/render";

test("a narrow window lists your players once, then the rises, and the falls on their tab", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
  const router = routerAt(PATHS.priceChanges);
  await router.load();
  const page = document.body.appendChild(document.createElement("div"));
  const root = createRoot(page);
  await act(async () => root.render(<RouterProvider router={router} />));
  const tab = (name: string) => [...page.querySelectorAll<HTMLElement>('[role="tab"]')].find((key) => key.textContent === name)!;

  expectInOrder(page.textContent, ["Your players", "Faker", "Siwoo", "Other rises", "Other falls", "Lucid", "Hype"]);
  expect(page.textContent).not.toContain("Gumayusi");
  expect(page.querySelectorAll("table")).toHaveLength(2);

  await act(async () => tab("Other falls").click());
  expect(tab("Other falls").getAttribute("aria-selected")).toBe("true");
  expectInOrder(page.textContent, ["Your players", "Faker", "Siwoo", "Gumayusi", "Edgar"]);
  expect(page.textContent).not.toContain("Lucid");
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});
