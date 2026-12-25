// @vitest-environment node
import { describe, expect, test } from "vitest";
import { SAMPLE_MANAGER, WEEK1_SERIES, WEEK2_SERIES, WEEK3_SERIES_AT_POINTS, WEEK4_SERIES } from "../../fixtures/week3";
import { PATHS, pathTo, seriesGo } from "../../paths";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, htmlAt, plain, text } from "../../testing/render";
import { LINE } from "../../fixtures/games";
import { eventOf, eventsOf } from "./events";
import { SERIES_BY_ID, SERIES_VIEWS } from "./fixtures";
import { SeriesFinal, SeriesLive, SeriesNext } from "./SeriesPage";
import { EVENT, WORDS } from "./words";

const account = SAMPLE_MANAGER.teamName;

/** The page above its footer. */
const page = (out: string) => out.split("<footer")[0] ?? "";

/** Markup without each name's effective ownership and a narrow window's line of games, which have tests of their own. */
const bare = (markup: string) => markup.replace(/<span class="series__eo[\s\S]*?%<\/span>/g, "").replace(/<span class="series__sum[^>]*>(?:<(span|s) class="series__mini[\s\S]*?<\/span>[^<]*<\/\1>)*<\/span>/g, "");

/** Each side of each board row: its opening tag, its text (the player, then a cell a game) and its markup. */
const halves = (out: string) =>
  page(out)
    .split('<div class="series__half')
    .slice(1)
    .map((piece) => {
      const markup = piece.split(/<div class="series__(?:tt|spine|more)|<button/)[0] ?? "";
      return { tag: piece.split(">")[0] ?? "", words: plain(`<div${bare(markup)}`), markup };
    });

/** The half naming `name`. */
const half = (out: string, name: string) => halves(out).find((one) => one.words.includes(name));

/** The text of the half naming `name`: the player, then his games. */
const halfOf = (out: string, name: string) => half(out, name)?.words ?? "";

/** The opening tag of the half naming `name`: its classes and where it sits. */
const placeOfHalf = (out: string, name: string) => half(out, name)?.tag ?? "";

/** Player stats' rows as text, each read left team, its total, the role, the right team, its total. */
const statRows = (out: string) =>
  page(out)
    .split(/<div class="series__st[ "]/)
    .slice(1)
    .map((row) => plain(`<div ${bare(row.split('<div class="series__more"')[0]!).replace(/<button[\s\S]*?<\/button>/g, "")}`));

/** Events' rows as text: home's names or games, its count, the event, away's count, its names or games. */
const events = (out: string) =>
  page(out)
    .split('<div class="series__ev">')
    .slice(1)
    .map((row) => (row.split('<div class="series__coaches">')[0] ?? "").split(/<(?:div|span) class="series__ev-(?=side|mid|count)/).slice(1).map((cell) => plain(`<div class="series__ev-${cell}`)));

/** The head, from the back link to the right team, as text. */
const headOf = (out: string) => plain(`<header${(out.split("<header")[1] ?? "").split("</header>")[0]!}`);

/** You and Average, as text. */
const versus = (out: string) => plain(`<p${(out.split('<p class="series__versus"')[1] ?? "").split("</p>")[0]!}`);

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

  test("heads the page with the back link, what and when, then each team either side of the score and Final (What binds 1 to 3)", () => {
    expect(headOf(out)).toBe("T1 v DK‹ ScheduleBest of 3 · Split 1 · Week 3 16 Jan 10:30amT1 5–1T1 2, DK 020FinalDKDplus KIA 3–3");
    expect(words).not.toContain("Watch");
  });

  test("leaves a team's name out where it is its code, so T1 reads once", () => {
    expect(out).toMatch(/<b class="series__code">T1<\/b><p class="series__sub"> <b class="num">5–1<\/b>/);
    expect(out).toMatch(/<b class="series__code">DK<\/b><p class="series__sub"><span>Dplus KIA<\/span>/);
  });

  test("reads the score once to a reader, as T1 2, DK 0, the drawn digits unread", () => {
    expect(out).toMatch(/<span class="unseen">T1 2, DK 0<\/span><span aria-hidden="true">2<\/span><i aria-hidden="true"><\/i><span class="series__digit--lost" aria-hidden="true">0<\/span>/);
  });

  test("a cell a game under the head, then You and Average, then the two tabs (What binds 4 and 5)", () => {
    expectInOrder(words, ["Final", "Game 1", "31:42", "VOD ↗", "Game 2", "27:10", "VOD ↗", "You 22", "Average 14", "Player stats", "Events"]);
  });

  test("marks each game with its winner's crest, said as T1 won, and no Player of the Game (Craig, 8 Dec 2026)", () => {
    const line = (out.split('<div class="series__game">')[1] ?? "").split('<div class="series__game">')[0]!;
    expect(line).toMatch(/<span class="series__winner" role="img" aria-label="T1 won"><img[^>]*alt="T1 crest"/);
    expect(out).not.toContain("Player of the Game");
    expect(line).not.toContain("Faker");
  });

  test("has two tabs, Player stats open first (UI-161; spec/12-pages.md:89-91)", () => {
    expect(out).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*>Player stats</);
    expect(out).toMatch(/role="tab"[^>]*aria-selected="false"[^>]*>Events</);
    expect(out).toContain('role="tabpanel"');
  });

  test("has one h1, the series, for a reader (plate.md, Accessibility; UI-811)", () => {
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    expect(out).toContain('<h1 class="unseen">T1 v DK</h1>');
  });

  test("draws each team's crest either side of the score, with nothing behind it (spec/13-korean-touches.md:29; UI-167)", () => {
    expectInOrder(out, ['<span class="series__crest"><img', 'alt="T1 crest"', "series__digits", '<span class="series__crest"><img', 'alt="DK crest"']);
  });

  test("rules the head off in the two teams' colours, unread", () => {
    expect(out).toMatch(/<div class="series__sides" aria-hidden="true"><i style="background:#[0-9A-F]{6}"><\/i><i style="background:#[0-9A-F]{6}"><\/i><\/div>/);
  });

  test("sets You beside Average, with no worked difference (spec/12, Series page)", () => {
    // You: Faker 10, kkOma 8 and Siwoo 4, the yours totals on Player stats, as 1440-stats.png.
    expect(versus(out)).toBe("You 22Average 14");
    expect(words).not.toMatch(/[+−]6\b/);
  });

  test("draws the loser's code and score light", () => {
    expect(out).toContain("series__team series__team--away series__team--lost");
    expect(out).not.toContain("series__team--home series__team--lost");
    expect(out.match(/series__digit--lost/g)).toHaveLength(1);
  });

});

describe("Events, 2–0 (1440-events.png)", () => {
  const view = <SeriesFinal series={SERIES_VIEWS.final.series} account={account} openOn={WORDS.events} />;
  const out = html(view);
  const words = text(view);

  test("opens on Events when asked, and Player stats no longer", () => {
    expect(out).toMatch(/aria-selected="true"[^>]*>Events</);
    expect(out).not.toContain("series__spine");
  });

  test("lists each event somebody earned, in order, with each side's count and names, most first (UI-162, UI-606; spec/12-pages.md)", () => {
    expect(events(out)).toEqual([
      ["T1 Faker", "1", "First blood", "0", ""],
      ["T1 Faker", "1", "Solo kills", "0", ""],
      ["T1 Oner", "1", "Steals", "0", ""],
      ["T1 Doran×2T1 Oner×2T1 Faker×2T1 Peyz×2T1 Keria", "9", "Gold lead at 15", "1", "DK Siwoo"],
      ["T1 DoranT1 FakerT1 Peyz", "3", "Deathless", "0", ""],
      ["Game 1Game 2", "2", "First tower", "0", ""],
      ["Game 2", "1", "Most drakes", "0", ""],
      ["Game 1Game 2", "2", "Most barons", "0", ""],
    ]);
  });

  test("the higher count is heavy and none is light", () => {
    const row = out.split('<div class="series__ev">')[1] ?? "";
    expect(row).toContain('<span class="series__ev-count num series__ev-count--top">1</span>');
    expect(row).toContain('<span class="series__ev-count num series__ev-count--none">0</span>');
  });

  test("names the two coaches once, over their lines, each linked to his card", () => {
    expectInOrder(plain(out), ["Deathless", "T1 kkOma", "Coaches", "DK cvMax", "First tower"]);
    expect(plain(out).match(/kkOma/g)).toHaveLength(1);
    expect(out).toContain('href="/coach/kkoma"');
  });

  test("shows only an event somebody earned: no quadra, penta, elder or quick win here (UI-163)", () => {
    for (const none of [EVENT.quadra, EVENT.penta, EVENT.elders, EVENT.quickWin]) expect(words).not.toContain(none);
  });

  test("draws each event's mark on its square beside its name, unread", () => {
    expect(out).toMatch(/<div class="series__ev-mid"><span class="series__square"><svg[^>]*aria-hidden="true"[\s\S]*?<\/svg><\/span><span>First blood<\/span><\/div>/);
  });

  test("names each player as his team bar, code and name, with no role icon, linked to his card, yours on the yours fill", () => {
    expect(out.split(EVENT.firstBlood)[0]).toMatch(
      /<span class="series__pl series__pl--mine"><a class="hit-target series__chip" href="\/player\/faker"><span class="player-name series__nm"><i class="team-bar[^>]*><\/i><span class="player-name__team series__nm-team">T1<\/span> <span class="player-name__name series__nm-name">Faker<\/span><\/span><span class="unseen" role="img" aria-label="Your player"><\/span><\/a><\/span>/,
    );
    expect(out).toMatch(/<span class="series__pl"><a class="hit-target series__chip" href="\/player\/oner">/);
  });
});

describe("Player stats, 2–0 (1440.png)", () => {
  const view = <SeriesFinal series={SERIES_VIEWS.final.series} account={account} />;
  const out = html(view);

  test("a row a role: each team's player, his points in each game, and his series total by the spine, with no champion until it opens (UI-164, UI-601; What binds 11 to 13)", () => {
    const [, top, jungle, , , , coach] = statRows(out);
    expect(top).toBe("T1 Doran347TopDK Siwoo224");
    expect(jungle).toBe("T1 Oner336JungleDK Lucid−1−1−2");
    expect(coach).toBe("T1 kkOma238W +3CoachDK cvMax00−1L −1");
  });

  test("places the left team's total left of the spine and the right team's right of it, whatever the reading order", () => {
    // Read out: the left team, its total, the role, then the right team and its total.
    expectInOrder(out, ["series__half series__half--home", "series__tt series__tt--home", 'class="series__spine"', "series__half series__half--away", "series__tt series__tt--away"]);
    // Drawn: each piece in its own column, the two totals either side of the spine.
    const board = cssFile(import.meta.dirname, "stats.css");
    const pieces = ["series__half--home", "series__tt--home", "series__spine", "series__tt--away", "series__half--away"];
    const columns = ["home", "home-total", "spine", "away-total", "away"];
    expect(pieces.map((piece) => cssRule(board, `.${piece}`).trim())).toEqual(columns.map((column) => `grid-column: ${column};`));
    const row = cssRule(board, ".series__st");
    expect([...row.matchAll(/\[([\w-]+)\]/g)].map((name) => name[1])).toEqual(["start", ...columns, "arrow"]);
  });

  test("heads each side's games with Game n, and Best 2 over the totals", () => {
    expect(statRows(out)[0]).toBe("Game 1Game 2Best 2Best 2Game 1Game 2");
  });

  test("a closed row holds a game's points on the square, his shirt beside his name (What binds 11 and 12)", () => {
    expect(half(out, "Doran")?.markup).toContain('<div class="series__gc"><span class="series__p num">3</span></div>');
    expect(half(out, "Doran")?.markup).toContain("series__shirt");
    expect(half(out, "Doran")?.markup).not.toContain("K&#x27;Sante");
  });

  test("a name's link holds his name alone: his ownership and his games stand beside it, so the link reads as him", () => {
    const link = out.match(/<a class="hit-target series__chip" href="\/player\/faker">[\s\S]*?<\/a>/)?.[0] ?? "";
    expect(plain(link)).toBe("T1 Faker");
    expect(link).toContain('aria-label="Your player"');
    expect(out).toMatch(/href="\/player\/faker">[\s\S]*?<\/a><span class="series__eo num"[\s\S]*?<\/span><span class="series__sum num">/);
    // On a narrow window the link lies over the whole place, so it carries no fill of its own to cover them.
    expect(cssFile(import.meta.dirname, "stats.css").split("@media")[1]).toMatch(/\.series__half \.series__pl--mine \.series__chip \{[^}]*background: none;/);
  });

  test("marks a minus game and a minus total, and nothing else, as a fall", () => {
    expect(out).toMatch(/series__p num series__p--minus">−1</);
    expect(out).toMatch(/series__tot num series__tot--minus">−2</);
    expect(out).not.toMatch(/series__p--minus">\d/);
    expect(out).not.toContain("series__p--drop");
  });

  test("a coach's opened row draws his lines as their marks, named, with the series result under his total (What binds 13 and 14)", () => {
    const open = html(<SeriesFinal series={SERIES_VIEWS.final.series} account={account} openRow="coach" />);
    expect(halfOf(open, "kkOma")).toBe("T1 kkOma23");
    expect(open.split('<div class="series__more"')[1]).toMatch(/class="series__lines">[\s\S]*aria-label="First tower"[\s\S]*aria-label="Most barons"/);
    expect(open).toMatch(/series__tot num">8<\/span><small>W \+3<\/small>/);
  });

  test("puts your players on the yours fill, with no dot, and nobody else", () => {
    expect(half(out, "Faker")?.markup).toContain("series__pl--mine");
    expect(half(out, "Siwoo")?.markup).toContain("series__pl--mine");
    expect(half(out, "Doran")?.markup).not.toContain("series__pl--mine");
    expect(out).not.toContain('class="dot');
  });

  test("every row arrives shut, ending in an arrow that names its role; a narrow window sets his games in order under his name (What binds 11 and 19)", () => {
    expect(half(out, "Doran")?.markup).toContain('<span class="series__sum num"><span class="series__mini"><span class="unseen">G1 </span>3</span><span class="series__mini"><span class="unseen">G2 </span>4</span></span>');
    expect(out).toMatch(/<button type="button" class="series__arrow key-bare"[^>]*aria-expanded="false" aria-label="Top games">/);
    expect(out.match(/class="series__arrow/g)).toHaveLength(6);
    expect(out).not.toContain("series__more");
  });

  test("an opened row lists a line a game: champion, K/D/A and points for each team either side of G1", () => {
    const open = html(<SeriesFinal series={SERIES_VIEWS.final.series} account={account} openRow="mid" />);
    expect(open.match(/series__st series__st--open/g)).toHaveLength(1);
    expect(open).toMatch(/aria-expanded="true" aria-label="Mid games"/);
    expect(plain(`<div${(open.split('<div class="series__more"')[1] ?? "").split('<div class="series__st')[0]!}`)).toBe("K D AK D AOrianna5/2/84G1Taliyah2/2/30Sylas7/0/66G2Azir1/4/2−1");
  });
});

describe("final, 2–1 (1440-three.png)", () => {
  const view = <SeriesFinal series={SERIES_VIEWS.final21.series} account={account} openRow="top" />;
  const out = html(view);

  test("names the teams in the head and the three games", () => {
    expect(headOf(out)).toBe("GEN v HLE‹ ScheduleBest of 3 · Split 1 · Week 3 16 Jan 8:00amGENGen.G 6–0GEN 2, HLE 121FinalHLEHanwha Life 4–2");
    expectInOrder(text(view), ["Game 1", "29:05", "Game 2", "34:48", "Game 3", "26:31"]);
  });

  test("sets You beside Average", () => {
    // Canyon 7, Ruler 7, Zeus 7 and Delight 4.
    expect(versus(out)).toBe("You 25Average 19");
  });

  test("signed out or with no team, Average alone (Craig, 28 Nov 2026)", () => {
    const series = { ...SERIES_VIEWS.final21.series, line: { you: null, average: 19 } };
    const line = versus(html(<SeriesFinal series={series} account={null} />));
    expect(line).toBe("Average 19");
    expect(line).not.toContain(WORDS.you);
  });

  test("strikes a dropped game through, off the square, in its row, its small square and its opened line (What binds 12, 14 and 19)", () => {
    expect(halfOf(out, "Kiin")).toBe("GEN Kiin3−12");
    expect(half(out, "Kiin")?.markup).toContain('<div class="series__gc"><s class="series__p series__p--drop num">−1</s></div>');
    expect(half(out, "Kiin")?.markup).toContain('<s class="series__mini series__mini--drop"><span class="unseen">G2 </span>−1</s>');
    expect(out.split('<div class="series__more"')[1]).toMatch(/series__ml-side--home series__ml-side--drop"><span class="series__ch">Jax</);
  });

  test("past three games a side, as in a best of five, every game keeps a column", () => {
    const { series } = SERIES_VIEWS.final21;
    const five = <T,>(games: readonly T[]) => [...games, ...games].slice(0, 5);
    const team = (side: typeof series.home) => ({ ...side, players: side.players.map((p) => ({ ...p, games: five(p.games) })), coach: { ...side.coach, games: five(side.coach.games) } });
    const long = html(<SeriesFinal series={{ ...series, games: five(series.games), home: team(series.home), away: team(series.away) }} account={account} />);
    expect(statRows(long)[0]).toBe("G1G2G3G4G5Best 2Best 2G1G2G3G4G5");
    expect(half(long, "Kiin")?.markup.match(/class="series__gc"/g)).toHaveLength(5);
    expect(long).toContain("series__board--long");
    expect(out).not.toContain("series__board--long");
  });

  test("a sub has his own line under the player he replaced, a dash where each sat out, and the player facing them stands as tall as both (UI-602; spec/12-pages.md:126-127)", () => {
    expect(halfOf(out, "Zeka")).toBe("HLE Zeka−13—");
    expect(halfOf(out, "Kael")).toBe("HLE KaelSub——−1");
    expect(placeOfHalf(out, "Zeka")).toContain("grid-row:1 / span 1");
    expect(placeOfHalf(out, "Kael")).toContain("grid-row:2 / span 1");
    expect(placeOfHalf(out, "Chovy")).toContain("grid-row:1 / span 2");
    expect(out).toMatch(/class="series__spine" style="grid-row:1 \/ span 2"[^>]*>[\s\S]*?Mid/);
  });

  test("Events counts a name over one game and lists a coach's games (UI-606)", () => {
    const rows = events(html(<SeriesFinal series={SERIES_VIEWS.final21.series} account={account} openOn={WORDS.events} />));
    expect(rows.find((row) => row[2] === EVENT.gold)).toEqual(["GEN Ruler×3GEN Canyon×2GEN Chovy×2GEN Kiin", "8", EVENT.gold, "6", "HLE Zeus×2HLE KanaviHLE ZekaHLE GumayusiHLE Delight"]);
    expect(rows.find((row) => row[2] === EVENT.drakes)).toEqual(["Game 1Game 3", "2", EVENT.drakes, "2", "Game 2Game 3"]);
  });
});

test("two solo kills in one game count as two, as each scores (spec/05, Solo kill +1 each; approved/series/series.html)", () => {
  const { series } = SERIES_VIEWS.final;
  const [first, ...rest] = series.home.players;
  const twice = first!.games.map((game, i) => (game && i === 0 ? { ...game, lines: [LINE.solo, LINE.solo] } : game && { ...game, lines: [] }));
  const home = { ...series.home, players: [{ ...first!, games: twice }, ...rest] };
  const rows = events(html(<SeriesFinal series={{ ...series, home }} account={account} openOn={WORDS.events} />));
  expect(rows.find((row) => row[2] === EVENT.solo)?.[0]).toContain(`${first!.name}×2`);
});

describe("live (drawn before the reskin, 1440-live.png)", () => {
  const view = <SeriesLive series={SERIES_VIEWS.live.series} account={account} />;
  const out = html(view);

  test("shows the score so far, Live and Not final, Watch ›, and the live game's Live tag and clock", () => {
    expect(headOf(out)).toBe("T1 v DK‹ ScheduleBest of 3 · Split 1 · Week 3 16 Jan 10:30amT1 4–1T1 1, DK 010LiveNot finalWatch ›DKDplus KIA 3–2");
    expectInOrder(text(view), ["Game 1", "31:42", "VOD ↗", "Game 2", "Live", "14:20"]);
    expect(out).toContain('href="/live"');
    expect(text(view).match(/14:20/g)).toHaveLength(1);
  });

  test("sets You beside Average while live", () => {
    expect(versus(out)).toBe("You 10Average 6");
  });

  test("draws neither team light while live, and adds no series result", () => {
    expect(out).not.toContain("series__team--lost");
    expect(out).not.toContain("series__digit--lost");
    expect(text(<SeriesLive series={SERIES_VIEWS.live.series} account={account} />)).not.toMatch(/W \+3|L −1/);
  });

  test("heads the live game's column with the Live tag", () => {
    const stats = html(<SeriesLive series={SERIES_VIEWS.live.series} account={account} />);
    expect(halves(stats)[0]?.words).toBe("Game 1Game 2Live");
    expect(halfOf(stats, "Siwoo")).toBe("DK Siwoo+0.8821");
  });

  test("holds back Solo kills and Steals until the series is final (spec/12, Series page; spec/11)", () => {
    const final = SERIES_VIEWS.final.series;
    const shown = (live: boolean) => Object.values(eventsOf(final, live)).flatMap((rows) => rows.map((row) => row.kind.word));
    expect(shown(false)).toEqual(expect.arrayContaining([EVENT.solo, EVENT.steal]));
    expect(shown(true)).not.toContain(EVENT.solo);
    expect(shown(true)).not.toContain(EVENT.steal);
    expect(shown(true)).toContain(EVENT.firstBlood);
  });
});

describe("before it starts (drawn before the reskin, 1440-next.png)", () => {
  const view = <SeriesNext series={SERIES_VIEWS.next.series} account={account} />;
  const out = html(view);

  test("shows v for the score, what and when, Watch ›, then both rosters, and no tabs, games or You", () => {
    expect(headOf(out)).toBe("HLE v DK‹ ScheduleBest of 3 · Split 1 · Week 4 20 Jan 8:00amHLEHanwha Life 4–2vWatch ›DKDplus KIA 3–2");
    expectInOrder(text(view), ["Watch ›", "Zeus", "Siwoo"]);
    expect(out).not.toContain('role="tab"');
    expect(out).not.toContain("series__games");
    expect(out).not.toContain("series__versus");
  });

  test("faces the rosters across the spine in role order, coach last on the quiet tint", () => {
    const rows = page(out)
      .split(/<div class="series__st series__st--roster[ "]/)
      .slice(1)
      .map((row) => plain(`<div ${bare(row).replace(/<span class="hint series__root[\s\S]*?<\/span><\/span>/g, "")}`));
    expect(rows).toEqual(["HLE ZeusTopDK Siwoo", "HLE KanaviJungleDK Lucid", "HLE ZekaMidDK ShowMaker", "HLE GumayusiBotDK Aiming", "HLE DelightSupportDK BeryL", "HLE HommeCoachDK cvMax"]);
    expect(out.match(/series__st--roster series__st--coach/g)).toHaveLength(1);
    expect(half(out, "Delight")?.markup).toContain("series__pl--mine");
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
