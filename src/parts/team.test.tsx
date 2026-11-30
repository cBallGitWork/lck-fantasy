// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { TEAMS } from "../fixtures/week3";
import { html, text } from "../testing/render";
import { themeVars } from "../theme/tokens";
import { Crest, Kit, TeamBar, TeamCode } from ".";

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
  const css = readFileSync(join(import.meta.dirname, "display/TeamBar.css"), "utf8");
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
