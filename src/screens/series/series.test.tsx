// @vitest-environment node
import { describe, expect, test } from "vitest";
import { MANAGER, WEEK1_SERIES, WEEK2_SERIES, WEEK3_SERIES_AT_POINTS, WEEK4_SERIES } from "../../fixtures/week3";
import { PATHS, pathTo, seriesGo } from "../../paths";
import { expectInOrder, html, htmlAt, plain, text } from "../../testing/render";
import { LINE } from "../../fixtures/games";
import { eventOf, eventRows } from "./events";
import { SERIES_BY_ID, SERIES_VIEWS } from "./fixtures";
import { SeriesFinal, SeriesLive, SeriesNext } from "./SeriesPage";
import { EVENT, WORDS } from "./words";

const account = MANAGER.team;

/** The page above its footer. */
const page = (out: string) => out.split("<footer")[0] ?? "";

/** Markup without each name's EO line, which ownership.test.tsx reads. */
const withoutOwnership = (markup: string) => markup.replace(/<small class="series__eo[^"]*">.*?<\/small>/g, "");

/** Each side of each board row: its opening tag, its text (each EO line left out) and its markup. */
const halves = (out: string) =>
  page(out)
    .split('<div class="series__half')
    .slice(1)
    .map((piece) => {
      const markup = piece.split('<div class="series__spine')[0] ?? "";
      return { tag: piece.split(">")[0] ?? "", words: plain(`<div${withoutOwnership(markup)}`), markup };
    });

/** The half naming `name`. */
const half = (out: string, name: string) => halves(out).find((one) => one.words.includes(name));

/** The text of the half naming `name`, from its outer edge to the spine. */
const halfOf = (out: string, name: string) => half(out, name)?.words ?? "";

/** The opening tag of the half naming `name`: its classes and where it sits. */
const placeOfHalf = (out: string, name: string) => half(out, name)?.tag ?? "";

/** Events' rows as text: home's names, the event, away's names. */
const events = (out: string) =>
  page(out)
    .split(/<div class="series__ev(?: series__ev--ruled)?">/)
    .slice(1)
    .map((row) =>
      row
        .split('<div class="series__ev-')
        .slice(1)
        .map((cell) => plain(`<div class="series__ev-${cell}`)),
    );

/** The line under the scorebug, as text. */
const metaLine = (out: string) => plain((out.split('class="series__meta"')[1] ?? "").split("</div>")[0]!);

test("every scoring line has an event to list it as, so none drops off the page", () => {
  for (const line of Object.values(LINE)) expect(eventOf(line).line).toBe(line);
});

