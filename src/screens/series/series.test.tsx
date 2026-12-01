// @vitest-environment node
import { describe, expect, test } from "vitest";
import { MANAGER, WEEK1_SERIES, WEEK2_SERIES, WEEK3_SERIES_AT_POINTS, WEEK4_SERIES } from "../../fixtures/week3";
import { PATHS, pathTo, seriesGo } from "../../paths";
import { expectInOrder, html, htmlAt, plain, text } from "../../testing/render";
import { EVENT_WORD, WORDS } from "./words";
import { SERIES_BY_ID, SERIES_VIEWS } from "./fixtures";
import { SeriesFinal, SeriesLive, SeriesNext } from "./SeriesPage";
import { eventRows, metaLine, ofName } from "./pageText";

const account = MANAGER.team;

describe("final, 2–0: Events (1440.png)", () => {
  const view = <SeriesFinal series={SERIES_VIEWS.final.series} account={account} />;
  const out = html(view);
  const words = text(view);

  test("is the series screen, under Schedule", () => {
    expect(out).toContain('data-screen="series"');
    expect(out).toMatch(/aria-current="page"[^>]*>Schedule/);
    expect(out).toContain('href="/lck"');
  });

  test("shows the back link, the scorebug, the final line, a line a game, then the tabs and the board", () => {
    expectInOrder(words, ["‹ LCK", "T1", "5–1", "2–0", "DK", "3–3", "Final", "Bo3 · Split 1 Week 3 · Sat 16 Jan", "10:30am", "Game 1", "T1 won", "Faker", "31:42", "VOD ↗", "Game 2", "T1 won", "Faker", "27:10", "VOD ↗", "Events", "Player stats", "T1", "Dplus KIA", "DK"]);
    expect(words).not.toContain("Watch");
  });

  test("has one h1, the series, for a reader (plate.md, Accessibility; UI-811)", () => {
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    expect(out).toContain('<h1 class="unseen">T1 v DK</h1>');
  });

  test("draws each team's crest in the scorebug, and turns over the winner's games (spec/13-korean-touches.md:29; UI-167)", () => {
    expectInOrder(out, ['class="series__bug"', 'alt="T1 crest"', "series__bug-score", "series__bug-figure series__bug-figure--on", ">2<", 'class="series__bug-figure"', ">0<", 'alt="DK crest"']);
  });

  test("sets You beside Average at the line's right, with no worked difference (spec/12, Series page)", () => {
    // You: Faker 10, kkOma 8 and Siwoo 4, the dotted totals on the page, as 1440-stats.png.
    expect(metaLine(out)).toMatch(/10:30amYou 22 · Average 14$/);
    expect(words).not.toMatch(/[+−]6\b/);
  });

  test("names each team once, on the board's head, and gives each game's length and VOD once", () => {
    expect(words.match(/Dplus KIA/g)).toHaveLength(1);
    expect(words.match(/31:42/g)).toHaveLength(1);
    expect(words.match(/VOD/g)).toHaveLength(2);
  });

  test("drops the loser's code to plain weight", () => {
    expect(out).toContain("series__bug-team series__bug-team--away series__bug-team--lost");
  });

  test("UI-161: two tabs, Events open first, then Player stats, both teams across a centre spine (spec/12-pages.md:89-91)", () => {
    const tabs = [...out.matchAll(/role="tab"[^>]*aria-selected="(true|false)"[^>]*>([^<]+)</g)].map(([, on, word]) => [word, on]);
    expect(tabs).toEqual([
      [WORDS.events, "true"],
      [WORDS.stats, "false"],
    ]);
    expect(out).toContain('role="tabpanel"');
    expectInOrder(out, ['class="series__band"', "series__band-team--home", ">T1<", "series__band-team--away", ">DK<", 'class="series__event-mark"']);
  });

  test("UI-162: Events lists the earned lines in order, centred, each mark over its word, the names either side, coach lines under a rule (spec/12-pages.md:98-103)", () => {
    expect(eventRows(out)).toEqual([
      ["Faker", "First blood", "—"],
      ["Faker", "Solo kills", "—"],
      ["Oner", "Steals", "—"],
      ["Doran (2)Oner (2)Faker (2)Peyz (2)Keria", "Gold lead at 15", "Siwoo"],
      ["DoranFakerPeyz", "Deathless", "—"],
      ["kkOmaGame 1Game 2", "First tower", "—"],
      ["kkOmaGame 2", "Most drakes", "—"],
      ["kkOmaGame 1Game 2", "Most barons", "—"],
    ]);
    expect(out).toContain("series__event series__event--rule");
    expectInOrder(out, ['class="series__event-mark"><span class="line-mark-square line-mark--firstBlood"', "</svg></span>First blood"]);
  });

  test("Events dots your players and links each to his card", () => {
    expect(out).toContain('href="/player/faker"');
    expect(out).toContain('href="/coach/kkoma"');
    expectInOrder(out, ["<b>kkOma</b>", "me-dot", "Game 1"]);
  });

  test("UI-163: only an event somebody earned shows: no Quadras, Pentas, Most elders or Quick win (spec/12-pages.md:102)", () => {
    for (const word of [EVENT_WORD.quadra, EVENT_WORD.penta, EVENT_WORD.elders, EVENT_WORD.quickWin]) expect(words).not.toContain(word);
  });
});

