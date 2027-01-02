// @vitest-environment happy-dom
// Bare flol.gg for a signed-in manager on a site that opens both regions (spec/16-regions.md, One account, two regions),
// mounted with effects running: it crashed on "Too many re-renders" once the server's answers came in (#1252, as #575).
import { ConvexProvider, type ConvexReactClient } from "convex/react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { RegionKey } from "../../../shared/region";

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("__FLOL_REGIONS__", "lck,lec");
  vi.stubGlobal("__FLOL_YEAR__", "");
  localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** A Convex client stand-in whose hasTeam reads have no answer until `answer` gives them, as the server's arrive after the first draw. */
function lateConvex() {
  const answers = new Map<string, boolean>();
  const listeners = new Set<() => void>();
  const client = {
    watchQuery: (_query: unknown, args: { competition: string }) => ({
      localQueryResult: () => answers.get(args.competition),
      onUpdate: (listener: () => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      journal: () => undefined,
    }),
  } as unknown as ConvexReactClient;
  const answer = (withTeam: Record<string, boolean>) => {
    for (const [competition, has] of Object.entries(withTeam)) answers.set(competition, has);
    for (const listener of listeners) listener();
  };
  return { client, answer };
}

/** Where a signed-in manager is sent from bare flol.gg, with `kept` the region this browser kept and `teams` where they have one. */
async function landsOn(kept: RegionKey | null, teams: readonly RegionKey[]) {
  const [{ ChooserScreen }, { SignInProvider, NO_SIGN_IN, VIEW_KEYS }, { SITE_REGIONS }, { RouterContextProvider }, { routerAt }] = await Promise.all([import("."), import("../../parts"), import("../../../shared/region"), import("@tanstack/react-router"), import("../../testing/render")]);
  if (kept) localStorage.setItem(VIEW_KEYS.region, kept);
  const replace = vi.spyOn(window.location, "replace").mockImplementation(() => {});
  const { client, answer } = lateConvex();
  const root = createRoot(document.createElement("div"));
  await act(async () =>
    root.render(
      <ConvexProvider client={client}>
        <SignInProvider value={{ ...NO_SIGN_IN, signedIn: true }}>
          <RouterContextProvider router={routerAt("/")}>
            <ChooserScreen />
          </RouterContextProvider>
        </SignInProvider>
      </ConvexProvider>,
    ),
  );
  expect(replace).not.toHaveBeenCalled();
  await act(async () => answer(Object.fromEntries(SITE_REGIONS.map(({ key, season }) => [season.competition, teams.includes(key)]))));
  act(() => root.unmount());
  return replace.mock.calls;
}

test("kept the LEC, with teams in both: on to /lec, once", async () => {
  expect(await landsOn("lec", ["lck", "lec"])).toEqual([["/lec"]]);
});

test("kept the LCK for another account, whose only team is in the LEC: on to /lec, once", async () => {
  expect(await landsOn("lck", ["lec"])).toEqual([["/lec"]]);
});

test("nothing kept, a team only in the LEC: on to /lec, once", async () => {
  expect(await landsOn(null, ["lec"])).toEqual([["/lec"]]);
});

test("nothing kept, teams in both: on to the site's first, /lck, once", async () => {
  expect(await landsOn(null, ["lck", "lec"])).toEqual([["/lck"]]);
});
