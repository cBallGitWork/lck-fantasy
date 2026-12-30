// @vitest-environment node
import { describe, expect, test } from "vitest";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { WORDS } from "./words";
import { cardFrom } from "../../paths";
import { cardKeysGo } from ".";

// The card's keys: which it shows, by where it opened and whose card it is, and where each goes.

describe("the Pick Team keys go on", () => {
  const goes = cardKeysGo("faker");

  test("Swap with bench to Pick Team with him tapped, Bdd lit to swap with him", async () => {
    expect(goes.swap).toBe("/pick-team?swap=faker");
    // Pick Team opens on Rift view on a first visit (spec/12).
    const markup = await htmlAt(goes.swap);
    expect(markup).toMatch(/week-rift__tile--tapped(?:(?!<li ).)*<b>Faker</);
    expect(markup.match(/rift-bench-row--swap/g)).toHaveLength(1);
  });

  test("Make Captain to Pick Team with him Captain and unsaved (Craig, 28 Dec 2026, on #766)", async () => {
    const zeus = cardKeysGo("zeus").captain;
    expect(zeus).toBe("/pick-team?captain=zeus");
    const markup = await htmlAt(zeus);
    const tileOf = (name: string) => markup.split("<li ").find((tile) => tile.includes(`<b>${name}</b>`))!.split("</li>")[0];
    expect(tileOf("Zeus")).toContain("captain-mark");
    expect(tileOf("Faker")).not.toContain("captain-mark");
    expect(plain(markup)).toContain("1 change");
  });

  test("Sell to Transfers with him already sold", async () => {
    expect(goes.transferOut).toBe("/transfers?sell=faker");
    // His slot is the dashed empty slot, `Put back` under it (spec/12, A sold player's slot), the list on mids.
    const markup = await htmlAt(goes.transferOut);
    expect(markup).toContain('aria-label="Put back Faker"');
    expect(markup).toMatch(/aria-pressed="true"[^>]*>(?:(?!<\/button>).)*<\/svg>Mid</);
    expect(markup).not.toContain('aria-label="Sell Faker"');
  });
});

describe("the keys follow where the card opened (spec/12-pages.md:317; UI-262)", () => {
  /** Captain as a state, in the markup; then the keys' words. */
  const CAPTAIN_STATE = "captain-state";
  const PICK_TEAM_ONLY = ["Make Captain", "Swap with bench", WORDS.transferOut];
  /** The act row's own markup, the tabs' tables left out: History's words are not its keys'. */
  const acts = (markup: string) => markup.slice(markup.indexOf('class="full-card__acts"'), markup.indexOf('class="full-card__body"'));

  test("from Pick Team: Captain as a state, then Swap with bench, Sell and Compare", async () => {
    const markup = await htmlAt("/player/faker?from=pickTeam");
    expect(acts(markup)).toContain(CAPTAIN_STATE);
    expectInOrder(plain(acts(markup)), ["Captain", "Swap with bench", WORDS.transferOut, "Compare ›"]);
  });

  test("from Points: Compare alone", async () => {
    const markup = acts(await htmlAt("/player/faker?from=points"));
    expect(plain(markup)).toContain("Compare ›");
    expect(markup).not.toContain(CAPTAIN_STATE);
    for (const key of [...PICK_TEAM_ONLY, WORDS.transferIn]) expect(plain(markup)).not.toContain(key);
  });

  test("from Stats, the hub or any other page: Sell for one of your nine, never Pick Team's other keys (Craig, 1 Dec 2026, on #585)", async () => {
    for (const path of ["/player/faker", "/player/faker?from=stats"]) {
      const markup = acts(await htmlAt(path));
      expectInOrder(plain(markup), [WORDS.transferOut, "Compare ›"]);
      expect(markup).not.toContain(CAPTAIN_STATE);
      for (const key of ["Make Captain", "Swap with bench", WORDS.transferIn]) expect(plain(markup)).not.toContain(key);
    }
  });

  test("from any other page: Buy for a player not in your nine", async () => {
    const markup = acts(await htmlAt("/player/chovy"));
    expectInOrder(plain(markup), [WORDS.transferIn, "Compare ›"]);
    expect(markup).not.toContain(CAPTAIN_STATE);
    for (const key of PICK_TEAM_ONLY) expect(plain(markup)).not.toContain(key);
  });

  test("Buy opens Transfers on his role with him picked, nobody sold", async () => {
    expect(cardKeysGo("chovy").transferIn).toBe("/transfers?buy=chovy");
    const markup = await htmlAt("/transfers?buy=chovy");
    expect(markup).toMatch(/aria-pressed="true"[^>]*>(?:(?!<\/button>).)*<\/svg>Mid</);
    expect(markup).toContain('href="/player/chovy"');
    expect(markup).not.toContain('aria-label="Restore');
  });

  test("from Stats, a manager with a team still goes to Transfers", () => {
    expect(cardKeysGo("chovy", cardFrom({ from: "stats" })).transferIn).toBe("/transfers?buy=chovy");
  });

  test("from Pick your squad: Buy, never Sell, even for one the last split's nine held (#1203)", async () => {
    for (const path of ["/player/chovy?from=createTeam", "/player/faker?from=createTeam"]) {
      const markup = acts(await htmlAt(path));
      expectInOrder(plain(markup), [WORDS.transferIn, "Compare ›"]);
      for (const key of PICK_TEAM_ONLY) expect(plain(markup), path).not.toContain(key);
    }
  });

  test("from Pick your squad, Buy goes back there on his role with his row framed (#1203)", async () => {
    const back = cardKeysGo("chovy", "createTeam").transferIn;
    expect(back).toBe("/create-team?buy=chovy");
    const markup = await htmlAt(back);
    expect(markup).toMatch(/role-strip__cell--on" aria-pressed="true">(?:(?!<\/button>).)*<\/svg>Mid</);
    expect(markup).toMatch(/player-table__row--shown"><a class="player-table__who" href="\/player\/chovy\?from=createTeam"/);
  });

  test("a player already in your nine opens Transfers as it always does", async () => {
    expect(await htmlAt("/transfers?buy=faker")).not.toContain('href="/player/faker"');
  });
});
