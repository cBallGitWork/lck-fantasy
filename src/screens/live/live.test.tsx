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
// The head (What binds 2 and 3): the name and week, the series, the game on now, the one done, then your week with Average and Highest either side.
const HEAD = ["Live", "LCK Cup Week 3", "T1", "1–0", "DK", "Live", "Game 2 · Best of 3", "14:20", "Game 1", "31:42", "Average", "74", "Your week", "94", "Not final", "Highest ›", "110"];
// Your players (What binds 6 to 9): a row each in one shape, his points, then each of his week's series with its own.
const LIVE_ROWS = [
  "Playing now",
  "C", "T1 Faker", "17 × 1.5", "25", "13/01 v HLE W 2–1 12", "16/01 v DK G1 4 G2 1",
  "DK Siwoo", "8", "14/01 v NS W 2–0 5", "16/01 v T1 G1 2 G2 1",
  "T1 kkOma", "10", "13/01 v HLE W 2–1 8", "16/01 v DK G1 2 G2 0",
];
const REST = [
  "Rest of your week", "Points ›",
  "HLE Zeus", "14", "13/01 v T1 L 1–2 7", "16/01 v GEN L 1–2 7",
  "GEN Canyon", "14", "13/01 v KT W 2–0 7", "16/01 v HLE W 2–1 7",
  "GEN Ruler", "14", "13/01 v KT W 2–0 7", "16/01 v HLE W 2–1 7",
  "HLE Delight", "9", "13/01 v T1 L 1–2 5", "16/01 v GEN L 1–2 4",
];

