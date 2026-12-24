// @vitest-environment node
import type { ReactElement } from "react";
import { expect, test } from "vitest";
import { cssFile, cssRule } from "../testing/css";
import { expectInOrder, html, noop, text } from "../testing/render";
import { themeVars } from "../theme/tokens";
import { EmptySlot, figuresOfCountdown, OutlinedKey, QuietKey, QuietMark, StarterSlot } from "./index";
import { emptySaid } from "./words";

const measure = (name: string) => themeVars().find(([key]) => key === name)?.[1];

test("the quiet key is a key said by its label with onClick, and the mark alone without (approved/front-door/, What binds 7 and 11)", () => {
  const key = html(<QuietKey mark="cross" size="slot" label="Remove Zeus" onClick={noop} />);
  expect(key).toMatch(/^<button type="button" class="quiet-key quiet-key--slot" aria-label="Remove Zeus"><svg class="quiet-key__mark" viewBox="0 0 16 16" aria-hidden="true">/);
  const mark = html(<QuietKey mark="plus" />);
  expect(mark).toMatch(/^<span class="quiet-key quiet-key--row" aria-hidden="true">/);
  expect(mark).not.toContain("<button");
  expect(key).not.toBe(html(<QuietKey mark="plus" size="slot" label="Remove Zeus" onClick={noop} />));
});

test("the quiet key is 40 wide, 34 high in a slot, and 44 each way on a phone", () => {
  const css = cssFile(import.meta.dirname, "controls/QuietKey.css");
  expect(cssRule(css, ".quiet-key")).toContain("width: var(--m-quiet-key);");
  expect(cssRule(css, ".quiet-key--slot")).toContain("height: var(--m-quiet-key-slot);");
  expect([measure("--m-quiet-key"), measure("--m-quiet-key-slot")]).toEqual(["40px", "34px"]);
  const phone = css.slice(css.indexOf("@media (max-width: 600px)"));
  expect(phone).toContain("width: var(--m-target-phone);");
  expect(phone).toContain("height: var(--m-target-phone);");
});

