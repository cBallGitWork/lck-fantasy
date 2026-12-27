// @vitest-environment node
// A manager with no team in the region shown, on a site that opens both (spec/16, Profile and following): from the LCK,
// an LEC-only manager's page loads, then opens on their LEC team.
import { getFunctionName, type FunctionReference } from "convex/server";
import type { EffectCallback } from "react";
import { afterEach, expect, test, vi } from "vitest";
import type { ManagerRegion } from "../../../convex/profile/regions";
import { NO_SIGN_IN, SignInProvider } from "../../parts";
import { html, plain } from "../../testing/render";
import { ServerProfile } from "./ServerProfile";
import { WORDS } from "./words";

const LEC_ONLY = [{ competition: "LEC", year: 2027, entry: "e9", team: "Caps Lock On", favouriteTeam: "G2", overall: null }] as unknown as ManagerRegion[];
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    // No team in the LCK, one in the LEC.
    return name.endsWith(":managerProfile") ? null : name.endsWith(":managerRegions") ? LEC_ONLY : [];
  },
  useQueries: () => ({}),
  useMutation: () => async () => null,
}));

// The site opens the LCK, shown, and the LEC.
vi.mock("../../../shared/region", async (actual) => {
  const real = await actual<typeof import("../../../shared/region")>();
  const lec = { key: "lec", name: "LEC", address: "/lec", season: { competition: "LEC", year: 2027 }, tierCutoffs: real.TIER_CUTOFFS } as const;
  return { ...real, SITE_REGIONS: [...real.SITE_REGIONS, lec] };
});

// A static render never runs an effect, so each is held for `afterRender` to run, as the browser does.
const effects = vi.hoisted(() => [] as EffectCallback[]);
vi.mock("react", async (actual) => ({
  ...(await actual<typeof import("react")>()),
  useEffect: (effect: EffectCallback) => void effects.push(effect),
}));
const afterRender = () => effects.splice(0).forEach((effect) => effect());

afterEach(() => vi.unstubAllGlobals());

test("the page loads, never No such manager, then the browser opens their LEC page", () => {
  const replace = vi.fn();
  vi.stubGlobal("window", { location: { replace } });
  const out = plain(
    html(
      <SignInProvider value={NO_SIGN_IN}>
        <ServerProfile managerId="e9" asked={NaN} />
      </SignInProvider>,
    ),
  );
  expect(out).not.toContain(WORDS.noSuchManager);
  expect(replace).not.toHaveBeenCalled();
  afterRender();
  expect(replace).toHaveBeenCalledWith("/lec/manager/e9");
});
