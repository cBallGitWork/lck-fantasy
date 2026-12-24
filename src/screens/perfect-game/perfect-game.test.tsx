// @vitest-environment node
import { expect, test, vi } from "vitest";
import { PERFECT_GAME } from "../../fixtures/week3";
import { sum, VIEW_KEYS } from "../../parts";
import { PATHS } from "../../paths";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, hovers, html, htmlAt, text } from "../../testing/render";
import { blockedStorage, chosenView, keptStorage, stubStorage } from "../../testing/storage";
import { PERFECT_WEEK3, PERFECT_WEEKS } from "./fixtures";
import { weekNav, weekOf } from "./index";
import { PerfectGamePage, PerfectGameCards, PerfectGameRift } from "./PerfectGamePage";
import { WORDS } from "./words";

const SEVEN = ["Zeus", "Kanavi", "Chovy", "Peyz", "Peter", "Faker", "Ryu"];

/** Week 2, final: Keria its Captain. */
const WEEK2 = PERFECT_WEEKS.get(2);
if (!WEEK2) throw new Error("No Week 2 perfect game");

test("Rift view, Faker tapped mid-week: the head, the seven on the Rift, his games over and T1 v DK so far, the week's series, the sponsor", () => {
  const out = text(<PerfectGamePage game={PERFECT_WEEK3} view="Rift view" selected="flex" onSelect={() => {}} />);
  expectInOrder(out, [
    "Perfect game",
    "퍼펙트 게임",
    "‹",
    "Split 1 Week 3",
    "›",
    "114",
    "Not final",
    "Average 74",
    "Highest 121›",
    "Your points 94›",
    "Rift view",
    "Card view",
    ...SEVEN,
    "Faker",
    "T1 · Flex✕",
    "Wed · v HLE W 2–1",
    "G1Azir · W5",
    "G2Taliyah · L2",
    "G3Galio · W7",
    "Sat · v DK 1–0",
    "12 + 5",
    "17",
    "Full stats ›",
    "Week 3 series",
    "WedT1 v HLE2–1",
    "SatT1 v DK1–0 Live",
    "SunBFX v DNS10:30am",
    "Sponsor",
    "All sponsors are made up.",
  ]);
});

test("Final is the head's tag alone, no cap tag (Craig, 16 Nov 2026), and Captain is the sum's label alone", () => {
  expect(WEEK2.final).toBe(true);
  const out = text(<PerfectGamePage game={WEEK2} view="Rift view" selected="sup" />);
  expectInOrder(out, ["Keria", "Captain", "33", "Full stats ›"]);
  expect(out.match(/Final/g)).toHaveLength(1);
  expect(out).not.toMatch(/Cap(?!tain)/);
  expect(out.match(/Captain/g)).toHaveLength(1);
});

test("the Rift's tiles show each starter's points (the Captain's result only), series, your dots and the Flex and Coach labels", () => {
  const out = html(<PerfectGameRift game={PERFECT_WEEK3} selected="mid" />);
  for (const p of PERFECT_GAME) expect(out).toContain(p.line);
  expect(out).toContain('class="tile__points num">33</div>');
  expect(text(<PerfectGamePage game={PERFECT_WEEK3} view="Rift view" selected="mid" />)).not.toContain("×");
  expect(out).toContain('aria-label="Captain">C');
  expect(out.match(/aria-label="Your player"/g)).toHaveLength(2);
  expect(out).toContain('class="tile__slot"><span class="hint"');
  expect(hovers(out)).toContainEqual(["Flex", "Any role"]);
  expect(out).not.toContain("plays Mid");
  expect(text(<PerfectGameRift game={PERFECT_WEEK3} selected="mid" />)).toContain("CoachGEN Ryu");
  expect(out.match(/tile--selected/g)).toHaveLength(1);
});

test("each tile's series line is whole at 1440 for every made-up week: it wraps, never cut with … (approved/perfect-game/1440.png)", () => {
  const whole = cssRule(cssFile(import.meta.dirname, "../../rift/Tile.css"), ".tile__line--whole");
  expect(whole).toContain("white-space: normal;");
  expect(whole).toContain("text-overflow: clip;");
  for (const game of PERFECT_WEEKS.values()) {
    const out = html(<PerfectGameRift game={game} />);
    for (const p of game.players) expect(out).toContain(`<div class="tile__line quiet tile__line--whole">${p.line}</div>`);
  }
});

test("Card view: the seven as the broadcast lineup, each with his series and points, C on Chovy", () => {
  const out = text(<PerfectGamePage game={PERFECT_WEEK3} view="Card view" />);
  expectInOrder(out, ["Rift view", "Card view", "Top", "Zeus", "Jungle", "Kanavi", "Mid", "C", "Chovy"]);
  expectInOrder(out, ["Zeus", "HLE", "v T1 7", "v GEN 7", "14"]);
  expectInOrder(out, ["Chovy", "GEN", "v KT 14", "v HLE 8", "33"]);
  expect(out).not.toContain("×");
  // The card is one part (plate.md, Card view): a Flex's role after his team.
  expectInOrder(out, ["Flex", "Faker", "T1 · Mid", "v HLE 12", "v DK 5", "17"]);
  expectInOrder(out, ["Coach", "Ryu", "GEN", "v KT 3", "v HLE 9", "12"]);
  expect(out).not.toContain("Full stats");
  const cards = html(<PerfectGameCards game={PERFECT_WEEK3} />);
  expect(cards.match(/class="lineup-card( |")/g)).toHaveLength(7);
  expect(cards).toContain("crest");
});

