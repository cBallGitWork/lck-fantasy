// @vitest-environment node
import { expect, test } from "vitest";
import { cssFile, cssRule } from "../testing/css";
import { html, noop, plain, text } from "../testing/render";
import { game } from "../theme/game";
import { PLAN } from "./riftPlan";
import {
  BENCH_SLOTS,
  RiftBenchRow,
  flexPlays,
  isBench,
  LINEUP_ORDER,
  ROLE_KEYS,
  SQUAD_SIZE,
  RIFT_SLOTS,
  RiftMap,
  RoleIcon,
  WeekRift,
  type WeekStarter,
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

test("the five roles lead the lineup, and the squad is the seven and the bench", () => {
  expect(ROLE_KEYS).toEqual(["top", "jng", "mid", "bot", "sup"]);
  expect(LINEUP_ORDER).toEqual([...ROLE_KEYS, "flex", "coach"]);
  expect(SQUAD_SIZE).toBe(9);
});

test("the slots place all seven starters, inside the square Rift", () => {
  expect(Object.keys(RIFT_SLOTS).sort()).toEqual([...LINEUP_ORDER].sort());
  for (const place of Object.values(RIFT_SLOTS)) expect(place.every((v) => v > 0 && v < PLAN)).toBe(true);
  // Top level with Flex, Coach under Top, Bot beside Support under Flex (Craig, 19 Nov 2026).
  expect(RIFT_SLOTS.top[1]).toBe(RIFT_SLOTS.flex[1]);
  expect(RIFT_SLOTS.coach[0]).toBe(RIFT_SLOTS.top[0]);
  expect(RIFT_SLOTS.sup[0]).toBe(RIFT_SLOTS.flex[0]);
  expect(RIFT_SLOTS.bot[1]).toBe(RIFT_SLOTS.sup[1]);
});

/** A Mid of a week still to play, tapped or not. */
const FAKER: WeekStarter = { slot: "mid", team: "T1", name: "Faker", plan: { against: "v KT, GEN" } };
const rift = (starter: WeekStarter, tapped?: "mid") => html(<WeekRift starters={[starter]} label="Week 4 lineup" tapped={tapped} onTap={noop} />);

test("a starter of a week still to play has his opponents on the foot, where a played week has his points", () => {
  expect(text(<WeekRift starters={[FAKER]} label="Week 4 lineup" onTap={noop} />)).toBe("MidT1 Fakerv KT, GEN");
  expect(rift(FAKER)).toContain('class="week-rift__points week-rift__points--plan">v KT, GEN<');
  expect(rift({ ...FAKER, plan: undefined, points: 14, against: "v KT, GEN" })).not.toContain("--plan");
});

test("a desk's tile says its role by its icon alone, the word kept for a screen reader, and every size on it is a share of the Rift", () => {
  expect(rift(FAKER)).toContain('<span class="unseen">Mid</span>');
  const [desk = ""] = cssFile(import.meta.dirname, "WeekRift.css").split("@media (max-width: 600px)");
  for (const part of [".week-rift__name", ".week-rift__team", ".week-rift__points", ".week-rift__points b", ".week-rift__points--plan"]) expect(cssRule(desk, part), part).toMatch(/font-size: calc\(var\(--share-week-tile-[a-z]+\) \* 100cqw\)/);
});

test("a frame is a tapped tile or one he can swap with, which alone carries the swap mark; a lowered tile has neither", () => {
  const faker = (state: "swap" | "lowered") => rift({ ...FAKER, plan: { against: "v KT", state } });
  expect(rift(FAKER, "mid")).toMatch(/week-rift__tile--tapped"[^>]*><button[^>]*aria-pressed="true"/);
  expect(rift(FAKER, "mid")).not.toContain("Can swap");
  expect(faker("swap")).toMatch(/week-rift__tile--tapped"[^>]*><button[^>]*aria-pressed="false".*aria-label="Can swap"/);
  expect(faker("lowered")).toContain("week-rift__tile--lowered");
  expect(faker("lowered")).not.toMatch(/week-rift__tile--tapped|Can swap/);
});

test("a bench row is his order, role, team and name, then the page's note and what ends it; the swap mark stands at the end of one he can swap with", () => {
  const row = (props: object) => <RiftBenchRow order={1} role="mid" team="KT" name="Bdd" note="v T1, DK" onTap={noop} {...props} />;
  expect(plain(html(row({ end: "9" })))).toBe("1 Mid KT Bdd v T1, DK 9");
  expect(html(row({ state: "tapped" }))).toMatch(/rift-bench-row--tapped" aria-pressed="true"/);
  expect(html(row({ state: "swap", end: "9" }))).toMatch(/bench-row__end"><span class="swap-mark"/);
  // One that opens its week under itself says so, never pressed.
  expect(html(row({ state: "tapped", opens: true }))).toMatch(/rift-bench-row--open" aria-expanded="true"/);
});

test("the bench is two places, told apart", () => {
  expect(BENCH_SLOTS).toEqual(["bench1", "bench2"]);
  expect([isBench("bench2"), isBench("flex"), isBench(undefined)]).toEqual([true, false, false]);
});
