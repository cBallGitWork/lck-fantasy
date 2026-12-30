import { afterEach, describe, expect, test, vi } from "vitest";
import { OE_2026_GAMES } from "../../tests/support/oe2026";
import { OE_LEC_2026_GAMES } from "../../tests/support/oeLec";
import { SPEC_PLAYER_TABLE } from "../scoring/scoring.fixture";
import { championName, FEED_CHAMPION_IDS } from "./champions";
import { LIVE_WINDOWS } from "./fixtures/live.fixture";
import { readWindow } from "./liveWindow";

const logged = () => vi.spyOn(console, "error").mockImplementation(() => {});
afterEach(() => vi.restoreAllMocks());

describe("championName", () => {
  test("the recorded window reads Xin Zhao and Renata Glasc, as the settled stats do", () => {
    const reading = readWindow(null, LIVE_WINDOWS.beforeFirstBlood, SPEC_PLAYER_TABLE.goldLeadAt.atMinutes);
    const champions = reading.players.map((p) => p.champion);
    expect(champions).toContain("Xin Zhao");
    expect(champions).toContain("Renata Glasc");
    expect(champions).not.toContain("XinZhao");
    expect(champions).not.toContain("Renata");
  });

  test.each([
    ["LCK", OE_2026_GAMES],
    ["LEC", OE_LEC_2026_GAMES],
  ])("every champion in the %s's 2026 file is reached from a feed id, and passes untouched as it is", (_, games) => {
    const log = logged();
    const reached = new Set(FEED_CHAMPION_IDS.map(championName));
    const champions = [...new Set(games.flatMap((game) => game.players.map((p) => p.champion)))];
    expect(champions.filter((name) => !reached.has(name))).toEqual([]);
    expect(champions.filter((name) => championName(name) !== name)).toEqual([]);
    expect(log).not.toHaveBeenCalled();
  });

  test("an id it doesn't know shows as it came, and is logged", () => {
    const log = logged();
    expect(championName("NoSuchChampion")).toBe("NoSuchChampion");
    expect(log).toHaveBeenCalledOnce();
  });
});
