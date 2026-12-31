// @vitest-environment node
// The full card after a split's last stored deadline (#1318): no open week, so it reads the locked one, as Pick Team
// does, and its Captain and 2nd Captain agree with Pick Team's short card (spec/04; spec/03, Between the splits).
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { NO_SIGN_IN } from "../../parts";
import { CHOVY, FAKER, SCHEDULE, STATS, ZEUS } from "../../server/card.fixture";
import { htmlAt, plain } from "../../testing/render";
import { SECOND_CAPTAIN } from "../../rift";
import { WORDS } from "./words";

/** The locked week: Faker, Chovy and Zeus in the nine and starting, Faker Captain and Chovy second. */
const LOCKED = {
  gameweek: 5,
  sells: [FAKER, CHOVY, ZEUS].map((held) => ({ ...held, paid: held.won })),
  squad: { starters: [FAKER, CHOVY, ZEUS].map((held) => ({ pick: held })), bench: [] },
  armband: { captain: "Faker", secondCaptain: "Chovy" },
};

const server = vi.hoisted(() => ({ locked: undefined as unknown, asked: [] as unknown[] }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: { locked?: boolean } | "skip") => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    if (name.endsWith(":myWeek")) {
      server.asked.push(args);
      return args.locked ? server.locked : null;
    }
    if (name.endsWith(":seasonStats")) return STATS;
    if (name.endsWith(":seasonSchedule")) return SCHEDULE;
    if (name.endsWith(":seasonSeries")) return [];
    if (name.endsWith(":newsList")) return [];
    if (name.endsWith(":pickTransfers")) return null;
    if (name.endsWith(":myTeam")) return { entry: "e1", teamName: "Sam", raiseDue: false };
    return name.endsWith(":myWeekPoints") ? null : undefined;
  },
}));
vi.mock("../../server/useShownWeek", () => ({ useShownWeek: () => ({ final: true, series: [], toCome: [] }) }));
vi.mock("../../parts", async (actual) => ({ ...(await actual<typeof import("../../parts")>()), useSignIn: () => ({ ...NO_SIGN_IN, signedIn: true }) }));

/** The card's keys, above its tabs. */
const keysAt = async (address: string) => {
  const markup = await htmlAt(address);
  return markup.slice(markup.indexOf('class="full-card__acts"'), markup.indexOf('class="full-card__body"'));
};

beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
afterAll(() => vi.unstubAllEnvs());
beforeEach(() => {
  server.locked = LOCKED;
  server.asked = [];
});

test("from Pick Team, the Captain's card shows Captain, the second's 2nd Captain and another starter's neither", async () => {
  const faker = await keysAt("/player/faker?from=pickTeam");
  expect(faker).toContain("captain-state");
  expect(plain(faker)).not.toContain(SECOND_CAPTAIN);
  const chovy = await keysAt("/player/chovy?from=pickTeam");
  expect(plain(chovy)).toContain(SECOND_CAPTAIN);
  expect(plain(chovy)).toContain("Make Captain");
  const zeus = await keysAt("/player/zeus?from=pickTeam");
  expect(zeus).not.toContain("captain-state");
  expect(plain(zeus)).toContain("Make Captain");
  expect(server.asked).toContainEqual(expect.objectContaining({ locked: true }));
});

test("one of the nine, opened from Transfers or Stats, shows Sell, not Buy", async () => {
  const keys = plain(await keysAt("/player/zeus"));
  expect(keys).toContain(WORDS.transferOut);
  expect(keys).not.toContain(WORDS.transferIn);
});

test("while the locked week loads, the card waits rather than showing Buy", async () => {
  server.locked = undefined;
  const markup = await htmlAt("/player/zeus");
  expect(markup).not.toContain('class="full-card__acts"');
});