test("the chosen view is pressed; the other draws neither tiles nor cards", () => {
  const rift = html(<PerfectGamePage game={PERFECT_WEEK3} view="Rift view" />);
  expect(rift).toMatch(/aria-pressed="true"[^>]*>Rift view/);
  expect(rift).not.toContain("lineup-card");
  const card = html(<PerfectGamePage game={PERFECT_WEEK3} view="Card view" />);
  expect(card).toMatch(/aria-pressed="true"[^>]*>Card view/);
  expect(card).not.toContain("rift-map");
});

test("with no one tapped there is no panel; every tile and card can be tapped", () => {
  const out = text(<PerfectGamePage game={PERFECT_WEEK3} view="Rift view" />);
  expect(out).not.toContain("Full stats");
  // Each tile and card is a key (role="button") the keyboard reaches.
  expect(html(<PerfectGameRift game={PERFECT_WEEK3} onSelect={vi.fn()} />).match(/role="button"/g)).toHaveLength(7);
  expect(html(<PerfectGameCards game={PERFECT_WEEK3} onSelect={vi.fn()} />).match(/role="button"/g)).toHaveLength(7);
});

test("Full stats opens the player card, or the coach card for the Coach; Your points opens Points", () => {
  expect(html(<PerfectGamePage game={PERFECT_WEEK3} view="Rift view" selected="flex" />)).toContain('href="/player/faker"');
  expect(html(<PerfectGamePage game={PERFECT_WEEK3} view="Rift view" selected="coach" />)).toContain('href="/coach/ryu"');
  expect(html(<PerfectGamePage game={PERFECT_WEEK3} view="Rift view" />)).toContain('href="/points"');
});

test("a starter without drawn games shows his series and sum; Not final shows dashed", () => {
  const out = text(<PerfectGamePage game={{ ...PERFECT_WEEK3, final: false }} view="Rift view" selected="top" />);
  expectInOrder(out, ["Not final", "Zeus", "HLE · Top", "Wed · v T1 L 1–2", "Sat · v GEN L 1–2", "7 + 7", "14", "Full stats ›"]);
  expect(html(<PerfectGamePage game={{ ...PERFECT_WEEK3, final: false }} view="Rift view" />)).toContain("tag--not-final");
});

test("each week's fixture agrees with the shared weeks: each series' points make the line and the total", () => {
  for (const p of [...PERFECT_WEEKS.values()].flatMap((w) => w.players)) {
    expect(sum(p.series.map((s) => s.points)), p.name).toBe(p.captain ? p.raw : p.points);
    for (const s of p.series) expect(p.line, p.name).toContain(` ${s.points}`);
    for (const s of p.series.filter((x) => x.games)) {
      const counted = sum((s.games ?? []).filter((g) => g.counted).map((g) => g.points));
      expect(counted, `${p.name} ${s.id}`).toBe(s.points);
    }
  }
});

test("Perfect game opens on Rift the first time, then on the view shared with Points, and on Rift where storage is blocked", async () => {
  expect(chosenView(await htmlAt(PATHS.perfectGame))).toBe("Rift view");
  stubStorage(keptStorage({ [VIEW_KEYS.board]: "Card view", [VIEW_KEYS.transfers]: "List view" }));
  expect(chosenView(await htmlAt(PATHS.perfectGame))).toBe("Card view");
  stubStorage(blockedStorage);
  expect(chosenView(await htmlAt(PATHS.perfectGame))).toBe("Rift view");
});

test("each week has its own address (spec/12): /perfect-game and /perfect-game/3 open Week 3, ‹ links Week 2, › is off", async () => {
  for (const at of [PATHS.perfectGame, "/perfect-game/3"]) {
    const head = (await htmlAt(at)).split('class="page-head__key-line"')[0] ?? "";
    expect(head, at).toContain("Split 1 Week 3");
    expect(head, at).toMatch(/href="\/perfect-game\/2"[^>]*>‹/);
    expect(head, at).toContain('<button type="button" class="week-arrow key-off" aria-label="Next week" disabled="">›</button>');
  }
});

test("‹ › link the week before and after; none before Week 1", () => {
  expect(weekNav(3)).toEqual({ prev: { to: PATHS.perfectGameWeek, params: { week: "2" } }, next: undefined });
  expect(weekNav(2)).toEqual({
    prev: { to: PATHS.perfectGameWeek, params: { week: "1" } },
    next: { to: PATHS.perfectGameWeek, params: { week: "3" } },
  });
  expect(weekNav(1).prev).toBeUndefined();
});

test("a path names its week: /perfect-game the current one; a week with no perfect game says so", async () => {
  expect(weekOf(undefined)).toBe(3);
  for (const week of [1, 2, 3]) expect(weekOf(String(week))).toBe(week);
  for (const bad of ["4", "03x", "two", ""]) expect(weekOf(bad), bad).toBeUndefined();
  expect(await htmlAt("/perfect-game/2")).toContain("Split 1 Week 2");
  for (const at of ["/perfect-game/4", "/perfect-game/two"]) {
    const out = await htmlAt(at);
    expect(out, at).toContain(WORDS.noWeek);
    expect(out, at).not.toContain("Split 1 Week 3");
  }
});

test("Highest › opens that week's team, not the top manager's current week (Craig, 8 Dec 2026)", () => {
  expect(html(<PerfectGamePage game={WEEK2} view="Rift view" />)).toContain(`href="/manager/${WEEK2.highestBy}?week=2"`);
});
