// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import lck from "../../data/lck/teams.json";
import lec from "../../data/lec/teams.json";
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

test("a team's bar is the team's colour, unseen by a screen reader; no bar for a team the data doesn't hold", () => {
  expect(html(<TeamBar team="T1" />)).toBe('<i class="team-bar" style="background:#E2012D" aria-hidden="true"></i>');
  // GEN's body is black and KRX's navy: the colour that stands for each is its kit's next.
  expect(html(<TeamBar team="GEN" />)).toContain("background:#AA8A00");
  expect(html(<TeamBar team="KRX" />)).toContain("background:#E4007F");
  expect(html(<TeamBar team="XYZ" />)).toBe("");
});

test("each team's colour is one of its shirt's three, and the approved pictures' own; BRO alone is its orange, as its green is too dark on the LCK's ground", () => {
  const drawn = readFileSync("docs/design/approved/shared.js", "utf8");
  for (const { code, colour, primary, secondary, accent } of [...lck.teams, ...lec.teams]) {
    expect([primary, secondary, accent], code).toContain(colour);
    if (code === "BRO") expect(colour).toBe("#F37021");
    else expect(drawn, code).toMatch(new RegExp(`\\b${code}: "${colour}"`));
  }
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

describe("the LEC's teams wear their own art (spec/16, The LEC)", () => {
  const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
  const art = (kind: "crests" | "shirts", team: string) => read(`data/lec/${kind}/${team}.svg`);
  /** A shirt's own paint: its crest, a drawing inside it, taken out, and each short hex written long. */
  const paint = (shirt: string) =>
    shirt.replace(/<svg x=.*?<\/svg>/s, "").replace(/#[0-9a-f]{3,6}\b/gi, (hex) => (hex.length === 4 ? hex.replace(/[^#]/g, "$&$&") : hex).toUpperCase());

  test.each(lec.teams.map(({ code }) => code))("%s's crest and shirt are the approved drawings, shown by the parts", (team) => {
    for (const kind of ["crests", "shirts"] as const) {
      const approved = read(`docs/design/approved/lec-${kind}/${kind}.html`).replace(/(<svg) width="\d+" height="\d+"/g, "$1");
      expect(approved, kind).toContain(art(kind, team).trimEnd());
    }
    expect(html(<Crest team={team} />)).toContain(`alt="${team} crest"`);
    expect(html(<Kit team={team} size="roleIcon" />)).toContain('<img class="kit"');
  });

  test.each(lec.teams)("$code's colours are its shirt's: the body, then two more it is painted in", ({ code, primary, secondary, accent }) => {
    const shirt = paint(art("shirts", code));
    // The body fills the shirt with one colour, or with a fade whose first colour is the team's.
    const body = shirt.match(/<g clip-path="url\(#s\d+-clip\)"><rect width="100" height="100" fill="([^"]+)"/)?.[1] ?? "";
    const fade = body.match(/^url\((#.+)\)$/)?.[1]?.slice(1);
    expect(fade ? shirt.split(`<linearGradient id="${fade}"`)[1]?.match(/stop-color="([^"]+)"/)?.[1] : body).toBe(primary);
    for (const colour of [secondary, accent]) expect(shirt).toMatch(new RegExp(`(fill|stroke|stop-color)="${colour}"`));
  });

  test("a team's bar takes its shirt's colour", () => {
    expect(html(<TeamBar team="FNC" />)).toContain("background:#FF5A00");
    expect(html(<TeamBar team="VIT" />)).toContain("background:#FFE500");
  });

  test("no team code is in two regions, so a code finds one team's art", () => {
    const codes = [...lck.teams, ...lec.teams].map(({ code }) => code);
    expect(new Set(codes).size).toBe(codes.length);
  });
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
  expect(css).toMatch(/\.hangul-banner \{[^}]*background: var\(--screen\);[^}]*color: var\(--plate-ink\);/);
});
