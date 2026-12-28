// @vitest-environment node
// The squad as a list on a desk (approved/transfers/, What binds 1 to 4; approved/front-door/, 6 to 9).
import { expect, test } from "vitest";
import { cssFile, cssRule } from "../testing/css";
import { NONE } from "../parts";
import { html, plain } from "../testing/render";
import { EmptySquad } from "./EmptySquad";
import { HeldRow } from "./SquadTable";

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

test("a narrow squad drops the days from sight, never from a reader", () => {
  expect(cssRule(css, ".squad-table__one-series")).toContain("clamp(0em, calc((100cqw - var(--m-squad-close)) * 999), 2.4em)");
  expect(cssRule(css, ".squad-table__day")).not.toContain("display: none");
});
