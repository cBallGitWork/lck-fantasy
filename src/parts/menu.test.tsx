// @vitest-environment node
import type { KeyboardEvent, MouseEvent, RefObject } from "react";
import { expect, test, vi } from "vitest";
import { html } from "../testing/render";
import { given, Stepped, type Step } from "../testing/steps";
import { GoLink, Menu } from ".";
import { ACCOUNT_MENU } from "./frame/TopBar";

// An open menu closing: on a choice, and on Esc, with the keyboard's place kept on its key.

const focusKey = vi.fn();
/** The menu's key as the browser would hand it over: a server render has no element to focus. */
const keyDrawn: Step = (menu) => {
  const ref = given(menu, "button").ref as RefObject<unknown> | undefined;
  if (ref) ref.current = { focus: focusKey };
};

/** Whether the account menu's list still shows once open and taken through `steps`. */
const openAfter = (...steps: Step[]) =>
  html(<Stepped draw={() => Menu({ label: "Baron Steal FC ▾", items: ACCOUNT_MENU, startOpen: true })} steps={[keyDrawn, ...steps]} />).includes("menu__list");

test("choosing a link closes it, so Settings chosen on Settings doesn't leave it open", () => {
  expect(openAfter()).toBe(true);
  expect(openAfter((menu) => given(menu, GoLink).onClick?.({} as MouseEvent<HTMLAnchorElement>))).toBe(false);
});

test("Esc closes it and gives focus back to its key; another key does neither", () => {
  const kept = vi.fn();
  const press =
    (key: string): Step =>
    (menu) =>
      given(menu, "span").onKeyDown?.({ key, stopPropagation: kept } as unknown as KeyboardEvent<HTMLSpanElement>);
  focusKey.mockClear();
  expect(openAfter(press("ArrowDown"))).toBe(true);
  expect(focusKey).not.toHaveBeenCalled();
  expect(openAfter(press("Escape"))).toBe(false);
  expect(focusKey).toHaveBeenCalledTimes(1);
  // The menu alone: a sheet or a list it stands in stays open.
  expect(kept).toHaveBeenCalledTimes(1);
});
