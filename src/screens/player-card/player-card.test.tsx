// @vitest-environment node
import { describe, expect, test } from "vitest";
import { T1_FIXTURES, T1_PLAYED } from "../../fixtures/t1Season";
import { weekStarts } from "../../parts";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, htmlAt, plain, text } from "../../testing/render";
import { reads, WEEK } from "../../server/card.fixture";
import { WORDS } from "./words";
import { CARD_FROM_PICK_TEAM, CARD_FROM_POINTS, CARD_WITH_NEWS, WEEK4_BEFORE_GAMES } from "./fixtures";
import { PlayerCard } from "./PlayerCard";
import { playerCardOf } from "./server";
import { PlayerCardPage } from ".";

const PARTS = `${import.meta.dirname}/../../parts`;
/** The shared full card's styles, then the player card's own. */
const CSS = cssFile(PARTS, "card/FullCard.css");
const OWN_CSS = cssFile(import.meta.dirname, "player-card.css");
/** A stylesheet's rules for a window this wide or narrower. */
const upTo = (css: string, width: number) => css.split(`@media (max-width: ${width}px)`)[1]?.split("@media")[0] ?? "";
/** The headline: team, name, role, legal name, price and its last move; then the season's rank, group and points. */
const HEAD = ["T1", "Faker", "Mid", "Lee Sang-hyeok", "₩18.5m", "₩0.5m", "Season", "2nd", "Among 10 mids", "55"];
const STRIP_NEXT = ["Next 3 series", "W4 · Wed", "v", "KT", "Best of 3", "W4 · Sat", "v", "GEN", "Best of 3", "W5 · Thu", "v", "BRO", "Best of 3"];
const TABS = ["This week", "Fixtures", "History", "Champions"];
const PICK_TEAM_KEYS = ["Captain", "Swap with bench", "Sell", "Compare ›"];
const STRIP = ["Last 3 series", "W2 · Fri", "v", "BFX", "11", "pts", "W3 · Wed", "v", "HLE", "12", "pts", "W3 · Sat", "v", "DK", "5", "pts", "Live", ...STRIP_NEXT];
/** The card as Pick Team opens it, with its keys (spec/12, The player card: Buttons); a test's own props win. */
const FromPickTeam = (props: Parameters<typeof PlayerCardPage>[0]) => <PlayerCardPage openedFrom="pickTeam" {...props} />;
/** The rail, after the open tab: Owned with its rank, the week's transfers, then the Season's lines; no Form (Craig, 27 Dec 2026). */
const RAIL = ["Owned", "46%", "1st", "Transfers this week", "In", "1,204", "Out", "310"];
const SEASON = [
  "Season", "13 games", "Total", "Per game", "Pts",
  "Kills", "64", "4.9", "+19",
  "Assists", "86", "6.6", "+16",
  "Deaths", "26", "2.0", "−4",
  "Gold lead at 15", "9", "0.7", "+9",
  "Solo kills", "5", "0.4", "+5",
  "First blood", "3", "0.2", "+3",
  "Deathless", "4", "0.3", "+4",
  "Quadra+", "1", "0.1", "+1",
  "Steals", "2", "0.2", "+2",
];

