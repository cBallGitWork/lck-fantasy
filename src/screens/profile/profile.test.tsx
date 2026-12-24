// @vitest-environment node
import { describe, expect, test } from "vitest";
import { HIT_POINTS, SAMPLE_MANAGER } from "../../fixtures/week3";
import { HangulBanner, teamBanner } from "../../parts";
import { expectInOrder, html, htmlAt, plain, text } from "../../testing/render";
import { PROFILE, type ProfileData } from "./fixtures";
import { WORDS } from "./words";
import { ProfilePage, type ProfileTab } from "./ProfilePage";
import { nextFollow } from "./rules";
import { ProfileSide } from "./ProfileSide";

const page = (tab: ProfileTab, data: ProfileData = PROFILE, week?: number) => (
  <ProfilePage data={data} account={SAMPLE_MANAGER.teamName} initialTab={tab} initialWeek={week} />
);

// Her tier by her name, from the tier function: 21,804th of the shared Overall's 712,480 is the top
// 3.06%, Diamond III (2.4% to 3.3%).
const BANNER = ["쵸비는 바로 거기 있었다", "Chovy Was Right There", "Minji Park", "Diamond III", "다이아몬드 3", "21,804", "3,112", "✓ Following", "Points", "History", "Transfers"];
const LEAGUES = ["Leagues", "Overall", "21,804", "3,112", "South Korea", "2,310", "402", "GEN supporters", "1,977", "288", "Pub League", "1"];

describe("Points", () => {
  const out = text(page("Points"));

  test("shows the banner, the tabs, Week 3's head, her team in role order, the bench, leagues, cheers and jeers", () => {
    expectInOrder(out, [
      ...BANNER,
      "‹",
      "Week 3",
      "›",
      "87",
      "Average 74",
      "Highest 121 ›",
      "Not final",
      "Bench Boost",
      "Slot",
      "Player",
      "Pts",
      "Series",
      "Top", "GEN", "Kiin", "14", "v KT 2–0 · Wed", "v HLE 2–1 · Sat",
      "Jungle", "Canyon", "14",
      "Mid", "Chovy", "22",
      "Bot", "Ruler", "C", "21",
      "Support", "T1", "Keria", "7", "v HLE 2–1 · Wed", "v DK 1–0 · Sat",
      "Flex · Top", "NS", "Kingen", "8", "v DK 0–2 · Thu", "v KRX 0–2 · Fri",
      "Coach", "kkOma", "10",
      "Bench",
      "Bench 1 · Mid", "KT", "Bdd", "—", "Not in KT's lineup",
      "Bench 2 · Jungle", "Cuzz", "9", "v GEN 0–2 · Wed", "v BFX 2–1 · Fri",
      ...LEAGUES,
      "Cheers and jeers · Week 3", "2",
      "The template was right there, mate.", "Jeer from Dan Okafor", "Truck hire by Sponsor",
      "This coffee is Keria-tier support.", "Cheer from Jae Kim", "Truck hire by Sponsor",
      "All sponsors are made up.",
    ]);
  });

  test("is the profile screen, Points chosen, the week before a key and the week after a disabled key", () => {
    const markup = html(page("Points"));
    expect(markup).toContain('data-screen="profile"');
    expect(markup).toMatch(/aria-selected="true"[^>]*>Points</);
    expect(markup).toContain('aria-label="Previous week"');
    expect(markup).toContain('<button type="button" class="week-arrow key-off" aria-label="Next week" disabled="">›</button>');
  });

  test("her team is the Table part's, Bench a sub-row above the bench", () => {
    expect(html(page("Points"))).toMatch(/<tr class="table__sub"><td colSpan="4">Bench<\/td><\/tr><tr><td><small>Bench 1 · Mid/);
  });

  test("links each player to his card, the coach to the coach card, Highest to the week's top manager (Craig, 30 Nov 2026) and each league to its table", () => {
    const markup = html(page("Points"));
    expect(markup).toContain('href="/player/kiin"');
    expect(markup).toContain('href="/coach/kkoma"');
    expect(markup).not.toContain('href="/player/kkoma"');
    expect(markup).toContain('href="/manager/marco-ruiz?week=3"');
    expect(markup).not.toContain('href="/perfect-game"');
    for (const id of ["overall", "south-korea", "gen-supporters", "pub-league"]) expect(markup).toContain(`href="/leagues/${id}"`);
  });

  test("draws each cheer and jeer on the shared LED panel", () => {
    expect(html(page("Points"))).toContain('<div class="led">The template was right there, mate.</div>');
  });

  test("an earlier week shows its points, its team loading until the backend feeds it, and no cheers or jeers", () => {
    const week2 = text(page("Points", PROFILE, 2));
    expectInOrder(week2, ["Week 2", "112"]);
    expect(week2).not.toContain("Not final");
    expect(week2).not.toContain("Cheers and jeers");
    expect(html(page("Points", PROFILE, 2))).toContain("Loading Week 2&#x27;s team");
  });
});

