// @vitest-environment node
import { describe, expect, test } from "vitest";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { WORDS } from "./words";
import { cardKeysGo } from ".";

// The card's keys: which it shows, by where it opened and whose card it is, and where each goes.

describe("the Pick Team keys go on", () => {
  const goes = cardKeysGo("faker");

  test("Swap with bench to Pick Team with him tapped, Bdd framed with the swap mark to swap with him", async () => {
    expect(goes.swap).toBe("/pick-team?swap=faker");
    const markup = await htmlAt(goes.swap);
    expect(markup).toMatch(/starter-slot--tapped(?:(?!class="starter-slot ).)*Faker/);
    expect(markup.match(/starter-slot--bench starter-slot--swap/g)).toHaveLength(1);
    expect(markup).toMatch(/starter-slot--bench starter-slot--swap(?:(?!class="starter-slot ).)*Bdd(?:(?!class="starter-slot ).)*aria-label="Can swap"/);
  });

  test("Sell to Transfers with him already sold", async () => {
    expect(goes.transferOut).toBe("/transfers?sell=faker");
    // His slot is the dashed empty slot, ↺ to put him back (spec/12, A sold player's slot), the list on mids.
    const markup = await htmlAt(goes.transferOut);
    expect(markup).toContain('aria-label="Restore Faker"');
    expect(markup).toMatch(/aria-pressed="true"[^>]*>Mid</);
    expect(markup).not.toContain('aria-label="Sell Faker"');
  });
});

describe("the keys follow where the card opened (spec/12-pages.md:317; UI-262)", () => {
  const PICK_TEAM_ONLY = ["✓ Captain", "Make Captain", "Swap with bench", WORDS.transferOut];

  test("from Pick Team: Captain, Swap with bench and Sell", async () => {
    expectInOrder(plain(await htmlAt("/player/faker?from=pickTeam")), ["✓ Captain", "Swap with bench", WORDS.transferOut, "Compare ›"]);
  });

  test("from Points: Compare alone", async () => {
    const out = plain(await htmlAt("/player/faker?from=points"));
    expect(out).toContain("Compare ›");
    for (const key of [...PICK_TEAM_ONLY, WORDS.transferIn]) expect(out).not.toContain(key);
  });

  test("from Stats, the hub or any other page: Sell for one of your nine, never Pick Team's other keys (Craig, 1 Dec 2026, on #585)", async () => {
    for (const path of ["/player/faker", "/player/faker?from=stats"]) {
      const out = plain(await htmlAt(path));
      expectInOrder(out, [WORDS.transferOut, "Compare ›"]);
      for (const key of ["✓ Captain", "Make Captain", "Swap with bench", WORDS.transferIn]) expect(out).not.toContain(key);
    }
  });

  test("from any other page: Buy for a player not in your nine", async () => {
    const out = plain(await htmlAt("/player/chovy"));
    expectInOrder(out, [WORDS.transferIn, "Compare ›"]);
    for (const key of PICK_TEAM_ONLY) expect(out).not.toContain(key);
  });

  test("Buy opens Transfers on his role with him picked, nobody sold", async () => {
    expect(cardKeysGo("chovy").transferIn).toBe("/transfers?buy=chovy");
    const markup = await htmlAt("/transfers?buy=chovy");
    expect(markup).toMatch(/aria-pressed="true"[^>]*>Mid</);
    expect(markup).toContain('href="/player/chovy"');
    expect(markup).not.toContain('aria-label="Restore');
  });

  test("a player already in your nine opens Transfers as it always does", async () => {
    expect(await htmlAt("/transfers?buy=faker")).not.toContain('href="/player/faker"');
  });
});
