// @vitest-environment node
import { describe, expect, test } from "vitest";
import { SAMPLE_MANAGER, WEEK4_SERIES as WEEK4 } from "../../fixtures/week3";
import { PATHS } from "../../paths";
import { expectInOrder, html, htmlAt, text } from "../../testing/render";
import { LCK_HUB } from "./fixtures";
import { hubFromSearch, hubSearch, nextHub, startHub, type HubAction } from "./hubState";
import { LckHubPage } from "./LckHubPage";
import { winPct } from "./StandingsTab";
import type { HubTab, LckHubData } from "./types";

const page = (tab: HubTab, data: LckHubData = LCK_HUB) => <LckHubPage data={data} account={SAMPLE_MANAGER.teamName} tab={tab} />;

const HEAD = ["Schedule", "Split 1 2027", "Deadline", "Wed 7:45am", "3d 19h 35m"];
const TABS = ["Fixtures", "Results", "Standings", "Teams"];
const STAGES = ["Groups", "Play-In", "Playoffs"];
const NEWS = [
  "News",
  "Sheep Esports",
  "T1 win four in a row after their opening loss to GEN",
  "15 Jan ↗",
  'Kiin: "Canyon makes the top side easy"',
  "BNK FEARX bench their jungler for Sunday",
  "14 Jan ↗",
  "DK's Siwoo leads every top laner in solo kills",
  "Week 3 preview: T1 v DK on Saturday",
  "12 Jan ↗",
  "More on Sheep Esports ↗",
];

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
      "4–1T110:30amDK3–2›",
      "Sun 17 Jan",
      "2–3KRX8:00amBRO0–5›",
      "0–5BFX10:30amDNS3–2›",
      ...NEWS,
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
      "T12–1HLE›",
      "GEN2–0KT›",
      "Thu 14 Jan",
      "DK2–0NS›",
      "BRO1–2DNS›",
      "Fri 15 Jan",
      "KT2–1BFX›",
      "NS0–2KRX›",
      "Sat 16 Jan",
      "GEN2–1HLE›",
      ...NEWS,
    ]);
    // T1 v DK is live and Sunday is to come: on Fixtures, not Results.
    expect(out).not.toMatch(/T1\d–\dDK|Sun 17 Jan|W–L/);
    expect(html(page("Results"))).toMatch(/lck-hub__loser">HLE</);
    expect(html(page("Results"))).not.toMatch(/lck-hub__loser">T1</);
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
      ...NEWS,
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
      "TopDoran₩12.5m",
      "JungleOner₩14.0m",
      "MidFaker₩18.5m",
      "BotPeyz₩15.0m",
      "SupportKeria₩12.0m",
      "CoachkkOma₩7.0m",
      "T1 Esports AcademyLCK CL",
      "TopHaru₩5.0m",
      "JungleSejin₩5.0m",
      "MidDowon₩5.5m",
      "BotMinjae₩5.0m",
      "SupportYunho₩5.0m",
      ...NEWS,
    ]);
    expect(out).not.toContain("Play-In");
    expect(out).not.toContain("Coach—");
  });
});