describe("History, opened from Pick Team", () => {
  const out = text(<FromPickTeam />);

  test("shows no hangul: his name is his team's bar, code and name (plate.md, Never 1 and Rules 4; UI-353)", () => {
    const markup = html(<FromPickTeam />);
    expect(markup).not.toMatch(/[\u3131-\u318E\uAC00-\uD7A3]/);
    expect(markup).toMatch(/<h1 class="short-card__name"><i class="team-bar team-bar--wide"[^>]*><\/i><span class="short-card__team">T1<\/span> <span class="short-card__handle">Faker<\/span>/);
  });

  test("holds the picture's content in its order", () => {
    expectInOrder(out, [
      ...HEAD,
      ...PICK_TEAM_KEYS,
      ...STRIP,
      ...TABS,
      "LCK Cup 2027",
      "Series", "Result", "Games", "K D A", "Pts",
      "Week 1", "₩17.5m", "18",
      "Wed", "v", "GEN", "L 1–2", "3", "7/9/10", "9",
      "Sat", "v", "NS", "W 2–0", "2", "9/3/11", "9",
      "Week 2", "₩18.0m", "20",
      "Wed", "v", "DNS", "W 2–0", "2", "14/4/16", "9",
      "Fri", "v", "BFX", "W 2–1", "3", "13/6/14", "11",
      "Week 3", "₩18.5m", "12",
      "Wed", "v", "HLE", "W 2–1", "3", "18/3/20", "12",
      "Past seasons", "LCK, scored by Flol",
      "Season", "Games", "K D A", "Per game", "Pts",
      "LCK 2026", "98", "392/171/598", "4.2", "412",
      "LCK 2025", "104", "405/188/611", "4.4", "455",
      ...RAIL,
      ...SEASON,
    ]);
  });

  test("shows each week's price and total once, on its band", () => {
    expect(out.match(/₩17\.5m/g)).toHaveLength(1);
    expect(out.match(/₩18\.0m/g)).toHaveLength(1);
    const bands = [...html(<FromPickTeam />).matchAll(/<tr class="full-card__week">(.*?)<\/tr>/g)].map((m) => plain(m[1] ?? ""));
    expect(bands).toEqual(["Week 1₩17.5m18", "Week 2₩18.0m20", "Week 3₩18.5m12"]);
  });

  test("marks History as the chosen tab, the tabs in display capitals", () => {
    const markup = html(<FromPickTeam />);
    expect(markup).toMatch(/aria-selected="true"[^>]*>History</);
    expect(markup).toContain('class="tabs tabs--close-phone tabs--display"');
  });

  test("puts his rank and group beside the season's points, the points bare (What binds 3)", () => {
    expect(html(<FromPickTeam />)).toMatch(
      /full-card__label caps-label">Season<\/span><b class="full-card__rank">2nd<\/b><span class="full-card__group">Among 10 mids<\/span><\/p><b class="full-card__total display-face num">55<\/b>/,
    );
  });

  test("the backdrop reaches the sheet's right edge behind the points, never stopping short of them (What binds 3)", () => {
    const backdrop = cssRule(CSS, ".full-card__hero .full-card__backdrop");
    expect(backdrop).toContain("inset: auto calc(-1 * var(--s-6)) ");
    expect(backdrop).toContain("width: calc(100% + var(--s-6) + var(--s-1));");
  });

  test("each finished series has its W or L on its square in History and in Last 3, the live one none; the price's rise keeps its chip (What binds 6 and 8)", () => {
    const markup = html(<FromPickTeam />);
    const results = (part: string) => [...part.matchAll(/class="result-square[^"]*">([WL])</g)].map((m) => m[1]);
    const [before = "", history = ""] = markup.split('class="full-card__history"');
    expect(results(before.split("Next 3 series")[0]!)).toEqual(["W", "W"]);
    expect(results(history)).toEqual(["L", "W", "W", "W", "W"]);
    expect(history).toContain('<span class="result-square">L</span> 1–2');
    expect(markup.match(/class="(rise|fall)[ "]/g)).toHaveLength(1);
    expect(markup).toMatch(/<span class="rise short-card__move" role="img" aria-label="[^"]*">₩0\.5m<\/span>/);
  });

  test("a fall is red with ▼ and no move shows no chip", () => {
    expect(html(<FromPickTeam card={{ ...CARD_FROM_PICK_TEAM, priceMove: -0.2 }} />)).toMatch(/<span class="fall short-card__move"[^>]*>₩0\.2m<\/span>/);
    expect(html(<FromPickTeam card={{ ...CARD_FROM_PICK_TEAM, priceMove: 0 }} />)).not.toContain("short-card__move");
  });
});

describe("a sheet at 1440, the whole screen on a phone (What binds 1 and 12)", () => {
  const markup = html(<FromPickTeam />);

  test("opens as the full card's sheet, named for his team and him", () => {
    expect(markup).toMatch(/<div class="modal__box modal__box--full" role="dialog" aria-modal="true" aria-label="T1 Faker">/);
  });

  test("its top row carries his team's bar, code and name for a phone, then Close as a quiet key", () => {
    expect(markup).toMatch(
      /<div class="modal__top"><span class="modal__name"><span class="player-name"><i class="team-bar team-bar--wide"[^>]*><\/i><span class="player-name__team">T1<\/span> <span class="player-name__name">Faker<\/span><\/span><\/span><button type="button" class="outlined-key key-outlined outlined-key--quiet quiet-box">Close <span aria-hidden="true">✕<\/span><\/button><\/div>/,
    );
  });

  test("the season stats stand in the rail beside every tab, after the tab's tables, so a phone can lift them above the tab row; no tab shows form (Craig, 27 Dec 2026)", () => {
    for (const tab of TABS) {
      const out = text(<FromPickTeam initialTab={tab as (typeof TABS)[number] & Parameters<typeof PlayerCardPage>[0]["initialTab"]} />);
      expectInOrder(out, [...HEAD, ...STRIP, ...TABS, ...RAIL, ...SEASON]);
      expect(out).not.toMatch(/\bForm\b/);
    }
    expect(markup).toMatch(/<aside class="full-card__rail"><dl class="full-card__rows">/);
  });
});

