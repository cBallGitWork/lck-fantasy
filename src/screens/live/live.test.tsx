// @vitest-environment node
import { describe, expect, test } from "vitest";
import { expectInOrder, html, text } from "../../testing/render";
import { DEFAULT_STREAM, STREAMS } from "../../fixtures/streams";
import { IDLE_STREAMS, LIVE_DOWN, LIVE_IDLE, LIVE_NOW } from "./fixtures";
import { LiveDown, LiveIdle, liveNews, LiveNow } from "./LivePage";

const picker = { streams: STREAMS, picked: DEFAULT_STREAM, onPick: () => {} };
const idlePicker = { ...picker, streams: IDLE_STREAMS };

const CHIPS = [
  "LCK · EnglishTwitch",
  "LCK · EnglishYouTube",
  "LCK · 한국어YouTube",
  "Caedrel · EnglishTwitch",
  "LCK · Tiếng ViệtYouTube",
  "Kameto · FrançaisTwitch",
];
const REST = ["Rest of your week", "ZeusHLE14", "CanyonGEN14", "RulerGEN14", "DelightHLE9", "Points ›"];

describe("a series live", () => {
  const out = text(<LiveNow {...LIVE_NOW} picker={picker} />);
  const page = html(<LiveNow {...LIVE_NOW} picker={picker} />);

  test("holds the picture's content in its order", () => {
    expectInOrder(out, [
      "Live",
      "stream",
      "T1", "1–0", "DK", "Live", "Game 2", "Bo3 · Split 1 Week 3",
      ...CHIPS,
      "Your week", "Not final", "94", "Average 74", "Highest 121›",
      "T1 v DK",
      "FakerT1C", "G1 4 · G2 1", "Live", "1/0/2", "25",
      "SiwooDK", "G1 2 · G2 1", "Live", "2/1/1", "8",
      "kkOmaT1", "G1 2 · G2 0", "Live", "10",
      ...REST,
    ]);
  });

  test("has an h1 for a screen reader, and marks the Korean stream's language as Korean", () => {
    expect(page).toContain('<h1 class="unseen">Live</h1>');
    expect(page).toContain('<span lang="ko">한국어</span>');
  });

  test("the live region says the series score and your week, and never a countdown", () => {
    expect(liveNews(LIVE_NOW.bug, LIVE_NOW.panel.week)).toBe("T1 1–0 DK · Your week 94");
  });

  test("fills the picked stream and dashes those not live", () => {
    expect(page.match(/live__chip--on/g)).toHaveLength(1);
    expect(page.match(/live__chip--off/g)).toHaveLength(2);
    const other = html(<LiveNow {...LIVE_NOW} picker={{ ...picker, picked: "caedrel" }} />);
    expect(other).toMatch(/live__chip--on"[^>]*>Caedrel/);
  });

  test("a greyed stream can't be pressed; a live one can (spec/12-pages.md:181, SC-171)", () => {
    expect(page).toMatch(/live__chip--off" aria-pressed="false" disabled="">Kameto/);
    expect(page.match(/disabled=""/g)).toHaveLength(STREAMS.filter((s) => !s.live).length);
  });

  test("links each player to his card and Points › to Points", () => {
    expect(page).toContain('href="/player/faker"');
    expect(page).toContain('href="/coach/kkoma"');
    expect(page).toContain('href="/player/delight"');
    expect(page).toContain('href="/points"');
  });

  test("links Highest › to the week's top manager's team that week, as FPL's (Craig, 8 Dec 2026)", () => {
    expect(page).toMatch(new RegExp(`href="/manager/${LIVE_NOW.panel.week.highest?.by}\\?week=3"[^>]*>Highest`));
  });
});

describe("the live feed down", () => {
  const out = text(<LiveDown {...LIVE_DOWN} picker={picker} />);

  test("says so first; the points stay at the last reading, under Not final (spec/11-live-points.md:41-43, SC-133)", () => {
    expectInOrder(out, [
      "T1", "1–0", "DK", "Game 2",
      ...CHIPS,
      "Live points down", "Final points follow",
      "Your week", "Not final", "94", "Average 74", "Highest 121›",
      "T1 v DK",
      "FakerT1C", "G1 4 · G2 1", "25",
      "SiwooDK", "G1 2 · G2 1", "8",
      "kkOmaT1", "G1 2 · G2 0", "10",
      ...REST,
    ]);
    expect(out).not.toContain("—");
  });
});

describe("nothing live", () => {
  test("a series days away counts them, and with none to come and none played the stage is empty", () => {
    const away = { ...LIVE_IDLE.next!, countdown: { days: 3, hours: 2, minutes: 5 } };
    expect(text(<LiveIdle {...LIVE_IDLE} next={away} picker={idlePicker} />)).toContain("3d2h5m");
    const none = text(<LiveIdle {...LIVE_IDLE} next={undefined} last={undefined} picker={idlePicker} />);
    expect(none).not.toContain("Next");
    expect(none).not.toContain("Last series");
  });

  const out = text(<LiveIdle {...LIVE_IDLE} picker={idlePicker} />);
  const page = html(<LiveIdle {...LIVE_IDLE} picker={idlePicker} />);

  test("the top bar's Live has no dot; with a series live it has (UI-012)", () => {
    expect(page).not.toContain("top-bar__item--live");
    expect(html(<LiveNow {...LIVE_NOW} picker={picker} />)).toContain("top-bar__item--live");
  });

  test("shows the next series and its countdown, the last series final, and the week final", () => {
    expectInOrder(out, [
      "Next · Sunday · Split 1 Week 3 · Bo3", "KRXvBRO", "8:00am", "1h20m",
      "T1", "2–0", "DK", "Final", "Last series", "Saturday · Bo3 · Split 1 Week 3",
      ...CHIPS,
      "Your week", "109", "Average 79", "Highest 128›",
      "T1 v DK",
      "FakerT1C", "G1 4 · G2 6", "33",
      "SiwooDK", "G1 2 · G2 2", "9",
      "kkOmaT1", "G1 2 · G2 3 · won +3", "16",
      ...REST,
    ]);
    expect(out).not.toContain("Not final");
    expect(out).not.toContain("stream");
  });

  test("greys every chip", () => {
    expect(page).not.toContain("live__chip--on");
    expect(page.match(/live__chip--off/g)).toHaveLength(STREAMS.length);
  });
});
