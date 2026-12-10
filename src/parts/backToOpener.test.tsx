// @vitest-environment node
import { createMemoryHistory, RouterContextProvider } from "@tanstack/react-router";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { makeRouter } from "../app/router";
import { useBackToOpener } from "./util/backToOpener";

/** A card's ✕, on a router at `entries`' last page. */
function closeOn(entries: string[]) {
  const router = makeRouter(createMemoryHistory({ initialEntries: entries, initialIndex: entries.length - 1 }));
  let close = () => {};
  const Probe = () => {
    close = useBackToOpener();
    return null;
  };
  renderToStaticMarkup(
    <RouterContextProvider router={router}>
      <Probe />
    </RouterContextProvider>,
  );
  return { router, close: () => close() };
}

test("a card's ✕ goes back to the page that opened it, never a fixed page (plate.md, Modal; UI-284)", () => {
  for (const opener of ["/lck", "/stats", "/points"]) {
    const { router, close } = closeOn([opener, "/coach/kkoma"]);
    close();
    expect(router.history.location.pathname).toBe(opener);
  }
});

test("a card opened from a link, with no earlier Flol page, goes to the Stats list (Craig, 8 Dec 2026)", () => {
  for (const card of ["/player/faker", "/coach/kkoma"]) {
    const { router, close } = closeOn([card]);
    close();
    expect(router.history.location.pathname).toBe("/stats");
  }
});
