// @vitest-environment node
// Help on a deployment: each week's deadline is the server's, which moves with its first series (spec/10; #1058).
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { MS_PER_HOUR } from "../../../shared/time";
import { NOW } from "../../fixtures/week3";
import { PATHS } from "../../paths";
import { browserZone, NO_SIGN_IN } from "../../parts";
import { FALLBACK_ZONE } from "../../parts/text/time";
import { WORDS as PARTS_WORDS } from "../../parts/words";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { deadlineIn } from "./facts";
import { HELP_DATA } from "./index";

const server = vi.hoisted(() => ({ deadlines: undefined as unknown }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">) => (getFunctionName(query).endsWith(":seasonDeadlines") ? server.deadlines : undefined),
}));

beforeAll(() => {
  vi.stubEnv("VITE_CONVEX_URL", "https://flol.example");
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(NOW) });
});
afterAll(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

/** The Deadlines section alone. */
async function deadlinesRule() {
  const out = await htmlAt(`${PATHS.help}#deadlines`);
  return out.match(/<section id="deadlines".*?<\/section>/)?.[0] ?? "";
}

const inFile = HELP_DATA.deadlines!.map(({ week, deadline }) => ({ week, deadline: new Date(deadline).getTime() }));
const shown = (deadline: number, zone = browserZone()) => Object.values(deadlineIn(deadline, zone)).join(" ");

test("a visitor sees Week 4's deadline two hours earlier once its first series moves, and no longer the season file's", async () => {
  const week4 = inFile.find(({ week }) => week === 4)!.deadline;
  const moved = week4 - 2 * MS_PER_HOUR;
  server.deadlines = inFile.map((one) => (one.week === 4 ? { week: 4, deadline: moved } : one));
  const out = plain(await deadlinesRule());
  expectInOrder(out, ["Week 4", shown(moved)]);
  expect(out).not.toContain(shown(week4));
});

test("a manager who picked Seoul in Settings sees Help's deadlines in Seoul, and a zone that no longer exists in UTC (spec/12, Settings)", async () => {
  server.deadlines = inFile;
  const week4 = inFile.find(({ week }) => week === 4)!.deadline;
  const signedIn = (timeZone: string | null) => ({ ...NO_SIGN_IN, signedIn: true, timeZone });
  expect(plain(await htmlAt(`${PATHS.help}#deadlines`, signedIn("Asia/Seoul")))).toContain(shown(week4, "Asia/Seoul"));
  expect(plain(await htmlAt(`${PATHS.help}#deadlines`, signedIn("Mars/Olympus")))).toContain(shown(week4, FALLBACK_ZONE));
  expect(plain(await htmlAt(`${PATHS.help}#deadlines`, signedIn(null)))).toContain(shown(week4));
});

test("while the server's load it shows none of the season file's", async () => {
  server.deadlines = undefined;
  const out = await deadlinesRule();
  expect(out).toContain(`aria-label="${PARTS_WORDS.loading}"`);
  expect(plain(out)).not.toContain("Week 4");
});
