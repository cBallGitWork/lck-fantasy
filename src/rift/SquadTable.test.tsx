// @vitest-environment node
// The squad as a list on a desk (approved/transfers/, What binds 1 to 4; approved/front-door/, 6 to 9).
import { expect, test } from "vitest";
import { cssFile, cssRule } from "../testing/css";
import { HINTS, NONE } from "../parts";
import { cardGo } from "../paths";
import { hovers, html, plain } from "../testing/render";
import { EmptySquad } from "./EmptySquad";
import { HeldRow, SquadTable, WeekRow } from "./SquadTable";

const css = cssFile(import.meta.dirname, "SquadTable.css");
const FAKER = { team: "T1", name: "Faker", role: "mid", priceWon: 18_500_000 } as const;
const held = (more: Partial<Parameters<typeof HeldRow>[0]> = {}) =>
  html(<HeldRow slot="flex" player={FAKER} points={55} series={[{ day: "Wed", opponent: "KT" }]} removeLabel="Remove Faker" onRemove={() => {}} {...more} />);

test("a row is one key only where a tap opens something; on the Flex and the bench his role stands with his place", () => {
  expect(held()).not.toContain("aria-expanded");
  expect(held({ onShow: () => {} })).toContain('<button type="button" class="squad-table__cells key-bare" aria-expanded="false">');
  expect(plain(held())).toContain("Flex · Mid");
  expect(plain(held({ slot: "bench2", benchOrder: 2 }))).toContain("2 · Mid");
});

test("no points yet is a dash", () => {
  expect(plain(held({ points: null }))).toContain(NONE);
});

test("shut, nothing can be tapped and no row has a +; with nobody in it the band has no heads", () => {
  const out = html(<EmptySquad list title="Squad" />);
  expect(out.match(/squad-table__row--shut/g)).toHaveLength(9);
  expect(out).not.toMatch(/<button|quiet-mark|squad-table__heads/);
  expect(out).toContain('aria-label="Bench 1, empty"');
});

test("news stands by his name whichever the row, and in a narrow squad without its triangle, never without its words", () => {
  const news = { flag: "Not starting", note: "Wed" } as const;
  expect(plain(held({ news }))).toContain("FakerNot starting WedWed v KT");
  expect(cssRule(css, ".squad-table__news > svg")).toContain("width: clamp(0rem, calc((100cqw - var(--m-squad-close)) * 999), var(--size-lead));");
});

test("a held row says his week, his price, then his points; a week row the same, or how each series ended and the week's total", () => {
  expect(plain(held())).toContain("T1 FakerWed v KT₩18.5mSeason 55");
  const row = (more: Partial<Parameters<typeof WeekRow>[0]>) => plain(html(<WeekRow slot="mid" player={FAKER} series={[{ day: "Wed", opponent: "KT", end: "W 2–0" }]} {...more} />));
  expect(row({ price: "₩18.5m", points: "55" })).toBe("MidT1 FakerWed v KT W 2–0₩18.5m55");
  expect(row({ end: "17" })).toBe("MidT1 FakerWed v KT W 2–017");
  expect(row({ end: "—", note: "Didn't play" })).toBe("MidT1 FakerDidn't play—");
});

test("a week row's one key is pressed on the page that swaps, open or closed on the page that shows his week, and a link where it goes to his card", () => {
  const row = (more: Partial<Parameters<typeof WeekRow>[0]>) => html(<WeekRow slot="mid" player={FAKER} series={[]} {...more} />);
  expect(row({ state: "tapped" })).toContain('aria-pressed="true"');
  expect(row({ state: "tapped", open: false })).toMatch(/squad-table__row--shown"><button[^>]*aria-expanded="false"/);
  expect(row({ state: "tapped", open: false })).not.toContain("aria-pressed");
  expect(row({ go: cardGo("faker", false) })).toMatch(/<a class="squad-table__cells squad-table__cells--link" href="\/player\/faker"/);
});

test("the heads name each week shown: one alone is a plain word, several are each a hover that says what the numbers are", () => {
  const table = (weeks: string[]) =>
    html(
      <SquadTable title="Squad" weeks={weeks}>
        {[]}
        {[]}
      </SquadTable>,
    );
  expect(plain(table(["Week 4"]))).toContain("Week 4PriceSeason");
  expect(hovers(table(["Week 4"]))).toEqual([]);
  expect(hovers(table(["Week 4", "Week 5", "Week 6"]))).toEqual(["Week 4", "Week 5", "Week 6"].map((week) => [week, HINTS.difficulty]));
  // In a split's last weeks there is one more week to show, not two.
  expect(table(["Week 4", "Week 5"])).toContain("squad-table--two");
  expect(cssRule(css, ".squad-table--two .squad-table__row:not(.squad-table__row--empty) > .squad-table__cells")).toBeDefined();
});
