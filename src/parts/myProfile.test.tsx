// @vitest-environment node
// My profile, first in the menu under the team's name: the manager's own page in this region (spec/12, Manager profile; Craig, 31 Dec 2026).
import { expect, test, vi } from "vitest";
import { MADE_UP_MANAGER_IDS, managerIdOf } from "../fixtures/managers";
import { SAMPLE_MANAGER } from "../fixtures/sampleManager";
import { PATHS, pathTo, profileGo } from "../paths";
import { cssFile, cssRule } from "../testing/css";
import { htmlAt, plain } from "../testing/render";
import type { Menu } from "./controls/Menu";
import { NO_SIGN_IN, type SignIn } from "./index";

// Every menu drawn open, as pressing its key opens it: a static render presses nothing.
vi.mock("./controls/Menu", async (actual) => {
  const real = await actual<typeof import("./controls/Menu")>();
  return { ...real, Menu: (props: Parameters<typeof Menu>[0]) => real.Menu({ ...props, startOpen: true }) };
});

/** The account menu's links on the page at `path`: each one's word, address and whether it is marked as the page you are on. */
async function menuAt(path: string, signIn: Partial<SignIn>) {
  const out = await htmlAt(path, { ...NO_SIGN_IN, ...signIn });
  const list = /<nav class="top-bar"[\s\S]*?<\/nav>/.exec(out)?.[0].match(/<span id="[^"]*" class="menu__list">([\s\S]*?)<\/span>/)?.[1] ?? "";
  return [...list.matchAll(/<a[^>]*>.*?<\/a>/g)].map(([link]) => ({
    word: plain(link),
    href: /href="([^"]*)"/.exec(link)?.[1],
    here: link.includes('aria-current="page"'),
  }));
}

const SAM = { signedIn: true, teamName: "TSM", managerId: "e1", noTeam: false } as const;

test("signed in with a team, My profile comes first, above Settings and Help, and opens the manager's own page", async () => {
  for (const path of [PATHS.leagues, PATHS.stats, PATHS.help]) {
    const menu = await menuAt(path, SAM);
    expect(menu.map((item) => item.word), path).toEqual(["My profile", "Settings", "Help"]);
    expect(menu[0], path).toEqual({ word: "My profile", href: "/manager/e1", here: false });
  }
});

test("signed in with no team in this region there is no menu to hold it, and a visitor has none", async () => {
  expect(await menuAt(PATHS.stats, { signedIn: true, teamName: null, managerId: null, noTeam: true })).toEqual([]);
  expect(await menuAt(PATHS.stats, { signedOut: true })).toEqual([]);
});

test("before the manager's own id is read, the menu has Settings and Help alone", async () => {
  expect((await menuAt(PATHS.stats, { ...SAM, managerId: null })).map((item) => item.word)).toEqual(["Settings", "Help"]);
});

test("on your own profile the item is marked, as Settings is on Settings, and the name carries the rule; on another manager's neither is", async () => {
  const me = { managerId: SAMPLE_MANAGER.id };
  const marked = async (path: string) => (await menuAt(path, me)).filter((item) => item.here).map((item) => item.word);
  const own = pathTo(profileGo(SAMPLE_MANAGER.id));
  expect(await marked(own)).toEqual(["My profile"]);
  expect(await marked(`${own}?week=2`)).toEqual(["My profile"]);
  expect(await marked(PATHS.settings)).toEqual(["Settings"]);
  expect(await marked("/manager/minji")).toEqual([]);
  expect(await htmlAt(own)).toContain("top-bar__me--on");
  expect(await htmlAt("/manager/minji")).not.toContain("top-bar__me--on");
  expect(cssRule(cssFile(import.meta.dirname, "./controls/Menu.css"), '.menu__item[aria-current="page"]')).toContain("font-weight: var(--w-heavy);");
});

test("with no server, the made-up manager's own page is theirs, with no Follow", async () => {
  expect(SAMPLE_MANAGER.id).toBe(managerIdOf(SAMPLE_MANAGER.name));
  expect(MADE_UP_MANAGER_IDS).toContain(SAMPLE_MANAGER.id);
  const out = await htmlAt(pathTo(profileGo(SAMPLE_MANAGER.id)));
  expect(out).toMatch(new RegExp(`<h1[^>]*>[^<]*(<[^>]*>)*${SAMPLE_MANAGER.team}`));
  expect(out).not.toMatch(/class="(profile__follow|foot-bar)/);
});
