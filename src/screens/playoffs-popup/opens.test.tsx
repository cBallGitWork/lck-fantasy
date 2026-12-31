// @vitest-environment happy-dom
// When the playoffs pop-up opens and closes on a page (spec/12): once, never over a sheet or an edit, closed by any key,
// and told to the server each time so no other device repeats it.
import { RouterContextProvider } from "@tanstack/react-router";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { RaisedStageFacts } from "../../../convex/gameweeks/homeFacts";
import { REGION_SEASON } from "../../../shared/region";
import { LeaveGuard, Modal } from "../../parts";
import { PATHS } from "../../paths";
import { noop, routerAt } from "../../testing/render";
import { PlayoffsPopup, RAISED_RULE } from ".";
import { POPUP_STATES } from "./fixtures";
import { WORDS } from "./words";

const { stage, teams, budget, teamCap, freeTransfers, remake } = POPUP_STATES.playoffs!;
const FACTS: RaisedStageFacts = { simNow: null, split: 2, stage, teams: [...teams!], favourite: "T1", budget, teamCap, freeTransfers, remake, deadline: Date.UTC(2027, 7, 1) };

const server = vi.hoisted(() => ({ facts: undefined as unknown, seen: [] as unknown[], fails: false }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: () => server.facts,
  useMutation: () => async (args: unknown) => {
    server.seen.push(args);
    if (server.fails) throw new Error("offline");
    return null;
  },
}));

let root: Root;
let router: ReturnType<typeof routerAt>;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubEnv("VITE_CONVEX_URL", "https://flol.example");
  Object.assign(server, { facts: FACTS, seen: [], fails: false });
  document.body.innerHTML = "<div id=app></div>";
  root = createRoot(document.getElementById("app")!);
  router = routerAt(PATHS.stats);
});
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const draw = (page: ReactNode = null, mayOpen = true) =>
  act(async () =>
    root.render(
      <RouterContextProvider router={router}>
        <main>{page}</main>
        <PlayoffsPopup mayOpen={mayOpen} />
      </RouterContextProvider>,
    ),
  );
const popup = () => document.querySelector(`[role=dialog][aria-label="${stage}"]`);
const press = (name: string) => act(async () => [...popup()!.querySelectorAll("button")].find((key) => (key.getAttribute("aria-label") ?? key.textContent) === name)!.click());
const TOLD = [{ ...REGION_SEASON, split: 2 }];

test("closed by ✕ it stays closed as the page changes, and the server is told once", async () => {
  await draw();
  expect(popup()).not.toBeNull();
  await press("Close");
  expect(popup()).toBeNull();
  await draw(<p>another page</p>);
  expect(popup()).toBeNull();
  expect(server.seen).toEqual(TOLD);
});

test("Escape closes it, and so does the server's word that another device did", async () => {
  await draw();
  await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  expect(popup()).toBeNull();
  expect(server.seen).toEqual(TOLD);
});

test("closed on another device, it goes here too, with nothing more to tell", async () => {
  await draw();
  server.facts = null;
  await draw();
  expect(popup()).toBeNull();
  expect(server.seen).toEqual([]);
});

test.each([
  [WORDS.transfers, PATHS.transfers, ""],
  [WORDS.rules, PATHS.help, RAISED_RULE],
])("%s closes it, tells the server and goes there", async (key, path, hash) => {
  const go = vi.spyOn(router, "navigate").mockResolvedValue(undefined);
  await draw();
  await press(key);
  expect(popup()).toBeNull();
  expect(server.seen).toEqual(TOLD);
  expect(go).toHaveBeenCalledWith(expect.objectContaining({ to: path, ...(hash && { hash }) }));
});

test("it waits while a sheet is open, then opens", async () => {
  await draw(<Modal kind="sheet" title="Remake" onClose={noop}>Play it?</Modal>);
  expect(popup()).toBeNull();
  await draw();
  expect(popup()).not.toBeNull();
});

test("it waits while a page has a change not saved, then opens", async () => {
  await draw(<LeaveGuard unsaved />);
  expect(popup()).toBeNull();
  await draw(<LeaveGuard unsaved={false} />);
  expect(popup()).not.toBeNull();
});

test("on a page it can't stand over it waits for the next", async () => {
  await draw(null, false);
  expect(popup()).toBeNull();
  await draw();
  expect(popup()).not.toBeNull();
});

test("the page behind is inert, focus starts on the pop-up and Tab stays inside", async () => {
  await draw(<button type="button">Behind</button>);
  expect(document.querySelector("main")!.inert).toBe(true);
  expect(document.activeElement).toBe(popup());
  const last = [...popup()!.querySelectorAll("button")].at(-1)!;
  last.focus();
  const tab = new KeyboardEvent("keydown", { key: "Tab", cancelable: true });
  await act(async () => void document.dispatchEvent(tab));
  expect(tab.defaultPrevented).toBe(true);
});

test("a closing the server didn't keep is said in the console, and it stays closed for this visit", async () => {
  const said = vi.spyOn(console, "error").mockImplementation(noop);
  server.fails = true;
  await draw();
  await press("Close");
  expect(popup()).toBeNull();
  expect(said).toHaveBeenCalledOnce();
  said.mockRestore();
});
