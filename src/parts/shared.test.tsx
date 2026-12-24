// @vitest-environment node
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, test } from "vitest";
import { html } from "../testing/render";
import { captainHint, Columns, Hint, HINTS, SectionHead, SeriesStrip, TierCrest, tierHangul, TierMark, tierName, TierTag, WeekArrow } from ".";

test("a week arrow is a key: it links, steps, or sits off as a disabled key", () => {
  expect(html(<WeekArrow label="Previous week" go={{ to: "/points" }}>‹</WeekArrow>)).toMatch(/<a[^>]*class="week-arrow"[^>]*aria-label="Previous week"[^>]*>‹<\/a>/);
  expect(html(<WeekArrow label="Next week" onStep={() => {}}>›</WeekArrow>)).toBe('<button type="button" class="week-arrow" aria-label="Next week">›</button>');
  expect(html(<WeekArrow label="Next week">›</WeekArrow>)).toBe('<button type="button" class="week-arrow key-off" aria-label="Next week" disabled="">›</button>');
});

test("a hover is one line tied to its word, which a tap focuses; a key takes the focus itself", () => {
  const word = html(<Hint line={HINTS.killer}>Killer</Hint>);
  expect(word).toMatch(/^<span class="hint" tabindex="0" aria-describedby="([^"]+)">Killer<span class="hint__line" role="tooltip" id="\1">Top scorer you don&#x27;t own<\/span><\/span>$/);
  expect(html(<Hint line="One line" onKey><button type="button">Remake</button></Hint>)).toMatch(/^<span class="hint"><button/);
  expect(captainHint(1.5)).toBe("Scores ×1.5 this week");
});

test("columns hold the main then the side, with the page's own class", () => {
  expect(html(<Columns className="home__row"><p>main</p><p>side</p></Columns>)).toBe('<div class="columns home__row"><p>main</p><p>side</p></div>');
});

test("a section head is an h2 with its note, if any, in a small", () => {
  expect(html(<SectionHead note="Gen.G">GEN</SectionHead>)).toBe('<h2 class="section-head">GEN<small class="section-head__note">Gen.G</small></h2>');
  expect(html(<SectionHead className="live__apart">The rest</SectionHead>)).toBe('<h2 class="section-head live__apart">The rest</h2>');
});

test("a series strip holds the last series with points, the rule, then the next with their length, the first in --ink", () => {
  const out = html(
    <SeriesStrip
      past={[
        { id: "w3-wed-1", week: 3, day: "Wed", opponent: "HLE", points: 12 },
        { id: "w3-sat-2", week: 3, day: "Sat", opponent: "DK", points: 10, live: true },
      ]}
      next={[
        { id: "w4-wed-2", week: 4, day: "Wed", opponent: "KT", bestOf: 3 },
        { id: "w4-sat-1", week: 4, day: "Sat", opponent: "GEN", bestOf: 3 },
      ]}
    />,
  );
  expect(out).toMatch(/^<div class="series-strip">/);
  // Each cell opens its series (spec/12-pages.md:88; UI-160).
  for (const id of ["w3-wed-1", "w3-sat-2", "w4-wed-2", "w4-sat-1"]) expect(out).toContain(`href="/series/${id}"`);
  expect(out).toContain('<span class="series-strip__when quiet">W3 · Wed</span><b class="series-strip__points num">12</b><span class="series-strip__when quiet">v HLE</span>');
  expect(out).toContain('<b class="series-strip__points num">10<span class="tag tag--live">Live</span></b>');
  expect(out.indexOf("v DK")).toBeLessThan(out.indexOf('<span class="series-strip__now"></span>'));
  expect(out).toContain('W4 · Wed · Bo3</span><span class="series-strip__next num series-strip__next--first">v KT</span>');
  expect(out).toContain('<span class="series-strip__next num">v GEN</span>');
});

test("a series strip with heads is two halves, a cell three lines, a series' length written out", () => {
  const out = html(
    <SeriesStrip
      heads={{ past: "Last 3 series", next: "Next 3 series" }}
      past={[{ id: "w3-sat-2", week: 3, day: "Sat", opponent: "DK", points: 10, live: true }]}
      next={[
        { id: "w4-wed-2", week: 4, day: "Wed", opponent: "KT", bestOf: 3 },
        { id: "w4-sat-1", week: 4, day: "Sat", opponent: "GEN", bestOf: 5 },
      ]}
    />,
  );
  expect(out).toMatch(/^<div class="series-strip series-strip--halves">/);
  for (const id of ["w3-sat-2", "w4-wed-2", "w4-sat-1"]) expect(out).toContain(`href="/series/${id}"`);
  expect(out.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")).toBe("|Last 3 series|W3 · Sat|v | |DK|10| pts|Live|Next 3 series|W4 · Wed|v | |KT|Best of 3|W4 · Sat|v | |GEN|Best of 5|");
  expect(out.match(/alt="(DK|KT|GEN) crest"/g)).toHaveLength(3);
  expect(out.match(/series-strip__cell--first/g)).toHaveLength(1);
  expect(out.match(/series-strip__cell--later/g)).toHaveLength(1);
});

/** Every path a drawing holds, each number to one decimal, so the part and crest.js compare shape for shape. */
const shapes = (svg: string) => [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]!.replace(/-?\d*\.?\d+/g, (n) => String(Math.round(Number(n) * 10) / 10)));