describe("History", () => {
  test("shows each week's row, newest first, then the buffs left", () => {
    expectInOrder(text(page("History")), [
      ...BANNER,
      "Week", "Pts", "Total", "Week rank", "Overall rank", "Rank move", "Transfers", "Cost", "Budget", "Value", "Buff",
      "Week 3", "87", "309", "—", "21,804", "3,112", "5", `−${3 * HIT_POINTS}`, "₩0.5m", "₩100.9m", "Bench Boost", "›",
      "Week 2", "112", "222", "4,211", "24,916", "9,870", "1", "—", "₩1.0m", "₩100.6m", "—", "›",
      "Week 1", "110", "110", "34,786", "34,786", "—", "—", "—", "₩2.5m", "₩100.0m", "—", "›",
      "Buffs left: Double Captain · Remake",
      ...LEAGUES,
    ]);
  });

  // spec/14-following.md:60: "Its panel credits only the sponsor, as its sender: no truck-hire line".
  test("a sponsor cheer credits only the sponsor: no 'from', no truck-hire line (AC-115)", () => {
    const sponsor = { kind: "sponsor" as const, line: "WINNER WINNER, GANK CHICKEN.", sponsor: "갱 치킨 Gank Chicken", league: { id: "l1", name: "Pub League" } };
    const out = text(<ProfileSide leagues={[]} cheers={{ week: 3, list: [sponsor] }} />);
    expectInOrder(out, ["WINNER WINNER, GANK CHICKEN.", "Sponsor cheer for", "topping Pub League", "갱 치킨 Gank Chicken"]);
    expect(out).not.toContain("from");
    expect(out).not.toContain("Truck hire");
  });

  // spec/14-following.md:58: two leagues that share a name are two leagues, each with its own sponsor cheer.
  test("two sponsor cheers from leagues with one name both show (AC-118)", () => {
    const cheer = (id: string) => ({ kind: "sponsor" as const, line: `TOP ${id}.`, sponsor: "갱 치킨 Gank Chicken", league: { id, name: "Pub League" } });
    const out = text(<ProfileSide leagues={[]} cheers={{ week: 3, list: [cheer("l1"), cheer("l2")] }} />);
    expectInOrder(out, ["TOP l1.", "TOP l2."]);
  });

  test("each row opens its week; the side has no cheers or jeers", () => {
    const markup = html(page("History"));
    expect(markup).toContain('aria-label="Open Week 1"');
    expect(markup).not.toContain("Cheers and jeers");
  });

  test("Past seasons, under the weeks, one row a season: Season, Tier, Rank; hidden until a season has ended (spec/08)", () => {
    expect(text(page("History"))).not.toContain("Past seasons");
    const ended: ProfileData = { ...PROFILE, pastSeasons: [{ season: "LCK 2027", tier: { tier: "diamond", division: 2 }, rank: 2_104 }] };
    expectInOrder(text(page("History", ended)), ["Buffs left: Double Captain · Remake", "Past seasons", "Season", "Tier", "Rank", "LCK 2027", "Diamond II", "2,104th", "Leagues"]);
    expect(html(page("History", ended))).toContain('<span class="tier-tag"><svg class="tier-crest tier-ink--diamond"');
  });
});