describe("the phone's layout (What binds 12 to 15)", () => {
  const phone = upTo(CSS, 600);

  test("the card is the whole screen, its top row pinned with his name shown in it", () => {
    const modal = upTo(cssFile(PARTS, "controls/Modal.css"), 600);
    expect(cssRule(modal, ".modal--full")).toContain("padding: 0;");
    const box = cssRule(modal, ".modal__box--full");
    expect(box).toContain("width: 100%;");
    expect(box).toContain("min-height: 100%;");
    const top = cssRule(modal, ".modal__top");
    expect(top).toContain("position: sticky;");
    expect(top).toContain("top: 0;");
    expect(top).toContain("height: var(--m-player-card-top);");
    expect(cssRule(modal, ".modal__name")).toContain("display: flex;");
  });

  test("the head shows no second name, yet the card's one heading is still read out", () => {
    const name = cssRule(upTo(cssFile(PARTS, "display/ShortCard.css"), 600), ".short-card__who--full .short-card__name");
    expect(name).toContain("clip-path: inset(50%);");
    expect(name).not.toContain("display: none");
  });

  test("one column: the rail's rows, the series and the Season's lines stand above the tab row, then the open tab", () => {
    const column = upTo(CSS, 1240);
    expect(cssRule(column, ".full-card__body")).toContain("flex-direction: column;");
    const order = [".full-card__rows", ".full-card__strip", ".full-card__lines", ".full-card__tabs", ".full-card__tab"];
    expect(order.map((part) => cssRule(column, part).match(/order: (\d)/)?.[1])).toEqual(["1", "2", "3", "4", "5"]);
  });

  test("the act row is pinned at the foot, 56 high, after the rest of the card", () => {
    const acts = cssRule(phone, ".full-card__acts");
    expect(acts).toContain("position: sticky;");
    expect(acts).toContain("bottom: 0;");
    expect(acts).toContain("order: 1;");
    expect(acts).toContain("min-height: var(--m-player-card-foot);");
  });

  test("Swap with bench shortens to Swap", () => {
    expect(cssRule(upTo(OWN_CSS, 600), ".player-card__wide")).toContain("display: none;");
  });
});

