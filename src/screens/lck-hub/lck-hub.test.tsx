// @vitest-environment node
import { describe, expect, test } from "vitest";
import { SAMPLE_MANAGER, WEEK4_SERIES as WEEK4 } from "../../fixtures/week3";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, text } from "../../testing/render";
import { measure } from "../../theme/measure";
import { LCK_HUB } from "./fixtures";
import { startHub } from "./hubState";
import { LckHub } from "./LckHub";
import { winPct } from "./StandingsTab";
import type { HubNews, HubTab, LckHubData } from "./types";

const page = (tab: HubTab, data: LckHubData = LCK_HUB) => <LckHub data={data} account={SAMPLE_MANAGER.team} tab={tab} />;

const HEAD = ["Schedule", "LCK Cup 2027", "Deadline", "Wed 20 Jan 7:45am", "3d 19h 35m"];
const TABS = ["Fixtures", "Results", "Standings", "Teams"];
const STAGES = ["Groups", "Play-In", "Playoffs"];
/** A news source's headlines, made up here only: none is picked, so the fixture has none (Craig, 28 Dec 2026). */
const NEWS: HubNews = {
  source: "A source",
  headlines: [
    { headline: "T1 win four in a row", date: "Fri 15 Jan", url: "https://news.example/t1" },
    { headline: "Week 3 preview", date: "Tue 12 Jan", url: "https://news.example/week-3" },
  ],
  moreUrl: "https://news.example/",
};
const withNews = (tab: HubTab) => page(tab, { ...LCK_HUB, news: NEWS });