describe("the new look's layout (approved/lck-hub/, What binds)", () => {
  const week4 = () => html(<LckHubPage data={LCK_HUB} account={SAMPLE_MANAGER.teamName} state={{ ...startHub(LCK_HUB), fixturesWeek: 1 }} />);
  /** The row of the series `home` hosts on `date`, from its link to its `›`. */
  const rowOf = (out: string, id: string) => out.slice(out.indexOf(`href="/series/${id}"`)).split("›")[0]!;

  test("no hangul is drawn on any tab, in the head, a group's name or a roster", () => {
    for (const tab of ["Fixtures", "Results", "Standings", "Teams"] as const) expect(text(page(tab)), tab).not.toMatch(/[\u3131-\uD79D]/);
  });

  test("the stage strip stands in the tabs' row, and the news comes after the list", () => {
    const out = html(page("Fixtures"));
    expectInOrder(out, ['class="lck-hub__bar"', 'role="tablist"', 'class="lck-hub__stages"', 'role="tabpanel"', "lck-hub__title", "lck-hub__days", 'class="lck-hub__news"']);
  });

  test("the head's countdown is read out whole, its figures drawn apart with small units", () => {
    const out = html(page("Fixtures"));
    expect(out).toContain('<span class="unseen">3d 19h 35m</span>');
    expect(out).toMatch(/<span aria-hidden="true">19<small>h<\/small><\/span>/);
  });

  test("opening the lineup's week lights the time of each series one of your starters plays, and marks him on his team's outer side", () => {
    const out = week4();
    expect(text(<LckHubPage data={LCK_HUB} account={SAMPLE_MANAGER.teamName} state={{ ...startHub(LCK_HUB), fixturesWeek: 1 }} />)).toContain("‹Week 4›");
    const lit = [...out.matchAll(/lck-hub__time--lit/g)].length;
    expect(lit).toBeGreaterThan(0);
    expect(lit).toBeLessThan(WEEK4.length);
    const starters = LCK_HUB.yours!.starters;
    for (const s of WEEK4) {
      const row = rowOf(out, s.id);
      const mine = starters.filter((p) => p.team === s.home || p.team === s.away);
      expect(row.includes("lck-hub__time--lit"), s.id).toBe(mine.length > 0);
      // His mark stands in his own team's side of the row: the home side before the time, the away side after it.
      const [homeSide = "", awaySide = ""] = row.split("lck-hub__starters--away");
      expect(homeSide, s.id).toContain("lck-hub__starters--home");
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
      rowOf(html(<LckHubPage data={{ ...LCK_HUB, yours: { ...LCK_HUB.yours!, starters } }} account={SAMPLE_MANAGER.teamName} state={{ ...startHub(LCK_HUB), fixturesWeek: 1 }} />), series.id);
    const pair = (team: string): Starters => [
      { team, name: "Plain", role: "top" },
      { team, name: "Marked", role: "mid", captain: true },
    ];
    expectInOrder(rowWith(pair(series.home)), [`${series.home} Marked, `, `${series.home} Plain, `, "lck-hub__time"]);
    expectInOrder(rowWith(pair(series.away)), ["lck-hub__time", `${series.away} Plain, `, `${series.away} Marked, `]);
    // A warning does the same on the day it holds for, and not on another day's series.
    const doubt = (day: string): Starters => [
      { team: series.home, name: "Plain", role: "top" },
      { team: series.home, name: "Doubt", role: "mid", news: { flag: "Not starting", day } },
    ];
    expectInOrder(rowWith(doubt(series.day)), [`${series.home} Doubt, `, `${series.home} Plain, `]);
    expectInOrder(rowWith(doubt("Never")), [`${series.home} Plain, `, `${series.home} Doubt, `]);
  });

  test("the marks are for the lineup's stage and week: a week of the same name in another stage carries none", () => {
    const groups = LCK_HUB.stages[0]!;
    const twoStages: LckHubData = { ...LCK_HUB, stages: [groups, { ...groups, name: "Second" }] };
    const at = (stage: number) => html(<LckHubPage data={twoStages} account={SAMPLE_MANAGER.teamName} state={{ ...startHub(twoStages), stage, fixturesWeek: 1 }} />);
    expect(at(0)).toContain("lck-hub__time--lit");
    expect(at(1)).toContain("Week 4");
    expect(at(1)).not.toContain("lck-hub__time--lit");
    expect(at(1)).not.toContain('class="lck-hub__starter"');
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
    for (const out of [html(page("Fixtures")), html(page("Results")), html(<LckHubPage data={{ ...LCK_HUB, yours: undefined }} account={null} state={{ ...startHub(LCK_HUB), fixturesWeek: 1 }} />)]) {
      expect(out).not.toContain("lck-hub__time--lit");
      expect(out).not.toContain("lck-hub__starter ");
      expect(out).not.toContain('class="lck-hub__starter"');
    }
  });

  test("a headline's date has no day, and its picture's slot stands before it", () => {
    const out = html(page("Fixtures"));
    expect(text(page("Fixtures"))).not.toMatch(/(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d+ Jan ↗/);
    expectInOrder(out, ["lck-hub__story", "lck-hub__thumb", "lck-hub__headline", "lck-hub__story-date"]);
  });
});

describe("links", () => {
  test("a series opens the Series page; a player and a coach open their cards; a headline leaves Flol", () => {
    expect(html(page("Fixtures"))).toContain('href="/series/w3-sat-2"');
    expect(html(page("Results"))).toContain('href="/series/w3-sat-1"');
    const teams = html(page("Teams"));
    expect(teams).toContain('href="/player/faker"');
    expect(teams).toContain('href="/coach/kkoma"');
    expect(html(page("Fixtures"))).toMatch(/href="https:\/\/www\.sheepesports\.com\/" target="_blank"/);
  });

  test("the top bar marks its link, which reads as the league, LCK here (Craig, 24 Dec 2026)", () => {
    expect(html(page("Fixtures"))).toMatch(/aria-current="page"[^>]*>LCK</);
  });
});

describe("controls", () => {
  const run = (actions: HubAction[], data: LckHubData = LCK_HUB) => actions.reduce((s, a) => nextHub(data, s, a), startHub(data));

  const groups = LCK_HUB.stages[0];
  if (!groups) throw new Error("The fixture has a Groups stage");
  const twoWeeks: LckHubData = {
    ...LCK_HUB,
    stages: [{ ...groups, results: [{ label: "Week 2", dates: "6–10 Jan", series: [] }, ...groups.results], openResults: 1 }, ...LCK_HUB.stages.slice(1)],
  };

  test("a tab and a stage switch the view; a stage opens on its own weeks", () => {
    expect(run([{ type: "tab", tab: "Standings" }]).tab).toBe("Standings");
    expect(run([{ type: "stage", stage: 1 }]).stage).toBe(1);
    const back = run([{ type: "week", tab: "Results", step: -1 }, { type: "stage", stage: 1 }, { type: "stage", stage: 0 }], twoWeeks);
    expect(back.resultsWeek).toBe(1);
  });

  test("a team in the picker becomes the chosen team", () => {
    const state = run([{ type: "tab", tab: "Teams" }, { type: "team", team: "GEN" }]);
    expect(state.team).toBe("GEN");
  });

  test("‹ and › step through the stage's weeks and stop at its ends", () => {
    expect(run([{ type: "week", tab: "Results", step: -1 }], twoWeeks).resultsWeek).toBe(0);
    expect(run([{ type: "week", tab: "Results", step: -1 }, { type: "week", tab: "Results", step: -1 }], twoWeeks).resultsWeek).toBe(0);
    expect(run([{ type: "week", tab: "Results", step: 1 }], twoWeeks).resultsWeek).toBe(1);
    expect(run([{ type: "week", tab: "Fixtures", step: 1 }], twoWeeks).fixturesWeek).toBe(1);
    expect(run([{ type: "week", tab: "Fixtures", step: 1 }, { type: "week", tab: "Fixtures", step: 1 }], twoWeeks).fixturesWeek).toBe(1);
  });

  test("an arrow is a key only where there is a week that way", () => {
    const out = html(page("Results", twoWeeks));
    expect(out).toMatch(/<button[^>]*aria-label="Previous week"(?![^>]*disabled)/);
    expect(out).toMatch(/<button[^>]*aria-label="Next week"[^>]*disabled/);
    expect(html(page("Fixtures"))).toMatch(/<button[^>]*aria-label="Previous week"[^>]*disabled/);
  });

  test("a stage with no series yet says when it starts, from the competition's data", () => {
    const noGroups: LckHubData = { ...LCK_HUB, stages: LCK_HUB.stages.slice(1) };
    for (const tab of ["Fixtures", "Results", "Standings"] as const) expect(text(page(tab, noGroups))).toContain("Starts 10 Mar");
  });

  test("Fixtures opens on this week, and its ‹ is off: past weeks are on Results", () => {
    const week = (label: string) => ({ label, dates: "", series: [] });
    const midSplit: LckHubData = {
      ...LCK_HUB,
      stages: [{ ...groups, fixtures: [week("Week 2"), week("Week 3"), week("Week 4"), week("Week 5")], thisWeek: 2 }, ...LCK_HUB.stages.slice(1)],
    };
    const out = html(page("Fixtures", midSplit));
    expect(text(page("Fixtures", midSplit))).toContain("‹Week 4›");
    expect(out).toMatch(/<button[^>]*aria-label="Previous week"[^>]*disabled/);
    expect(out).toMatch(/<button[^>]*aria-label="Next week"(?![^>]*disabled)/);
    expect(run([{ type: "week", tab: "Fixtures", step: -1 }], midSplit).fixturesWeek).toBe(0);
    expect(run([{ type: "week", tab: "Fixtures", step: 1 }, { type: "week", tab: "Fixtures", step: 1 }], midSplit).fixturesWeek).toBe(1);
  });
});

test("a team on its own wears its crest, never its shirt: Fixtures, Results, Standings, Teams (spec/13-korean-touches.md:29-30; UI-343, UI-344)", () => {
  for (const tab of ["Fixtures", "Results", "Standings", "Teams"] as const) {
    const markup = html(page(tab));
    expect(markup, tab).toContain('alt="T1 crest"');
    expect(markup, tab).not.toContain("/shirts/");
  }
});

describe("the address keeps the view, so closing a card comes back to its link (plate.md:191; UI-028)", () => {
  test("the view goes into the search and back unchanged", () => {
    const moved = nextHub(LCK_HUB, { ...startHub(LCK_HUB), tab: "Teams" }, { type: "team", team: "GEN" });
    expect(hubFromSearch(LCK_HUB, hubSearch(moved))).toEqual(moved);
    // As the router parses it, numbers come back as numbers or strings.
    expect(hubFromSearch(LCK_HUB, { ...hubSearch(moved), stage: "0" })).toEqual(moved);
  });

  test("a value the page doesn't have opens it as it opens", () => {
    expect(hubFromSearch(LCK_HUB, { tab: "Nope", stage: 9, team: "XYZ", fixtures: -1, results: 1.5 })).toEqual(startHub(LCK_HUB));
    expect(hubFromSearch(LCK_HUB, {}, "Standings")).toEqual(startHub(LCK_HUB, "Standings"));
  });

  test("a reload or a pasted link opens the same tab and week: Results, and Fixtures on Week 4 (spec/12-pages.md:234-236; UI-153)", async () => {
    const address = (action: HubAction) =>
      `${PATHS.hub}?${new URLSearchParams(Object.entries(hubSearch(nextHub(LCK_HUB, startHub(LCK_HUB), action))).map(([k, v]) => [k, String(v)]))}`;
    expect(await htmlAt(address({ type: "tab", tab: "Results" }))).toMatch(/aria-selected="true"[^>]*>Results</);
    const week4Out = await htmlAt(address({ type: "week", tab: "Fixtures", step: 1 }));
    expect(week4Out).toMatch(/aria-selected="true"[^>]*>Fixtures</);
    expect(week4Out).toMatch(/Previous week">‹<\/button>Week 4</);
  });

  test("/schedule?tab=Teams&team=T1 opens on T1's team, Faker's link there for focus to come back to", async () => {
    const out = await htmlAt(`${PATHS.hub}?tab=Teams&team=T1`);
    expect(out).toMatch(/aria-selected="true"[^>]*>Teams</);
    expect(out).toContain('href="/player/faker"');
  });
});

test("when the news source can't be reached, the headlines hide, with no error (Craig, 9 Dec 2026)", () => {
  const out = text(<LckHubPage data={{ ...LCK_HUB, news: null }} account={SAMPLE_MANAGER.teamName} />);
  expect(out).not.toContain(LCK_HUB.news!.headlines[0]!.headline);
  expect(out).not.toContain(LCK_HUB.news!.source);
  expect(out).toContain(LCK_HUB.title);
});

test("Win % is rounded, and a dash before a team's first series", () => {
  expect([winPct({ won: 2, lost: 1 }), winPct({ won: 0, lost: 0 })]).toEqual(["67%", "—"]);
});
