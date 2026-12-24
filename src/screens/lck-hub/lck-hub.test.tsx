// @vitest-environment node
import { describe, expect, test } from "vitest";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { PATHS } from "../../paths";
import { expectInOrder, html, htmlAt, text } from "../../testing/render";
import { LCK_HUB } from "./fixtures";
import { hubFromSearch, hubSearch, nextHub, startHub, type HubAction } from "./rules";
import { LckHubPage } from "./LckHubPage";
import { winPct } from "./StandingsTab";
import type { HubTab, LckHubData } from "./types";

const page = (tab: HubTab, data: LckHubData = LCK_HUB) => <LckHubPage data={data} account={SAMPLE_MANAGER.teamName} tab={tab} />;

const HEAD = ["Split 1 2027", "스플릿 1", "Deadline", "Wed 7:45am", "3d 19h 35m"];
const TABS = ["Fixtures", "Results", "Standings", "Teams"];
const STAGES = ["Groups", "Play-In", "Playoffs"];
const NEWS = [
  "News",
  "Sheep Esports",
  "T1 win four in a row after their opening loss to GEN",
  "Fri 15 Jan ↗",
  'Kiin: "Canyon makes the top side easy"',
  "BNK FEARX bench their jungler for Sunday",
  "Thu 14 Jan ↗",
  "DK's Siwoo leads every top laner in solo kills",
  "Week 3 preview: T1 v DK on Saturday",
  "Tue 12 Jan ↗",
  "More on Sheep Esports ↗",
];

describe("each state renders from the fixture, in the picture's order", () => {
  test("Fixtures: Week 3's series still to finish by day, each with your time alone and both records", () => {
    const out = text(page("Fixtures"));
    expect(out).not.toContain("KST");
    expectInOrder(out, [
      ...HEAD,
      ...TABS,
      ...STAGES,
      "‹Week 3›",
      "13–17 Jan · Bo3",
      "Sat16 Jan",
      "4–1T110:30amDK3–2›",
      "Sun17 Jan",
      "2–3KRX8:00amBRO0–5›",
      "0–5BFX10:30amDNS3–2›",
      ...NEWS,
    ]);
    expect(out).not.toContain("GEN2–1HLE");
  });

  test("Results: Week 3 by day, the winner bold and the loser plain", () => {
    const out = text(page("Results"));
    expectInOrder(out, [
      ...HEAD,
      ...TABS,
      ...STAGES,
      "‹Week 3›",
      "13–17 Jan · Bo3",
      "Wed13 Jan",
      "T12–1HLE›",
      "GEN2–0KT›",
      "Thu14 Jan",
      "DK2–0NS›",
      "BRO1–2DNS›",
      "Fri15 Jan",
      "KT2–1BFX›",
      "NS0–2KRX›",
      "Sat16 Jan",
      "GEN2–1HLE›",
      ...NEWS,
    ]);
    // T1 v DK is live and Sunday is to come: on Fixtures, not Results.
    expect(text(page("Results"))).not.toMatch(/T1\d–\dDK|Sun17 Jan/);
    expect(html(page("Results"))).toMatch(/lck-hub__loser">HLE</);
    expect(html(page("Results"))).not.toMatch(/lck-hub__loser">T1</);
  });

  test("Standings: the two groups, each team named once by its code, its W, L, games, +/−, Win % and last 5", () => {
    const out = text(page("Standings"));
    expectInOrder(out, [
      ...HEAD,
      ...TABS,
      ...STAGES,
      "Baron group",
      "바론 그룹",
      "TeamWLGames WGames L+/−Win %Last 5",
      "1T14194+580%LWWWW",
      "2DK3276+160%WLWLW",
      "3KRX2357−240%LWLLW",
      "4NS2449−533%LLWLL",
      "5BRO05410−60%LLLLL",
      "Elder group",
      "장로 그룹",
      "1GEN60123+9100%WWWWW",
      "2HLE42106+467%WWWLL",
      "3DNS3275+260%WLLWW",
      "4KT3388050%WLWLW",
      "5BFX05210−80%LLLLL",
      ...NEWS,
    ]);
    expect(out).not.toContain("Dplus KIA");
  });

  test("Teams: the picker, T1's roster in role order with prices, beside its academy; no stage toggle", () => {
    const out = text(page("Teams"));
    expectInOrder(out, [
      ...HEAD,
      ...TABS,
      "T1GENHLEDKKTDNSNSKRXBROBFX",
      "T1LCK",
      "TopDoran 최현준₩12.5m",
      "JungleOner 문현준₩14.0m",
      "MidFaker 이상혁₩18.5m",
      "BotPeyz 김수환₩15.0m",
      "SupportKeria 류민석₩12.0m",
      "CoachkkOma 김정균₩7.0m",
      "T1 Esports AcademyLCK CL",
      "TopHaru 김하루₩5.0m",
      "JungleSejin 박세진₩5.0m",
      "MidDowon 이도원₩5.5m",
      "BotMinjae 최민재₩5.0m",
      "SupportYunho 정윤호₩5.0m",
      ...NEWS,
    ]);
    expect(out).not.toContain("Play-In");
    expect(out).not.toContain("Coach—");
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

  test("the top bar marks its link, which reads Schedule in both regions (spec/12, LCK hub; spec/16)", () => {
    expect(html(page("Fixtures"))).toMatch(/aria-current="page"[^>]*>Schedule</);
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
    for (const tab of ["Fixtures", "Results", "Standings"] as const) expect(text(page(tab, noGroups))).toContain("Starts Wed 10 Mar");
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
