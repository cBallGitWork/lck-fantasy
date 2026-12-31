// @vitest-environment happy-dom
// Which pages the playoffs pop-up may open over, and for whom (spec/12, The playoffs pop-up).
import { RouterProvider } from "@tanstack/react-router";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { MS_PER_SECOND } from "../../shared/time";
import { NO_SIGN_IN, SignInProvider } from "../parts";
import { PATHS } from "../paths";
import { htmlAt, noop, routerAt } from "../testing/render";
import { PlayoffsPopup } from "./router";

const popup = vi.hoisted(() => ({ fails: false }));
vi.mock("../screens/playoffs-popup", () => ({
  PlayoffsPopup: ({ mayOpen }: { mayOpen: boolean }) => {
    if (popup.fails) throw new Error("no such script");
    return <i data-popup={mayOpen ? "open" : "waits"} />;
  },
}));

const ME = { ...NO_SIGN_IN, teamName: "Baron Steal FC", raiseDue: true };
/** Each page a test opens fetches its script the first time. */
const SLOW = 20 * MS_PER_SECOND;
const OPEN = 'data-popup="open"';

beforeAll(async () => void (await PlayoffsPopup.preload?.()));
beforeEach(() => {
  popup.fails = false;
});
afterEach(() => vi.unstubAllGlobals());

test("a manager due it gets it over whatever page they are on", async () => {
  for (const path of [PATHS.home, PATHS.transfers, PATHS.help]) expect(await htmlAt(path, ME), path).toContain(OPEN);
}, SLOW);

test("one not due it, or whose answer hasn't come, never fetches it", async () => {
  expect(await htmlAt(PATHS.home, { ...ME, raiseDue: false })).not.toContain("data-popup");
  expect(await htmlAt(PATHS.home)).not.toContain("data-popup");
});

test("it waits on a card, a form, the front door and an address that names nothing, and for a visitor", async () => {
  for (const path of ["/player/faker", "/coach/t1", "/compare/faker", PATHS.leagueJoin, PATHS.createTeam, "/nope"]) expect(await htmlAt(path, ME), path).not.toContain(OPEN);
  expect(await htmlAt(PATHS.home, { ...ME, signedOut: true })).not.toContain(OPEN);
}, SLOW);

test("failing, it is left out and said in the console, and the page under it stays", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const said = vi.spyOn(console, "error").mockImplementation(noop);
  popup.fails = true;
  const router = routerAt(PATHS.help);
  await router.load();
  const page = document.createElement("div");
  const root = createRoot(page);
  await act(async () =>
    root.render(
      <SignInProvider value={ME}>
        <RouterProvider router={router} />
      </SignInProvider>,
    ),
  );
  expect(page.querySelector("h1")?.textContent).toBe("Help");
  expect(said.mock.calls.map(([line]) => line)).toContain("The playoffs pop-up couldn't open:");
  await act(async () => root.unmount());
  said.mockRestore();
});
