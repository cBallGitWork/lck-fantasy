// Renders a part or a screen to HTML for a test, inside the app's router so its links resolve.
import { createMemoryHistory, RouterContextProvider, RouterProvider } from "@tanstack/react-router";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect } from "vitest";
import { makeRouter } from "../app/router";
import { MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";
import { countdownOf, countdownText, NO_SIGN_IN, SignInProvider, type SignIn } from "../parts";

/** The app's router on the last of these addresses, the ones before it behind it in the history. */
export const routerAt = (...entries: string[]) => makeRouter(createMemoryHistory({ initialEntries: entries, initialIndex: entries.length - 1 }));

/** A part or a screen's HTML inside a router the test keeps, to watch where it goes. */
export const htmlOn = (router: ReturnType<typeof routerAt>, node: ReactNode) => renderToStaticMarkup(<RouterContextProvider router={router}>{node}</RouterContextProvider>);

const home = routerAt("/");

export const html = (node: ReactNode) => htmlOn(home, node);

/** The app's HTML at a path, through the router as the browser opens it; with no sign-in given, as it runs without Convex. */
export async function htmlAt(path: string, signIn: SignIn = NO_SIGN_IN): Promise<string> {
  const atPath = routerAt(path);
  await atPath.load();
  return renderToStaticMarkup(
    <SignInProvider value={signIn}>
      <RouterProvider router={atPath} />
    </SignInProvider>,
  );
}

/** Markup's text alone, entities decoded; a word's hover line, shown only on hover, left out (`hovers` reads them). */
export const plain = (markup: string) =>
  markup
    .replace(/<span class="hint__line"[^>]*>.*?<\/span>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

/** 27 hours to go: a countdown past a day, `1d 3h 0m`. */
export const DAY_AND_THREE_HOURS = countdownOf((27 * MS_PER_HOUR) / MS_PER_MINUTE);

/** Fails unless `markup` draws `DAY_AND_THREE_HOURS` as the CountdownFigures part does: read out whole, its days first. */
export function expectDaysIn(markup: string) {
  expect(markup).toContain(`<span class="unseen">${countdownText(DAY_AND_THREE_HOURS)}</span>`);
  expect(markup).toMatch(/<span aria-hidden="true">1<small>d<\/small><\/span><span aria-hidden="true">3<small>h<\/small><\/span><span aria-hidden="true">0<small>m<\/small><\/span>/);
}

/** A page's markup above its footer. */
export const aboveFooter = (out: string) => out.split("<footer")[0] ?? "";

/** The rendered text alone, entities decoded. */
export const text = (node: ReactNode) => plain(html(node));

/** Each word in `markup` with a hover (the Hint part), as `[word, its line]`, in order. */
export const hovers = (markup: string): [string, string][] =>
  [...markup.matchAll(/<span class="hint[ "][^>]*>(.*?)<span class="hint__line"[^>]*>(.*?)<\/span>/g)].map(([, word = "", line = ""]) => [plain(word), plain(line)]);

/** Fails unless every piece is in `out`, each after the end of the one before. */
export function expectInOrder(out: string, pieces: readonly string[]) {
  let from = 0;
  for (const piece of pieces) {
    const at = out.indexOf(piece, from);
    expect(at, `"${piece}" after position ${from}`).toBeGreaterThanOrEqual(0);
    from = at + piece.length;
  }
}

/** Fails unless `out` draws its deadline as the Deadline part, its local time in the part's bold, and no countdown. */
export function expectDeadlinePart(out: string, local: string) {
  expect(out).toContain(`<span class="deadline">Deadline <b class="num">${local}</b>`);
  expect(out).not.toContain("deadline__count");
}

/** A handler that does nothing, for props a test doesn't press. */
export const noop = () => {};

/** Every "truck" in a screen's text: none, since a screen says Cheer and Jeer and the truck-hire credit is gone (spec/14). */
export const trucksIn = (out: string) => out.match(/truck/gi) ?? [];

/**
 * Presses the key a screen reader names `label` in what a hook-free part returns, as a click would: its `onClick`
 * runs, given the click's count as `detail` (1 by default, 2 a double-click's second click, 0 a key press). Fails when there is no such key.
 */
export function press(node: ReactNode, label: string, detail = 1): void {
  const key = findLabelled(node, label);
  expect(key, `a key named "${label}"`).toBeDefined();
  key?.props.onClick?.({ detail });
}

type Pressable = ReactElement<{ "aria-label"?: string; onClick?: (click: { detail: number }) => void; children?: ReactNode }>;

function findLabelled(node: ReactNode, label: string): Pressable | undefined {
  if (Array.isArray(node)) {
    for (const child of node as ReactNode[]) {
      const found = findLabelled(child, label);
      if (found) return found;
    }
    return undefined;
  }
  if (!isValidElement(node)) return undefined;
  const element = node as Pressable;
  if (element.props["aria-label"] === label) return element;
  return findLabelled(element.props.children, label);
}