describe("final, 2–0 (1440.png)", () => {
  const view = <SeriesFinal series={SERIES_VIEWS.final.series} account={account} />;
  const out = html(view);
  const words = text(view);

  test("is the series screen, under the league's link in the bar", () => {
    expect(out).toContain('data-screen="series"');
    expect(out).toMatch(/aria-current="page"[^>]*>LCK/);
    expect(out).toContain('href="/schedule"');
  });

  test("shows the back link, scorebug, the final line, a line a game, then the two tabs (spec/12, Series page)", () => {
    expectInOrder(words, ["‹ Schedule", "T1", "5–1", "2–0", "3–3 · Dplus KIA", "DK", "Final", "Bo3 · Split 1 Week 3 · Sat 16 Jan", "10:30am"]);
    expectInOrder(words, ["Game 1", "T1 won", "31:42", "VOD ↗", "Game 2", "T1 won", "27:10", "VOD ↗", "Events", "Player stats"]);
    expect(words).not.toContain("Watch");
  });

  test("edges each game line in its winner's colour, its crest on it, and no Player of the Game (Craig, 8 Dec 2026)", () => {
    const line = (out.split('class="series__game-line"')[1] ?? "").split('class="series__game-line"')[0]!;
    expect(line).toMatch(/^ style="border-left-color:#/);
    expect(line).toContain('alt="T1 crest"');
    expect(out).not.toContain("Player of the Game");
    expect(line).not.toContain("Faker");
  });

  test("has two tabs, Events open first (UI-161; spec/12-pages.md:89-91)", () => {
    expect(out).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*>Events</);
    expect(out).toMatch(/role="tab"[^>]*aria-selected="false"[^>]*>Player stats</);
    expect(out).toContain('role="tabpanel"');
  });

  test("has one h1, the series, for a reader (plate.md, Accessibility; UI-811)", () => {
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    expect(out).toContain('<h1 class="unseen">T1 v DK</h1>');
  });

  test("draws each team's crest in the scorebug (spec/13-korean-touches.md:29; UI-167)", () => {
    expectInOrder(out, ['class="series__bug"', 'alt="T1 crest"', "series__bug-score", 'alt="DK crest"']);
  });

  test("heads the board with each team's crest, code and name at its own end", () => {
    expectInOrder(plain(out.split('class="series__head"')[1] ?? ""), ["T1", "Dplus KIA", "DK"]);
    expectInOrder(out.split('class="series__head"')[1] ?? "", ['alt="T1 crest"', "Dplus KIA", 'alt="DK crest"']);
  });

  test("sets You beside Average at the line's right, with no worked difference (spec/12, Series page)", () => {
    // You: Faker 10, kkOma 8 and Siwoo 4, the dotted totals on Player stats, as 1440-stats.png.
    expect(metaLine(out)).toMatch(/10:30amYou 22 · Average 14$/);
    expect(words).not.toMatch(/[+−]6\b/);
  });

  test("drops the loser's code to plain weight", () => {
    expect(out).toMatch(/series__bug-team series__bug-team--away series__bug-team--lost/);
  });

  test("Events lists each event somebody earned, in order, centred, each team's names either side (UI-162, UI-606; spec/12-pages.md:98-103)", () => {
    expect(events(out)).toEqual([
      ["Faker", "First blood", "—"],
      ["Faker", "Solo kills", "—"],
      ["Oner", "Steals", "—"],
      ["Doran (2)Oner (2)Faker (2)Peyz (2)Keria", "Gold lead at 15", "Siwoo"],
      ["DoranFakerPeyz", "Deathless", "—"],
      ["kkOmaGame 1Game 2", "First tower", "—"],
      ["kkOmaGame 2", "Most drakes", "—"],
      ["kkOmaGame 1Game 2", "Most barons", "—"],
    ]);
  });

  test("shows only an event somebody earned: no quadra, penta, elder or quick win here (UI-163)", () => {
    for (const none of [EVENT.quadra, EVENT.penta, EVENT.elders, EVENT.quickWin]) expect(words).not.toContain(none);
  });

  test("draws each event's mark on its square over its word, and a rule above the coach's lines", () => {
    expect(out).toMatch(/<div class="series__ev-mid"><span class="series__square series__square--blood"><svg[^>]*aria-hidden="true"[\s\S]*?<\/svg><\/span>First blood<\/div>/);
    expectInOrder(out, ["series__ev--ruled", "First tower"]);
    expect(out.match(/series__ev--ruled/g)).toHaveLength(1);
  });

  test("links each name on Events to its card and marks your players as yours", () => {
    expect(out).toContain('href="/player/faker"');
    expect(out).toContain('href="/coach/kkoma"');
    expect(out.split(EVENT.firstBlood)[0]).toMatch(/<a(?=[^>]*href="\/player\/faker")(?=[^>]*class="hit-target yours")[^>]*><b>Faker<\/b><\/a><span class="unseen" role="img" aria-label="Your player"/);
  });
});

