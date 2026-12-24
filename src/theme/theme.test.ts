// @vitest-environment node
import { readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, test } from "vitest";
import { filesUnder } from "../../tests/support/files";
import { game } from "./game";
import { leagues, type League } from "./league";
import { contrast } from "./contrast";
import { color, leagueOf, measure, size, themeCss, themeVars, tokensOf } from "./tokens";

const SRC = join(import.meta.dirname, "..");
const THEME = import.meta.dirname + sep;

const CODE = /\.(m?[jt]sx?|css)$/;
/** Every source file under src/, and those outside src/theme/, which may hold no colour or size. */
const SOURCES = filesUnder(SRC).filter((path) => CODE.test(path) && !/\.test\.[jt]sx?$/.test(path));
const OUTSIDE_THEME = SOURCES.filter((path) => !path.startsWith(THEME));

/** Code with its comments taken out, so a comment may say `40px` or cite issue #135. */
const uncomment = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
const code = (path: string) => uncomment(readFileSync(path, "utf8"));

const NAMED = ["white", "black", "red", "blue", "green", "gray", "grey", "gold", "navy", "teal", "silver", "orange", "yellow", "purple", "pink", "brown"];
const COLOUR_LITERAL = new RegExp(
  [
    // A hex colour as a CSS value or inside a string.
    String.raw`(?:["'\x60:\s(,])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b`,
    String.raw`\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix|color)\(`,
    // A named colour as a CSS value.
    String.raw`:\s*(?:[^;{}]*\s)?(?:${NAMED.join("|")})\s*[;}!]`,
  ].join("|"),
  "i",
);

const offenders = (pattern: RegExp) => OUTSIDE_THEME.filter((path) => pattern.test(code(path))).map((path) => relative(SRC, path));

test("nothing outside src/theme/ holds a colour", () => {
  expect(offenders(COLOUR_LITERAL)).toEqual([]);
});

test("the colour check catches hex, functions and names, but not an issue number", () => {
  const hasColour = (source: string) => COLOUR_LITERAL.test(uncomment(source));
  for (const bad of ["a { color: #fff; }", 'const c = "#C89B3C";', "a { color: oklch(0.7 0.1 80); }", "a { background: white; }", "a { color: color-mix(in srgb, red, blue); }"]) {
    expect(hasColour(bad)).toBe(true);
  }
  for (const fine of ["// Built for issue #133.", "/* #135 */", "a { color: var(--ink); }", "a { background: transparent; }", "a { color: currentColor; }", ".gold-rule { border: 0; }"]) {
    expect(hasColour(fine)).toBe(false);
  }
});

