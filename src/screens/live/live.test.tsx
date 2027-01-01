// @vitest-environment node
import { describe, expect, test } from "vitest";
import { DAY_AND_THREE_HOURS, expectDaysIn, expectInOrder, html, text } from "../../testing/render";
import { DEFAULT_STREAM, STREAMS, type Stream } from "../../fixtures/streams";
import { IDLE_STREAMS, LIVE_DOWN, LIVE_IDLE, LIVE_NOW } from "./fixtures";
import { LiveDown, LiveIdle, liveNews, LiveNow } from "./Live";
import { languageOf } from "./words";

const picker = { streams: STREAMS, picked: DEFAULT_STREAM, onPick: () => {} };
const idlePicker = { ...picker, streams: IDLE_STREAMS };
/** No stream kept yet: nothing to play. */
const noStreams = { ...picker, streams: [], picked: "" };

// The picker (What binds 5): name, language in English, platform; while a series is live every stream is (Craig, 27 Dec 2026).
const CHIPS = ["LCK · EnglishTwitch", "LCK · EnglishYouTube", "LCK · KoreanYouTube", "Caedrel · EnglishTwitch", "LCK · VietnameseYouTube", "Kameto · FrenchTwitch"];
// Rest of your week (What binds 7): the head with Points ›, then a row each with his week's series.
const REST = [
  "Rest of your week", "Points ›",
  "HLE Zeus", "13/01 v T1 1–2 · 16/01 v GEN 1–2", "14",
  "GEN Canyon", "13/01 v KT 2–0 · 16/01 v HLE 2–1", "14",
  "GEN Ruler", "13/01 v KT 2–0 · 16/01 v HLE 2–1", "14",
  "HLE Delight", "13/01 v T1 1–2 · 16/01 v GEN 1–2", "9",
];
// The head (What binds 2 and 3): the name and week, the scorebug, then your week with Average and Highest either side.
const HEAD = ["Live", "LCK Cup Week 3", "T1", "1–0", "DK", "Live", "Game 2 · Best of 3", "Average", "74", "Your week", "94", "Not final", "Highest ›", "110"];

