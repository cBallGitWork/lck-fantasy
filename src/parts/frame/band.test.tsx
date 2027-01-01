// @vitest-environment node
import { expect, test, vi } from "vitest";
import { FoldPanel, Panel, SectionHead, SideSection, Strip, TabPanel, Tabs } from "..";
import { cssFile, cssRule } from "../../testing/css";
import { html } from "../../testing/render";
import { given } from "../../testing/steps";
import { ShutPanel } from "./FoldPanel";

test("each section head stands on a band only when its page asks, and a card's is the smaller one", () => {
  expect(html(<SectionHead band id="season">Season</SectionHead>)).toBe('<h2 id="season" class="section-head display-face band">Season</h2>');
  expect(html(<SectionHead band="card">Season</SectionHead>)).toBe('<h2 class="section-head display-face band band--card">Season</h2>');
  expect(html(<SideSection title="Leagues" band>x</SideSection>)).toBe('<section class="side-section side-section--band"><h2 class="side-section__title display-face band">Leagues</h2>x</section>');
  expect(html(<Panel title="Leagues" band go="All leagues">x</Panel>)).toBe('<section class="panel panel--band"><h2 class="panel__title display-face band">Leagues<span class="panel__go">All leagues</span></h2>x</section>');
  for (const plain of [<SectionHead>Season</SectionHead>, <SideSection title="Leagues">x</SideSection>, <Panel title="Leagues">x</Panel>]) expect(html(plain)).not.toContain("band");
});

test("a strip names a group, as a heading where a reader should find it", () => {
  expect(html(<Strip>Wed</Strip>)).toBe('<div class="strip">Wed</div>');
  expect(html(<Strip as="h3" className="home__day">Wed</Strip>)).toBe('<h3 class="strip home__day">Wed</h3>');
});

test("tabs on a band are the page's display tabs", () => {
  const out = html(
    <>
      <Tabs id="t" tabs={["Player stats", "Events"]} chosen="Events" band />
      <TabPanel id="t">x</TabPanel>
    </>,
  );
  expect(out).toContain('class="tabs tabs--display tabs--band"');
});

test("a section that shuts on a phone is an open panel at any other width, with no key", () => {
  const out = html(<FoldPanel title="Week 4 series">rows</FoldPanel>);
  expect(out).toBe('<section class="panel panel--band"><h2 class="panel__title display-face band">Week 4 series</h2>rows</section>');
});

test("shut on a phone, its band is a key that says so and names what it opens; a press asks for the other", () => {
  const onToggle = vi.fn();
  const shut = ShutPanel({ title: "Week 4 series", children: "rows", bodyId: "week", open: false, onToggle });
  expect(html(shut)).toMatch(/<h2 class="panel__title display-face band"><button type="button" class="fold__key key-bare" aria-expanded="false" aria-controls="week">Week 4 series<svg/);
  expect(html(shut)).toContain('<div id="week" hidden="">rows</div>');
  given(shut.props.title, "button").onClick?.({} as never);
  expect(onToggle).toHaveBeenCalledOnce();
  const open = html(ShutPanel({ title: "Week 4 series", children: "rows", bodyId: "week", open: true, onToggle }));
  expect(open).toContain('aria-expanded="true"');
  expect(open).toContain('<div id="week">rows</div>');
});

test("the body under a page's head runs its heavy rule to the page's edges, its words level with the frame's, at every width", () => {
  const sheet = cssFile(import.meta.dirname, "PageFrame.css");
  const body = sheet.slice(sheet.indexOf(".page-frame__body {"));
  expect(cssRule(body, ".page-frame__body")).toMatch(/margin: 0 calc\(-1 \* var\(--s-7\)\);\s*padding: var\(--s-5\) var\(--s-7\) 0;\s*border-top: var\(--m-rule-bold\) solid var\(--ink\);/);
  expect(cssRule(body.slice(body.indexOf("@media (max-width: 1240px)")), ".page-frame__body")).toMatch(/margin: 0 calc\(-1 \* var\(--s-6\)\);\s*padding: var\(--s-5\) var\(--s-6\) 0;/);
  expect(cssRule(body.slice(body.indexOf("@media (max-width: 600px)")), ".page-frame__body")).toMatch(/margin: 0 calc\(-1 \* var\(--s-4\)\);\s*padding: 0 var\(--m-page-side-phone\);/);
  // Straight under the rule at every width, so it stands after the widths' own padding.
  expect(body.lastIndexOf(".page-frame__body--flush {\n  padding-top: 0;")).toBeGreaterThan(body.indexOf("@media (max-width: 600px)"));
});
