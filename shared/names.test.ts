import { describe, expect, test } from "vitest";
import { capName, isBlankName, nameLength } from "./names";

// spec/09-onboarding.md:34 ("spaces alone count as empty") and spec/12-pages.md:358 (capped at 20).
describe("names (AC-803, AC-804)", () => {
  test("hangul typed as its letters counts one per syllable, and is never cut mid-syllable", () => {
    const decomposed = "바론 스틸 FC".normalize("NFD");
    expect(nameLength(decomposed)).toBe(8);
    expect(capName("가".repeat(25).normalize("NFD"), 20)).toBe("가".repeat(20));
    expect(capName("Baron Steal FC Baron Steal", 20)).toBe("Baron Steal FC Baron");
  });

  test("spaces, non-breaking, ideographic and zero-width spaces alone are no name", () => {
    for (const name of ["", "  ", "  ", "　", "​​", "﻿", "ㅤ"]) expect(isBlankName(name)).toBe(true);
    expect(isBlankName(" 바론 ")).toBe(false);
  });
});