describe("final, 2–1: Player stats (1440-21.png)", () => {
  const view = <SeriesFinal series={SERIES_VIEWS.final21.series} account={account} tab={WORDS.stats} />;
  const out = html(view);

  test("names the teams in the scorebug and the three games", () => {
    expectInOrder(text(view), ["GEN", "6–0", "2–1", "HLE", "4–2", "Final", "8:00am", "Game 1", "GEN won", "Chovy", "29:05", "Game 2", "HLE won", "Zeus", "34:48", "Game 3", "GEN won", "Canyon", "26:31"]);
  });

  test("opens Player stats when asked", () => {
    expect(out).toMatch(/aria-selected="true"[^>]*>Player stats</);
    expect(out).not.toContain("series__event-mark");
  });

  test("sets You beside Average (1440-21.png)", () => {
    // Canyon 7, Ruler 7, Zeus 7 and Delight 4.
    expect(metaLine(out)).toMatch(/You 25 · Average 19$/);
  });

  test("signed out or with no team, Average alone (Craig, 28 Nov 2026)", () => {
    const series = { ...SERIES_VIEWS.final21.series, line: { you: null, average: 19 } };
    const line = metaLine(html(<SeriesFinal series={series} account={null} />));
    expect(line).toMatch(/8:00amAverage 19$/);
    expect(line).not.toContain(WORDS.you);
  });

  test("heads each game's column with its W or L for that side, and Series at the spine", () => {
    expectInOrder(text(view), ["Game 1W", "Game 2L", "Game 3W", "Series", "Series", "Game 1L", "Game 2W", "Game 3L"]);
  });

  test("UI-164, UI-601: a row a role, each cell champion, K/D/A behind its marks and points; the name beside his series total at the centre (spec/12-pages.md:92-94)", () => {
    const kiin = ofName(out, "Kiin");
    expect(kiin.side).toBe("home");
    expect(plain(kiin.body).startsWith("Rumble3315Jax−1042K'Sante2227Kiin5")).toBe(true);
    // Home: games, name, total at the spine; away: total at the spine, name, games.
    expectInOrder(kiin.body, ['class="series__name"', "<b>Kiin</b>", 'class="series__total num">5<']);
    const zeus = ofName(out, "Zeus");
    expectInOrder(zeus.body, ['class="series__total num">7<', 'class="series__name"', "<b>Zeus</b>", "Aatrox"]);
    // Across the spine: Kiin left of it, Top in it, Zeus right of it.
    expect(kiin.style).toContain("grid-column:1");
    expect(zeus.style).toContain("grid-column:3");
    expectInOrder(out, ["<b>Zeus</b>", 'class="series__spine" style="grid-column:2', 'aria-label="Top"']);
    expectInOrder(kiin.body, ['aria-label="Kills"', ">3<", 'aria-label="Deaths"', ">1<", 'aria-label="Assists"', ">5<"]);
  });

  test("UI-601: the best 2 filled, a dropped game greyed and bare, a minus total on red", () => {
    const kiin = ofName(out, "Kiin").body;
    expectInOrder(kiin, ['class="series__box">3<', 'class="series__cell series__cell--dropped"', 'class="series__bare">−1<', 'class="series__box">2<']);
    expect(ofName(out, "Kael").body).toContain('class="series__total num series__total--minus">−1<');
    expect(ofName(out, "Kanavi").body).toContain('class="series__box series__box--minus">−1<');
  });

  test("a crown before the Player of the Game's points", () => {
    expectInOrder(ofName(out, "Chovy").body, ["Azir", 'aria-label="Player of the Game"', 'class="series__box">4<']);
  });

  test("UI-602: a sub has his own row under the player he replaced; the player facing them stands as tall as both (spec/12-pages.md:126-127)", () => {
    const zeka = ofName(out, "Zeka");
    const kael = ofName(out, "Kael");
    const chovy = ofName(out, "Chovy");
    expect(zeka.style).toContain("grid-row:1 / span 1");
    expect(kael.style).toContain("grid-row:2 / span 1");
    expect(kael.body).toContain(`<small class="quiet">${WORDS.sub}</small>`);
    expect(plain(zeka.body).endsWith("Ahri3517—")).toBe(true);
    expect(zeka.body).not.toContain("<b>Kael</b>");
    expect(plain(kael.body).startsWith(`−1Kael${WORDS.sub}——Azir`)).toBe(true);
    expect(chovy.style).toContain("grid-row:1 / span 2");
    expectInOrder(out, ["<b>Zeka</b>", "<b>Kael</b>", 'aria-label="Bot"']);
  });

  test("the coach last, under a rule: his lines' marks and points, his total with W +3 or L −1", () => {
    expectInOrder(out, ['class="series__row series__row--coach"', 'aria-label="First tower"', 'aria-label="Most drakes"', 'aria-label="Most barons"', ">9<", "W +3", 'aria-label="Coach"', ">3<", "L −1", "<b>Homme</b>"]);
  });

  test("dots and fills your players' halves and links each to his card", () => {
    expect(ofName(out, "Canyon").mine).toBe(true);
    expect(ofName(out, "Kiin").mine).toBe(false);
    expect(out).toContain('href="/player/canyon"');
    expect(out).toContain('href="/coach/ryu"');
  });
});

