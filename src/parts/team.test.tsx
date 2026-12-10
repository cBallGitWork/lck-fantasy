// @vitest-environment node
import { expect, test } from "vitest";
import { TEAMS } from "../fixtures/week3";
import { cssFile } from "../testing/css";
import { html, text } from "../testing/render";
import { contrast } from "../theme/contrast";
import { themeVars } from "../theme/tokens";
import { Crest, HangulBanner, Kit, TeamBar, teamBanner, TeamCode } from ".";

test("every LCK team has its crest; a team without one shows its code in a dashed box", () => {
  for (const team of Object.keys(TEAMS)) {
    expect(html(<Crest team={team} />)).toMatch(new RegExp(`<img[^>]+src="[^"]+"[^>]+alt="${team} crest"`));
  }
  expect(html(<Crest team="T1" size="cardHead" />)).toContain("width:var(--m-card-head)");
  expect(text(<Crest team="XYZ" />)).toBe("XYZ");
});

test("a team's bar is its kit's first colour that shows on the ground, unseen by a screen reader; no bar for a team with no kit", () => {
  expect(html(<TeamBar team="T1" />)).toBe('<i class="team-bar" style="background:#E2012D" aria-hidden="true"></i>');
  // GEN's body is black and KRX's navy: each takes its kit's next colour.
  expect(html(<TeamBar team="GEN" />)).toContain("background:#AA8A00");
  expect(html(<TeamBar team="KRX" />)).toContain("background:#E4007F");
  expect(html(<TeamBar team="XYZ" />)).toBe("");
});

test("a team's code follows its bar in the team's colour, 4px wide, or Transfers' 6px", () => {
  expect(html(<TeamCode team="T1" />)).toBe('<i class="team-bar" style="background:#E2012D" aria-hidden="true"></i>T1');
  expect(html(<TeamCode team="T1" wide />)).toBe('<i class="team-bar team-bar--wide" style="background:#E2012D" aria-hidden="true"></i>T1');
  const css = cssFile(import.meta.dirname, "display/TeamBar.css");
  expect(css).toMatch(/\.team-bar \{[^}]*width: var\(--s-1\);/);
  expect(css).toMatch(/\.team-bar--wide \{[^}]*width: var\(--m-team-bar-wide\);/);
  expect(themeVars()).toContainEqual(["--s-1", "4px"]);
  expect(themeVars()).toContainEqual(["--m-team-bar-wide", "6px"]);
});

test("a kit is its team's drawn shirt at a measure, unseen by a screen reader; nothing for a team with no kit", () => {
  const kit = html(<Kit team="T1" size="roleIcon" />);
  expect(kit).toMatch(/<img class="kit" src="[^"]*T1[^"]*\.svg" alt=""/);
  expect(kit).toContain("width:var(--m-role-icon);height:var(--m-role-icon)");
  expect(html(<Kit team="XYZ" size="roleIcon" />)).toBe("");
});

test("a hangul banner wears its team's kit: the body as ground, the kit colour that reads best as words, the other as its rule (spec/13-korean-touches.md:62-68)", () => {
  expect(html(<HangulBanner hangul="바론 스틸 FC" team="T1" />)).toBe(
    '<span class="hangul-banner" lang="ko" style="background:#E2012D;color:#FFFFFF;border-bottom-color:#111111">바론 스틸 FC</span>',
  );
  // Every team's words read on its ground as large text must (WCAG 2.2, 3:1).
  for (const team of Object.keys(TEAMS)) {
    const banner = teamBanner(team);
    expect(banner, team).toBeDefined();
    expect(contrast(banner!.words, banner!.ground), team).toBeGreaterThanOrEqual(3);
  }
  // A team the data doesn't hold keeps the banner's own gold on the stage, from its CSS.
  expect(html(<HangulBanner hangul="바론 스틸 FC" team="XYZ" />)).toBe('<span class="hangul-banner" lang="ko">바론 스틸 FC</span>');
  const css = cssFile(import.meta.dirname, "display/HangulBanner.css");
  expect(css).toMatch(/\.hangul-banner \{[^}]*background: var\(--stage\);[^}]*color: var\(--banner\);/);
});