describe("a series live", () => {
  const out = text(<LiveNow {...LIVE_NOW} picker={picker} />);
  const page = html(<LiveNow {...LIVE_NOW} picker={picker} />);

  test("holds the picture's content in its order: the head, the stream, the picker, your players, the rest of your week", () => {
    expectInOrder(out, [
      ...HEAD,
      ...CHIPS,
      ...LIVE_ROWS,
      ...REST,
    ]);
  });

  test("a player in the live game has a strip: the game, his champion, his K/D/A and the line worth most to him; a coach has none", () => {
    expectInOrder(out, ["T1 Faker", "Live G2 Sylas 3/0/2", "Kills +1", "DK Siwoo", "Live G2 Rumble 2/1/1", "Kills +1", "T1 kkOma"]);
    expect(page.match(/live__strip num/g)).toHaveLength(2);
  });

  test("each series' points add up to his week, before the Captain's multiplier", () => {
    for (const p of [...LIVE_NOW.panel.players, ...LIVE_NOW.panel.rest, ...LIVE_IDLE.panel.rest]) {
      const series = p.series.reduce((sum, s) => sum + (s.points ?? 0) + (s.games ?? []).reduce((all, g) => all + (g.counted ? (g.points ?? 0) : 0), 0), 0);
      expect(series, p.name).toBe(p.sum?.before ?? p.points);
    }
  });

  test("a game that doesn't count is quiet, and one he sat out is a dash", () => {
    const [faker] = LIVE_NOW.panel.players;
    const games = [{ points: 4, counted: true }, { points: 1, counted: false }, { points: null, counted: false }];
    const long = html(<LiveNow {...LIVE_NOW} panel={{ ...LIVE_NOW.panel, players: [{ ...faker!, series: [{ day: "Sat 16 Jan", opponent: "DK", games }] }] }} picker={picker} />);
    expect(long.match(/live__game-points--dropped/g)).toHaveLength(1);
    expect(long).toMatch(/--dropped">G2 <b>1<\/b>/);
    expect(long).toMatch(/G3 <b>—<\/b>/);
  });

  test("a series still to come is its date, its time and a dash", () => {
    const [zeus] = LIVE_NOW.panel.rest;
    const toPlay = text(<LiveNow {...LIVE_NOW} panel={{ ...LIVE_NOW.panel, rest: [{ ...zeus!, points: undefined, series: [{ day: "Sun 17 Jan", opponent: "KT", local: "10:30am" }] }] }} picker={picker} />);
    expect(toPlay).toContain("17/01 v KT 10:30am —");
  });

  test("with none of yours playing, one list of them all; with all of them playing, no empty band, and Points › still stands", () => {
    const { players, rest, week } = LIVE_NOW.panel;
    const none = text(<LiveNow {...LIVE_NOW} panel={{ week, players: [], rest }} picker={picker} />);
    expectInOrder(none, ["Your players", "Points ›", "HLE Zeus"]);
    expect(none).not.toMatch(/Playing now|Rest of your week/);
    const all = text(<LiveNow {...LIVE_NOW} panel={{ week, players, rest: [] }} picker={picker} />);
    expectInOrder(all, ["Playing now", "Points ›", "T1 Faker"]);
    expect(all).not.toContain("Rest of your week");
  });

  test("the line under the head is the two teams' colours", () => {
    expect(page).toMatch(/<div class="team-line live__sides" aria-hidden="true"><i style="background:#[0-9A-F]{6}"><\/i><i style="background:#[0-9A-F]{6}"><\/i><\/div>/);
  });

  test("between games there is no clock, and a game with no winner known yet names none", () => {
    const between = html(<LiveNow {...LIVE_NOW} bug={{ ...LIVE_NOW.bug, clock: undefined, played: [{ game: 1, clock: "31:42" }] }} picker={picker} />);
    expect(between).not.toContain("14:20");
    expect(between).toContain("Game 1  <b>31:42</b>");
  });

  test("the seven rows' figures add up to the head's total, and the Captain's sum is written once", () => {
    const { players, rest, week } = LIVE_NOW.panel;
    expect([...players, ...rest].reduce((sum, p) => sum + (p.points ?? 0), 0)).toBe(week.total);
    expect(out.match(/ × /g)).toHaveLength(1);
  });

  test("the page's name is its h1, seen, and the panel's two groups each have a band", () => {
    expect(page).toContain("<h1>Live</h1>");
    expect(page.match(/<h2[^>]*band/g)).toHaveLength(2);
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
    expectInOrder(out, [...HEAD.filter((word) => word !== "14:20"), ...CHIPS, "Live points down", ...LIVE_ROWS, ...REST]);
    expect(out).not.toContain("—");
  });

  test("nothing claims to be moving: no clock, and no row marked Live", () => {
    expect(out).not.toContain("14:20");
    expect(html(<LiveDown {...LIVE_DOWN} picker={picker} />)).not.toContain("live__mark--small");
  });
});

describe("nothing live", () => {
  test("a series days away counts them, and with none to come and none played neither has a place", () => {
    const away = { ...LIVE_IDLE.next!, countdown: { days: 3, hours: 2, minutes: 5 } };
    expect(text(<LiveIdle {...LIVE_IDLE} next={away} picker={idlePicker} />)).toContain("3d2h5m");
    expectDaysIn(html(<LiveIdle {...LIVE_IDLE} next={{ ...away, countdown: DAY_AND_THREE_HOURS }} picker={idlePicker} />));
    const none = html(<LiveIdle {...LIVE_IDLE} next={undefined} last={[]} picker={idlePicker} />);
    expect(none).not.toMatch(/live__next|Also|Last series|team-line/);
  });

  test("the other series of a later day are under that day's name", () => {
    expect(text(<LiveIdle {...LIVE_IDLE} next={{ ...LIVE_IDLE.next!, today: false }} picker={idlePicker} />)).toContain("Also Sun 17 Jan");
  });

  const out = text(<LiveIdle {...LIVE_IDLE} picker={idlePicker} />);
  const page = html(<LiveIdle {...LIVE_IDLE} picker={idlePicker} />);

  test("the top bar's Live has no dot; with a series live it has (UI-012)", () => {
    expect(page).not.toContain("top-bar__item--live");
    expect(html(<LiveNow {...LIVE_NOW} picker={picker} />)).toContain("top-bar__item--live");
  });

  test("the next series and its countdown in the stream's place, that day's other one, the last two played, and all seven of your players in one list", () => {
    expectInOrder(out, [
      "Live", "LCK Cup Week 3", "Average", "79", "Your week", "109", "Not final", "Highest ›", "128",
      "Sun 17 Jan 8:00am · Best of 3", "KRX", "1h20m", "BRO",
      ...STREAMS.map(() => "Off"),
      "Also today", "Sun 17 Jan", "BFX", "10:30am", "DNS",
      "Last series", "Sat 16 Jan", "T1", "2–0", "DK", "Final", "Sat 16 Jan", "GEN", "2–1", "HLE", "Final",
      "Your players", "Points ›",
      "HLE Zeus", "GEN Canyon", "T1 Faker", "22 × 1.5", "33", "13/01 v HLE W 2–1 12", "16/01 v DK W 2–0 10", "GEN Ruler", "HLE Delight",
      "DK Siwoo", "9", "14/01 v NS W 2–0 5", "16/01 v T1 L 0–2 4", "T1 kkOma", "16",
    ]);
    expect(out).not.toMatch(/Playing now|Rest of your week|Bo3/);
    expect(page).not.toContain('role="img" aria-label="Stream');
    expect(page).not.toContain("live__mark");
  });

  test("the loser of a series played is quiet, and each series opens its page", () => {
    expect(page).toMatch(/series-mirror__code--lost">DK</);
    expect(page).toMatch(/href="\/series\/w3-sun-2"/);
  });

  test("the big next series opens its page, as the rows under it do (fireteam, F28)", () => {
    expect(page).toMatch(/<a class="live__next" href="\/series\/w3-sun-1"/);
  });

  test("every chip is off", () => {
    expect(page).not.toContain("live__chip--on");
    expect(out.match(/Off/g)).toHaveLength(STREAMS.length);
  });
});
