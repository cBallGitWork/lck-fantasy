// @vitest-environment node
// The Series page's Events tab (spec/12, Series page; approved/series/1440-events.png).
import { describe, expect, test } from "vitest";
import { LINE } from "../../fixtures/games";
import { MANAGER } from "../../fixtures/week3";
import { expectInOrder, html, plain, text } from "../../testing/render";
import { eventOf, eventsOf } from "./events";
import { SERIES_VIEWS } from "./fixtures";
import { SeriesFinal, SeriesLive } from "./SeriesPage";
import { EVENT, WORDS } from "./words";

const account = MANAGER.team;

/** The page above its footer. */
const page = (out: string) => out.split("<footer")[0] ?? "";

/** Events' rows as text: home's names or games, its count, the event, away's count, its names or games. */
const events = (out: string) =>
  page(out)
    .split('<div class="series__ev">')
    .slice(1)
    .map((row) => (row.split('<div class="series__coaches">')[0] ?? "").split(/<(?:div|span) class="series__ev-(?=side|mid|count)/).slice(1).map((cell) => plain(`<div class="series__ev-${cell}`)));

test("every scoring line has an event to list it as, so none drops off the page", () => {
  for (const line of Object.values(LINE)) expect(eventOf(line).line).toBe(line);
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

test("Events, 2–1, counts a name over one game and lists a coach's games (UI-606; 1440-three.png)", () => {
  const rows = events(html(<SeriesFinal series={SERIES_VIEWS.final21.series} account={account} openOn={WORDS.events} />));
  expect(rows.find((row) => row[2] === EVENT.gold)).toEqual(["GEN Ruler×3GEN Canyon×2GEN Chovy×2GEN Kiin", "8", EVENT.gold, "6", "HLE Zeus×2HLE KanaviHLE ZekaHLE GumayusiHLE Delight"]);
  expect(rows.find((row) => row[2] === EVENT.drakes)).toEqual(["Game 1Game 3", "2", EVENT.drakes, "2", "Game 2Game 3"]);
});

test("two solo kills in one game count as two, as each scores (spec/05, Solo kill +1 each; approved/series/series.html)", () => {
  const { series } = SERIES_VIEWS.final;
  const [first, ...rest] = series.home.players;
  const twice = first!.games.map((game, i) => (game && i === 0 ? { ...game, lines: [LINE.solo, LINE.solo] } : game && { ...game, lines: [] }));
  const home = { ...series.home, players: [{ ...first!, games: twice }, ...rest] };
  const rows = events(html(<SeriesFinal series={{ ...series, home }} account={account} openOn={WORDS.events} />));
  expect(rows.find((row) => row[2] === EVENT.solo)?.[0]).toContain(`${first!.name}×2`);
});

describe("Solo kills and Steals wait for the series to be final (spec/12, Series page; spec/11, Live)", () => {
  const over = SERIES_VIEWS.final.series;

  test("held back until final, the other events not", () => {
    const shown = (final: boolean) => Object.values(eventsOf(over, final)).flatMap((rows) => rows.map((row) => row.kind.word));
    expect(shown(true)).toEqual(expect.arrayContaining([EVENT.solo, EVENT.steal]));
    expect(shown(false)).not.toContain(EVENT.solo);
    expect(shown(false)).not.toContain(EVENT.steal);
    expect(shown(false)).toContain(EVENT.firstBlood);
  });

  test("live, and over but Not final, the page holds them back too, as Points does (#758)", () => {
    const final = text(<SeriesFinal series={over} account={account} openOn={WORDS.events} />);
    const notFinal = text(<SeriesFinal series={over} account={account} final={false} openOn={WORDS.events} />);
    const live = text(<SeriesLive series={over} account={account} openOn={WORDS.events} />);
    expect(final).toContain(EVENT.solo);
    expect(notFinal).toContain("Not final");
    for (const held of [notFinal, live]) {
      expect(held).not.toContain(EVENT.solo);
      expect(held).not.toContain(EVENT.steal);
      expect(held).toContain(EVENT.firstBlood);
    }
  });
});