describe("live (1440-live.png)", () => {
  const view = <SeriesLive series={SERIES_VIEWS.live.series} account={account} />;
  const out = html(view);

  test("shows the score so far, Live and Not final, Watch ›, and the live game's clock", () => {
    expectInOrder(text(view), ["T1", "4–1", "1–0", "DK", "3–2", "Live", "Not final", "Solo kills and steals count once final", "Bo3 · Split 1 Week 3 · Sat 16 Jan", "10:30amWatch ›", "Game 1", "T1 won", "31:42VOD ↗", "Game 2", "Live", "14:20", "Events", "Player stats"]);
    expect(out).toContain('href="/live"');
    expect(text(view).match(/14:20/g)).toHaveLength(1);
  });

  test("sets You beside Average while live, under the Not final tag (1440-live.png)", () => {
    expect(metaLine(out)).toMatch(/^>LiveNot final.*Watch ›You 10 · Average 6$/);
  });

  test("drops neither team's code while live, turns over the leader's games, and adds no series result", () => {
    expect(out).not.toContain("series__bug-team--lost");
    expect(out.match(/series__bug-figure--on/g)).toHaveLength(1);
    expect(text(<SeriesLive series={SERIES_VIEWS.live.series} account={account} tab={WORDS.stats} />)).not.toMatch(/W \+3|L −1/);
  });

  test("Events holds solo kills and steals back until the final (spec/12, Series page; spec/11)", () => {
    const words = eventRows(out).map(([, word]) => word);
    expect(words).not.toContain(EVENT_WORD.solo);
    expect(words).not.toContain(EVENT_WORD.steal);
    expect(words).toContain(EVENT_WORD.firstBlood);
  });

  test("Player stats heads the live game with the Live tag, and shows its lines", () => {
    const stats = html(<SeriesLive series={SERIES_VIEWS.live.series} account={account} tab={WORDS.stats} />);
    expectInOrder(plain(stats), ["Game 1W", "Game 2Live", "Series", "Series", "Game 1L", "Game 2Live"]);
    expect(plain(ofName(stats, "Siwoo").body).startsWith("3Siwoo")).toBe(true);
  });
});

describe("before it starts (1440-next.png)", () => {
  const view = <SeriesNext series={SERIES_VIEWS.next.series} account={account} />;
  const out = html(view);

  test("shows v, the format tag, the day and time, Watch ›, and no tabs", () => {
    expectInOrder(text(view), ["HLE", "4–2", "v", "DK", "3–2", "Bo3", "Split 1 Week 4 · Wed 20 Jan", "8:00amWatch ›", "HLE", "Hanwha Life", "Dplus KIA", "DK"]);
    expect(text(view).match(/Hanwha Life/g)).toHaveLength(1);
    expect(out).not.toContain('role="tab"');
  });

  test("both rosters face each other across the spine, in role order, coach last", () => {
    expectInOrder(text(view), ["Zeus", "Top", "Siwoo", "Kanavi", "Jungle", "Lucid", "Zeka", "Mid", "ShowMaker", "Gumayusi", "Bot", "Aiming", "Delight", "Support", "BeryL", "Homme", "Coach", "cvMax"]);
    expectInOrder(out, ['class="series__row series__row--next series__row--coach"', "<b>Homme</b>", "<b>cvMax</b>"]);
    expectInOrder(out, ["<b>Delight</b>", "me-dot"]);
  });
});

test("a link to a series that doesn't exist shows No such series and LCK hub › (spec/12, Series page)", async () => {
  const out = await htmlAt(pathTo(seriesGo("w99-sun-9")));
  expect(out).toContain('data-screen="series"');
  expectInOrder(plain(out), [WORDS.noSuchSeries, `${WORDS.hub} ›`]);
  expect(out).toMatch(new RegExp(`href="${PATHS.hub}"[^>]*>${WORDS.hub} ›`));
});

test("UI-161: a series link opens on Events, the two teams across the spine (spec/12-pages.md:89-91)", async () => {
  const out = await htmlAt(pathTo(seriesGo("w3-sat-1")));
  expect(out).toMatch(/aria-selected="true"[^>]*>Events</);
  expect(out).toContain('class="series__event-mark"');
});

test("each series a link opens is in the fixture, at the preview's moment: every series of Weeks 1 to 4", () => {
  const ids = [...WEEK1_SERIES, ...WEEK2_SERIES, ...WEEK3_SERIES_AT_POINTS, ...WEEK4_SERIES].map((s) => s.id).sort();
  expect(Object.keys(SERIES_BY_ID).sort()).toEqual(ids);
  expect([SERIES_BY_ID["w3-sat-1"]?.state, SERIES_BY_ID["w3-sat-2"]?.state, SERIES_BY_ID["w4-wed-1"]?.state]).toEqual(["final", "live", "next"]);
});
