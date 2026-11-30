// @vitest-environment node
import { expect, test } from "vitest";
import { COUNTRIES } from "../fixtures/managers";
import { html } from "../testing/render";
import { Flag } from ".";

test("a flag is its country's drawing, named on hover and to a screen reader (plate.md, A flag)", () => {
  expect(html(<Flag country="South Korea" />)).toMatch(/^<span class="flag" role="img" aria-label="South Korea" title="South Korea"><img class="flag__art" src="[^"]+" alt=""\/><\/span>$/);
});

test("a country's name finds its file with its accents dropped: Türkiye is turkiye.svg, not the dashed box", () => {
  expect(html(<Flag country="Türkiye" />)).toContain("flag__art");
});

test("a country with no flag drawn is the dashed box, still named", () => {
  expect(html(<Flag country="Atlantis" />)).toBe('<span class="flag flag--none" role="img" aria-label="Atlantis" title="Atlantis"></span>');
});

test("every country a manager can pick at sign-up has its flag drawn", () => {
  for (const country of COUNTRIES) expect(html(<Flag country={country} />), country).toContain("flag__art");
});