describe("This week, opened from Points with T1 v DK game 2 live: the same card as from Pick Team", () => {
  const screen = <FromPickTeam card={CARD_FROM_POINTS} initialTab="This week" openedFrom="points" />;
  const out = text(screen);

  test("holds the picture's content in its order", () => {
    expectInOrder(out, [
      ...HEAD,
      "Compare ›",
      ...STRIP,
      ...TABS,
      // His effective ownership for the week beside the total (spec/12, Series page; Craig, 9 Dec 2026), on the week's band.
      "Week 3", "EO 46%", "Captain 17 ×1.5 =", "25",
      "Wed", "HLE", "W 2–1", "12",
      "Game", "Champion", "K D A", "Pts",
      "G1", "W", "Azir", "6/1/9", "5",
      "G2", "L", "Taliyah", "2/4/5", "2",
      "G3", "W", "Galio", "4/0/14", "7",
      "Sat", "DK", "1–0", "5",
      "G1", "W", "Orianna", "5/2/8", "4",
      "G2", "Sylas", "14:20", "3/0/2", "1",
      // Craig, 26 Dec 2026: it moved here from Points.
      "Captains averaged", "19",
      ...RAIL,
      ...SEASON,
    ]);
  });

  test("carries only Compare, none of the Pick Team keys", () => {
    const markup = html(screen);
    expect(markup).not.toContain("captain-state");
    expect(markup).not.toContain("outlined-key--quiet quiet-box\">Sell");
    for (const key of ["Make Captain", "Swap with bench", "Sell"]) expect(out).not.toContain(key);
    expect(markup).toMatch(/<div class="full-card__acts" role="group" aria-label="Actions"><span class="full-card__compare"><a[^>]*>Compare ›<\/a><\/span><\/div>/);
  });

  test("the dropped game keeps its square at full strength, the week's total a step larger (Craig, 31 Dec 2026)", () => {
    const css = cssFile(PARTS, "card/CardWeek.css");
    expect(html(screen)).toMatch(/card-week__dropped"><td[^>]*>G2<\/td><td[^>]*><span class="result-square">L</);
    expect(css).not.toContain("result-square");
    expect(cssRule(css, ".card-week__sum > b")).toContain("font-size: var(--size-mark);");
  });

  test("draws the game that doesn't count in quiet ink", () => {
    expect(html(screen)).toMatch(/card-week__dropped"><td[^>]*>G2<\/td>(?:(?!<\/tr>).)*Taliyah/);
    expect(html(screen).match(/card-week__dropped/g)).toHaveLength(1);
  });

  test("stands the week on a band and each series on a strip that opens its page", () => {
    const markup = html(screen);
    expect(markup).toMatch(/<h2 class="section-head display-face band band--card full-card__title">Week 3/);
    expect(markup.match(/<h3><a[^>]*class="[^"]*strip card-week__head"/g)).toHaveLength(2);
    expect(markup.match(/result-square--won">W</g)).toHaveLength(6);
    expect(markup).toContain('card-week__result num"><span class="result-square result-square--won">W</span> 2–1<');
    expect(markup).toContain('card-week__result num">1–0<');
  });

  test("says Live once, on the strip, and never Final", () => {
    expect(html(screen).match(/tag--live/g)).toHaveLength(1);
    expect(html(screen)).toMatch(/series-strip__figure"><b class="num">5<\/b> pts<span class="tag tag--live">Live<\/span>/);
    expect(out).not.toContain("Final");
  });
});

describe("the series strip (What binds 6)", () => {
  const markup = html(<FromPickTeam />);

  test("is two halves under their heads, a cell three lines with the other side's crest", () => {
    expect(markup).toContain('<div class="series-strip">');
    expect(markup.match(/series-strip__head/g)).toHaveLength(2);
    expect(markup).toMatch(/series-strip__day">W2 · Fri 8 Jan<\/span><span class="versus series-strip__versus">v <img class="crest" src="[^"]*" alt="BFX crest"[^>]*> <b class="hover-line">BFX<\/b><\/span><span class="series-strip__figure"><span class="result-square result-square--won">W<\/span> <b class="num">11<\/b> pts<\/span>/);
  });

  test("writes a series' length out, the next series leading and the two after it quiet", () => {
    expect(plain(markup).match(/Best of 3/g)).toHaveLength(3);
    expect(plain(markup)).not.toContain("Bo3");
    expect(markup.match(/series-strip__cell--first/g)).toHaveLength(1);
    expect(markup.match(/series-strip__cell--later/g)).toHaveLength(2);
  });

  test("a Best of 5 is written out too", () => {
    const next = CARD_FROM_PICK_TEAM.next.map((s, i) => (i === 0 ? { ...s, bestOf: 5 } : s));
    expectInOrder(text(<FromPickTeam card={{ ...CARD_FROM_PICK_TEAM, next }} />), ["Next 3 series", "KT", "Best of 5", "GEN", "Best of 3"]);
  });
});

describe("History lists every series this season, the strip's among them (What binds 8)", () => {
  test("oldest first, a week's series in the order played; Fixtures starts after the strip's 3 to come", () => {
    const history = text(<FromPickTeam />);
    const table = history.slice(history.indexOf("LCK Cup 2027"), history.indexOf("Past seasons"));
    expectInOrder(table, ["Week 1", "GEN", "NS", "Week 2", "DNS", "BFX", "W 2–1", "Week 3", "HLE", "W 2–1"]);
    const fixtures = text(<FromPickTeam initialTab="Fixtures" />);
    const listed = fixtures.slice(fixtures.indexOf("Your time"), fixtures.indexOf("Owned", fixtures.indexOf("Your time")));
    expect(listed).toContain("KRX");
    expect(listed).not.toContain("KT");
    expect(listed).not.toContain("BRO");
  });

  test("a week's total is his own points, every series of the week counted (spec/12: never the Captain's ×1.5)", () => {
    const rows = CARD_FROM_PICK_TEAM.history?.rows ?? [];
    const week2 = rows.filter((r) => r.week === 2).reduce((total, r) => total + r.points, 0);
    expect(text(<FromPickTeam />)).toContain(`Week 2₩18.0m${week2}`);
  });
});

test("each series in Fixtures and History opens its page (spec/12, Series page: opened from every series row anywhere)", () => {
  /** The series the tab's own rows open, without the strip's above it. */
  const opened = (tab: "Fixtures" | "History") => [...html(<FromPickTeam initialTab={tab} />).split('role="tabpanel"')[1]!.split("</table>")[0]!.matchAll(/href="\/series\/([^"]+)"/g)].map((m) => m[1]);
  expect(opened("Fixtures")).toEqual(T1_FIXTURES.slice(3).map((s) => s.id));
  expect(opened("History")).toEqual([...T1_PLAYED].reverse().map((s) => s.id));
});

describe("Fixtures, with a news line", () => {
  const screen = <FromPickTeam card={CARD_WITH_NEWS} initialTab="Fixtures" />;
  const out = text(screen);

  test("holds the picture's content in its order, the news under his head", () => {
    expectInOrder(out, [
      ...HEAD,
      "Rested for Wednesday's series",
      ...PICK_TEAM_KEYS,
      ...STRIP,
      ...TABS,
      "Week", "Series", "Your time",
      "5", "Sun", "KRX", "Best of 3", "10:30am",
      "6", "Wed", "DK", "Best of 3", "8:00am",
      "Sat", "HLE", "Best of 3", "10:30am",
      ...RAIL,
      ...SEASON,
    ]);
  });

  test("the news is the dark plate's line with its triangle, between his head and the act row", () => {
    expect(html(screen)).toMatch(/<\/header><span class="news-strip on-plate full-card__news">.*?Rested for Wednesday&#x27;s series.*?<\/span><div class="full-card__acts"/);
  });

  test("a long line wraps, never cut at the card's edge", () => {
    expect(cssRule(CSS, ".full-card__news")).toContain("white-space: normal;");
  });

  test("shows no news line when there is no news", () => {
    expect(html(<FromPickTeam />)).not.toContain("news-strip");
  });
});

describe("Champions", () => {
  const out = text(<FromPickTeam initialTab="Champions" />);

  test("holds the picture's content in its order, most games first", () => {
    expectInOrder(out, [
      ...HEAD,
      ...PICK_TEAM_KEYS,
      ...TABS,
      "Champion", "Games", "W–L", "Avg pts",
      "Azir", "4", "3–1", "4.8",
      "Galio", "3", "3–0", "5.7",
      "Orianna", "2", "1–1", "4.0",
      "Sylas", "2", "2–0", "4.0",
      "Taliyah", "1", "0–1", "2.0",
      "Ryze", "1", "1–0", "1.0",
      ...RAIL,
      ...SEASON,
    ]);
  });

  test("sorts by games whatever order the data comes in", () => {
    const shuffled = { ...CARD_FROM_PICK_TEAM, champions: [...(CARD_FROM_PICK_TEAM.champions ?? [])].reverse() };
    expectInOrder(text(<FromPickTeam card={shuffled} initialTab="Champions" />), ["Azir", "Galio", "Sylas", "Ryze"]);
  });
});

describe("the act row, opened from Pick Team (What binds 4)", () => {
  test("Captain is a state, never a key; Swap with bench and Sell are quiet keys; Compare is a link at the row's right", () => {
    const markup = html(<FromPickTeam />);
    expect(markup).toMatch(/<span class="captain-state full-card__state"><span class="captain-mark captain-mark--state" aria-hidden="true">C<\/span>Captain<\/span>/);
    expect(markup).toMatch(/<button type="button" class="outlined-key key-outlined outlined-key--quiet quiet-box"><svg class="swap-icon"[^>]*>.*?<\/svg><span>Swap<span class="player-card__wide"> with bench<\/span><\/span><\/button>/);
    expect(markup).toContain('<button type="button" class="outlined-key key-outlined outlined-key--quiet quiet-box">Sell</button>');
    expect(markup).not.toContain("main-action");
    expect(text(<FromPickTeam />)).not.toContain("Make ");
  });

  test("anyone but your Captain has the one mark key, Make Captain", () => {
    const noop = () => {};
    const card = <PlayerCard card={CARD_FROM_PICK_TEAM} actions={{ starter: true, mark: undefined, onMark: noop, onSwap: noop, onTransferOut: noop }} compare={{ to: "/stats" }} initialTab="History" />;
    expectInOrder(text(card), ["Make Captain", "Swap with bench", "Sell", "Compare ›"]);
    expect(html(card)).toContain('<button type="button" class="outlined-key key-outlined outlined-key--quiet quiet-box">Make Captain</button>');
    expect(html(card)).not.toContain("captain-state");
  });

  test("a starter who isn't your Captain opens with the key, never as your Captain (#891)", () => {
    const markup = html(<FromPickTeam initialMark={null} />);
    expect(markup).toContain(">Make Captain</button>");
    expect(markup).not.toContain("captain-state");
  });

  test("Double Captain's second wears C as 2nd Captain, beside Make Captain, which swaps the two (spec/04, spec/06; #1222)", () => {
    const markup = html(<FromPickTeam initialMark={null} second />);
    expect(markup).toMatch(/<span class="captain-state full-card__state"><span class="captain-mark captain-mark--state" aria-hidden="true">C<\/span>2nd Captain<\/span>/);
    expectInOrder(text(<FromPickTeam initialMark={null} second />), ["Make Captain", "2nd Captain", "Swap with bench", "Sell"]);
    expect(text(<FromPickTeam />)).not.toContain("2nd Captain");
    expect(text(<FromPickTeam initialMark={null} />)).not.toContain("2nd Captain");
  });

  test("a bench player's card has no Captain key: only a starter can be Captain (spec/04)", () => {
    const out = text(<FromPickTeam starter={false} initialMark={null} />).split("This week")[0]!;
    expectInOrder(out, ["Swap with bench", "Sell", "Compare ›"]);
    expect(out).not.toContain("Captain");
  });
});

describe("a player with no games yet (#891)", () => {
  const fresh = { ...CARD_FROM_PICK_TEAM, season: { ...CARD_FROM_PICK_TEAM.season, points: null, place: null }, ownedPct: null, ownedPlace: null };
  const out = text(<FromPickTeam card={fresh} />);

  test("shows a dash for his season and owned, not 0, and no place", () => {
    expectInOrder(out, ["Season", "—", "Last 3 series", "Owned", "—", "Transfers this week"]);
    expect(out).not.toContain("Among ");
  });
});

describe("This week before any of his games (Week 4, a later moment)", () => {
  const before = { ...CARD_FROM_PICK_TEAM, thisWeek: WEEK4_BEFORE_GAMES };
  const screen = <FromPickTeam card={before} initialTab="This week" />;
  const out = text(screen);

  test("lists the week's series with opponent and time, points as —", () => {
    expectInOrder(out, [...TABS, "Week 4", "—", "Wed", "KT", "10:30am", "—", "Sat", "GEN", "8:00am", "—", "Owned"]);
  });

  test("shows no games, no score and no Captain line yet", () => {
    const tab = out.slice(out.indexOf("Champions"), out.indexOf("Owned"));
    expect(tab).toMatch(/^ChampionsWeek 4\s*—Wed 20 Janv\s*KT10:30am—Sat 23 Janv\s*GEN8:00am—$/);
  });

  test("fills in game by game: a started series shows its games, the next still —", () => {
    const [first, second] = WEEK4_BEFORE_GAMES.series;
    if (!first || !second) throw new Error("Week 4 has two T1 series");
    const game = { game: 1, champion: "Azir", outcome: "W" as const, kda: "5/1/7", points: 6, counts: true };
    const started = { ...first, state: "live" as const, score: [1, 0] as [number, number], games: [game] };
    const week = { week: 4, series: [started, second], total: 6 };
    const live = text(<FromPickTeam card={{ ...CARD_FROM_PICK_TEAM, thisWeek: week }} initialTab="This week" />);
    expectInOrder(live, ["Week 4", "6", "Wed", "KT", "1–0", "6", "G1", "W", "Azir", "5/1/7", "6", "Sat", "GEN", "8:00am", "—"]);
  });
});

test("a sub's games keep their numbers in the series: on for games 2 and 3, he has G2 and G3 and no G1 (#1082)", () => {
  const [series] = WEEK.series;
  const [played] = series!.picks;
  const games = [2, 3].map((game) => ({ ...played!.games[0]!, game }));
  const card = playerCardOf(reads({ week: { ...WEEK, series: [{ ...series!, picks: [{ ...played!, games }] }] } }));
  const out = text(<FromPickTeam card={card} initialTab="This week" />);
  expect(out.match(/G\d(?=W)/g)).toEqual(["G2", "G3"]);
});

describe("the Season's lines (What binds 11)", () => {
  test("counts one game as 1 game", () => {
    const season = { ...CARD_FROM_PICK_TEAM.season, games: 1 };
    const out = text(<FromPickTeam card={{ ...CARD_FROM_PICK_TEAM, season }} />);
    expect(out).toContain("Season 1 game");
    expect(out).not.toContain("1 games");
  });

  test("Pts carries its sign, and 0 has none", () => {
    const lines = [
      { line: "Kills", total: 64, points: 19 },
      { line: "Deaths", total: 26, points: -4 },
      { line: "Steals", total: 0, points: 0 },
    ];
    const out = text(<FromPickTeam card={{ ...CARD_FROM_PICK_TEAM, season: { ...CARD_FROM_PICK_TEAM.season, lines } }} />);
    expectInOrder(out, ["Kills", "64", "4.9", "+19", "Deaths", "26", "2.0", "−4", "Steals", "0", "0.0", "0"]);
    expect(out).not.toContain("+0");
  });
});

describe("a tab whose data hasn't come", () => {
  test("says so between the tabs and the rail, never a blank panel", () => {
    const out = text(<FromPickTeam card={{ ...CARD_FROM_PICK_TEAM, thisWeek: undefined }} initialTab="This week" />);
    expect(out).toContain("ChampionsNo series yetOwned46%");
  });
});

describe("the card's week rows", () => {
  test("open a week on its first row only", () => {
    const rows = [
      { id: "a", week: 4 },
      { id: "b", week: 4 },
      { id: "c", week: 5 },
    ];
    expect([...weekStarts(rows)]).toEqual(["a", "c"]);
  });
});

describe("the shirt, where the old card had a portrait (What binds 2; the picture, 24 Dec 2026)", () => {
  test("shows his shirt on a tile of his team's colour, and no photo or credit even with one saved", () => {
    const card = { ...CARD_FROM_PICK_TEAM, photo: "/photos/faker.jpg" };
    const out = html(<FromPickTeam card={card} />);
    expect(out).toMatch(/<div class="short-card__who short-card__who--full"><span class="shirt-tile shirt-tile--card[^"]*" style="background:[^"]+"><span class="shirt-tile__shirt"><svg.*<\/svg><img class="shirt-tile__picture"/);
    expect(out).not.toContain("/photos/faker.jpg");
    expect(out).not.toContain("Photo: LCK");
  });

  test("puts his team's crest beside his role, at the card's 26 (spec/13), never in a portrait slot", () => {
    const out = html(<FromPickTeam card={{ ...CARD_FROM_PICK_TEAM, photo: undefined }} />);
    expect(out).toMatch(/<p class="short-card__role"><img class="crest" src="[^"]*" alt="T1 crest" style="width:var\(--m-player-card-crest\);height:var\(--m-player-card-crest\)"\/> Mid<span class="short-card__legal">Lee Sang-hyeok<\/span><\/p>/);
    expect(out).not.toContain("player-photo");
  });
});

describe("the route", () => {
  test("AC-836: an address naming no player says so, never Faker's card (plate.md, States: Empty)", async () => {
    const out = await htmlAt("/player/nobody");
    expectInOrder(plain(out), [WORDS.noSuchPlayer, "Stats ›"]);
    expect(out).toMatch(new RegExp(`<h1[^>]*>${WORDS.noSuchPlayer}</h1>`));
    expect(out).not.toContain("Faker");
  });

  test("a player in the made-up list opens his card", async () => {
    expect(plain(await htmlAt("/player/chovy"))).not.toContain(WORDS.noSuchPlayer);
    expect(await htmlAt("/player/faker")).toContain("Faker");
  });
});

test("the week's transfers in and out show once the game is live, never before (spec/12, The player card: Header; UI-244)", () => {
  expect(html(<FromPickTeam />)).toMatch(/<div class="full-card__io"><dt>Transfers this week<\/dt><dd>In <b class="num">1,204<\/b><\/dd><dd>Out <b class="num">310<\/b><\/dd><\/div>/);
  const before = text(<FromPickTeam card={{ ...CARD_FROM_PICK_TEAM, transfers: undefined }} />);
  expect(before).not.toContain("Transfers this week");
  expectInOrder(before, ["Owned", "46%", "1st", "Season", "13 games"]);
});
