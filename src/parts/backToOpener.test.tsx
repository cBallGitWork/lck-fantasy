// @vitest-environment node
import { createMemoryHistory, RouterContextProvider } from "@tanstack/react-router";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { makeRouter } from "../app/router";
import { useBackToOpener } from "./util/backToOpener";

test("a card's ✕ goes back to the page that opened it, never a fixed page (plate.md, Modal; UI-284)", () => {
  for (const opener of ["/lck", "/stats", "/points"]) {
    const router = makeRouter(createMemoryHistory({ initialEntries: [opener, "/coach/kkoma"], initialIndex: 1 }));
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
    close();
    expect(router.history.location.pathname).toBe(opener);
  }
});
