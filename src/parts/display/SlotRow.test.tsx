// @vitest-environment node
// One lineup on every page (approved/home/, What binds 3): the row of seven, the bench's strip, and no page with its own.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { cssFile, cssRule } from "../../testing/css";
import { html, htmlAt } from "../../testing/render";
import { BenchStrip, SlotRow } from "..";

const css = cssFile(import.meta.dirname, "SlotRow.css");
const phone = css.slice(css.indexOf("@media (max-width: 600px)"));

test("the lineup's name is on a band, a tag beside it, over seven equal columns with no gap before Flex and Coach", () => {
  const out = html(
    <SlotRow title="Week 4 lineup" after={<small>Not saved</small>}>
      <i />
    </SlotRow>,
  );
  expect(out).toMatch(/<section class="slot-row" aria-label="Week 4 lineup"><h2[^>]*\bband\b[^>]*>Week 4 lineup<small>Not saved<\/small><\/h2><div class="slot-row__slots"><i><\/i><\/div><\/section>/);
  expect(cssRule(css, ".slot-row__slots")).toContain("grid-template-columns: repeat(7, minmax(0, 1fr));");
});

test("the bench is one strip straight under the seven: its name, then its players", () => {
  expect(html(<BenchStrip>two</BenchStrip>)).toBe('<section class="slot-bench" aria-label="Bench"><h2 class="slot-bench__name">Bench</h2><div class="slot-bench__rows">two</div></section>');
  const strip = cssRule(css, ".slot-bench");
  expect(strip).toContain("background: var(--strip);");
  expect(strip).not.toContain("margin");
});

test("on a phone the band and the bench's name run past the page's own sides, whatever they are", () => {
  expect(cssRule(phone, ".slot-row > .band,\n  .slot-bench__name")).toContain("margin-inline: calc(-1 * var(--m-page-side-phone));");
  expect(cssRule(phone, ".slot-row__slots,\n  .slot-bench")).toContain("display: block;");
});

// Transfers' and Pick your squad's are the list beside their players on a desk (Craig, 26 and 28 Dec 2026).
test.each(["/?state=idle", "/pick-team?state=slots"])("%s draws its lineup with the shared row", async (path) => {
  const out = await htmlAt(path);
  expect(out.match(/class="slot-row[ "]/g)).toHaveLength(1);
  const row = out.slice(out.indexOf('class="slot-row__slots"'));
  expect(row.indexOf("starter-slot")).toBeGreaterThan(-1);
});

test.each(["/transfers", "/create-team"])("%s draws its squad with the shared list", async (path) => {
  const out = await htmlAt(path);
  expect(out.match(/class="squad-table[ "]/g)).toHaveLength(1);
  expect(out.match(/class="squad-table__row/g)).toHaveLength(9);
  expect(out).not.toContain('class="slot-row');
});

test("no page lays out a row of slots of its own but the profile, whose slots are links (Help's is a drawing of the places)", () => {
  const screens = join(import.meta.dirname, "../../screens");
  const own = readdirSync(screens, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".css"))
    .filter((path) => /__slots\b/.test(readFileSync(join(screens, path), "utf8")));
  expect(own.sort()).toEqual([join("help", "help.css"), join("profile", "profile.css")]);
});
