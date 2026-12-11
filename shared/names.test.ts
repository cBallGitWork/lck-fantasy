import { describe, expect, test } from "vitest";
import { capName, cleanName, isBlankName, nameLength } from "./names";

/** Characters by their code points, so no invisible one hides in this file. */
const chars = (...points: number[]) => String.fromCodePoint(...points);
const ZERO_WIDTH = chars(0x200b);
const NO_BREAK = chars(0xa0);
const IDEOGRAPHIC = chars(0x3000);
const BYTE_ORDER = chars(0xfeff);
const HANGUL_FILLER = chars(0x3164);
const SOFT_HYPHEN = chars(0xad);
const LINE_SEPARATOR = chars(0x2028);

// spec/09-onboarding.md:34 ("spaces alone count as empty") and spec/12-pages.md:358 (capped at 20).
describe("names (AC-803, AC-804)", () => {
  test("hangul typed as its letters counts one per syllable, and is never cut mid-syllable", () => {
    const decomposed = "바론 스틸 FC".normalize("NFD");
    expect(nameLength(decomposed)).toBe(8);
    expect(capName("가".repeat(25).normalize("NFD"), 20)).toBe("가".repeat(20));
    expect(capName("Baron Steal FC Baron Steal", 20)).toBe("Baron Steal FC Baron");
  });

  test("spaces, non-breaking, ideographic and zero-width spaces alone are no name", () => {
    for (const name of ["", "  ", NO_BREAK.repeat(2), IDEOGRAPHIC, ZERO_WIDTH.repeat(2), BYTE_ORDER, HANGUL_FILLER]) {
      expect(isBlankName(name)).toBe(true);
    }
    expect(isBlankName(" 바론 ")).toBe(false);
  });
});

// spec/12-pages.md (Settings): "an emoji or a flag is 1"; spec/09-onboarding.md (Signing up): "a line
// break becomes a space and invisible characters are removed, so a name that looks blank is empty".
describe("names as the eye sees them (Craig, 8 and 9 Dec 2026)", () => {
  const family = chars(0x1f468, 0x200d, 0x1f469, 0x200d, 0x1f467);
  const ukFlag = chars(0x1f1ec, 0x1f1e7);
  const heart = chars(0x2764, 0xfe0f);

  test("an emoji, a flag and a family of three each count as 1, and are never cut in half", () => {
    expect(nameLength(family)).toBe(1);
    expect(nameLength(ukFlag)).toBe(1);
    expect(nameLength(`T1 ${heart}`)).toBe(4);
    expect(capName(`${ukFlag}${ukFlag}${family}`, 2)).toBe(`${ukFlag}${ukFlag}`);
  });

  test("a line break becomes a space", () => {
    expect(cleanName("Baron\nSteal\r\nFC")).toBe("Baron Steal FC");
    expect(cleanName(`Baron${LINE_SEPARATOR}Steal`)).toBe("Baron Steal");
  });

  test("characters that draw nothing are removed, so a name that looks blank is empty", () => {
    expect(cleanName(`Fa${ZERO_WIDTH}ker${SOFT_HYPHEN}'s${BYTE_ORDER} Chair`)).toBe("Faker's Chair");
    expect(cleanName(`${ZERO_WIDTH}${HANGUL_FILLER}${ZERO_WIDTH}`)).toBe("");
    expect(cleanName("  \n  ")).toBe("");
  });

  test("the joins inside an emoji stay, and the name is composed and trimmed", () => {
    expect(cleanName(` ${family} ${heart} `)).toBe(`${family} ${heart}`);
    expect(cleanName("바론".normalize("NFD"))).toBe("바론");
  });
});
