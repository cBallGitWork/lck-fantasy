// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { MANAGERS, TOP_MANAGER } from "../../fixtures/managers";
import { CAPTAIN_MULTIPLIER, DOUBLE_CAPTAIN_MULTIPLIER, HIT_POINTS, SAMPLE_MANAGER } from "../../fixtures/week3";
import { expectInOrder, html, htmlAt, plain, text } from "../../testing/render";
import { buffEffect, captainTimes } from "./buffs";
import { PROFILE, TOP_PROFILE, type PointsWeek, type ProfileData } from "./fixtures";
import { WORDS } from "./words";
import { ProfilePage } from "./ProfilePage";
import { nextFollow, type ProfileTab } from "./ProfileView";

const page = (tab: ProfileTab, data: ProfileData = PROFILE, week?: number) => (
  <ProfilePage data={data} account={SAMPLE_MANAGER.teamName} initialTab={tab} initialWeek={week} />
);

/** The profile with its Week 3 changed. */
const withWeek3 = (change: (week: PointsWeek) => PointsWeek): ProfileData => ({ ...PROFILE, weeks: PROFILE.weeks.map((week) => (week.week === 3 ? change(week) : week)) });

// Her tier in the head's Overall line, from the tier function: 21,804th of the shared Overall's 712,480 is the top
// 3.06%, Diamond III (2.4% to 3.3%). Then the head's right side: the week between its keys, its figures, Follow.
const WHO = ["Chovy Was Right There", "Overall", "Diamond III", "21,804", "3,112"];
const KEY_AND_TABS = ["✓ Following", "Points", "History", "Transfers"];
const WEEK_FIGURES = ["‹", "Week 3", "Double Captain", "›", "Average", "74", "92", "Not final", "Highest ›", "110"];
const HEAD = [...WHO, ...WEEK_FIGURES, ...KEY_AND_TABS];
// History and Transfers have no week's keys or figures in the head: those are Points' (Craig, 24 Dec 2026).
const HEAD_OFF_POINTS = [...WHO, ...KEY_AND_TABS];
// Overall is the head's line, so Leagues lists the rest.
const LEAGUES = ["Leagues", "South Korea", "2,310", "402", "GEN supporters", "1,977", "288", "Pub League", "1"];

