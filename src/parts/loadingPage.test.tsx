// @vitest-environment node
// A page before its answers are here, and one held up while the next is on its way (plate.md, States: Loading; Craig, 31 Dec 2026).
import { expect, test } from "vitest";
import { PATHS, pathTo, screenAt, SCREEN_NAME, type ScreenKey } from "../paths";
import { html, htmlOn, routerAt } from "../testing/render";
import { ROUTES } from "../testing/routes";
import { PAGES } from "./frame/pages";
import { LoadingPage, TopBar, usePageLocation } from "./index";

const KEYS = Object.keys(PATHS) as ScreenKey[];

test.each(KEYS)("%s loads under its own title, over quiet bars, in its own frame", (key) => {
  const out = html(<LoadingPage page={key} />);
  expect(out).toMatch(new RegExp(`<h1[^>]*>${SCREEN_NAME[key]}</h1>`));
  expect(out).toContain("state-loading__bar");
  expect(PAGES[key].screen).toBe(ROUTES[key][1]);
});

test("an address names its screen, a typed one's capitals and last slash too; one that is no page's names none", () => {
  for (const key of KEYS) expect(screenAt(pathTo(ROUTES[key][0]).replace(/[?#].*/, ""))).toBe(key);
  expect(screenAt("/Stats/")).toBe("stats");
  expect(screenAt("/nope")).toBeUndefined();
});

/** The router on Help's Prices rule, a link to `path` just followed. */
async function onHelpGoingTo(path: string) {
  const router = routerAt("/help#prices");
  await router.load();
  const next = routerAt(path).stores.location.get();
  router.stores.location.set(next);
  router.stores.status.set("pending");
  return router;
}

/** Where the page drawn believes it is. */
function Hash() {
  return <i>{usePageLocation((at) => at.hash)}</i>;
}

test("a page held up while the next is on its way still reads its own address", async () => {
  expect(htmlOn(await onHelpGoingTo("/stats"), <Hash />)).toBe("<i>prices</i>");
});

test("a change on the page itself is read at once", async () => {
  expect(htmlOn(await onHelpGoingTo("/help#captain"), <Hash />)).toBe("<i>captain</i>");
});

test("the top bar underlines the page a link leads to as it is followed, and says you are still where you were", async () => {
  const out = htmlOn(await onHelpGoingTo("/stats"), <TopBar active="rules" account="Baron Steal FC" />);
  expect(out).toMatch(/top-bar__item--on[^>]*>Stats/);
  expect(out.match(/top-bar__item--on/g)).toHaveLength(1);
  expect(out).toMatch(/aria-current="page"[^>]*>Rules/);
});
