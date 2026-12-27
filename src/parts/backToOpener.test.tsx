// @vitest-environment node
import { expect, test } from "vitest";
import { htmlOn, routerAt } from "../testing/render";
import { PATHS, type Go } from "../paths";
import { useBackToOpener } from "./util/backToOpener";
import { stepsToOpener } from "./util/trail";

/** A card's ✕, on a router at `entries`' last page. */
function closeOn(entries: string[], behind?: Go) {
  const router = routerAt(...entries);
  let close = () => {};
  const Probe = () => {
    close = useBackToOpener(behind);
    return null;
  };
  htmlOn(router, <Probe />);
  return { router, close: () => close() };
}

test("a card's ✕ goes back to the page that opened it, never a fixed page (plate.md, Modal; UI-284)", () => {
  for (const opener of ["/schedule", "/stats", "/points"]) {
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

test("`‹ Back` on a page opened from a link gives its place to the page behind it (Craig, 26 Dec 2026)", () => {
  const { router, close } = closeOn(["/price-changes/3"], { to: PATHS.stats });
  close();
  expect(router.history.location.pathname).toBe("/stats");
  expect(router.history.length).toBe(1);
});

test("Back passes over steps taken on the page itself: a week of Price changes, a rule of Help", () => {
  const priceWeeks = { 0: "/", 1: "/stats", 2: "/price-changes", 3: "/price-changes" };
  expect(stepsToOpener(4, "/price-changes/2", priceWeeks)).toBe(3);
  expect(stepsToOpener(2, "/help", { 0: "/transfers", 1: "/help" })).toBe(2);
  // Another manager's page is another page; so is a step from before a reload, which wasn't noted.
  expect(stepsToOpener(2, "/manager/jihoon", { 0: "/", 1: "/manager/minji" })).toBe(1);
  expect(stepsToOpener(2, "/help", {})).toBe(1);
  // Nothing but this page since the visit began.
  expect(stepsToOpener(1, "/help", { 0: "/help" })).toBe(0);
});
