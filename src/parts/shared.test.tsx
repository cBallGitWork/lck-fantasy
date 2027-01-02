// @vitest-environment node
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, test } from "vitest";
import { html } from "../testing/render";
import { captainHint, Columns, Hint, HINTS, SectionHead, SeriesStrip, TierCrest, tierName, TierTag, WeekArrow, WeekStatus } from ".";
import { Versus } from "./display/Versus";

test("a week arrow is a key: it links, steps, or sits off as a disabled key", () => {
  expect(html(<WeekArrow label="Previous week" go={{ to: "/points" }}>‹</WeekArrow>)).toMatch(/<a[^>]*class="week-arrow"[^>]*aria-label="Previous week"[^>]*>‹<\/a>/);
  expect(html(<WeekArrow label="Next week" onStep={() => {}}>›</WeekArrow>)).toBe('<button type="button" class="week-arrow" aria-label="Next week">›</button>');
  expect(html(<WeekArrow label="Next week">›</WeekArrow>)).toBe('<button type="button" class="week-arrow key-off" aria-label="Next week" disabled="">›</button>');
});

test("a hover is one line tied to its word, which a tap focuses; a key takes the focus itself", () => {
  const word = html(<Hint line={HINTS.killer}>Killer</Hint>);
  expect(word).toMatch(/^<span class="hint" tabindex="0" aria-describedby="([^"]+)">Killer<span class="hint__line" role="tooltip" id="\1">Top scorer you don&#x27;t own<\/span><\/span>$/);
  expect(html(<Hint line="One line" onKey><button type="button">Remake</button></Hint>)).toMatch(/^<span class="hint"><button/);
  expect(captainHint(1.5)).toBe("Scores ×1.5 this week, rounded down");
});

test("columns hold the main then the side, with the page's own class", () => {
  expect(html(<Columns className="home__row"><p>main</p><p>side</p></Columns>)).toBe('<div class="columns home__row"><p>main</p><p>side</p></div>');
});

test("a section head is an h2 with its note, if any, in a small", () => {
  expect(html(<SectionHead note="Gen.G">GEN</SectionHead>)).toBe('<h2 class="section-head display-face">GEN<small class="section-head__note">Gen.G</small></h2>');
  expect(html(<SectionHead className="live__apart">The rest</SectionHead>)).toBe('<h2 class="section-head display-face live__apart">The rest</h2>');
});

test("a series strip is two halves, a cell three lines, a finished series' W or L before its points, a series' length written out", () => {
  const out = html(
    <SeriesStrip
      past={[
        { id: "w2-wed-1", week: 2, day: "Wed", opponent: "HLE", score: [1, 2], points: 7 },
        { id: "w2-fri-1", week: 2, day: "Fri", opponent: "BFX", score: [2, 1], points: 11 },
        { id: "w3-sat-2", week: 3, day: "Sat", opponent: "DK", score: [1, 0], points: 10, live: true },
      ]}
      next={[
        { id: "w4-wed-2", week: 4, day: "Wed", opponent: "KT", bestOf: 3 },
        { id: "w4-sat-1", week: 4, day: "Sat", opponent: "GEN", bestOf: 5 },
      ]}
    />,
  );
  expect(out).toMatch(/^<div class="series-strip">/);
  for (const id of ["w2-wed-1", "w3-sat-2", "w4-wed-2", "w4-sat-1"]) expect(out).toContain(`href="/series/${id}"`);
  expect(out.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")).toBe("|Last 3 series|W2 · Wed|v | |HLE|L| |7| pts|W2 · Fri|v | |BFX|W| |11| pts|W3 · Sat|v | |DK|10| pts|Live|Next 3 series|W4 · Wed|v | |KT|Best of 3|W4 · Sat|v | |GEN|Best of 5|");
  expect(out.match(/alt="(HLE|BFX|DK|KT|GEN) crest"/g)).toHaveLength(5);
  // One won, one lost, none on the live one (Craig, 31 Dec 2026).
  expect(out.match(/class="result-square[^"]*"/g)).toEqual(['class="result-square"', 'class="result-square result-square--won"']);
  expect(out.match(/series-strip__cell--first/g)).toHaveLength(1);
  expect(out.match(/series-strip__cell--later/g)).toHaveLength(1);
});

test("a card's strip leaves out a half with no series, heading and all, and draws nothing with neither", () => {
  const next = [{ id: "w1-wed-1", week: 1, day: "Wed", opponent: "KT", bestOf: 3 }];
  const out = html(<SeriesStrip past={[]} next={next} />);
  expect(out).not.toContain("Last 3");
  expect(out).toContain("Next 3 series");
  expect(html(<SeriesStrip past={[]} next={[]} />)).toBe("");
});

test("whom he plays is `v`, the crest and the code, one way, with its place's own class", () => {
  expect(html(<Versus team="HLE" className="card-week__versus" />)).toMatch(/<span class="versus card-week__versus">v <img class="crest" src="[^"]*" alt="HLE crest"[^>]*> <b class="hover-line">HLE<\/b><\/span>$/);
  expect(html(<Versus team="HLE" />)).toContain('<span class="versus">');
});

test("a week's total stands between Average and Highest, Highest a link only where it has somewhere to go, a side with no figure empty", () => {
  const out = html(
    <WeekStatus className="home__status" average={51} highest={98} backdrop={<i />}>
      <b className="num">64</b>
    </WeekStatus>,
  );
  expect(out).toBe(
    '<div class="week-status home__status"><i></i><p class="week-status__side home__status-side"><span>Average</span> <b class="num">51</b></p><p class="week-status__total home__status-total"><b class="num">64</b></p><p class="week-status__side home__status-side"><span>Highest</span> <b class="num">98</b></p></div>',
  );
  const link = html(<WeekStatus className="live__status" average={51} highest={98} go={{ to: "/points" }}>64</WeekStatus>);
  expect(link).toMatch(/<a[^>]*class="week-status__side live__status-side"[^>]*><span class="arrow-link arrow-link--word">Highest ›<\/span> <b class="num">98<\/b><\/a>/);
  expect(html(<WeekStatus className="profile__status">64</WeekStatus>).match(/<p class="week-status__side profile__status-side"><\/p>/g)).toHaveLength(2);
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

test("a tier's short name: divisions I to IV, none for Master to Challenger, and Unranked (spec/08)", () => {
  expect(tierName({ tier: "emerald", division: 1 })).toBe("Emerald I");
  expect(tierName({ tier: "iron", division: 4 })).toBe("Iron IV");
  expect(tierName({ tier: "grandmaster", division: null })).toBe("Grandmaster");
  expect(tierName({ tier: "unranked" })).toBe("Unranked");
});

test("the tier tag: the 24 crest and the short name", () => {
  expect(html(<TierTag tier={{ tier: "master", division: null }} />)).toMatch(/^<span class="tier-tag"><svg class="tier-crest tier-ink--master" style="width:var\(--m-tier-crest\)".*<\/svg><span>Master<\/span><\/span>$/);
});