describe("each state renders from the fixture, in the picture's order", () => {
  test("Fixtures shows Week 3's series still to finish by day, each mirrored about your time with both records under W–L", () => {
    const out = text(page("Fixtures"));
    expect(out).not.toContain("KST");
    expectInOrder(out, [
      ...HEAD,
      ...TABS,
      ...STAGES,
      "‹Week 3›",
      "13–17 Jan · Best of 3",
      "W–L",
      "W–L",
      "Sat 16 Jan",
      "4–1T110:30amDK3–2",
      "Sun 17 Jan",
      "2–3KRX8:00amBRO0–5",
      "0–5BFX10:30amDNS3–2",
    ]);
    expect(out).not.toContain("GEN2–1HLE");
    expect(out).not.toContain("Bo3");
  });

  test("Results shows Week 3 by day in Fixtures' row, the score where the time stood, the winner bold and the loser plain", () => {
    const out = text(page("Results"));
    expectInOrder(out, [
      ...HEAD,
      ...TABS,
      ...STAGES,
      "‹Week 3›",
      "13–17 Jan · Best of 3",
      "Wed 13 Jan",
      "T12–1HLE",
      "GEN2–0KT",
      "Thu 14 Jan",
      "DK2–0NS",
      "BRO1–2DNS",
      "Fri 15 Jan",
      "KT2–1BFX",
      "NS0–2KRX",
      "Sat 16 Jan",
      "GEN2–1HLE",
    ]);
    // T1 v DK is live and Sunday is to come: on Fixtures, not Results.
    expect(out).not.toMatch(/T1\d–\dDK|Sun 17 Jan|W–L/);
    expect(html(page("Results"))).toMatch(/series-mirror__code--lost">HLE</);
    expect(html(page("Results"))).not.toMatch(/series-mirror__code--lost">T1</);
  });

  test("Standings shows the two groups by name, each team named once by its code, its W, L, games, +/−, Win % and last 5", () => {
    const out = text(page("Standings"));
    expectInOrder(out, [
      ...HEAD,
      ...TABS,
      ...STAGES,
      "Baron group",
      "TeamWLGames WGames L+/−Win %Last 5",
      "1T14194+580%LWWWW",
      "2DK3276+160%WLWLW",
      "3KRX2357−240%LWLLW",
      "4NS2449−533%LLWLL",
      "5BRO05410−60%LLLLL",
      "Elder group",
      "1GEN60123+9100%WWWWW",
      "2HLE42106+467%WWWLL",
      "3DNS3275+260%WLLWW",
      "4KT3388050%WLWLW",
      "5BFX05210−80%LLLLL",
    ]);
    expect(out).not.toContain("Dplus KIA");
  });

  test("Teams shows the picker, T1's roster in role order with prices, beside its academy, and no stage strip", () => {
    const out = text(page("Teams"));
    expectInOrder(out, [
      ...HEAD,
      ...TABS,
      "T1GENHLEDKKTDNSNSKRXBROBFX",
      "T1LCK",
      "TopT1 Doran₩12.5m",
      "JungleT1 Oner₩14.0m",
      "MidT1 Faker₩18.5m",
      "BotT1 Peyz₩15.0m",
      "SupportT1 Keria₩12.0m",
      "CoachT1 kkOma₩7.0m",
      "T1 Esports AcademyLCK CL",
      "TopT1 Haru₩5.0m",
      "JungleT1 Sejin₩5.0m",
      "MidT1 Dowon₩5.5m",
      "BotT1 Minjae₩5.0m",
      "SupportT1 Yunho₩5.0m",
    ]);
    expect(out).not.toContain("Play-In");
    expect(out).not.toContain("Coach—");
  });
});

describe("the new look's layout (approved/lck-hub/, What binds)", () => {
  const week4 = () => html(<LckHub data={LCK_HUB} account={SAMPLE_MANAGER.team} state={{ ...startHub(LCK_HUB), fixturesWeek: 1 }} />);
  /** The row of series `id`, whole: its home starters, its link, its away starters. */
  const rowOf = (out: string, id: string) => out.split('<div class="series-mirror__row">').find((row) => row.includes(`href="/series/${id}"`)) ?? "";

  test("no hangul is drawn on any tab, in the head, a group's name or a roster", () => {
    for (const tab of ["Fixtures", "Results", "Standings", "Teams"] as const) expect(text(page(tab)), tab).not.toMatch(/[\u3131-\uD79D]/);
  });

  test("the stage strip stands in the tabs' row, and the news comes after the list", () => {
    const out = html(withNews("Fixtures"));
    expectInOrder(out, ['class="lck-hub__bar"', 'role="tablist"', 'class="lck-hub__stages"', 'role="tabpanel"', "lck-hub__title", "series-mirror", 'class="lck-hub__news"']);
  });

  test("the head's countdown is read out whole, its figures drawn apart with small units", () => {
    const out = html(page("Fixtures"));
    expect(out).toContain('<span class="unseen">3d 19h 35m</span>');
    expect(out).toMatch(/<span aria-hidden="true">19<small>h<\/small><\/span>/);
  });

  test("opening the lineup's week lights the time of each series one of your starters plays, and marks him on his team's outer side", () => {
    const out = week4();
    expect(text(<LckHub data={LCK_HUB} account={SAMPLE_MANAGER.team} state={{ ...startHub(LCK_HUB), fixturesWeek: 1 }} />)).toContain("‹Week 4›");
    const lit = [...out.matchAll(/series-mirror__time--lit/g)].length;
    expect(lit).toBeGreaterThan(0);
    expect(lit).toBeLessThan(WEEK4.length);
    const starters = LCK_HUB.yours!.starters;
    for (const s of WEEK4) {
      const row = rowOf(out, s.id);
      const mine = starters.filter((p) => p.team === s.home || p.team === s.away);
      expect(row.includes("series-mirror__time--lit"), s.id).toBe(mine.length > 0);
      // His mark stands in his own team's side of the row: the home side before the time, the away side after it.
      const [homeSide = "", awaySide = ""] = row.split("series-mirror__starters--away");
      expect(homeSide, s.id).toContain("series-mirror__starters--home");
      for (const p of mine) {
        const said = `aria-label="${p.team} ${p.name}, `;
        expect((p.team === s.home ? homeSide : awaySide).includes(said), `${s.id} ${p.name}`).toBe(true);
        expect((p.team === s.home ? awaySide : homeSide).includes(said), `${s.id} ${p.name}`).toBe(false);
      }
    }
  });

  test("whoever carries a C or a warning stands outermost: first on the home side, last on the away side (What binds 8)", () => {
    const series = WEEK4[0]!;
    type Starters = NonNullable<LckHubData["yours"]>["starters"];
    const rowWith = (starters: Starters) =>
      rowOf(html(<LckHub data={{ ...LCK_HUB, yours: { ...LCK_HUB.yours!, starters } }} account={SAMPLE_MANAGER.team} state={{ ...startHub(LCK_HUB), fixturesWeek: 1 }} />), series.id);
    const pair = (team: string): Starters => [
      { team, name: "Plain", role: "top" },
      { team, name: "Marked", role: "mid", captain: true },
    ];
    expectInOrder(rowWith(pair(series.home)), [`${series.home} Marked, `, `${series.home} Plain, `, "series-mirror__time"]);
    expectInOrder(rowWith(pair(series.away)), ["series-mirror__time", `${series.away} Plain, `, `${series.away} Marked, `]);
    // A warning does the same on the day it holds for, and not on another day's series.
    const doubt = (day: string): Starters => [
      { team: series.home, name: "Plain", role: "top" },
      { team: series.home, name: "Doubt", role: "mid", news: { flag: "Not starting", day } },
    ];
    expectInOrder(rowWith(doubt(series.day)), [`${series.home} Doubt, `, `${series.home} Plain, `]);
    expectInOrder(rowWith(doubt("Never")), [`${series.home} Plain, `, `${series.home} Doubt, `]);
  });

  test("a stage named by its rounds never breaks at its hyphen (F33)", () => {
    const groups = LCK_HUB.stages[0]!;
    const named: LckHubData = { ...LCK_HUB, stages: [{ ...groups, name: "Rounds 1-2" }, { ...groups, name: "Road to MSI" }] };
    const out = html(<LckHub data={named} account={SAMPLE_MANAGER.team} state={startHub(named)} />);
    expect(out).toContain('<span class="lck-hub__whole">Rounds 1-2</span>');
    expect(out).toContain(">Road to MSI</button>");
  });

  test("the marks are for the lineup's stage and week: a week of the same name in another stage carries none", () => {
    const groups = LCK_HUB.stages[0]!;
    const twoStages: LckHubData = { ...LCK_HUB, stages: [groups, { ...groups, name: "Second" }] };
    const at = (stage: number) => html(<LckHub data={twoStages} account={SAMPLE_MANAGER.team} state={{ ...startHub(twoStages), stage, fixturesWeek: 1 }} />);
    expect(at(0)).toContain("series-mirror__time--lit");
    expect(at(1)).toContain("Week 4");
    expect(at(1)).not.toContain("series-mirror__time--lit");
    expect(at(1)).not.toContain('class="series-mirror__starter"');
  });

  test("the Captain carries his C, and a starter's warning stands only on the series of the day it holds for", () => {
    const out = week4();
    const starters = LCK_HUB.yours!.starters;
    const captain = starters.find((p) => p.captain)!;
    const doubt = starters.find((p) => p.news)!;
    expect(out).toMatch(new RegExp(`aria-label="${captain.team} ${captain.name}, [A-Za-z]+, Captain"`));
    const his = WEEK4.filter((s) => s.home === doubt.team || s.away === doubt.team);
    expect(his.length).toBeGreaterThan(1);
    for (const s of his) expect(rowOf(out, s.id).includes(`, ${doubt.news!.flag}"`), s.id).toBe(s.day === doubt.news!.day);
    expect([...out.matchAll(/warning-triangle"/g)].length).toBe(his.filter((s) => s.day === doubt.news!.day).length);
  });

  test("a week that isn't the lineup's, Results, and a visitor's page carry no marks and no lit time", () => {
    for (const out of [html(page("Fixtures")), html(page("Results")), html(<LckHub data={{ ...LCK_HUB, yours: undefined }} account={null} state={{ ...startHub(LCK_HUB), fixturesWeek: 1 }} />)]) {
      expect(out).not.toContain("series-mirror__time--lit");
      expect(out).not.toContain("series-mirror__starter ");
      expect(out).not.toContain('class="series-mirror__starter"');
    }
  });

  test("a headline has its day and date, and its picture's slot stands before it", () => {
    const out = html(withNews("Fixtures"));
    expectInOrder(text(withNews("Fixtures")), ["News", "A source", "T1 win four in a row", "Fri 15 Jan ↗", "Week 3 preview", "Tue 12 Jan ↗", "More on A source ↗"]);
    expectInOrder(out, ["lck-hub__story", "lck-hub__thumb", "lck-hub__headline", "lck-hub__story-date"]);
  });
});

describe("one look (Craig, 31 Dec 2026)", () => {
  test("Teams' players are rows as Transfers', shirt, team bar, code, name and price, yours lifted and said (What binds 6)", () => {
    const teams = html(page("Teams"));
    const rows = teams.split('<li class="squad-table__row').slice(1);
    expect(rows).toHaveLength(11);
    expectInOrder(rows[0]!, ['class="shirt-tile shirt-tile--row', 'class="team-bar team-bar--wide', ">T1<", ">Doran<", "₩12.5m"]);
    expect(rows.filter((row) => row.startsWith(" squad-table__row--week squad-table__row--mine")).map((row) => row.match(/squad-table__nick">([^<]+)</)?.[1])).toEqual(["Faker", "kkOma"]);
    expect(teams.match(/aria-label="Your player"/g)).toHaveLength(2);
  });

  test("Standings' last five are the site's result squares, green won and red lost, their letters read (What binds 5)", () => {
    const last = html(page("Standings")).split("<tr").find((row) => row.includes('alt="T1 crest"'))!;
    expect([...last.matchAll(/class="result-square([^"]*)">([WL])</g)].map((m) => `${m[2]}${m[1]!.includes("--won") ? "*" : ""}`)).toEqual(["L", "W*", "W*", "W*", "W*"]);
  });

  test("a series row's whole width is its link, with no › (What binds 3)", () => {
    const out = html(page("Fixtures"));
    expect(out).toContain('class="series-mirror series-mirror--big"');
    const list = out.slice(out.indexOf('class="series-mirror '));
    expect(list).not.toContain("›");
    const css = cssFile(import.meta.dirname, "../../parts/display/SeriesMirror.css");
    expect(cssRule(css, ".series-mirror--big .series-mirror__go")).toContain("grid-column: 1 / -1;");
  });
});

describe("links", () => {
  test("a series opens the Series page; a player and a coach open their cards; a headline leaves Flol", () => {
    expect(html(page("Fixtures"))).toContain('href="/series/w3-sat-2"');
    expect(html(page("Results"))).toContain('href="/series/w3-sat-1"');
    const teams = html(page("Teams"));
    expect(teams).toContain('href="/player/faker"');
    expect(teams).toContain('href="/coach/kkoma"');
    expect(html(withNews("Fixtures"))).toMatch(/href="https:\/\/news\.example\/t1" target="_blank"/);
  });

  test("the top bar marks its link, which reads as the league, LCK here (Craig, 24 Dec 2026)", () => {
    expect(html(page("Fixtures"))).toMatch(/aria-current="page"[^>]*>LCK</);
  });
});

test("a team on its own wears its crest, never its shirt: Fixtures, Results, Standings and Teams' two heads, whose players alone wear shirts (spec/13-korean-touches.md:29-30; UI-343, UI-344)", () => {
  for (const tab of ["Fixtures", "Results", "Standings", "Teams"] as const) {
    const markup = html(page(tab));
    expect(markup, tab).toContain('alt="T1 crest"');
    if (tab !== "Teams") expect(markup, tab).not.toContain("/shirts/");
    else expect(markup.match(/<img class="shirt-tile__picture"/g)).toHaveLength(markup.match(/<li class="squad-table__row/g)!.length);
  }
});

test("Standings' and Teams' crests are about 40px, a team-only row's (spec/13-korean-touches.md:24-26; Craig, 26 Dec 2026)", () => {
  expect(measure.crestTeamRow).toBe(40);
  for (const tab of ["Standings", "Teams"] as const) expect(html(page(tab)), tab).toMatch(/alt="T1 crest" style="width:var\(--m-crest-team-row\);height:var\(--m-crest-team-row\)"/);
});

test("no news source is picked, so the News column hides, with no error and no Sheep Esports (Craig, 28 Dec 2026; UI-154)", () => {
  expect(LCK_HUB.news).toBeNull();
  for (const tab of ["Fixtures", "Results", "Standings", "Teams"] as const) {
    const out = html(page(tab));
    expect(out, tab).not.toContain("lck-hub__news");
    expect(out, tab).not.toMatch(/sheep/i);
    expect(text(page(tab)), tab).toContain(LCK_HUB.title);
  }
});

test("Win % is rounded, and a dash before a team's first series", () => {
  expect([winPct({ won: 2, lost: 1 }), winPct({ won: 0, lost: 0 })]).toEqual(["67%", "—"]);
});
