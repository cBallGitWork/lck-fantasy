// @vitest-environment node
import { expect, test } from "vitest";
import { cssFile, cssRule } from "../testing/css";
import { html, noop } from "../testing/render";
import { themeVars } from "../theme/tokens";
import { EmptySlot, OutlinedKey, QuietKey, StarterSlot } from "./index";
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

test("the frame of the slot in play is drawn inside its own width, over none of its neighbours (What binds 9)", () => {
  const framed = cssRule(cssFile(import.meta.dirname, "display/EmptySlot.css"), ".empty-slot.starter-slot--tapped");
  expect(framed).toContain("margin: 0 var(--m-rule-bold);");
  const shadows = framed.slice(framed.indexOf("box-shadow:")).split(",\n");
  expect(shadows).toHaveLength(2);
  for (const shadow of shadows) expect(shadow).toContain("inset");
});

test("a picked slot is as tall as an empty one, his series known or not (What binds 8)", () => {
  const css = cssFile(import.meta.dirname, "display/StarterSlot.css");
  expect(cssRule(css, ".starter-slot--acts:not(.starter-slot--bench)")).toContain("min-height: var(--m-slot-empty);");
  expect(cssRule(cssFile(import.meta.dirname, "display/EmptySlot.css"), ".empty-slot")).toContain("min-height: var(--m-slot-empty);");
});

test("a slot with a key of its own steps its words down with its width, so the longest name stays inside it", () => {
  const css = cssFile(import.meta.dirname, "display/StarterSlot.css");
  expect(cssRule(css, ".starter-slot--acts")).toContain("container-type: inline-size;");
  expect(css).toMatch(/:where\(\.starter-slot--acts\) \.starter-slot__series > li \{\s*font-size: max\(var\(--size-small\), min\(var\(--size-sub\), calc\(var\(--share-slot-words\) \* 100cqw\)\)\);/);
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
  expect(cssRule(css.slice(css.indexOf("@media (max-width: 600px)")), ".outlined-key:not(.outlined-key--small)")).toContain("min-height: var(--m-target-phone);");
});
