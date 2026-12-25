// @vitest-environment node
import { expect, test } from "vitest";
import lecRosters from "../../data/lec/rosters-2027.json";
import { MANAGERS } from "../fixtures/managers";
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

test("every made-up manager's country has its flag drawn", () => {
  for (const { country } of Object.values(MANAGERS)) expect(html(<Flag country={country} />), country).toContain("flag__art");
});

/** LEC players' countries with no flag drawn yet (https://github.com/cBallGitWork/lck-fantasy/issues/510). */
const NOT_DRAWN = ["Canada", "Croatia", "Lithuania", "Slovenia", "Taiwan"];

test("an LEC player's nationality finds its flag: Turkey and the Czech Republic go by the names Flol's flags have", () => {
  const nationalities = new Set(lecRosters.players.map((player) => player.nationality));
  const boxed = [...nationalities].filter((country) => !html(<Flag country={country} />).includes("flag__art"));
  expect(boxed.sort()).toEqual(NOT_DRAWN);
});