describe("Player stats, 2–0 (1440-stats.png)", () => {
  const out = html(<SeriesFinal series={SERIES_VIEWS.final.series} account={account} openOn={WORDS.playerStats} />);

  test("opens on Player stats when asked, and Events no longer", () => {
    expect(out).toMatch(/aria-selected="true"[^>]*>Player stats</);
    expect(out).not.toContain("series__ev-mid");
  });

  test("a row a role, each side's games from its edge in, each name beside its series total at the centre (UI-164, UI-601; spec/12-pages.md:92-94)", () => {
    // Home: game 1, game 2, the name, the total; away mirrors it: the total, the name, game 1, game 2.
    expect(halfOf(out, "Doran")).toBe("K'Sante3217Rumble4306Doran7");
    expect(halfOf(out, "Lucid")).toBe("−2LucidSejuani−1134Maokai−1052");
    expect(halfOf(out, "kkOma")).toBe("23kkOma8W +3");
    expect(halfOf(out, "cvMax")).toBe("−1L −1cvMax00");
  });

  test("heads each side's games with W or L, and Series over the totals", () => {
    const [home, away] = halves(out).map((one) => one.words);
    expect(home).toBe("Game 1WGame 2WSeries");
    expect(away).toBe("SeriesGame 1LGame 2L");
  });

  test("fills the best 2 games' points, a minus on red, and fills a minus total red", () => {
    expect(out).not.toContain("series__bare");
    expect(out).toMatch(/series__box series__box--minus">−1</);
    expect(out).toMatch(/series__tot num series__tot--minus">−2</);
  });

  test("puts each K/D/A figure behind its own mark, named for a reader, never as 2/1/7", () => {
    expect(out).toMatch(/aria-label="Kills"[\s\S]*?<\/svg>2<\/span><span><svg[^>]*aria-label="Deaths"[\s\S]*?<\/svg>1<\/span><span><svg[^>]*aria-label="Assists"[\s\S]*?<\/svg>7</);
    expect(text(<SeriesFinal series={SERIES_VIEWS.final.series} account={account} openOn={WORDS.playerStats} />)).not.toContain("2/1/7");
  });

  test("draws a coach's lines as their marks, named", () => {
    expect(halfOf(out, "Faker")).toBe("Orianna4528Sylas6706Faker10");
    expect(out).toMatch(/aria-label="First tower"[\s\S]*?aria-label="Most barons"/);
  });

  test("shades your players' halves and dots them", () => {
    expect(placeOfHalf(out, "Faker")).toContain("series__half--mine");
    expect(placeOfHalf(out, "Siwoo")).toContain("series__half--mine");
    expect(placeOfHalf(out, "Doran")).not.toContain("series__half--mine");
  });
});

describe("final, 2–1 (1440-21.png)", () => {
  const view = <SeriesFinal series={SERIES_VIEWS.final21.series} account={account} openOn={WORDS.playerStats} />;
  const out = html(view);

  test("names the teams in the scorebug and the three games", () => {
    expectInOrder(text(view), ["GEN", "Gen.G · 6–0", "2–1", "4–2 · Hanwha Life", "HLE", "Final", "8:00am", "Game 1", "GEN won", "29:05", "Game 2", "HLE won", "34:48", "Game 3", "GEN won", "26:31"]);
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

  test("greys a dropped game and leaves its points bare", () => {
    expect(halfOf(out, "Kiin")).toBe("Rumble3315Jax−1042K'Sante2227Kiin5");
    expect(half(out, "Kiin")?.markup).toMatch(/series__cell series__cell--dropped[\s\S]*Jax[\s\S]*series__bare">−1</);
  });

  test("a sub has his own row under the player he replaced, a dash where each sat out, and the player facing them stands as tall as both (UI-602; spec/12-pages.md:126-127)", () => {
    expect(halfOf(out, "Zeka")).toBe("2ZekaTaliyah−1232Ahri3517—");
    expect(halfOf(out, "Kael")).toBe("−1KaelSub——Azir−1243");
    expect(placeOfHalf(out, "Zeka")).toContain("grid-row:1 / span 1");
    expect(placeOfHalf(out, "Kael")).toContain("grid-row:2 / span 1");
    expect(placeOfHalf(out, "Chovy")).toContain("grid-row:1 / span 2");
    expect(out).toMatch(/class="series__spine" style="grid-column:2;grid-row:1 \/ span 2"[^>]*>[\s\S]*?Mid/);
  });

  test("Events counts a name over one game and lists a coach's games (UI-606)", () => {
    const rows = events(html(<SeriesFinal series={SERIES_VIEWS.final21.series} account={account} />));
    expect(rows.find((row) => row[1] === EVENT.gold)).toEqual(["KiinCanyon (2)Chovy (2)Ruler (3)", EVENT.gold, "Zeus (2)KanaviZekaGumayusiDelight"]);
    expect(rows.find((row) => row[1] === EVENT.drakes)).toEqual(["RyuGame 1Game 3", EVENT.drakes, "HommeGame 2Game 3"]);
  });
});

test("two solo kills in one game count as two, as each scores (spec/05, Solo kill +1 each; approved/series/series.html)", () => {
  const { series } = SERIES_VIEWS.final;
  const [first, ...rest] = series.home.players;
  const twice = first!.games.map((game, i) => (game && i === 0 ? { ...game, lines: [LINE.solo, LINE.solo] } : game && { ...game, lines: [] }));
  const home = { ...series.home, players: [{ ...first!, games: twice }, ...rest] };
  const rows = events(html(<SeriesFinal series={{ ...series, home }} account={account} />));
  expect(rows.find((row) => row[1] === EVENT.solo)?.[0]).toContain(`${first!.name} (2)`);
});

describe("live (1440-live.png)", () => {
  const view = <SeriesLive series={SERIES_VIEWS.live.series} account={account} />;
  const out = html(view);

  test("shows the score so far, Live and Not final, Watch ›, and the live game's Live tag and clock", () => {
    expectInOrder(text(view), ["T1", "4–1", "1–0", "3–2 · Dplus KIA", "DK", "Live", "Not final", "Bo3 · Split 1 Week 3 · Sat 16 Jan", "10:30amWatch ›", "Game 1", "T1 won", "31:42", "VOD ↗", "Game 2", "Live", "14:20"]);
    expect(out).toContain('href="/live"');
    expect(text(view).match(/14:20/g)).toHaveLength(1);
  });

  test("sets You beside Average while live, under the Not final tag (1440-live.png)", () => {
    expect(metaLine(out)).toMatch(/^>LiveNot final.*Watch ›You 10 · Average 6$/);
  });

  test("drops neither team's code while live, and adds no series result", () => {
    expect(out).not.toContain("series__bug-team--lost");
    expect(text(<SeriesLive series={SERIES_VIEWS.live.series} account={account} openOn={WORDS.playerStats} />)).not.toMatch(/W \+3|L −1/);
  });

  test("heads the live game's column with the Live tag", () => {
    const stats = html(<SeriesLive series={SERIES_VIEWS.live.series} account={account} openOn={WORDS.playerStats} />);
    expect(halves(stats)[0]?.words).toBe("Game 1WGame 2LiveSeries");
    expect(halfOf(stats, "Siwoo")).toBe("3SiwooK'Sante2224Rumble1211");
  });

  test("holds back Solo kills and Steals until the series is final (spec/12, Series page; spec/11)", () => {
    const final = SERIES_VIEWS.final.series;
    const shown = (live: boolean) => eventRows(final, live).map((row) => row.kind.word);
    expect(shown(false)).toEqual(expect.arrayContaining([EVENT.solo, EVENT.steal]));
    expect(shown(true)).not.toContain(EVENT.solo);
    expect(shown(true)).not.toContain(EVENT.steal);
    expect(shown(true)).toContain(EVENT.firstBlood);
  });
});

describe("before it starts (1440-next.png)", () => {
  const view = <SeriesNext series={SERIES_VIEWS.next.series} account={account} />;
  const out = html(view);

  test("shows v, the format tag, the day and time, Watch ›, then both rosters, and no tabs", () => {
    expectInOrder(text(view), ["HLE", "Hanwha Life · 4–2", "v", "3–2 · Dplus KIA", "DK", "Bo3", "Split 1 Week 4 · Wed 20 Jan", "8:00amWatch ›", "Hanwha Life", "Zeus", "Siwoo"]);
    expect(out).not.toContain('role="tab"');
  });

  test("faces the rosters across the spine in role order, coach last", () => {
    const rows = out
      .split('<div class="series__row')
      .slice(1)
      .map((row) => plain(`<div${withoutOwnership(row)}`));
    expect(rows).toEqual(["ZeusTopSiwoo", "KanaviJungleLucid", "ZekaMidShowMaker", "GumayusiBotAiming", "DelightSupportBeryL", "HommeCoachcvMax"].map((row) => expect.stringContaining(row)));
    expect(placeOfHalf(out, "Delight")).toContain("series__half--mine");
  });
});

test("a link to a series that doesn't exist shows No such series and LCK hub › (spec/12, Series page)", async () => {
  const out = await htmlAt(pathTo(seriesGo("w99-sun-9")));
  expect(out).toContain('data-screen="series"');
  expectInOrder(plain(out), [WORDS.noSuchSeries, `${WORDS.hub} ›`]);
  expect(out).toMatch(new RegExp(`href="${PATHS.hub}"[^>]*>${WORDS.hub} ›`));
});

test("an address that is a word every object holds is no series either: it says so, never a blank page", async () => {
  for (const id of ["constructor", "toString", "__proto__"]) expect(plain(await htmlAt(pathTo(seriesGo(id)))), id).toContain(WORDS.noSuchSeries);
});

test("each series a link opens is in the fixture, at the preview's moment: every series of Weeks 1 to 4", () => {
  const ids = [...WEEK1_SERIES, ...WEEK2_SERIES, ...WEEK3_SERIES_AT_POINTS, ...WEEK4_SERIES].map((s) => s.id).sort();
  expect(Object.keys(SERIES_BY_ID).sort()).toEqual(ids);
  expect([SERIES_BY_ID["w3-sat-1"]?.state, SERIES_BY_ID["w3-sat-2"]?.state, SERIES_BY_ID["w4-wed-1"]?.state]).toEqual(["final", "live", "next"]);
});
