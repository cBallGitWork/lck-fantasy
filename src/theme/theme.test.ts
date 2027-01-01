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
  for (const fine of ["// Built for issue #133.", "/* #135 */", "a { color: var(--act); }", "a { background: transparent; }", "a { color: currentColor; }", ".gold-rule { border: 0; }"]) {
    expect(hasColour(fine)).toBe(false);
  }
});

// A size in px, or a line height written as a bare number, outside the theme. SVG geometry in a
// viewBox's own units (`strokeWidth="44"`) is drawing, not a size, and is allowed.
const SIZE_LITERAL = /\b\d+(?:\.\d+)?px\b|line-height:\s*[\d.]+\s*[;}]|\/\s*[\d.]+\s+var\(--font/;

/** A media query can't read a token, so its width is written in each one, always `measure.phone`, `measure.narrow` or `measure.barWrap`. */
const MEDIA_WIDTH = /@media \(max-width: (\d+)px\)/g;

test("nothing outside src/theme/ holds a size", () => {
  const sized = OUTSIDE_THEME.filter((path) => SIZE_LITERAL.test(code(path).replace(MEDIA_WIDTH, ""))).map((path) => relative(SRC, path));
  expect(sized).toEqual([]);
  expect("a { width: 64px; }").toMatch(SIZE_LITERAL);
  expect("a { line-height: 1.3; }").toMatch(SIZE_LITERAL);
  expect("a { line-height: var(--lh-mid); }").not.toMatch(SIZE_LITERAL);
});

test("every media query is the phone's, the narrow window's or the wrapped top bar's, at the theme's widths", () => {
  const widths = SOURCES.flatMap((path) => [...code(path).matchAll(MEDIA_WIDTH)].map((m) => Number(m[1])));
  expect(widths.length).toBeGreaterThan(0);
  expect(new Set(widths)).toEqual(new Set([measure.phone, measure.narrow, measure.barWrap]));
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

test("a hover underline has one look, .hover-line: 1px, 4px below, and no page draws its own; a link's own rule turns to its words' colour", () => {
  expect(rule(".hover-line:hover")).toContain("text-decoration-thickness: var(--m-rule)");
  expect(rule(".hover-line:hover")).toContain("text-underline-offset: var(--s-1)");
  expect(themeVars()).toContainEqual(["--m-rule", "1px"]);
  expect(themeVars()).toContainEqual(["--s-1", "4px"]);
  expect(offenders(/:hover[^{]*\{[^}]*text-decoration/)).toEqual([join("parts", "controls", "ArrowLink.css")]);
  expect(code(join(SRC, "parts", "controls", "ArrowLink.css"))).toMatch(/text-decoration-color: var\(--act\);\s*text-decoration-thickness: var\(--m-rule-heavy\);/);
});

test("a small-capitals label on its own words has one look, .caps-label, and no page writes it out", () => {
  const look = ["font-size: var(--size-label)", "font-weight: var(--w-heavy)", "line-height: var(--lh-tight)", "text-transform: uppercase"];
  const drawn = SOURCES.filter((path) => path.endsWith(".css")).flatMap((path) =>
    [...code(path).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map(([, selector = "", body = ""]) => ({ selector: selector.trim(), lines: body.split(";").map((line) => line.trim()).filter((line) => line && line !== "white-space: nowrap") }))
      .filter(({ lines }) => lines.length === look.length && look.every((line) => lines.includes(line)))
      .map(({ selector }) => `${relative(SRC, path)} ${selector}`),
  );
  expect(drawn).toEqual(["theme/base.css .caps-label"]);
});

test("a page's own label class never stands without .caps-label where that gives it its look, so no label is drawn in body text", () => {
  const names = SOURCES.filter((path) => path.endsWith(".tsx") && !path.endsWith(".test.tsx")).flatMap((path) => [...code(path).matchAll(/className="([^"]*)"/g)].map((m) => (m[1] as string).split(" ")));
  const looked = new Set(names.filter((all) => all.includes("caps-label")).flatMap((all) => all.filter((name) => name.endsWith("__label"))));
  expect(looked).toContain("series__label");
  expect(names.filter((all) => !all.includes("caps-label") && all.some((name) => looked.has(name)))).toEqual([]);
});

test("a key that can't be pressed has one look, .key-off: grey words and a grey line with no fill, and no part draws its own", () => {
  expect(rule(".key-off:disabled")).toMatch(/color: var\(--off-ink\);\s*background: none;\s*border-color: var\(--rule\);/);
  expect(offenders(/:disabled\s*[,{]/)).toEqual([]);
});

test("focus always shows: the 2px ink ring on every control, and no input hides it but Field's, whose box shows its focus, and the sign-up windows' team name, whose line thickens (plate.md, Accessibility; UI-055)", () => {
  expect(rule(":focus-visible")).toContain("outline: var(--m-rule-heavy) solid var(--ink)");
  expect(offenders(/outline:\s*(?:none|0)\b/)).toEqual([join("parts", "controls", "Field.css"), join("screens", "pick-team-signed-out", "sign-up.css")]);
});

test("a page's title, focused by the code for a screen reader, draws no ring (plate.md, Accessibility)", () => {
  expect(rule("h1:focus-visible")).toContain("outline: none");
});

test("a target drawn under 24px is hit at 24 or more: .hit-target grows its area around its middle (plate.md, Accessibility; UI-057)", () => {
  expect(rule(".hit-target::after")).toMatch(/min-width: var\(--m-target\);\s*min-height: var\(--m-target\);/);
  expect(themeVars()).toContainEqual(["--m-target", "24px"]);
  // Stats' sort heads, Series' VOD (a ArrowLink) and Home's `More ▾`. Transfers draws no key under 24 (its own tests).
  for (const [file, pattern] of [
    ["screens/stats/StatsPage.tsx", /className="stats__sort key-bare hit-target"/],
    ["parts/controls/ArrowLink.tsx", /className="arrow-link hit-target"/],
    ["screens/home/StreamPanel.tsx", /className="home__picker-more key-bare quiet hit-target"/],
  ] as const) {
    expect(code(join(SRC, file)), file).toMatch(pattern);
  }
  // Points' `v HLE ›` is its series' whole head, a row 44 tall on every width.
  expect(code(join(SRC, "screens/points/PointsSeries.tsx"))).toMatch(/<GoLink go=\{seriesGo\(s\.id\)\} className="points__series-head">/);
  expect(code(join(SRC, "screens/points/PointsSeries.css"))).toMatch(/\.points__series-head \{[^}]*height: var\(--m-target-phone\);/);
  expect(themeVars()).toContainEqual(["--m-target-phone", "44px"]);
});

test("the links and tabs drawn under 24px on the desk are hit at 24 (plate.md, Accessibility; UI-057)", () => {
  // Fixtures (Home, Points, Pick Team), Star and Flop, the names on Stats,
  // Series, Following and Price changes, and Help's pager.
  for (const [file, pattern] of [
    ["screens/home/columns.tsx", /className="home__feed-key arrow-link key-bare hit-target"/],
    ["screens/stats/StatsPage.tsx", /className="stats__name hover-line hit-target"/],
    ["screens/series/Board.tsx", /<GoLink go=\{cardGo\(person.id, coach\)\} className="hit-target series__chip"/],
    ["screens/price-changes/PriceChangesPage.tsx", /className="price-changes__name hover-line hit-target"/],
    ["screens/help/HelpPage.tsx", /className="help__pager-link hit-target"/],
    ["screens/help/HelpPage.tsx", /className="help__pager-link help__pager-link--next hit-target"/],
  ] as const) {
    expect(code(join(SRC, file)), file).toMatch(pattern);
  }
  const following = code(join(SRC, "screens/following/Who.tsx"));
  expect(following.match(/className="following__name hover-line hit-target"/g)).toHaveLength(1);
  // A Stats name's hit area is clipped by no box round it: its list's rows clip nothing.
  expect(code(join(SRC, "screens/stats/list.css"))).not.toMatch(/overflow/);
  // Stats' filters: the select fills its key's height, so all of it opens the list.
  const statsFilters = code(join(SRC, "screens/stats/filters.css"));
  expect(statsFilters).toMatch(/\.stats__key \{[^}]*height: var\(--m-target-phone\);/);
  expect(statsFilters).toMatch(/\.stats__key-input \{[^}]*align-self: stretch;/);
});

/** A colour's solid stops: one for a flat colour, each end for a ground that runs between two. */
const stops = (value: string) => value.match(/#[0-9A-F]{6}/gi) ?? [];

/** Words on their ground, each at 4.5:1 or more; a ground that runs between two colours is read at both ends. */
const PAIRS = [
  ["ink", "ground"],
  ["quiet", "ground"],
  ["onInk", "ink"],
  ["actInk", "act"],
  ["plateInk", "plate"],
  ["plateQuiet", "plate"],
  ["warn", "plate"],
  ["alert", "ground"],
  ["up", "chip"],
  ["down", "chip"],
  ["star", "chip"],
  ["litInk", "lit"],
  ["captainInk", "captain"],
  ["warnInk", "warn"],
  ["buffInk", "buffRemake"],
  ["buffInk", "buffLimitless"],
  ["buffInk", "buffCaptain"],
  ["cheerInk", "cheer"],
  ["cheerInk", "jeer"],
  ["plateInk", "screen"],
  ["bandInk", "band"],
] as const;

describe.each(Object.keys(leagues))("in the %s's colours", (name) => {
  const { color: theirs } = tokensOf(leagueOf(name));
  test.each(PAIRS)("%s reads on %s at 4.5:1 or more", (fg, bg) => {
    for (const ground of stops(theirs[bg])) expect(contrast(theirs[fg], ground)).toBeGreaterThanOrEqual(4.5);
  });
  test.each([["lower", 0], ["lowerFar", -1]] as const)("%s, a pair's lower figure in Compare, is bold and 22px, so it reads on its side of the ground at 3:1 or more", (fg, side) => {
    const [r, g, b, alpha] = [...theirs[fg].matchAll(/[\d.]+/g)].map(Number) as [number, number, number, number];
    const ground = stops(theirs.ground).at(side)!;
    const mixed = [r, g, b].map((ink, i) => Math.round(ink * alpha + parseInt(ground.slice(1 + 2 * i, 3 + 2 * i), 16) * (1 - alpha)).toString(16).padStart(2, "0"));
    expect(contrast(`#${mixed.join("")}`, ground)).toBeGreaterThanOrEqual(3);
  });
  test.each([["lowerHead", 0], ["lowerHeadFar", -1]] as const)("%s, the lower Season in Compare's head, reads at 3:1 or more on its side of the ground and on the backdrop over it", (fg, side) => {
    const ground = stops(theirs.ground).at(side)!;
    const toneA = laidOver(theirs.motifA, ground);
    for (const under of [ground, toneA, laidOver(theirs.motifB, ground), laidOver(theirs.motifB, toneA)]) expect(contrast(laidOver(theirs[fg], under), under)).toBeGreaterThanOrEqual(3);
  });
  test("the focus ring, drawn in ink, shows on the ground at 3:1 or more (WCAG 1.4.11)", () => {
    for (const ground of stops(theirs.ground)) expect(contrast(theirs.ink, ground)).toBeGreaterThanOrEqual(3);
  });
});

/** A colour laid over a solid one, as a hex: a solid colour is itself, a tint (`rgba(…, 0.1)`) is mixed by its share. */
function laidOver(colour: string, under: string): string {
  const tint = colour.match(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/);
  if (!tint) return colour;
  const share = Number(tint[4]);
  const mixed = [1, 3, 5].map((at, i) => Math.round(Number(tint[i + 1]) * share + parseInt(under.slice(at, at + 2), 16) * (1 - share)));
  return `#${mixed.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/** Inside a player's week on Points the quiet figures sit on the quiet tint, where the LEC's paler navy falls short (approved/points/, What binds 16). */
describe.each(Object.keys(leagues))("in the %s's colours, on the quiet tint", (name) => {
  const { color: theirs } = tokensOf(leagueOf(name));
  test("a figure that doesn't count reads at 4.5:1 or more, at each end of the ground", () => {
    for (const ground of stops(theirs.ground)) {
      const tint = laidOver(theirs.bar, ground);
      expect(contrast(laidOver(theirs.offOnBar, tint), tint)).toBeGreaterThanOrEqual(4.5);
    }
  });
  test("words on a group's strip read at 4.5:1 or more, at each end of the ground", () => {
    for (const ground of stops(theirs.ground)) {
      const strip = laidOver(theirs.strip, ground);
      expect(contrast(theirs.ink, strip)).toBeGreaterThanOrEqual(4.5);
    }
    // The LEC's quiet navy falls short there, so quiet words on a strip are drawn in ink.
    expect(code(join(SRC, "parts/frame/Band.css"))).toMatch(/\.strip \{\s*--quiet: var\(--ink\);/);
  });
  test("a win's letter on its green square and a loss's on its red read at 4.5:1 or more (approved/points/, What binds 23)", () => {
    const css = code(join(SRC, "parts/display/ResultSquare.css"));
    expect(css.match(/\.result-square \{([^}]*)\}/)![1]).toMatch(/background: var\(--down\);\s*color: var\(--chip\);/);
    expect(css.match(/\.result-square--won \{([^}]*)\}/)![1]!.trim()).toBe("background: var(--up);");
    for (const fill of [theirs.up, theirs.down]) expect(contrast(theirs.chip, fill)).toBeGreaterThanOrEqual(4.5);
  });
  test("the quiet square is never white", () => {
    expect(theirs.seriesSquare.toUpperCase()).not.toBe("#FFFFFF");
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
  const { act, ...short } = lck.color;
  // @ts-expect-error a colour missing: `act`
  const missing: League = { ...lck, color: short };
  // @ts-expect-error a colour too many
  const extra: League = { ...lck, color: { ...lck.color, accent: act } };
  expect([missing, extra]).toHaveLength(2);
});

test("a league with no map is an error, never another league's look", () => {
  expect(() => leagueOf("LPL")).toThrow(/No theme for the league LPL/);
});

/** The plate's Colour table: each job's CSS name, then its value in the LCK and in the LEC. */
function plateColours(): { name: string; lck: string; lec: string }[] {
  const plate = readFileSync(join(SRC, "../docs/design/plate.md"), "utf8");
  const table = plate.slice(plate.indexOf("## Colour"), plate.indexOf("## Parts"));
  return [...table.matchAll(/^\| ((?:`--[\w-]+`(?:, )?)+) \| ([^|]+) \| ([^|]+) \|/gm)].flatMap(([, names = "", lck = "", lec = ""]) => {
    const each = (cell: string) => cell.split(",").map((value) => value.trim());
    return [...names.matchAll(/`(--[\w-]+)`/g)].map(([, name = ""], i) => ({ name, lck: each(lck)[i] ?? each(lck)[0]!, lec: each(lec)[i] ?? each(lec)[0]! }));
  });
}

test("each league draws in the plate's colours, job for job (docs/design/plate.md, Colour)", () => {
  const rows = plateColours();
  expect(rows.length).toBeGreaterThanOrEqual(24);
  for (const [league, column] of [["LCK", "lck"], ["LEC", "lec"]] as const) {
    const drawn = Object.fromEntries(themeVars(tokensOf(leagueOf(league))));
    for (const row of rows) {
      // A tint (`navy at 10%`) is written in words: its token must exist; a solid colour must match.
      expect(drawn[row.name], `${row.name} in the ${league}`).toBeDefined();
      for (const hex of stops(row[column])) expect(drawn[row.name], `${row.name} in the ${league}`).toContain(hex);
    }
  }
});

/** True where every element wearing the class wears `on-plate` too, which sets those inks. */
const wearsPlate = (selector: string) => {
  const worn = SOURCES.filter((path) => path.endsWith(".tsx")).flatMap((path) => [...code(path).matchAll(new RegExp(`"${selector.trim().slice(1)}\\b[^"]*"`, "g"))].map(([classes]) => classes));
  return worn.length > 0 && worn.every((classes) => / on-plate\b/.test(classes));
};

/** A rule that fills with the dark plate or the screen points `--ink` and `--quiet` at the plate's own, so the words inside it read in both regions: the LEC's ink is navy, as its plate is. */
test("words on the dark plate are drawn in the plate's own word colours", () => {
  const bare = SOURCES.filter((path) => path.endsWith(".css")).flatMap((path) =>
    [...code(path).matchAll(/([^{}]+)\{([^}]*background(?:-color)?: var\(--(?:plate|screen)\)[^}]*)\}/g)].filter(([, , body = ""]) => !["--ink: var(--plate-ink)", "--on-ink: var(--plate)", "--quiet: var(--plate-quiet)"].every((line) => body.includes(line)) || !/[^-\w]color:/.test(body)).map(([, selector = ""]) => selector.trim()),
  );
  expect(bare.filter((selector) => !wearsPlate(selector))).toEqual([]);
});

/** A fill takes its own word colour: ink's is `on-ink`, the act colour's is `act-ink`. In the LEC ink and `act-ink` are the same navy, so the wrong one hides the words. */
test("words on a fill of ink or of the act colour are drawn in that fill's own word colour", () => {
  const wrong = SOURCES.filter((path) => path.endsWith(".css")).flatMap((path) =>
    [...code(path).matchAll(/([^{}]+)\{([^}]*)\}/g)]
      .filter(([, , body = ""]) => (/background(?:-color)?: var\(--ink\)/.test(body) && /[^-\w]color: var\(--act-ink\)/.test(body)) || (/background(?:-color)?: var\(--act\)/.test(body) && /[^-\w]color: var\(--on-ink\)/.test(body)))
      .map(([, selector = ""]) => selector.trim()),
  );
  expect(wrong).toEqual([]);
});

/** Words in green or red are a rise and a fall, always on the flat chip, so they keep their contrast on either ground (plate.md, Colour). */
test("words in green or red sit on a ground of their own, never straight on the page", () => {
  const bare = SOURCES.filter((path) => path.endsWith(".css")).flatMap((path) =>
    [...code(path).matchAll(/([^{}]+)\{([^}]*[^-\w]color: var\(--(?:up|down)\)[^}]*)\}/g)].filter(([, selector = "", body = ""]) => !body.includes("background") && !selector.includes("fact-mark") && !/^\s*\.(rise|fall|rank-up|rank-down)\s*$/.test(selector)).map(([, selector = ""]) => selector.trim()),
  );
  expect(bare.filter((selector) => !wearsPlate(selector))).toEqual([]);
});

/** The colour a rule in a stylesheet draws a property with, from its token: `border: … var(--quiet)` gives mid's hex. */
function colourIn(css: string, selector: string, property: string): string {
  const body = css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";
  const name = body.match(new RegExp(`(?:^|;|\\s)${property}:[^;]*(var\\(--[\\w-]+\\))\\s*;`))?.[1]?.slice(4, -1);
  const value = themeVars().find(([token]) => token === name)?.[1];
  if (!value) throw new Error(`${selector} draws no colour token for ${property}`);
  return value;
}

test("a search field's edge reads at 3:1 or more on its ground (WCAG 1.4.11)", () => {
  for (const ground of stops(color.ground)) expect(contrast(colourIn(BASE, 'input[type="search"]', "border"), ground)).toBeGreaterThanOrEqual(3);
});

test("the plate's colour jobs are all tokens, and the page's ground leads them", () => {
  const names = themeVars().map(([name]) => name);
  for (const job of ["ground", "ink", "quiet", "bar", "rule", "act", "act-ink", "plate", "chip", "up", "down", "star", "lit", "lit-ink", "captain", "warn", "disc"]) {
    expect(names).toContain(`--${job}`);
  }
  expect(themeCss()).toMatch(/^:root\{--ground:#1B1730;/);
});

test("the two faces are Pretendard and Unbounded, and figures line up without a third (plate.md, Type)", () => {
  const drawn = Object.fromEntries(themeVars());
  expect(drawn["--font-sans"]).toMatch(/^"Pretendard Variable"/);
  expect(drawn["--font-display"]).toMatch(/^"Unbounded Variable"/);
  expect(Object.keys(drawn).filter((name) => name.startsWith("--font-"))).toHaveLength(2);
  expect(rule("body")).toContain("font-variant-numeric: tabular-nums");
});

test("a stream's frame shape is a token", () => {
  expect(themeVars()).toContainEqual(["--ratio-stream", "16 / 9"]);
});

test("an off key's words are quieter by weight in the LEC, where off ink is nearly full ink (approved/front-door/, What binds 19)", () => {
  const off = (name: string) => themeVars(tokensOf(leagueOf(name))).find(([token]) => token === "--w-off")?.[1];
  expect([off("LCK"), off("LEC")]).toEqual(["600", "400"]);
  expect(rule(".key-off:disabled")).toContain("font-weight: var(--w-off);");
});

test("a dropped game looks one way everywhere: quiet ink, a lighter weight, no square behind it, never struck through (plate.md, Rules 29; Craig, 31 Dec 2026)", () => {
  const weight = (name: string) => Number(themeVars(tokensOf(leagueOf(name))).find(([token]) => token === "--w-dropped")?.[1]);
  // The LEC's quiet ink is its full navy, so its weight says it: well under a counted figure's.
  expect([weight("LCK"), weight("LEC")]).toEqual([500, 400]);
  const dropped = OUTSIDE_THEME.filter((path) => path.endsWith(".css")).flatMap((path) =>
    [...code(path).matchAll(/([^{}]+)\{([^{}]*font-weight: var\(--w-dropped\);[^{}]*)\}/g)].map(([, , body]) => ({ file: relative(SRC, path), body: body! })),
  );
  expect(new Set(dropped.map(({ file }) => file))).toEqual(
    new Set(["parts/card/CardWeek.css", "screens/chooser/Steps.css", "screens/landing/landing.css", "screens/live/panel.css", "screens/points/PointsCard.css", "screens/points/PointsSeries.css", "screens/points/points.css", "screens/series/stats.css"].map((file) => file.split("/").join(sep))),
  );
  for (const { file, body } of dropped) {
    expect(body, file).toMatch(/color: var\(--off-(?:on-bar|ink)\);/);
    expect(body, file).not.toMatch(/background: (?!none)/);
  }
  // A strike is only for a value replaced (the playoffs pop-up's old budget), never a game.
  for (const path of OUTSIDE_THEME) expect(code(path), relative(SRC, path)).not.toMatch(/line-through|<s\b[^>]*drop/);
});
