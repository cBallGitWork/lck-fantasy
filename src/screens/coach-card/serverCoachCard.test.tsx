// @vitest-environment node
// The coach card on a deployment: whether he is yours comes from your open week (#1068).
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { reads, T1_COACH } from "../../server/card.fixture";
import type { CardRead } from "../../server/useCard";
import type { ServerWeek } from "../../server/week";
import { htmlAt, plain } from "../../testing/render";
import { WORDS } from "./words";

const server = vi.hoisted(() => ({ mine: null as unknown }));
vi.mock("../../server/useCard", () => ({
  useCardReads: (): CardRead => ({ account: null, state: "found", ...reads({ pick: T1_COACH, mine: server.mine as ServerWeek | null }) }),
}));

beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
afterAll(() => vi.unstubAllEnvs());

/** The card's keys, above its tabs. */
const keysIn = async () => {
  const markup = await htmlAt("/coach/t1");
  return plain(markup.slice(markup.indexOf('class="full-card__acts"'), markup.indexOf('class="full-card__body"')));
};

test("Sell for the coach in your nine", async () => {
  server.mine = { sells: [{ ...T1_COACH, paid: T1_COACH.won }], squad: { starters: [], bench: [] } };
  const keys = await keysIn();
  expect(keys).toContain(WORDS.transferOut);
  expect(keys).not.toContain(WORDS.transferIn);
});

test("Buy for a coach who isn't, and for a visitor, as on the player card", async () => {
  for (const mine of [{ sells: [], squad: { starters: [], bench: [] } }, null]) {
    server.mine = mine;
    const keys = await keysIn();
    expect(keys).toContain(WORDS.transferIn);
    expect(keys).not.toContain(WORDS.transferOut);
  }
});
