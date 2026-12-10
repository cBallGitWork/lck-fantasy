// @vitest-environment node
import { describe, expect, test } from "vitest";
import teams from "../../data/lck/teams.json";
import { MANAGER, TEAMS } from "../fixtures/week3";
import { PATHS, profileGo, pathTo } from "../paths";
import { html, htmlAt } from "../testing/render";
import { contrast } from "../theme/contrast";
import { bannerColours, HangulBanner } from ".";

/** The style React writes for a team's banner. */
const styleOf = (team: string) => {
  const c = bannerColours(team);
  return `style="background:${c?.ground};color:${c?.ink};border-bottom-color:${c?.rule}"`;
};

describe("the hangul banner in the favourite team's colours (spec/13, Hangul banner; UI-350)", () => {
  test("every LCK team's banner is its kit's body, its pattern as the rule, with hangul that reads at title size", () => {
    for (const team of teams.teams) {
      const c = bannerColours(team.code);
      expect(c?.ground, team.code).toBe(team.primary);
      expect(c?.rule, team.code).toBe(team.secondary);
      expect(contrast(c?.ink ?? "", team.primary), team.code).toBeGreaterThanOrEqual(3);
    }
    expect(Object.keys(TEAMS).every((code) => bannerColours(code))).toBe(true);
  });

  test("T1's is white hangul on T1 red", () => {
    expect(bannerColours("T1")).toEqual({ ground: "#E2012D", ink: "#FFFFFF", rule: "#111111" });
    expect(html(<HangulBanner hangul={MANAGER.hangul} team="T1" />)).toBe(`<span class="hangul-banner" lang="ko" ${styleOf("T1")}>바론 스틸 FC</span>`);
  });

  test("a favourite team with no kit is a broken feed, said, never a grey banner", () => {
    expect(() => html(<HangulBanner hangul="한글" team="XYZ" />)).toThrow('No kit colours for the favourite team "XYZ"');
  });

  test("Home shows 바론 스틸 FC as a banner in T1's colours, not grey text", async () => {
    const home = await htmlAt(PATHS.home);
    expect(home).toContain(`<span class="hangul-banner" lang="ko" ${styleOf(MANAGER.favouriteTeam)}>${MANAGER.hangul}</span>`);
    expect(home).not.toContain("page-head__hangul");
  });

  test("the profile shows the manager's banner in their favourite team's colours", async () => {
    // Minji supports GEN: her leagues list GEN supporters.
    expect(await htmlAt(pathTo(profileGo("minji")))).toContain(`<span class="hangul-banner" lang="ko" ${styleOf("GEN")}>쵸비는 바로 거기 있었다</span>`);
  });
});