describe("a series live", () => {
  const out = text(<LiveNow {...LIVE_NOW} picker={picker} />);
  const page = html(<LiveNow {...LIVE_NOW} picker={picker} />);

  test("holds the picture's content in its order: the head, the stream, the picker, your players, the rest of your week", () => {
    expectInOrder(out, [
      ...HEAD,
      ...CHIPS,
      "C", "T1 Faker", "G1 4 · G2 1", "Live", "1/0/2", "25", "17 × 1.5",
      "DK Siwoo", "G1 2 · G2 1", "Live", "2/1/1", "8",
      "T1 kkOma", "G1 2 · G2 0", "Live", "10",
      ...REST,
    ]);
  });

  test("the seven rows' figures add up to the head's total, and the Captain's sum is written once", () => {
    const { players, rest, week } = LIVE_NOW.panel;
    expect([...players, ...rest].reduce((sum, p) => sum + (p.points ?? 0), 0)).toBe(week.total);
    expect(out.match(/ × /g)).toHaveLength(1);
  });

  test("the page's name is its h1, seen, and the series is named in words in the head alone: the panel has no series head", () => {
    expect(page).toContain("<h1>Live</h1>");
    expect(page.match(/<h2/g)).toHaveLength(1);
    expect(out).not.toContain("T1 v DK");
  });

  test("no hangul stands on the page: a stream's language is written in English", () => {
    expect(out).not.toMatch(/[\u3131-\uD79D]/);
    expect(languageOf("ko")).toBe("Korean");
    expect(languageOf("xx")).toBe("xx");
    expect(languageOf("not a code")).toBe("not a code");
  });

  test("the picked stream plays with sound in Twitch's or YouTube's own player, named for a screen reader (spec/12, Live)", () => {
    expect(page).toMatch(/<iframe class="live__embed" src="https:\/\/player\.twitch\.tv\/\?channel=lck&amp;parent=[^"]*&amp;muted=false" title="LCK · English, twitch.tv\/lck"/);
    const korean = html(<LiveNow {...LIVE_NOW} picker={{ ...picker, picked: "lck-ko-youtube" }} />);
    expect(korean).toMatch(/src="https:\/\/www\.youtube\.com\/embed\/live_stream\?channel=UC0{21}2&amp;autoplay=1&amp;mute=0"/);
    expect(page.match(/<iframe/g)).toHaveLength(1);
  });

  test("with no stream kept, the video is a dark block named for a screen reader, and on it a crest that would sink sits on a disc: DK, and G2, bare in the head (What binds 15)", () => {
    const bare = html(<LiveNow {...LIVE_NOW} picker={noStreams} />);
    expect(bare).not.toContain("<iframe");
    expect(bare).toContain('class="live__screen on-plate" role="img" aria-label="Stream: T1 v DK, Game 2"');
    const discOn = (team: string) => new RegExp(`crest-disc[^>]*><img class="crest crest--on-disc"[^>]*alt="${team} crest"`);
    const [head, video] = bare.split('class="live__screen on-plate"') as [string, string];
    expect(video).toMatch(discOn("DK"));
    expect(video).not.toMatch(discOn("T1"));
    const [lecHead, lecVideo] = html(<LiveNow {...LIVE_NOW} bug={{ ...LIVE_NOW.bug, home: "G2", away: "KC" }} picker={noStreams} />).split('class="live__screen on-plate"') as [string, string];
    expect(head).toMatch(discOn("DK"));
    expect(lecHead).toContain('alt="G2 crest"');
    expect(lecHead).not.toMatch(discOn("G2"));
    expect(lecVideo).toMatch(discOn("G2"));
    expect(lecVideo).not.toMatch(discOn("KC"));
  });

  test("the live region says the series score and your week, and never a countdown", () => {
    expect(liveNews(LIVE_NOW.bug, LIVE_NOW.panel.week)).toBe("T1 1–0 DK · Your week 94");
  });

  test("marks the stream you're watching, plays it, and dashes none while the series is live (Craig, 27 Dec 2026)", () => {
    expect(page.match(/live__chip--on/g)).toHaveLength(1);
    expect(page).not.toContain("live__chip--off");
    const other = html(<LiveNow {...LIVE_NOW} picker={{ ...picker, picked: "caedrel" }} />);
    expect(other).toMatch(/live__chip--on"[^>]*>Caedrel/);
    expect(other).toContain("channel=caedrel");
  });

  test("a stream that is off can't be pressed; a live one can (spec/12-pages.md:181, SC-171)", () => {
    expect(page).not.toContain('disabled=""');
    const idle = html(<LiveIdle {...LIVE_IDLE} picker={idlePicker} />);
    expect(idle).toMatch(/live__chip--off" aria-pressed="false" disabled="">Kameto/);
    expect(idle.match(/disabled=""/g)).toHaveLength(STREAMS.length);
  });

  test("with six streams the desk has no More; the phone's More holds every stream but the one playing", () => {
    expect(page).not.toContain("live__more--desk");
    expect(page.match(/live__more--phone/g)).toHaveLength(1);
    expect(page.match(/live__chip--picked/g)).toHaveLength(1);
  });

  test("a seventh stream goes behind the desk's More, and one picked from it keeps a chip for the phone", () => {
    const seventh: Stream = { id: "seventh", name: "Ibai", language: "Español", lang: "es", platform: "Twitch", channel: "ibai", official: false, live: true };
    const seven = html(<LiveNow {...LIVE_NOW} picker={{ ...picker, streams: [...STREAMS, seventh] }} />);
    expect(seven.match(/live__more--desk/g)).toHaveLength(1);
    expect(seven).not.toContain("Ibai");
    const picked = html(<LiveNow {...LIVE_NOW} picker={{ ...picker, streams: [...STREAMS, seventh], picked: "seventh" }} />);
    expect(picked).toMatch(/live__chip--picked live__chip--on live__chip--past"[^>]*>Ibai · Spanish/);
  });

  test("links each player to his card and Points › to Points", () => {
    expect(page).toContain('href="/player/faker"');
    expect(page).toContain('href="/coach/kkoma"');
    expect(page).toContain('href="/player/delight"');
    expect(page).toContain('href="/points"');
  });

  test("the whole Highest cell opens the week's top manager's team that week, as FPL's (Craig, 8 Dec 2026)", () => {
    expect(page).toMatch(new RegExp(`class="week-status__side live__status-side" href="/manager/${LIVE_NOW.panel.week.highest?.by}\\?week=3"[^>]*><span class="arrow-link arrow-link--word">Highest ›`));
    const noPage = { ...LIVE_NOW.panel, week: { ...LIVE_NOW.panel.week, highest: { points: 110, by: null } } };
    expect(html(<LiveNow {...LIVE_NOW} panel={noPage} picker={picker} />)).not.toContain("/manager/");
  });

  test("the Flex shows the icon of the role he plays, and a coach has no K/D/A", () => {
    expect(page).toMatch(/aria-label="Top"[^>]*>(?:(?!live__row).)*DK<\/span> <span class="player-name__name">Siwoo/);
    expect(page.match(/live__kda/g)).toHaveLength(2);
  });
});

describe("the live feed down", () => {
  const out = text(<LiveDown {...LIVE_DOWN} picker={picker} />);

  test("a bar at the top of the panel says so; the points stay at the last reading, under Not final (spec/11-live-points.md:41-43, SC-133)", () => {
    expectInOrder(out, [
      ...HEAD,
      ...CHIPS,
      "Live points down · Final points follow",
      "T1 Faker", "G1 4 · G2 1", "25",
      "DK Siwoo", "G1 2 · G2 1", "8",
      "T1 kkOma", "G1 2 · G2 0", "10",
      ...REST,
    ]);
    expect(out).not.toContain("—");
  });
});

describe("nothing live", () => {
  test("a series days away counts them, and with none to come and none played the stream's place and the scorebug are empty", () => {
    const away = { ...LIVE_IDLE.next!, countdown: { days: 3, hours: 2, minutes: 5 } };
    expect(text(<LiveIdle {...LIVE_IDLE} next={away} picker={idlePicker} />)).toContain("3d2h5m");
    expectDaysIn(html(<LiveIdle {...LIVE_IDLE} next={{ ...away, countdown: DAY_AND_THREE_HOURS }} picker={idlePicker} />));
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

  test("the scorebug shows the last series as final, the stream's place the next series and its countdown, and the week is final", () => {
    expectInOrder(out, [
      "Live", "LCK Cup Week 3", "T1", "2–0", "DK", "Final", "Last series · Saturday 16 Jan · Best of 3",
      "Average", "79", "Your week", "109", "Final", "Highest ›", "128",
      "Next · Sunday 17 Jan · LCK Cup Week 3 · Best of 3", "KRXvBRO", "8:00am", "1h20m",
      "T1 Faker", "G1 4 · G2 6", "33", "22 × 1.5",
      "DK Siwoo", "G1 2 · G2 2", "9",
      "T1 kkOma", "G1 2 · G2 3 · won +3", "16",
      "Rest of your week", "Points ›", "HLE Zeus", "13/01 v T1 1–2 · 16/01 v GEN 1–2",
    ]);
    expect(out).not.toContain("Not final");
    expect(out).not.toContain("Bo3");
    expect(page).not.toContain('role="img" aria-label="Stream');
    expect(page).not.toContain("live__mark");
  });

  test("every chip is off", () => {
    expect(page).not.toContain("live__chip--on");
    expect(out.match(/Off/g)).toHaveLength(STREAMS.length);
  });
});