test("an empty slot is one key: its role, the dashed place, what it takes, and its + passed by a reader (What binds 8)", () => {
  const slot = html(<EmptySlot icon={<i>icon</i>} role="Jungle" takes="Jungle" onSelect={noop} />);
  expect(slot).toMatch(/^<div class="starter-slot starter-slot--short starter-slot--key empty-slot" role="button" tabindex="0" aria-pressed="false" aria-label="Jungle, empty">/);
  expect(slot).toContain('<span class="starter-slot__role-name">Jungle</span>');
  expect(slot).toContain('<span class="empty-slot__takes">Jungle</span>');
  expect(slot).not.toContain("<button");
  expect(slot.match(/class="quiet-key [^"]*" aria-hidden="true"/g)).toHaveLength(2);
  expect(cssRule(cssFile(import.meta.dirname, "display/EmptySlot.css"), ".empty-slot__place")).toContain("outline: var(--m-rule-heavy) dashed var(--off-ink);");
});

test("the Flex's is named apart from what it takes, a bench place shows its order, and the one in play is framed (What binds 9)", () => {
  const flex = html(<EmptySlot icon={<i>icon</i>} role="Flex" takes="Any role" inPlay onSelect={noop} />);
  expect(flex).toContain('class="starter-slot starter-slot--short starter-slot--key empty-slot empty-slot--named starter-slot--tapped"');
  expect(flex).toContain('aria-pressed="true" aria-label="Flex, Any role, empty"');
  const bench = html(<EmptySlot role="Bench 2" takes="Any role" benchOrder={2} onSelect={noop} />);
  expect(bench).toContain("starter-slot--bench");
  expect(bench).toContain('<b class="starter-slot__order">2</b>');
  expect(bench).not.toContain("starter-slot__icon");
  expect(emptySaid("Jungle", "Jungle")).toBe("Jungle, empty");
  expect(emptySaid("Bench 2", "Any role")).toBe("Bench 2, Any role, empty");
});

const siwoo = { team: "DK", name: "Siwoo", backLabel: "Restore Siwoo", onBack: noop, fillLabel: "Buy a Top" };

test("a sold slot is a group, not a key: who left under what it takes, then ↺ and + as keys of their own (approved/transfers/, What binds 3)", () => {
  const slot = html(<EmptySlot icon={<i>icon</i>} role="Flex" takes="Any role" sold={siwoo} onSelect={noop} />);
  expect(slot).toContain('class="starter-slot starter-slot--short empty-slot empty-slot--named empty-slot--sold" role="group" aria-label="Flex, Any role, empty"');
  expectInOrder(text(<EmptySlot icon={<i>icon</i>} role="Flex" takes="Any role" sold={siwoo} onSelect={noop} />), ["Flex", "Any role", "DK Siwoo"]);
  expect(slot).toMatch(/<button[^>]*empty-slot__back[^>]*aria-label="Restore Siwoo"/);
  // One + a width: on the tile on a phone, at the slot's foot on a desk.
  expect(slot.match(/<button[^>]*aria-label="Buy a Top"/g)).toHaveLength(2);
  const css = cssFile(import.meta.dirname, "display/EmptySlot.css");
  expect(cssRule(css, ".empty-slot--sold")).toMatch(/outline: var\(--m-rule-heavy\) dashed/);
  expect(cssRule(css, ".empty-slot--sold .empty-slot__place")).toContain("outline-color: transparent;");
  expect(cssRule(css, ".empty-slot .empty-slot__plus")).toContain("display: none;");
  expect(cssRule(css.slice(css.indexOf("@media (max-width: 600px)")), ".empty-slot .empty-slot__plus")).toContain("display: grid;");
});

test("a quiet key in a slot that is a key acts alone: its press never reaches the slot", () => {
  let pressed = 0;
  let stopped = 0;
  const key = QuietKey({ mark: "cross", label: "Sell Zeus", onClick: () => pressed++ }) as ReactElement<{ onClick: (e: object) => void; onKeyDown: (e: object) => void }>;
  const event = { stopPropagation: () => stopped++ };
  key.props.onClick(event);
  expect([pressed, stopped]).toEqual([1, 1]);
  key.props.onKeyDown(event);
  expect([pressed, stopped]).toEqual([1, 2]);
});

test("each quiet mark is its own drawing", () => {
  const marks = (["plus", "cross", "back"] as const).map((mark) => html(<QuietMark mark={mark} />));
  expect(new Set(marks).size).toBe(3);
});

test("a short slot's figures can be the price alone, with a key after it; with Form it is drawn as before", () => {
  const slot = { icon: <i>icon</i>, role: "Top", team: "HLE", name: "Zeus", series: [], short: true } as const;
  const priced = html(<StarterSlot {...slot} figures={{ price: "₩14.0m" }} action={<QuietKey mark="cross" size="slot" label="Remove Zeus" onClick={noop} />} />);
  expect(priced).toContain("starter-slot--acts");
  expect(priced).toMatch(/₩14\.0m.*<button type="button" class="quiet-key quiet-key--slot" aria-label="Remove Zeus"/);
  expect(priced).not.toContain("Form");
  const formed = html(<StarterSlot {...slot} figures={{ form: "6.2", price: "₩14.0m" }} />);
  expect(formed).toContain("Form");
  expect(formed).not.toContain("starter-slot--acts");
  expect(formed).not.toContain("quiet-key");
});

test("a tall outlined key is 48 high, and 44 on a phone", () => {
  expect(html(<OutlinedKey tall>Auto-fill</OutlinedKey>)).toContain("outlined-key--tall");
  expect(html(<OutlinedKey>Auto-fill</OutlinedKey>)).not.toContain("outlined-key--tall");
  const css = cssFile(import.meta.dirname, "controls/OutlinedKey.css");
  expect(cssRule(css, ".outlined-key--tall")).toContain("min-height: var(--s-7);");
  expect(cssRule(css.slice(css.indexOf("@media (max-width: 600px)")), ".outlined-key--tall")).toContain("min-height: var(--m-target-phone);");
});

test("a countdown's figures come back from its words, days only when there are any", () => {
  expect(figuresOfCountdown("3d 19h 35m")).toEqual([
    { n: "3", unit: "d" },
    { n: "19", unit: "h" },
    { n: "35", unit: "m" },
  ]);
  expect(figuresOfCountdown("9h 45m")).toHaveLength(2);
  expect(figuresOfCountdown("")).toEqual([]);
});