// A size in px, or a line height written as a bare number, outside the theme. SVG geometry in a
// viewBox's own units (`strokeWidth="44"`) is drawing, not a size, and is allowed.
const SIZE_LITERAL = /\b\d+(?:\.\d+)?px\b|line-height:\s*[\d.]+\s*[;}]|\/\s*[\d.]+\s+var\(--font/;

/** A media query can't read a token, so its width is written in each one, always `measure.phone` or `measure.narrow`. */
const MEDIA_WIDTH = /@media \(max-width: (\d+)px\)/g;

test("nothing outside src/theme/ holds a size", () => {
  const sized = OUTSIDE_THEME.filter((path) => SIZE_LITERAL.test(code(path).replace(MEDIA_WIDTH, ""))).map((path) => relative(SRC, path));
  expect(sized).toEqual([]);
  expect("a { width: 64px; }").toMatch(SIZE_LITERAL);
  expect("a { line-height: 1.3; }").toMatch(SIZE_LITERAL);
  expect("a { line-height: var(--lh-mid); }").not.toMatch(SIZE_LITERAL);
});

test("every media query is the phone's or the narrow window's, at the theme's widths", () => {
  const widths = SOURCES.flatMap((path) => [...code(path).matchAll(MEDIA_WIDTH)].map((m) => Number(m[1])));
  expect(widths.length).toBeGreaterThan(0);
  expect(new Set(widths)).toEqual(new Set([measure.phone, measure.narrow]));
});

test("every var(--name) the app uses is a token", () => {
  const tokens = new Set(themeVars().map(([name]) => name));
  const unknown = SOURCES.flatMap((path) =>
    [...code(path).matchAll(/var\((--[\w-]+)\s*[,)]/g)].map((m) => m[1] as string).filter((name) => !tokens.has(name)).map((name) => `${relative(SRC, path)}: ${name}`),
  );
  expect(unknown).toEqual([]);
});

const BASE = code(join(THEME, "base.css"));
const rule = (selector: string) => BASE.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^{]*\\{([^}]*)\\}`))?.[1] ?? "";

test("no type size is under the plate's smallest, so every tag is 12px", () => {
  expect(Math.min(...Object.values(size))).toBe(size.small);
  expect(size.small).toBe(12);
  const underSmallest = new RegExp(String.raw`\b${size.small - 1}px\b`);
  expect(SOURCES.filter((path) => underSmallest.test(code(path))).map((path) => relative(SRC, path))).toEqual([]);
  expect(themeCss()).not.toMatch(underSmallest);
});

test("a hover underline has one look, .hover-line: 1px, 4px below, and no page draws its own", () => {
  expect(rule(".hover-line:hover")).toContain("text-decoration-thickness: var(--m-rule)");
  expect(rule(".hover-line:hover")).toContain("text-underline-offset: var(--s-1)");
  expect(themeVars()).toContainEqual(["--m-rule", "1px"]);
  expect(themeVars()).toContainEqual(["--s-1", "4px"]);
  expect(offenders(/:hover[^{]*\{[^}]*text-decoration/)).toEqual([]);
});

test("a key that can't be pressed has one look, .key-off: mid on fill, no edge, and no part draws its own", () => {
  expect(rule(".key-off:disabled")).toMatch(/color: var\(--mid\);\s*background: var\(--fill\);\s*border-color: var\(--fill\);/);
  expect(offenders(/:disabled\s*[,{]/)).toEqual([]);
});

test("focus always shows: the 2px signal ring on every control, and no input hides it but Field's, whose box shows its focus (plate.md, Accessibility; UI-055)", () => {
  expect(rule(":focus-visible")).toContain("outline: var(--m-rule-heavy) solid var(--signal)");
  expect(offenders(/outline:\s*(?:none|0)\b/)).toEqual([join("parts", "controls", "Field.css")]);
});

test("a target drawn under 24px is hit at 24 or more: .hit-target grows its area around its middle (plate.md, Accessibility; UI-057)", () => {
  expect(rule(".hit-target::after")).toMatch(/min-width: var\(--m-target\);\s*min-height: var\(--m-target\);/);
  expect(themeVars()).toContainEqual(["--m-target", "24px"]);
  // Stats' sort heads, a Transfers tile's ×, Series' VOD (a ArrowLink), Points' `v HLE ›` and Home's `More ▾`.
  for (const [file, pattern] of [
    ["screens/stats/StatsPage.tsx", /className="stats__sort key-bare hit-target"/],
    ["screens/transfers/RiftSquad.tsx", /className="transfers__x hit-target"/],
    ["parts/controls/ArrowLink.tsx", /className="arrow-link hover-line hit-target"/],
    ["screens/points/PointsCard.tsx", /className="points__card-go hover-line hit-target"/],
    ["screens/home/StreamPanel.tsx", /className="home__picker-more key-bare quiet hit-target"/],
  ] as const) {
    expect(code(join(SRC, file)), file).toMatch(pattern);
  }
});

test("the links and tabs drawn under 24px on the desk are hit at 24 (plate.md, Accessibility; UI-057)", () => {
  // Fixtures (Home, Points, Pick Team), Star and Flop, Transfers' role tabs and names, the names on Stats,
  // Series, Following and Price changes, and Help's pager.
  for (const [file, pattern] of [
    ["parts/display/SeriesList.tsx", /className="series-list__go hover-line hit-target"/],
    ["screens/home/side.tsx", /className="hover-line hit-target"/],
    ["screens/transfers/PlayerList.tsx", /cx\("transfers__tab hit-target"/],
    ["screens/transfers/PlayerList.tsx", /className="key-bare hit-target" aria-pressed/],
    ["screens/stats/StatsPage.tsx", /className="stats__name hover-line hit-target"/],
    ["screens/series/Board.tsx", /<GoLink go=\{cardGo\(person.id, coach\)\} className="hit-target">/],
    ["screens/price-changes/PriceChangesPage.tsx", /className="price-changes__name hover-line hit-target"/],
    ["screens/help/HelpPage.tsx", /className="help__pager-link hit-target"/],
    ["screens/help/HelpPage.tsx", /className="help__pager-link help__pager-link--next hit-target"/],
  ] as const) {
    expect(code(join(SRC, file)), file).toMatch(pattern);
  }
  const following = code(join(SRC, "screens/following/FollowingView.tsx"));
  expect(following.match(/className="following__name hover-line hit-target"/g)).toHaveLength(2);
  const stats = code(join(SRC, "screens/stats/stats.css"));
  // A Stats name's hit area is clipped by no box round it but sideways, for its ellipsis.
  expect(stats).toMatch(/\.stats__lead \{[^}]*overflow-x: clip;/);
  expect(stats).toMatch(/\.stats__name \{[^}]*overflow-x: clip;/);
  // Stats' filters: the select fills its box's height, so all of it opens the list.
  expect(stats).toMatch(/\.stats__select \{[^}]*padding: 0 var\(--s-3\);/);
  expect(stats).toMatch(/\.stats__select-input \{[^}]*padding-block: var\(--s-2\);/);
});

const PAIRS = [
  ["text", "bg"],
  ["text", "paper"],
  ["text", "fill"],
  ["mid", "bg"],
  ["mid", "paper"],
  ["mid", "fill"],
  ["text", "band"],
  ["mid", "band"],
  ["ink", "band"],
  ["ink", "paper"],
  ["onInk", "ink"],
  ["up", "paper"],
  ["down", "paper"],
  ["rise", "paper"],
  ["fall", "paper"],
  ["over", "bg"],
  ["banner", "stage"],
  ["stageText", "stage"],
  ["onTilePlate", "tilePlate"],
  ["onHeadBand", "headBand"],
  ["bg", "add"],
  ["bg", "rise"],
] as const;

describe.each(Object.keys(leagues))("in the %s's colours", (name) => {
  const { color: theirs } = tokensOf(leagueOf(name));
  test.each(PAIRS)("%s reads on %s at 4.5:1 or more", (fg, bg) => {
    expect(contrast(theirs[fg], theirs[bg])).toBeGreaterThanOrEqual(4.5);
  });
});

test("every league's map has every key the LCK's has, and none of the game's", () => {
  const keysOf = (league: League) => Object.fromEntries(Object.entries(league).map(([group, values]) => [group, Object.keys(values).sort()]));
  for (const league of Object.values(leagues)) {
    expect(keysOf(league)).toEqual(keysOf(leagueOf("LCK")));
    expect(Object.keys(league.color).filter((key) => key in game.color)).toEqual([]);
  }
});

test("the type refuses a league map with a key missing or a key too many", () => {
  const lck = leagueOf("LCK");
  const { signal, ...short } = lck.color;
  // @ts-expect-error a colour missing: `signal`
  const missing: League = { ...lck, color: short };
  // @ts-expect-error a colour too many
  const extra: League = { ...lck, color: { ...lck.color, accent: signal } };
  expect([missing, extra]).toHaveLength(2);
});

test("a league with no map is an error, never another league's look", () => {
  expect(() => leagueOf("LPL")).toThrow(/No theme for the league LPL/);
});

test("the LEC draws in its approved colours (docs/design/approved/regions/lec.css; Craig, 29 Nov 2026)", () => {
  const css = readFileSync(join(SRC, "../docs/design/approved/regions/lec.css"), "utf8");
  // The picture's names for the tokens the app names by their job.
  const APP_NAME: Record<string, string> = { gold: "ink", "on-gold": "on-ink", wordmark: "ink" };
  const approved = [...css.matchAll(/--([\w-]+): (#[0-9A-F]{6})/g)].map(([, name = "", value = ""]) => [`--${APP_NAME[name] ?? name}`, value]);
  expect(approved).toHaveLength(14);
  const drawn = themeVars(tokensOf(leagueOf("LEC")));
  for (const token of approved) expect(drawn).toContainEqual(token);
});

/** Every rule that fills with the title band's colour sets its words' colour with it: the LEC's band is teal, its words dark. */
test("words on a title band are drawn in the band's own word colour", () => {
  const bare = SOURCES.filter((path) => path.endsWith(".css")).flatMap((path) =>
    [...code(path).matchAll(/([^{}]+)\{([^}]*background: var\(--head-band\)[^}]*)\}/g)].filter(([, , body = ""]) => !body.includes("color: var(--on-head-band)")).map(([, selector = ""]) => selector.trim()),
  );
  expect(bare).toEqual([]);
});

/** The colour a rule in a stylesheet draws a property with, from its token: `border: … var(--mid)` gives mid's hex. */
function colourIn(css: string, selector: string, property: string): string {
  const body = css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";
  const name = body.match(new RegExp(`(?:^|;|\\s)${property}:[^;]*(var\\(--[\\w-]+\\))\\s*;`))?.[1]?.slice(4, -1);
  const value = themeVars().find(([token]) => token === name)?.[1];
  if (!value) throw new Error(`${selector} draws no colour token for ${property}`);
  return value;
}

test("a search field's edge reads at 3:1 or more on its ground (WCAG 1.4.11)", () => {
  expect(contrast(colourIn(BASE, 'input[type="search"]', "border"), color.paper)).toBeGreaterThanOrEqual(3);
});

test("a dimmed tile is darkened, never faded, so the map can't show through it", () => {
  const tile = code(join(SRC, "rift", "Tile.css"));
  expect(tile).toContain(".tile--dim {\n  filter: saturate(var(--opacity-dim-colour)) brightness(var(--opacity-dim));\n}");
  expect(tile).not.toMatch(/\.tile--dim[^{]*\{[^}]*opacity:/);
});

test("a tile's card is solid, never see-through", () => {
  expect(color.tileCard).toMatch(/^#[0-9A-F]{6}$/i);
});

test("the plate's colour roles all stay as tokens", () => {
  const names = themeVars().map(([name]) => name);
  for (const role of ["ink", "mid", "soft", "line", "fill", "bg", "paper", "rise", "fall", "banner", "stage"]) {
    expect(names).toContain(`--${role}`);
  }
  expect(themeCss()).toMatch(/^:root\{--bg:#0A1226;/);
});

test("a stream's frame shape is a token", () => {
  expect(themeVars()).toContainEqual(["--ratio-stream", "16 / 9"]);
});