describe("Points", () => {
  const out = text(page("Points"));

  test("shows the head, the tabs, her seven starters in role order with their points and series, the bench, the week's cheers and jeers, then her leagues", () => {
    expectInOrder(out, [
      ...HEAD,
      "Top", "GEN", "Kiin", "14", "Wed v KT W 2–0", "Sat v HLE W 2–1",
      "Jungle", "Canyon", "14",
      "Mid", "Chovy", "22",
      "Bot", "Ruler", "28", "14 × 2",
      "Support", "T1", "Keria", "14", "7 × 2", "Wed v HLE W 2–1", "Sat v DK W 1–0",
      "Flex · Top", "NS", "Kingen", "8", "Thu v DK L 0–2", "Fri v KRX L 0–2",
      "Coach", "kkOma", "10",
      "Bench",
      "1 · Mid", "KT", "Bdd", "Didn't play", "—",
      "2 · Jungle", "Cuzz", "Wed v GEN L 0–2", "Fri v BFX W 2–1", "9",
      "Cheers and jeers", "2", "Week 3",
      "Jeer", "The template was right there, mate.", "Peanut Butter Gank",
      "Cheer", "This coffee is Keria-tier support.", "Deft Tomorrow",
      ...LEAGUES,
    ]);
  });

  test("is the profile screen, Points chosen, the week before a key and the week after a disabled key", () => {
    const markup = html(page("Points"));
    expect(markup).toContain('data-screen="profile"');
    expect(markup).toMatch(/aria-selected="true"[^>]*>Points</);
    expect(markup).toContain('aria-label="Previous week"');
    expect(markup).toContain('<button type="button" class="week-arrow key-off" aria-label="Next week" disabled="">›</button>');
  });

  test("her team is seven slots then the bench's two, each a link, and no table", () => {
    const markup = html(page("Points"));
    expect(markup.match(/class="profile__slot"/g)).toHaveLength(7);
    expect(markup.match(/class="profile__sub"/g)).toHaveLength(2);
    expect(markup).not.toContain("<table");
    expect(markup).toContain('<div class="profile__cell profile__cell--apart"><a class="profile__slot" href="/player/kingen"');
  });

  test("a slot draws the shirt on its team's tile, the team's bar, crest and code, then the name; the C is on both Captains' tiles under Double Captain, and there is no V", () => {
    const markup = html(page("Points"));
    expect(markup).toMatch(/<span class="shirt-tile shirt-tile--slot[^"]* profile__tile"[^>]*><img class="shirt-tile__shirt"[^>]*><\/span><span class="profile__who-line"><i class="team-bar team-bar--wide profile__bar"[^>]*><\/i><span class="profile__crest"><img class="crest"[^>]*alt="GEN crest"[^>]*><\/span><span class="profile__code">GEN<\/span> <span class="profile__pname">Kiin/);
    expect(markup.match(/class="captain-mark captain-mark--tile profile__c"/g)).toHaveLength(2);
    const captains = markup.split('class="profile__slot"').filter((slot) => slot.includes('profile__c" role="img" aria-label="Captain">C</span></span>'));
    expect(captains).toHaveLength(2);
    expect(captains[0]).toContain('<span class="profile__pname">Ruler');
    expect(plain(markup)).not.toMatch(/\bV\b/);
  });

  test("the Captain's points are after his multiplier, with the sum once beside them: ×1.5, or ×2 under Double Captain", () => {
    expect(out.match(/ × [\d.]+/g)).toEqual([` × ${DOUBLE_CAPTAIN_MULTIPLIER}`, ` × ${DOUBLE_CAPTAIN_MULTIPLIER}`]);
    expect(html(page("Points"))).toContain(`<b class="profile__pts num">28</b><span class="profile__sum num">14 × ${DOUBLE_CAPTAIN_MULTIPLIER}</span>`);
    const plainWeek = text(page("Points", withWeek3((week) => ({ ...week, buff: undefined }))));
    expect(plainWeek).toContain(`14 × ${CAPTAIN_MULTIPLIER}`);
  });

  test("a series is read from the player's side with the other side's crest; a result is plain words, never green or red", () => {
    const markup = html(page("Points"));
    expect(markup).toMatch(/<span class="profile__opp-day">Wed<\/span> <span class="profile__opp-v">v<\/span> <span class="profile__opp-crest"><img class="crest"[^>]*alt="KT crest"[^>]*><\/span><b>KT<\/b> <span class="profile__opp-result num">W 2–0<\/span>/);
    expect(markup).not.toMatch(/profile__opp[^>]*(rank-up|rank-down|rise|fall)/);
  });

  test("two series on one line have the dot between them in the page's words, a bench player's and a starter's alike", () => {
    expect(out).toContain("Wed v GEN L 0–2 · Fri v BFX W 2–1");
    expect(plain(html(page("Points")))).toContain("Wed v KT W 2–0 · Sat v HLE W 2–1");
    expect(html(page("Points"))).toContain('</span><span class="profile__opp-dot"> · </span><span class="profile__opp-line">');
  });

  test("a bench pick is drawn in the role it carries: a benched coach opens the coach card, and one with no role is an error", () => {
    const benched = (plays: "coach" | undefined) =>
      withWeek3((week) => ({ ...week, team: week.team?.map((pick) => (pick.slot === "bench1" ? { ...pick, plays } : pick)) }));
    const markup = html(page("Points", benched("coach")));
    expect(markup).toContain('<a class="profile__sub" href="/coach/bdd"');
    expect(plain(markup)).toContain("1 · Coach");
    expect(() => html(page("Points", benched(undefined)))).toThrow("Bdd is on the bench with no role");
  });

  test("a bench player with no games reads Didn't play, and a dash said as No points", () => {
    expect(html(page("Points"))).toMatch(/Didn(&#x27;|')t play<\/span><\/span><span class="profile__pts profile__pts--none" role="img" aria-label="No points">—<\/span>/);
  });

  test("the bench's points are quiet unless the week's buff made the bench count, by the buff's effect in the season's data", () => {
    expect(buffEffect("Double Captain")).toBe("doubleCaptain");
    // None of the season's buffs makes it count: Bench Boost was dropped (spec/06), its effect kept unused.
    for (const buff of ["Remake", "Double Captain", undefined] as const) expect(html(page("Points", withWeek3((week) => ({ ...week, buff }))))).toContain('class="profile__bench"');
  });

  test("the Captain's multiplier is scoring's: the season's Double Captain multiplier under that effect, the Captain's under any other buff or none", () => {
    expect(captainTimes("Double Captain")).toBe(DOUBLE_CAPTAIN_MULTIPLIER);
    for (const buff of ["Remake", "No such buff", undefined]) expect(captainTimes(buff)).toBe(CAPTAIN_MULTIPLIER);
  });

  test("the week's buff stands by the week's name as its icon and name; a week with none has neither", () => {
    expect(html(page("Points"))).toMatch(/<span class="profile__buff"><span class="profile__buff-box"><svg class="buff-icon profile__buff-icon"[^>]*>.*?<\/svg><\/span>Double Captain<\/span>/);
    expect(html(page("Points", withWeek3((week) => ({ ...week, buff: undefined }))))).not.toContain("profile__buff");
  });

  test("a final week says Final under its total; one still being played says Not final", () => {
    expect(html(page("Points"))).toContain('<span class="tag tag--not-final tag--chip">Not final</span>');
    expect(html(page("Points", withWeek3((week) => ({ ...week, final: true }))))).toContain('<span class="tag tag--chip">Final</span>');
  });

  test("links each player to his card, the coach to the coach card, Highest to the week's top manager (Craig, 30 Nov 2026) and each league to its table", () => {
    const markup = html(page("Points"));
    expect(markup).toContain('href="/player/kiin"');
    expect(markup).toContain('href="/player/cuzz"');
    expect(markup).toContain('href="/coach/kkoma"');
    expect(markup).not.toContain('href="/player/kkoma"');
    expect(markup).toContain('href="/manager/marco-ruiz?week=3"');
    expect(markup).not.toContain('href="/perfect-game"');
    for (const id of ["south-korea", "gen-supporters", "pub-league"]) expect(markup).toContain(`href="/leagues/${id}"`);
  });

  test("a cheer or jeer is a plain row: its kind, the line in bold, the sender by team name alone; no from, no sponsor and no panel (spec/14, spec/08)", () => {
    const markup = html(page("Points"));
    expect(markup).toContain(
      '<div class="profile__cheer"><span class="profile__cheer-kind">Jeer</span><b class="profile__cheer-line">The template was right there, mate.</b><p class="profile__cheer-by">Peanut Butter Gank</p></div>',
    );
    const cheers = markup.match(/<section class="panel profile__block profile__cheers">.*?<\/section>/)?.[0] ?? "";
    expect(plain(cheers)).toMatch(/Keria-tier support\.Deft Tomorrow$/);
    expect(plain(cheers)).not.toMatch(/\bfrom\b|sponsor/i);
  });

  test("two cheers of one kind from one team both show, each its own row", () => {
    const twice = withWeek3((week) => ({ ...week, cheers: [week.cheers![1]!, { ...week.cheers![1]!, line: "Second coffee, same team." }] }));
    expectInOrder(text(page("Points", twice)), ["Cheers and jeers", "2", "Cheer", "This coffee is Keria-tier support.", "Deft Tomorrow", "Cheer", "Second coffee, same team.", "Deft Tomorrow"]);
  });

  test("an earlier week shows its points, its team loading until the backend feeds it, and No cheers or jeers this week", () => {
    const week2 = text(page("Points", PROFILE, 2));
    expectInOrder(week2, ["Week 2", "112", "Final", "Cheers and jeers", "Week 2", "No cheers or jeers this week", "Leagues"]);
    expect(week2).not.toContain("Not final");
    expect(html(page("Points", PROFILE, 2))).toContain("Loading Week 2&#x27;s team");
  });

  test("Overall is the head's line and never a row in Leagues; a manager with no other league has no Leagues block", () => {
    expect(html(page("Points"))).not.toContain('href="/leagues/overall"');
    expect(html(page("Points"))).toContain("profile__leagues");
    expect(html(page("Points", { ...PROFILE, leagues: PROFILE.leagues.filter((league) => league.id === "overall") }))).not.toContain("profile__leagues");
  });
});

test("no hangul is drawn on the profile, in any tab (approved/profile/, Changed by the reskin)", () => {
  for (const tab of ["Points", "History", "Transfers"] as const) expect(text(page(tab))).not.toMatch(/[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7AF]/);
});

test("the team's name is one heading with the region's badge and the flag, sized from its length to fill the box beside them, in theme values alone", () => {
  const size = (teamName: string) => html(page("Points", { ...PROFILE, manager: { ...PROFILE.manager, teamName } })).match(/<span class="profile__team-name" style="font-size:([^"]*)">/)?.[1];
  expect(size("Chovy Was Right There")).toBe("max(var(--size-lead), min(var(--size-title), calc(100cqi / (21 * var(--share-display-letter)))))");
  expect(size("Chovy Was Right There, And So Was Ruler")).toContain("100cqi / (39 * var(--share-display-letter))");
  expect(html(page("Points"))).toMatch(
    /<h1 class="profile__team"><svg class="region-badge profile__badge"[^>]*>.*?<\/svg><span class="flag profile__flag"[^>]*>.*?<\/span><span class="profile__team-box"><span class="profile__team-name"[^>]*>Chovy Was Right There<\/span><\/span><\/h1>/,
  );
  // No length in window or container units stands bare in the stylesheet: each is 100 of them, scaled by a theme value.
  const css = readFileSync(join(import.meta.dirname, "profile.css"), "utf8");
  expect(css).toContain("font-size: min(var(--size-total), calc(100vw * var(--share-phone-total)));");
  expect(css.replace(/\b100(?:cqi|vw)\b/g, "")).not.toMatch(/\d(?:vw|vh|cqi|cqw)\b/);
});

test("the week's keys and figures are in the head on Points alone; History and Transfers keep whose page it is, Follow and the tabs", () => {
  for (const tab of ["History", "Transfers"] as const) {
    const markup = html(page(tab));
    for (const part of ["week-step", "profile__status", "profile__total", "Previous week", "Highest"]) expect(markup).not.toContain(part);
    expect(markup).toMatch(/<div class="profile__figures"><div class="profile__follow">/);
  }
  expect(html(page("Points"))).toContain("week-step week-step--quiet profile__week");
});

describe("History", () => {
  test("shows each week's row, newest first, then the buffs left", () => {
    expectInOrder(text(page("History")), [
      ...HEAD_OFF_POINTS,
      "Week", "Pts", "Total", "Week rank", "Overall rank", "Rank move", "Transfers", "Cost", "Budget", "Value", "Buff",
      "Week 3", "92", "314", "—", "21,804", "3,112", "5", `−${3 * HIT_POINTS}`, "₩0.5m", "₩100.9m", "Double Captain", "›",
      "Week 2", "112", "222", "4,211", "24,916", "9,870", "1", "—", "₩1.0m", "₩100.6m", "—", "›",
      "Week 1", "110", "110", "34,786", "34,786", "—", "—", "—", "₩2.5m", "₩100.0m", "—", "›",
      "Buffs left: Remake",
      ...LEAGUES,
    ]);
  });

  test("each row opens its week; History has no cheers or jeers under it", () => {
    const markup = html(page("History"));
    expect(markup).toContain('aria-label="Open Week 1"');
    expect(markup).not.toContain("Cheers and jeers");
  });

  test("Past seasons, under the weeks, one row a season: Season, Tier, Rank; hidden until a season has ended (spec/08)", () => {
    expect(text(page("History"))).not.toContain("Past seasons");
    const ended: ProfileData = { ...PROFILE, pastSeasons: [{ season: "LCK 2027", tier: { tier: "diamond", division: 2 }, rank: 2_104 }] };
    expectInOrder(text(page("History", ended)), ["Buffs left: Remake", "Past seasons", "Season", "Tier", "Rank", "LCK 2027", "Diamond II", "2,104th", "Leagues"]);
    expect(html(page("History", ended))).toContain('<span class="tier-tag"><svg class="tier-crest tier-ink--diamond"');
  });
});

test("her country's flag stands by her team's name in the head, named, and nowhere else on the page (spec/16, Flags)", () => {
  const markup = html(page("Points"));
  expectInOrder(markup, ['<h1 class="profile__team">', `class="flag profile__flag" role="img" aria-label="South Korea" title="South Korea"`, "Chovy Was Right There", "</h1>"]);
  expect(markup.match(/class="flag /g)).toHaveLength(1);
});

test("no manager's own name is drawn on the profile, in any tab, a label or a hover text: a manager is their team's name (spec/08)", async () => {
  const names = [SAMPLE_MANAGER.name, TOP_MANAGER.name, ...Object.values(MANAGERS).map((m) => m.name)];
  const pages = [
    ...(["Points", "History", "Transfers"] as const).flatMap((tab) => [html(page(tab)), html(page(tab, TOP_PROFILE))]),
    html(<ProfilePage data={{ ...PROFILE, manager: { ...PROFILE.manager, follow: "follow" } }} account={SAMPLE_MANAGER.teamName} />),
    await htmlAt(`/manager/${PROFILE.manager.id}`),
    await htmlAt(`/manager/${TOP_MANAGER.id}`),
  ];
  for (const markup of pages) {
    expect(markup).toContain('data-screen="profile"');
    for (const name of names) expect(markup).not.toContain(name);
  }
  // Whose page it is, and who sent a cheer, is the team's name.
  expectInOrder(pages[0]!, [PROFILE.manager.teamName, MANAGERS.dan.teamName, MANAGERS.jae.teamName]);
  expect(pages[1]).toContain(TOP_PROFILE.manager.teamName);
});

test("the team's name is drawn once, whatever hangul the manager has set (spec/13; Craig, 17 Nov 2026)", () => {
  for (const hangul of ["", SAMPLE_MANAGER.hangul]) {
    const markup = html(page("Points", { ...PROFILE, manager: { ...PROFILE.manager, hangul } }));
    expect(markup).not.toContain("hangul-banner");
    // Drawn once, in the head; the phone's foot bar is named for it too, for a screen reader.
    expect(markup.split(`>${PROFILE.manager.teamName}<`)).toHaveLength(2);
  }
});

describe("her tier", () => {
  test("shows in the head's Overall line, once: its crest, Overall, the tier, the rank as a plain number, its move (spec/08)", () => {
    const markup = html(page("Points"));
    expect(markup.match(/<svg class="tier-crest/g)).toHaveLength(1);
    expect(markup).toContain('<div class="overall-line profile__overall">');
  });

  test("Unranked: the grey ring and its word, no rank and no move", () => {
    const unranked: ProfileData = { ...PROFILE, manager: { ...PROFILE.manager, overall: { tier: { tier: "unranked" }, rank: null, move: null } } };
    expectInOrder(text(page("Points", unranked)), ["Chovy Was Right There", "Overall", "Unranked", "‹", "Week 3"]);
    expect(html(page("Points", unranked))).not.toContain("overall-line__rank");
  });
});

describe("Transfers", () => {
  test("shows each week's swaps by slot, out → in with team and price, then points gained", () => {
    expectInOrder(text(page("Transfers")), [
      ...HEAD_OFF_POINTS,
      "Slot", "Out", "In", "Pts gained",
      "Week 3", "Tue 9:00am", "Double Captain · 3 hits",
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
    expect(markup).toContain('<span class="table__sub-aside">Double Captain · 3 hits</span>');
  });
});

describe("the follow key", () => {
  const as = (follow: ProfileData["manager"]["follow"]) => text(page("Points", { ...PROFILE, manager: { ...PROFILE.manager, follow } }));

  const keyed = (follow: ProfileData["manager"]["follow"]) => html(page("Points", { ...PROFILE, manager: { ...PROFILE.manager, follow } }));

  test("reads Follow, Requested or Following, and is absent on your own profile", () => {
    expect(as("follow")).toContain("Follow");
    expect(as("follow")).not.toContain("Following");
    expect(as("requested")).toContain("Requested");
    expect(as("self")).not.toMatch(/Follow|Requested/);
  });

  test("Follow is the page's one filled key, under the week's figures; Requested and Following are outlined", () => {
    expect(keyed("follow")).toMatch(/<div class="profile__follow"><span class="main-action main-action--wide main-action--tall"><button type="button" class="main-action__key">Follow<\/button>/);
    for (const follow of ["requested", "following"] as const) {
      expect(keyed(follow)).not.toContain("main-action__key");
      expect(keyed(follow)).toMatch(/<div class="profile__follow"><button type="button" class="outlined-key key-outlined">/);
    }
  });

  test("the key is in the phone's foot bar too, named for the team, and gone from it on your own profile", () => {
    expect(keyed("follow")).toMatch(/<div class="foot-bar" role="group" aria-label="Chovy Was Right There"><span class="main-action main-action--wide main-action--tall"><button type="button" class="main-action__key">Follow</);
    expect(keyed("self")).not.toContain("foot-bar");
    expect(keyed("self")).not.toContain("profile__follow");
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

test("every rank is a plain number: Overall's in the head, each league's, a private league's too", () => {
  const third: ProfileData = { ...PROFILE, leagues: PROFILE.leagues.map((league) => (league.id === "pub-league" ? { ...league, rank: 3, move: -1 } : league)) };
  const out = text(page("Points", third));
  expectInOrder(out, ["Overall", "21,804", "South Korea", "2,310", "Pub League", "3", "1"]);
  expect(out).not.toMatch(/\d(st|nd|rd|th)\b/);
  expect(html(page("Points", third))).toContain('<span class="rank-down" role="img" aria-label="down 1">1</span>');
});

test("History's Cost is the points a week's transfers took, — for none", () => {
  const week1 = (cost?: number) => text(page("History", { ...PROFILE, history: PROFILE.history.filter((r) => r.week === 1).map((r) => ({ ...r, transfers: 2, cost })) }));
  expectInOrder(week1(HIT_POINTS), ["Week 1", "110", "110", "34,786", "34,786", "—", "2", `−${HIT_POINTS}`, "₩2.5m"]);
  expectInOrder(week1(), ["Week 1", "110", "110", "34,786", "34,786", "—", "2", "—", "₩2.5m"]);
});

test("a held rank, in the head, Leagues or History, is RankMove's grey —", () => {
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
    expect(out).not.toContain(PROFILE.manager.teamName);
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

test("no page is marked in the top bar: the profile is none of the eight", async () => {
  const out = await htmlAt(`/manager/${PROFILE.manager.id}`);
  expect(out).toContain('class="top-bar__item"');
  expect(out).not.toMatch(/class="top-bar__item[^>]*aria-current/);
});

test("a manager a league row links to opens a profile, not No such manager", async () => {
  expect(plain(await htmlAt("/manager/tom-reid"))).not.toContain(WORDS.noSuchManager);
  expect(plain(await htmlAt(`/manager/${PROFILE.manager.id}`))).toContain(PROFILE.manager.teamName);
});