describe("the tier crest (approved/tier-crests/)", () => {
  const TIERS = ["iron", "bronze", "silver", "gold", "platinum", "emerald", "diamond", "master", "grandmaster", "challenger"] as const;

  test("each tier is crest.js's drawing, shape for shape, in its tier's colour, with no text", () => {
    const approved: { tierCrest?: (tier: string, width: number) => string } = {};
    runInNewContext(readFileSync(new URL("../../docs/design/approved/tier-crests/crest.js", import.meta.url), "utf8"), approved);
    for (const tier of TIERS) {
      const out = html(<TierCrest tier={tier} />);
      expect(out).toMatch(new RegExp(`^<svg class="tier-crest tier-ink--${tier}" style="width:var\\(--m-tier-crest\\)" viewBox="0 0 48 40" aria-hidden="true">`));
      expect(shapes(out)).toEqual(shapes(approved.tierCrest!(tier.charAt(0).toUpperCase() + tier.slice(1), 24)));
      expect(out).not.toContain("<text");
    }
  });

  test("its blades multiply from Iron's one a side to Challenger's four, each crest's sheen its own", () => {
    const blades = (tier: (typeof TIERS)[number]) => (html(<TierCrest tier={tier} />).match(/fill="url\(/g) ?? []).length / 2;
    expect(TIERS.map(blades)).toEqual([1, 1, 2, 2, 2, 3, 3, 3, 4, 4]);
    const two = html(<><TierCrest tier="iron" /><TierCrest tier="gold" /></>);
    const ids = [...two.matchAll(/<linearGradient id="([^"]+)"/g)].map((m) => m[1]!);
    expect(new Set(ids).size).toBe(2);
    expect(new Set([...two.matchAll(/fill="url\(#([^)]+)\)"/g)].map((m) => m[1]!))).toEqual(new Set(ids));
  });

  test("Challenger's gem and crown are gold, and no other tier's", () => {
    expect(html(<TierCrest tier="challenger" />).match(/class="tier-crest__gold"/g)).toHaveLength(5);
    expect(html(<TierCrest tier="grandmaster" />)).not.toContain("tier-crest__gold");
  });

  test("Unranked is the grey ring and its gem; a ranked crest is 48 on Home, with a rim", () => {
    const ring = html(<TierCrest tier="unranked" />);
    expect(ring).toMatch(/^<svg class="tier-crest tier-crest--unranked" [^>]*><circle class="tier-crest__ring" cx="24" cy="21" r="12"><\/circle><path d="M24 12 29 20 24 31 19 20z"><\/path><\/svg>$/);
    const home = html(<TierCrest tier="emerald" home />);
    expect(home).toContain('style="width:var(--m-tier-crest-home)"');
    expect(home).toContain("tier-crest__rim");
    expect(html(<TierCrest tier="emerald" />)).not.toContain("tier-crest__rim");
  });
});

test("a tier's short name and hangul: divisions I to IV, none for Master to Challenger, Unranked with no hangul (spec/08)", () => {
  expect(tierName({ tier: "emerald", division: 1 })).toBe("Emerald I");
  expect(tierHangul({ tier: "emerald", division: 1 })).toBe("에메랄드 1");
  expect(tierName({ tier: "iron", division: 4 })).toBe("Iron IV");
  expect(tierName({ tier: "grandmaster", division: null })).toBe("Grandmaster");
  expect(tierHangul({ tier: "challenger", division: null })).toBe("챌린저");
  expect(tierName({ tier: "unranked" })).toBe("Unranked");
  expect(tierHangul({ tier: "unranked" })).toBeNull();
});

test("the tier mark: the 48 crest, tier and hangul, the rank and move beneath; Unranked the ring, with no rank", () => {
  const ranked = html(<TierMark standing={{ tier: { tier: "diamond", division: 4 }, rank: 31_349, move: -12 }} />);
  expect(ranked).toContain('<svg class="tier-crest tier-ink--diamond" style="width:var(--m-tier-crest-home)"');
  expect(ranked).toMatch(/Diamond IV.*다이아몬드 4.*31,349.*aria-label="down 12"/);
  const unranked = html(<TierMark standing={{ tier: { tier: "unranked" }, rank: null, move: null }} />);
  expect(unranked).toContain('<svg class="tier-crest tier-crest--unranked"');
  expect(unranked).not.toContain("tier-mark__rank");
  expect(html(<TierTag tier={{ tier: "master", division: null }} />)).toMatch(/^<span class="tier-tag"><svg class="tier-crest tier-ink--master" style="width:var\(--m-tier-crest\)".*<\/svg><span class="tier-tag__name">Master<\/span><\/span>$/);
});

