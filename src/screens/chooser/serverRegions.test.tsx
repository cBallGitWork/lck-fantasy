// @vitest-environment node
// What the home page shows of the server's reads (serverRegions.ts), on a site that opens both regions: the week's series, the
// squad kept in this browser against today's list, and one region failing without taking the page with it.
import { getFunctionName, type FunctionReference } from "convex/server";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { keptStorage, stubStorage } from "../../testing/storage";

type Query = { query: FunctionReference<"query">; args: { competition: string } };
const server = vi.hoisted(() => ({ answers: {} as Record<string, unknown> }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  // Each read by its function and region (`frontDoor LCK`).
  useQueries: (queries: Record<string, Query>) => Object.fromEntries(Object.entries(queries).map(([key, { query, args }]) => [key, server.answers[`${getFunctionName(query).split(":")[1]} ${args.competition}`]])),
}));

const DEADLINE = Date.UTC(2027, 1, 3, 7, 45);
const HOUR = 3_600_000;

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("location", { pathname: "/", origin: "https://flol.gg" });
  vi.stubGlobal("__FLOL_REGIONS__", "lck,lec");
  vi.stubGlobal("__FLOL_YEAR__", "");
  server.answers = {};
});

/** The front door's read: two LCK players on its list, 14 and 18.5 million, and a budget of 100. */
async function door(over: object = {}) {
  const { SEASON_DATA } = await import("../../../shared/region");
  const player = (id: string, team: string, role: string, priceWon: number) => ({ kind: "player", id, name: id, teamId: team, role, won: priceWon });
  return {
    gameweek: 4,
    deadline: DEADLINE,
    opensAt: null,
    simNow: null,
    inviteOnly: false,
    rules: { squad: SEASON_DATA.settings.squad, budget: SEASON_DATA.settings.budget },
    picks: [player("Zeus", "HLE", "top", 14_000_000), player("Faker", "T1", "mid", 18_500_000)],
    ...over,
  };
}

const kept = async (ids: readonly (readonly [string, string, string])[]) => {
  const { siteSeasonOf } = await import("../../../shared/region");
  const { year } = siteSeasonOf("lck");
  const { keepGuestSquad } = await import("../pick-team-signed-out/guestSquad");
  const storage = keptStorage() as Storage;
  keepGuestSquad(storage, `LCK-${year}`, { starters: ids.map(([slot, id, teamId]) => ({ slot, pick: { kind: "player", id, teamId, role: slot } })), bench: [], captainId: null } as never);
  stubStorage(storage);
};

async function shown() {
  const { useServerRegions } = await import("./serverRegions");
  const { Chooser } = await import("./Chooser");
  const { plain } = await import("../../testing/render");
  const Page = () => <Chooser regions={useServerRegions()} onLogIn={() => {}} />;
  return plain(renderToStaticMarkup(<Page />));
}

test("the week's first three series with both teams known, in order, and last week's top scorers", async () => {
  const at = (id: string, hours: number, teams: (string | null)[]) => ({ id, teams, startsAt: DEADLINE + hours * HOUR, bestOf: 3 });
  server.answers = {
    "frontDoor LCK": await door(),
    "topScorers LCK": { gameweek: 3, scorers: [{ role: "mid", name: "Faker", team: "T1", points: 22 }] },
    "weekSchedule LCK": [at("d", 30, ["DK", "NS"]), at("b", 5, ["GEN", "KT"]), at("tbd", 1, [null, null]), at("a", 3, ["T1", "HLE"]), at("c", 24, ["BRO", "KRX"])],
  };
  const page = await shown();
  expect(page).toContain("Week 3 top scorers");
  expect(page).toMatch(/Faker\s*22 pts/);
  expect(page).toMatch(/Week 4\s+Best of 3/);
  const order = ["T1", "HLE", "GEN", "KT", "BRO", "KRX"].map((team) => page.lastIndexOf(team));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(page).not.toContain("NS");
});

test("a kept squad opens as today's list has it: priced, with who has left the league gone", async () => {
  await kept([
    ["top", "Zeus", "HLE"],
    ["mid", "Faker", "T1"],
    ["bot", "Gone", "GEN"],
  ]);
  // Before the list is read: his picks, with no money said.
  const early = await shown();
  expect(early).toContain("6 picks to go");
  expect(early).not.toContain(" left.");
  server.answers = { "frontDoor LCK": await door() };
  const page = await shown();
  expect(page).toContain("7 picks to go");
  expect(page).toContain("₩67.5m left. Deadline Wed 3 Feb");
  expect(page).toContain("2 of 9 picked");
  expect(page).not.toContain("Gone");
});

test("a kept squad isn't offered where nobody can pick: no week to come, by invite only, or not open yet", async () => {
  await kept([["top", "Zeus", "HLE"]]);
  for (const answer of [null, await door({ inviteOnly: true }), await door({ opensAt: DEADLINE - HOUR, simNow: DEADLINE - 2 * HOUR })]) {
    server.answers = { "frontDoor LCK": answer };
    expect(await shown()).toContain("Fantasy LoL Esports");
  }
});

test("a region whose reads fail keeps its key and shows its teams, and the other region is whole", async () => {
  server.answers = {
    "frontDoor LCK": new Error("down"),
    "topScorers LCK": new Error("down"),
    "frontDoor LEC": await door(),
    "topScorers LEC": { gameweek: 3, scorers: [{ role: "mid", name: "Caps", team: "G2", points: 23 }] },
  };
  const page = await shown();
  expect(page).toContain("Pick your LCK squad ›");
  expect(page).toContain("Teams");
  expect(page).not.toContain("No series coming up");
  expect(page).toContain("Caps");
  expect(page.match(/Deadline/g)).toHaveLength(1);
});
