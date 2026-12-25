// @vitest-environment node
import { expect, test } from "vitest";
import { CAPTAIN_MULTIPLIER } from "../fixtures/week3";
import { cssFile, cssRule } from "../testing/css";
import { hovers, html, text } from "../testing/render";
import { game } from "../theme/game";
import { PLAN } from "./riftPlan";
import {
  BENCH_SLOTS,
  BenchBar,
  BenchTile,
  flexPlays,
  isBench,
  LINEUP_ORDER,
  markNews,
  ROLE_KEYS,
  SQUAD_SIZE,
  RIFT_SLOTS,
  Rift,
  RiftMap,
  RoleIcon,
  Tile,
} from ".";

test("the map is the minimap's plan: lanes, the river's two halves and pits, two stone courts, the lanes' towers, six inhibitors, two nexus", () => {
  const out = html(<RiftMap />);
  expect(out.match(/<path d="M184 60 H660/g)).toHaveLength(1);
  expect(out.match(/url\(#[^)]*river-\d\)/g)).toHaveLength(2);
  expect(out.match(/rift-map__pit/g)).toHaveLength(2);
  // Each court: five rings and its well's two discs.
  expect(out.match(/rift-map__stone--/g)).toHaveLength(14);
  // Each lane's three towers on each side; the pair by each nexus is left out.
  expect(out.match(/rift-map__tower/g)).toHaveLength(18);
  expect(out.match(/rift-map__inhib/g)).toHaveLength(6);
  expect(out.match(/rift-map__nexus/g)).toHaveLength(2);
  // Drawn square, in the plan's own shape, and never stretched to its box.
  expect(out).toContain('viewBox="0 0 720 720"');
  expect(out).not.toContain("preserveAspectRatio");
});

test("the map draws in the game's colours alone, the same for every league", () => {
  const css = cssFile(import.meta.dirname, "RiftMap.css");
  const used = [...css.matchAll(/var\(--([\w-]+)\)/g)].map((m) => m[1]);
  const gameTokens = new Set(Object.keys(game.color).map((key) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)));
  expect(used.filter((name) => !name?.startsWith("opacity-") && !gameTokens.has(name ?? ""))).toEqual([]);
});

test("a tapped tile's outline, and one he can swap with, is the plate's white in every region, never the LEC's navy ink on the dark map", () => {
  const css = cssFile(import.meta.dirname, "Tile.css");
  expect(cssRule(css, ".tile--selected")).toContain("outline: var(--m-rule-heavy) solid var(--plate-ink);");
  expect(cssRule(css, ".tile--fit")).toContain("outline: var(--m-rule-heavy) dashed var(--plate-ink);");
});

test("only a Flex plays a role: a mid there plays mid; elsewhere, and a coach, play none", () => {
  expect(flexPlays("flex", "mid")).toBe("mid");
  expect(flexPlays("mid", "mid")).toBeUndefined();
  expect(flexPlays("bench1", "top")).toBeUndefined();
  expect(flexPlays("flex", "coach")).toBeUndefined();
});

test("each role has its icon, named for screen readers", () => {
  for (const role of ["top", "jng", "mid", "bot", "sup", "coach", "flex"] as const) {
    expect(html(<RoleIcon role={role} />)).toMatch(/aria-label="(Top|Jungle|Mid|Bot|Support|Coach|Flex)"/);
  }
});

test("a Points tile shows its kit, team, C, name, your dot, points (the Captain's result only), line, and stands at its slot", () => {
  const out = html(
    <Rift>
      <Tile slot="mid" name="Faker" team="T1" at={RIFT_SLOTS.mid} mark="C" me points={25} line="v HLE 12 · v DK 5" selected />
    </Rift>,
  );
  expect(out).toContain("rift-map");
  expect(out).toMatch(/class="shirt shirt--kit" src="[^"]*T1\.svg"/);
  expect(out).toContain('<span class="tile__team">T1 </span>Faker');
  expect(out).toContain('aria-label="Captain">C');
  expect(out).toContain('aria-label="Your player"');
  expect(out).toContain('class="tile__points num">25</div>');
  expect(out).toContain("v HLE 12 · v DK 5");
  expect(out).toContain("tile--selected");
  // 372 of 720 across and down: the same share of the square Rift at any width.
  expect(out).toMatch(/left:51\.66\d*%;top:51\.66\d*%/);
  // FPL's tile: no role icon, a white name plate, the points in a dark band.
  expect(out).not.toContain("role-icon");
  expect(out).toContain('title="Faker"');
});

test("C reads as Captain, as the ! reads Not starting; the C is the only mark, never outlined", () => {
  const out = html(
    <>
      <Tile slot="mid" name="Faker" team="T1" mark="C" />
      <Tile slot="bot" name="Gumayusi" team="T1" flag="Not starting" />
    </>,
  );
  expect(out).toContain('role="img" aria-label="Captain">C</span>');
  expect(out).not.toContain("mark-badge--v");
  expect(out).toContain('role="img" aria-label="Not starting"');
  expect(markNews("Faker", "C")).toBe("Faker is your Captain");
});

test("C's hover is the competition's multiplier, and the Flex's label says Any role (spec/12, Words)", () => {
  const out = html(
    <>
      <Tile slot="mid" name="Faker" team="T1" mark="C" />
      <Tile slot="flex" name="Zeus" team="T1" at={RIFT_SLOTS.flex} />
    </>,
  );
  expect(hovers(out)).toEqual([
    ["C", `Scores ×${CAPTAIN_MULTIPLIER} this week`],
    ["Flex", "Any role"],
  ]);
});

test("a tile that can be chosen is a key the keyboard reaches", () => {
  const tile = html(<Tile slot="mid" name="Faker" team="T1" at={RIFT_SLOTS.mid} onSelect={() => {}} />);
  expect(tile).toContain('role="button"');
  expect(tile).toContain('tabindex="0"');
  expect(html(<Tile slot="mid" name="Faker" team="T1" at={RIFT_SLOTS.mid} onSelect={() => {}} selected />)).toContain('aria-pressed="true"');
});

test("a tile on the Rift is its role strip, team code and name, then its band: a Flex says Flex, not the role he plays", () => {
  expect(text(<Tile slot="flex" name="Siwoo" team="DK" at={RIFT_SLOTS.flex} line="v HLE · v KT" />)).toBe("FlexDK Siwoov HLE · v KT");
  expect(text(<Tile slot="coach" name="kkOma" team="T1" at={RIFT_SLOTS.coach} />)).toBe("CoachT1 kkOma");
  expect(text(<Tile slot="mid" name="Faker" team="T1" at={RIFT_SLOTS.mid} />)).toBe("MidT1 Faker");
  // A bench tile stands under its order and role, so it has no strip.
  expect(text(<Tile slot="mid" name="Bdd" team="KT" />)).toBe("KT Bdd");
});

test("a player with news carries the yellow warning triangle, named by his news", () => {
  const out = html(<Tile slot="bot" name="Gumayusi" team="T1" at={RIFT_SLOTS.bot} flag="Not starting" />);
  expect(out).toMatch(/class="tile__flag" role="img" aria-label="Not starting"[^>]*><svg class="tile__flag-icon"/);
  expect(out).toContain("tile__flag-sign");
});

test("the five roles lead the lineup, and the squad is the seven and the bench", () => {
  expect(ROLE_KEYS).toEqual(["top", "jng", "mid", "bot", "sup"]);
  expect(LINEUP_ORDER).toEqual([...ROLE_KEYS, "flex", "coach"]);
  expect(SQUAD_SIZE).toBe(9);
});

test("the slots place all seven starters, inside the square Rift, on a desk and on a phone", () => {
  expect(Object.keys(RIFT_SLOTS).sort()).toEqual([...LINEUP_ORDER].sort());
  for (const { desk, phone } of Object.values(RIFT_SLOTS)) expect([...desk, ...phone].every((v) => v > 0 && v < PLAN)).toBe(true);
  // Top level with Flex, Coach under Top, Bot beside Support under Flex (Craig, 19 Nov 2026).
  expect(RIFT_SLOTS.top.desk[1]).toBe(RIFT_SLOTS.flex.desk[1]);
  expect(RIFT_SLOTS.coach.desk[0]).toBe(RIFT_SLOTS.top.desk[0]);
  expect(RIFT_SLOTS.sup.desk[0]).toBe(RIFT_SLOTS.flex.desk[0]);
  expect(RIFT_SLOTS.bot.desk[1]).toBe(RIFT_SLOTS.sup.desk[1]);
});

test("the bench bar holds the Rift's tiles, each under its order and role, with no swap key; a bench tile can be chosen", () => {
  const out = text(
    <BenchBar>
      <BenchTile order={1} role="mid" name="Bdd" team="KT" line="Didn't play" points="—" state="out" />
      <BenchTile order={2} role="jng" name="Cuzz" team="KT" line="v DK · v T1" />
    </BenchBar>,
  );
  expect(out).toBe("Bench1. MidKT Bdd—Didn't play2. JungleKT Cuzzv DK · v T1");
  // The bench shows the Rift's own tiles, as FPL's bench under the pitch (Craig, 16 Nov 2026).
  const chosen = html(<BenchTile order={1} role="mid" name="Bdd" team="KT" selected onSelect={() => {}} />);
  expect(chosen).toContain("tile tile--bench tile--selected");
  expect(chosen).toContain('role="button"');
});

test("the bench is two places, told apart", () => {
  expect(BENCH_SLOTS).toEqual(["bench1", "bench2"]);
  expect([isBench("bench2"), isBench("flex"), isBench(undefined)]).toEqual([true, false, false]);
});