test("her country's flag sits before her name in the banner, named, and nowhere else on the page (spec/16, Flags)", () => {
  const markup = html(page("Points"));
  expectInOrder(markup, ["Chovy Was Right There", `class="flag profile__flag" role="img" aria-label="South Korea" title="South Korea"`, "Minji Park"]);
  expect(markup.match(/class="flag /g)).toHaveLength(1);
});

test("the hangul banner is in the favourite team's colours, not grey text (spec/13-korean-touches.md:62-68; UI-350)", () => {
  const banner = (data: ProfileData) => html(page("Points", data)).match(/<h1 class="profile__hangul">(.*?)<\/h1>/)?.[1];
  expect(banner(PROFILE)).toBe(html(<HangulBanner hangul="쵸비는 바로 거기 있었다" team="GEN" />));
  const baron = { ...PROFILE, manager: { ...PROFILE.manager, hangul: SAMPLE_MANAGER.hangul, favouriteTeam: SAMPLE_MANAGER.favouriteTeam } };
  expect(banner(baron)).toContain(`style="background:${teamBanner("T1")!.ground}`);
  expect(banner(baron)).toContain(">바론 스틸 FC<");
});

test("with no hangul banner the profile shows just the team name, once (spec/12-pages.md:436-437; Craig, 17 Nov 2026)", () => {
  const markup = html(page("Points", { ...PROFILE, manager: { ...PROFILE.manager, hangul: "" } }));
  expect(markup).not.toContain("hangul-banner");
  expect(markup).toContain(`<h1 class="profile__hangul">${PROFILE.manager.teamName}</h1>`);
  expect(markup.split(PROFILE.manager.teamName)).toHaveLength(2);
});

describe("her tier", () => {
  test("shows by her team name in the banner, once: not again in the Leagues column (spec/08)", () => {
    const markup = html(page("Points"));
    expect(markup.match(/<svg class="tier-crest/g)).toHaveLength(1);
    expect(markup).toContain('<div class="tier-mark profile__tier">');
  });

  test("Unranked: the grey ring and its word, no rank line", () => {
    const unranked: ProfileData = { ...PROFILE, manager: { ...PROFILE.manager, overall: { tier: { tier: "unranked" }, rank: null, move: null } } };
    expectInOrder(text(page("Points", unranked)), ["Minji Park", "Unranked", "✓ Following"]);
    expect(html(page("Points", unranked))).not.toContain("tier-mark__rank");
  });
});

describe("Transfers", () => {
  test("shows each week's swaps by slot, out → in with team and price, then points gained", () => {
    expectInOrder(text(page("Transfers")), [
      ...BANNER,
      "Slot", "Out", "In", "Pts gained",
      "Week 3", "Tue 9:00am", "Bench Boost · 3 hits",
      "Top", "T1 Doran ₩13.0m", "→", "GEN Kiin ₩13.5m", "+1",
      "Bot", "T1 Peyz ₩13.0m", "→", "GEN Ruler ₩16.0m", "+4",
      "Support", "NS Lehends ₩10.0m", "→", "T1 Keria ₩12.0m", "−1",
      "Flex", "DK Siwoo ₩11.0m", "→", "NS Kingen ₩6.0m", "−4",
      "Jungle", "NS Peanut ₩15.5m", "→", "GEN Canyon ₩15.5m", "+2",
      "Week 2", "Mon 12:40pm", "1 free",
      "Bot", "T1 Smash ₩6.0m", "→", "T1 Peyz ₩13.0m", "+6",
      ...LEAGUES,
    ]);
  });

  test("a swap's row draws each team's bar, then the code, then the name (plate.md, A team's colour)", () => {
    expect(html(page("Transfers"))).toMatch(/<i class="team-bar"[^>]*><\/i>T1 <a[^>]*>Doran<\/a>/);
  });

  test("is the Table part's, each week a sub-row with its cost on the right", () => {
    const markup = html(page("Transfers"));
    expect(markup.match(/<tr class="table__sub"><td colSpan="6"><b>Week \d<\/b>/g)).toHaveLength(2);
    expect(markup).toContain('<span class="table__sub-aside">Bench Boost · 3 hits</span>');
  });
});

describe("the follow key", () => {
  const as = (follow: ProfileData["manager"]["follow"]) => text(page("Points", { ...PROFILE, manager: { ...PROFILE.manager, follow } }));

  test("reads Follow, Requested or Following, and is absent on your own profile", () => {
    expect(as("follow")).toContain("Follow");
    expect(as("follow")).not.toContain("Following");
    expect(as("requested")).toContain("Requested");
    expect(as("self")).not.toMatch(/Follow|Requested/);
  });

  test("Following unfollows; Follow requests; Requested cancels, back to Follow", () => {
    expect(nextFollow("following")).toBe("follow");
    expect(nextFollow("follow")).toBe("requested");
    expect(nextFollow("requested")).toBe("follow");
  });

  test("Requested is a live key, with no confirm", () => {
    const markup = html(page("Points", { ...PROFILE, manager: { ...PROFILE.manager, follow: "requested" } }));
    expect(markup).not.toMatch(/disabled=""[^>]*>Requested</);
    expect(markup).not.toMatch(/confirm/i);
  });
});

test("every league rank is a plain number, a private league's too", () => {
  const out = text(page("Points"));
  expectInOrder(out, ["Overall", "21,804", "Pub League", "3"]);
  expect(out).not.toMatch(/\d(st|nd|rd|th)\b/);
});

test("History's Cost is the points a week's transfers took, — for none", () => {
  const week1 = (cost?: number) => text(page("History", { ...PROFILE, history: PROFILE.history.filter((r) => r.week === 1).map((r) => ({ ...r, transfers: 2, cost })) }));
  expectInOrder(week1(HIT_POINTS), ["Week 1", "110", "110", "34,786", "34,786", "—", "2", `−${HIT_POINTS}`, "₩2.5m"]);
  expectInOrder(week1(), ["Week 1", "110", "110", "34,786", "34,786", "—", "2", "—", "₩2.5m"]);
});

test("a held rank, in Leagues or History, is RankMove's grey —", () => {
  const held: ProfileData = {
    ...PROFILE,
    manager: { ...PROFILE.manager, overall: { ...PROFILE.manager.overall, move: 0 } },
    leagues: PROFILE.leagues.map((l) => ({ ...l, move: 0 })),
    history: PROFILE.history.map((r) => ({ ...r, move: 0 })),
  };
  expect(html(page("Points", held))).toContain('<span class="rank-held">—</span>');
  const history = html(page("History", held));
  expect(history).toContain('<span class="rank-held">—</span>');
  expect(history).not.toMatch(/rank-(up|down)/);
});

test("AC-836: an address naming no manager says so, never another manager's profile (plate.md, States: Empty)", async () => {
  for (const id of ["nobody", "%3Cscript%3E"]) {
    const out = await htmlAt(`/manager/${id}`);
    expect(out).toContain('data-screen="profile"');
    expectInOrder(plain(out), [WORDS.noSuchManager, `${WORDS.leagues} ›`]);
    expect(out).not.toContain(PROFILE.manager.name);
  }
});

test("Highest's link opens the manager's team on its week; a week she hasn't opens her current (Craig, 8 Dec 2026)", async () => {
  const weekOf = async (query: string) => plain(await htmlAt(`/manager/${PROFILE.manager.id}${query}`));
  // As the router writes it, `?week=1`, and as links once held it, `?week=%221%22`.
  for (const query of ["?week=%221%22", "?week=1"]) {
    expect(await weekOf(query)).toContain("Week 1");
    expect(await weekOf(query)).not.toContain("Week 3");
  }
  expect(await weekOf("?week=9")).toContain("Week 3");
});

test("a manager a league row links to opens a profile, not No such manager", async () => {
  expect(plain(await htmlAt("/manager/tom-reid"))).not.toContain(WORDS.noSuchManager);
  expect(plain(await htmlAt(`/manager/${PROFILE.manager.id}`))).toContain(PROFILE.manager.name);
});
