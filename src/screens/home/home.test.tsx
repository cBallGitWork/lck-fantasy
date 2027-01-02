// @vitest-environment node
import { describe, expect, test } from "vitest";
import { CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { STREAMS } from "../../fixtures/streams";
import { DAY_AND_THREE_HOURS, expectDaysIn, expectInOrder, hovers, html, press, text, trucksIn } from "../../testing/render";
import { NONE } from "../../parts";
import { FOLLOWING } from "../following/fixtures";
import { pickerOn } from "../following/useCheerPicker";
import { AllManagers, FeedRow, WeekBlock } from "./columns";
import { HOME_BUFF, HOME_BUFF_LIVE, HOME_IDLE, HOME_LIVE } from "./fixtures";
import { LastWeek, NextDeadlines } from "./head";
import { Home } from "./index";
import type { HomeData } from "./types";

// The head's left (What binds 1 and 7): the name, Overall as one line, then the last week.
const NEXT = ["Next deadlines", "Week 5", "Wed 27 Jan 7:45am", "Week 6", "Wed 3 Feb 7:45am", "Week 7", "Wed 10 Feb 7:45am"];
const HEAD = ["Baron Steal FC", "Overall", "Emerald I", "48,211", "6,904"];
const lastWeek = (points: number, average: number, highest: number, ...tags: string[]) => ["Week 3", String(points), ...tags, "Average", String(average), "Highest", String(highest), "Points ›"];
const LEAGUES = ["Leagues", "All leagues ›", "United Kingdom", "1,402", "233", "T1 supporters", "3,118", "510", "Pub League", "2", "1", "Flol Discord", "14", "2"];
// The head's right (What binds 6).
const deadline = (countdown: string, buff: string[] = []) => ["Week 4 deadline", "Wed 20 Jan 7:45am", countdown, "Pick Team", "Transfers", "Free transfers", "2", ...buff, "DK Siwoo", "Not starting", "Wed 20 Jan›"];
const following = (tag: string[]) => [
  "Following",
  "Week 3",
  ...tag,
  "Following ›",
  ...["Chovy Was Right There", "GEN v HLE", "20 pts", "Cheer / Jeer", "Peanut Butter Gank", "T1 v HLE", "34 pts", "Cheer sent", "Deft Tomorrow", "NS v KRX", "9 pts", "Cheer / Jeer"],
];
const page = (data: HomeData) => text(<Home data={data} />);
/** Home drawn live. */
const LIVE = html(<Home data={HOME_LIVE} />);

test("no line says what Flol is, and no hangul stands on the page (Craig, 23 Dec 2026)", () => {
  for (const data of [HOME_LIVE, HOME_IDLE]) {
    expect(page(data)).not.toContain("free fantasy game");
    expect(html(<Home data={data} />)).not.toContain('lang="ko" style');
    expect(page(data)).not.toContain("바론");
  }
});

describe("a series live (home.html)", () => {
  const out = page(HOME_LIVE);

  test("a stream's language is said in English, as Live says it (Craig, 23 Dec 2026: no hangul)", () => {
    expect(LIVE).toContain("LCK · Korean");
    expect(LIVE).not.toContain("한국어");
  });

  test("holds the picture's content in its order", () => {
    expectInOrder(out, [
      ...HEAD,
      ...lastWeek(94, 74, 110, "Not final"),
      ...deadline("3d19h35m"),
      ...["Live", "T1 1–0 DK", "Game 2 · Best of 3", "Live ›", "Muted"],
      ...["Streams", "More ▾", "LCK · English", "Twitch", "LCK · English", "YouTube", "LCK · Korean", "YouTube", "Caedrel · English", "Twitch", "LCK · Vietnamese", "YouTube"],
      ...["Your players", "Pts", "T1 Faker", "C", "5", "DK Siwoo", "3", "T1 kkOma", "2"],
      ...["All managers", "Week 2", "Star", "T1 Doran", "16 pts", "18% owned", "Flop", "T1 Oner", "14 pts", "22% owned"],
      ...["Week 3", "Most captained", "GEN Chovy", "38%", "Week 4 so far", "Most bought", "GEN Kiin", "36,750", "Most sold", "HLE Zeka", "28,930"],
      ...NEXT,
      ...["Week 3 series", "Wed", "T1", "2–1", "HLE", "GEN", "2–0", "KT", "Thu", "Sat", "T1", "1–0 Live", "DK", "Sun", "BFX", "10:30am", "DNS"],
      ...LEAGUES,
      ...following(["Not final"]),
    ]);
  });

  test("shows no lineup and no buff when none is played", () => {
    expect(out).not.toContain("lineup");
    expect(out).not.toContain("Buff");
    expect(out).not.toContain("Double Captain");
  });

  test("names each day once, on a strip over its series, in the mirrored list", () => {
    const days = [...LIVE.matchAll(/<div class="strip series-mirror__day-strip caps-label">([^<]*)<\/div>/g)].map((m) => m[1]);
    expect(days).toEqual(["Wed 13 Jan", "Thu 14 Jan", "Fri 15 Jan", "Sat 16 Jan", "Sun 17 Jan"]);
  });

  test("the live band is a row, not a heading: the panel is named Live, the band holds the score", () => {
    expect(LIVE).toContain('<section class="panel panel--flush home__object" aria-label="Live"><div class="panel__title display-face">');
  });

  test("marks the remembered pick, greys out none while the series is live, and plays the pick muted (Craig, 27 Dec 2026)", () => {
    expect(LIVE).toMatch(/aria-pressed="true"[^>]*>LCK · English<small[^>]*>Twitch/);
    expect(LIVE).not.toContain("home__pick--off");
    expect(LIVE).toMatch(/<iframe class="home__embed" src="https:\/\/player\.twitch\.tv\/\?channel=lck&amp;parent=[^"]*&amp;muted=true"/);
    expect(html(<Home data={{ ...HOME_LIVE, pickedStream: "caedrel" }} />)).toMatch(/<iframe class="home__embed" src="[^"]*channel=caedrel[^"]*muted=true" title="Caedrel · English, twitch.tv\/caedrel"/);
  });

  test("plays the official English stream when the remembered pick is gone from the list, without saving it as the pick", () => {
    const remembered = { ...HOME_LIVE, pickedStream: "retired" };
    const saved: string[] = [];
    const out = html(<Home data={remembered} onPickStream={(id) => saved.push(id)} />);
    expect(out).toMatch(/aria-pressed="true"[^>]*>LCK · English<small[^>]*>Twitch/);
    expect(out).toContain("channel=lck&amp;");
    expect(saved).toEqual([]);
  });

  test("shows Live's one streams list: five rows, Kameto sixth under More ▾", () => {
    expect(HOME_LIVE.streams).toBe(STREAMS);
    expect(STREAMS[5]?.name).toBe("Kameto");
    expect(LIVE.match(/class="home__pick[ "]/g)).toHaveLength(5);
  });

  test("lists only your players in the live series, the Captain's points before ×1.5", () => {
    expect(HOME_LIVE.inSeries.map((p) => [p.name, p.points])).toEqual([
      ["Faker", 5],
      ["Siwoo", 3],
      ["kkOma", 2],
    ]);
  });

  test("links Live, Points, Following, All leagues and the warning row; nothing opens Perfect game (What binds 7)", () => {
    for (const href of ["/live", "/points", "/following", "/leagues", "/pick-team"]) expect(LIVE).toContain(`href="${href}"`);
    expect(LIVE).not.toContain('href="/perfect-game');
  });
});

describe("nothing live (1440.png)", () => {
  const out = page(HOME_IDLE);

  test("holds the picture's content in its order", () => {
    expectInOrder(out, [
      ...HEAD,
      ...lastWeek(109, 79, 128, "Final"),
      ...deadline("9h45m"),
      "Week 4 lineup",
      ...["Top", "HLE Zeus", "20/01 v DK", "23/01 v NS", "Jungle", "GEN Canyon", "21/01 v BRO", "23/01 v T1", "Mid", "C", "T1 Faker", "20/01 v KT", "23/01 v GEN", "Bot", "GEN Ruler", "Support", "HLE Delight"],
      ...["Flex · Top", "Not starting 20/01", "DK Siwoo", "20/01 v HLE", "22/01 v KT", "Coach", "T1 kkOma", "20/01 v KT", "23/01 v GEN"],
      ...["Bench", "1 · Mid KT Bdd", "2 · Jungle KT Cuzz"],
      ...NEXT,
      ...["All managers", "Week 3", "Star", "GEN Chovy", "22 pts", "41% owned", "Flop", "T1 Keria", "7 pts", "47% owned"],
      ...["Week 4 so far", "Most captained", "T1 Faker", "34%", "Most bought", "GEN Kiin", "41,208", "Most sold", "HLE Zeka", "31,412"],
      ...NEXT,
      ...["Week 4 series", "Wed", "HLE", "8:00am", "DK", "T1", "10:30am", "KT", "Sun", "KRX", "10:30am", "DNS"],
      ...LEAGUES,
      ...following([]),
      ...["Pick Team", "Transfers"],
    ]);
  });

  test("everyone named opens his page (Craig, 2 Jan 2027): the nine, the coach's own card, All managers' players, the week's highest and who you follow", () => {
    const idle = html(<Home data={HOME_IDLE} />);
    for (const { name } of [...HOME_IDLE.lineup, ...HOME_IDLE.bench, ...HOME_IDLE.managers[0]!.facts]) {
      const card = name === "kkOma" ? "coach" : "player";
      expect(idle).toMatch(new RegExp(`href="/${card}/${name.toLowerCase()}"[^>]*>${name}</a>`));
    }
    expect(idle).toMatch(new RegExp(`href="/manager/${HOME_IDLE.week.highestBy}\\?week=3"[^>]*>.*?Highest`));
    for (const { managerId, manager } of HOME_IDLE.following.items) expect(idle).toMatch(new RegExp(`href="/manager/${managerId}"[^>]*>${manager}</a>`));
    const live = html(<Home data={HOME_LIVE} />);
    for (const { name } of HOME_LIVE.inSeries) expect(live).toContain(`>${name}</a>`);
  });

  test("with nobody named for it, Highest is a figure alone", () => {
    expect(html(<LastWeek week={{ ...HOME_IDLE.week, highestBy: null }} now={4} />)).not.toContain("/manager/");
  });

  test("shows no stream, no live series and no Not final", () => {
    expect(out).not.toContain("Streams");
    expect(out).not.toContain("Your players");
    expect(out).not.toContain("Not final");
  });

  test("a Star with one point has 1 pt, not 1 pts", () => {
    const { starFlop } = HOME_IDLE.week!;
    const [star] = starFlop!.stars;
    const out = text(<AllManagers weeks={[]} now={4} starFlop={{ ...starFlop!, stars: [{ ...star!, points: 1 }], flops: [] }} />);
    expect(out).toMatch(/Chovy1 pt\d/);
    expect(out).not.toContain("1 pts");
  });

  test("draws the seven starters as slots on shirt tiles, the bench as a row under them (What binds 3)", () => {
    const markup = html(<Home data={HOME_IDLE} />);
    expect(markup.match(/class="starter-slot"/g)).toHaveLength(7);
    expect(markup.match(/class="bench-row bench-row--beside"/g)).toHaveLength(2);
    expectInOrder(text(<Home data={HOME_IDLE} />), ["1 · Mid KT Bdd 20/01 v T1 · 22/01 v DK", "2 · Jungle KT Cuzz 20/01 v T1 · 22/01 v DK"]);
    expect(markup).not.toContain('class="pcard');
  });

  test("your starters stand in the week's series: the Captain's C beside his icon, the warning on the day he may not start (What binds 10)", () => {
    const markup = html(<Home data={HOME_IDLE} />);
    expect(markup).toContain('aria-label="T1 Faker, Mid, Captain"');
    expect(markup.match(/aria-label="DK Siwoo, Top, Not starting"/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="DK Siwoo, Top"');
    expect(markup).not.toMatch(/aria-label="KT (Bdd|Cuzz)/);
    expect(html(<Home data={HOME_LIVE} />)).not.toContain("series-mirror__starter\"");
  });

  test("the keys stand twice, in the head and in the phone's foot bar; each width hides one (What binds 17)", () => {
    const markup = html(<Home data={HOME_IDLE} />);
    expect(markup).toContain('<div class="foot-bar" role="group" aria-label="Your team">');
    expect(markup.match(/class="main-action__key"/g)).toHaveLength(2);
    expect(html(<Home data={{ ...HOME_IDLE, deadline: null }} />)).not.toContain("foot-bar");
  });

  test("a deadline 27 hours away reads with its days (#548)", () => {
    expectDaysIn(html(<Home data={{ ...HOME_IDLE, deadline: { ...HOME_IDLE.deadline, countdown: DAY_AND_THREE_HOURS } }} />));
  });

  test("marks your Most captained with the bar and lifted ground, said to a screen reader", () => {
    expect(html(<Home data={HOME_IDLE} />)).toMatch(/<span class="home__who yours">.*?T1 <b><a [^>]*href="\/player\/faker"[^>]*>Faker<\/a><\/b><span class="unseen" role="img" aria-label="Your player"/);
  });

  test("shows the same star and flop to every manager, every one still tied", () => {
    const kiin = { name: "Kiin", team: "GEN", points: 15, eoPct: 8 };
    const doran = { name: "Doran", team: "T1", points: 15, eoPct: 8 };
    const tied = { ...HOME_IDLE, week: { ...HOME_IDLE.week, starFlop: { ...HOME_IDLE.week.starFlop!, stars: [kiin, doran] } } };
    expectInOrder(page(tied), ["Star", "GEN Kiin", "15 pts", "8% owned", "Star", "T1 Doran", "15 pts", "8% owned", "Flop", "T1 Keria"]);
  });

  test("before Week 1 is final: the grey ring and Unranked, no rank line (spec/08)", () => {
    const unranked = { ...HOME_IDLE, overall: { tier: { tier: "unranked" as const }, rank: null, move: null } };
    const markup = html(<Home data={unranked} />);
    expect(markup).toContain('<svg class="tier-crest tier-crest--unranked" style="width:var(--m-tier-crest-home)"');
    expect(markup).not.toContain("overall-line__rank");
    expectInOrder(page(unranked), ["Baron Steal FC", "Overall", "Unranked", "Week 3"]);
  });
});

describe("a played buff (spec/12, Home)", () => {
  test("before the deadline: a row with the deadline carrying its icon, a tag by the lineup's title, a C on both Captains", () => {
    const out = page(HOME_BUFF);
    expectInOrder(out, ["Week 4 lineup", "Double Captain", "Top", "HLE Zeus", "Coach", "T1 kkOma", "Bench", "KT Bdd", "KT Cuzz"]);
    expectInOrder(out, deadline("9h45m", ["Buff", "Double Captain"]));
    const markup = html(<Home data={HOME_BUFF} />);
    expect(markup.match(/class="starter-slot"/g)).toHaveLength(7);
    expect(HOME_BUFF.lineup.filter((p) => p.mark === "C").map((p) => p.name)).toEqual(["Faker", "Ruler"]);
    expect(markup).toContain('<span class="buff-icon buff-icon--');
  });

  test("in the week it is on: a tag by the week's total, both Captains' ×2 in it", () => {
    expectInOrder(page(HOME_BUFF_LIVE), ["Week 3", String(HOME_BUFF_LIVE.week.points), "Double Captain", "Not final", "Average", "Highest", "Points ›"]);
    expect(HOME_BUFF_LIVE.week.points).toBeGreaterThan(HOME_LIVE.week.points);
    expect(page(HOME_BUFF_LIVE)).not.toContain("Buff");
  });

  test("Double Captain: both Captains carry the C on their tiles, its hover Double Captain's", () => {
    const lineup = HOME_IDLE.lineup.map((p) => (p.name === "Ruler" ? { ...p, mark: "C" as const } : p));
    const double = { ...HOME_IDLE, lineup, lineupBuff: { effect: "doubleCaptain" as const, name: "Double Captain", does: "" } };
    const markup = html(<Home data={double} />);
    expect(markup.match(/captain-mark--tile" role="img" aria-label="Captain">C/g)).toHaveLength(2);
    expect(hovers(markup)).toContainEqual(["C", "Scores ×2 this week"]);
  });
});

test("Star, Flop, Most captained, Most bought and Most sold each carry their mark before the word (plate.md, A fact's mark)", () => {
  for (const [mark, word] of [
    ["star", "Star"],
    ["flop", "Flop"],
    ["bought", "Most bought"],
    ["sold", "Most sold"],
  ])
    expect(LIVE).toMatch(new RegExp(`<svg class="fact-mark fact-mark--${mark}"[^>]*>.*?</svg></span><span class="home__fact-word">${word}<`));
  expect(LIVE).toMatch(/<span class="captain-mark captain-mark--fact" aria-hidden="true">C<\/span><\/span><span class="home__fact-word">Most captained/);
});

describe("the head's deadlines (What binds 1 and 6)", () => {
  test("the deadline and the next three each show their day and date (Craig, 31 Dec 2026)", () => {
    expect(LIVE).toContain('<span class="time">Wed 20 Jan 7:45am</span>');
    expect(LIVE.match(/<span>Wed 27 Jan<\/span> <b>7:45am<\/b>/g)).toHaveLength(2);
  });

  test("near Split 1's end, Week 9 then Split 2 Week 1, named with its split (Craig, 9 Dec 2026)", () => {
    const next = [
      { week: 9, local: "Wed 10 Mar 7:45am" },
      { week: 1, split: "Split 2", local: "Wed 14 Apr 7:45am" },
    ];
    const out = text(<NextDeadlines next={next} />);
    expectInOrder(out, ["Next deadlines", "Week 9", "Wed 10 Mar 7:45am", "Split 2 Week 1", "Wed 14 Apr 7:45am"]);
    expect(out).not.toContain("Split 1");
  });
});

describe("the week's block (spec/12, Points and Home; Craig, 8 and 9 Dec 2026)", () => {
  test("before anyone has scored, the Average is a dash, not 0", () => {
    expectInOrder(text(<WeekBlock week={{ ...HOME_IDLE.week, average: null }} now={3} />), ["Average", NONE, "Highest"]);
    expectInOrder(text(<LastWeek week={{ ...HOME_IDLE.week, average: null, highest: null }} now={4} />), ["Average", NONE, "Highest", NONE, "Points ›"]);
  });

  test("before Week 1 is final, no star or flop row", () => {
    const out = page({ ...HOME_IDLE, week: { ...HOME_IDLE.week, starFlop: undefined } });
    expect(out).not.toContain("Star");
    expect(out).not.toContain("Flop");
    expect(out).toContain("Most captained");
  });
});

describe("cheers and jeers on the Following panel (spec/14)", () => {
  const minji = HOME_LIVE.following.items.find((item) => item.managerId === "minji")!;

  test("Cheer / Jeer › on Home opens the picker on that manager", () => {
    const opened: string[] = [];
    press(FeedRow({ item: minji, onCheer: (id) => opened.push(id) }), "Cheer or jeer Chovy Was Right There");
    expect(opened).toEqual(["minji"]);
    expectInOrder(text(<Home data={HOME_LIVE} initialPicking={pickerOn(FOLLOWING, "minji")} />), [
      "Cheer or jeer Chovy Was Right There",
      "Week 3 · 92 pts so far, Double Captain, 5 transfers, −18",
      "DOUBLE CAPTAIN IN WEEK 3? BIG PLAY.",
      "Send",
    ]);
  });

  test("no picker shows until a key is pressed", () => {
    expect(page(HOME_LIVE)).not.toContain("Cheer or jeer");
  });

  test("no cheer or jeer received is shown on Home, and no lit panel, sponsor or truck (What binds 11)", () => {
    const idle = html(<Home data={HOME_IDLE} />);
    for (const gone of ["Sell your bot laner", 'class="led', "Truck hire", "Sponsor"]) expect(idle).not.toContain(gone);
    for (const data of [HOME_LIVE, HOME_IDLE]) expect(trucksIn(page(data))).toEqual([]);
  });

  test("Cheer sent and the cheer key are words, never figures", () => {
    expect(LIVE).toContain('<span class="home__feed-key">Cheer sent</span>');
    expect(LIVE).toMatch(/<button type="button" class="home__feed-key arrow-link key-bare hit-target" aria-label="Cheer or jeer Chovy Was Right There">Cheer \/ Jeer<\/button>/);
  });
});

test("a held rank, Overall's or a league's, is RankMove's grey —", () => {
  const held = { ...HOME_IDLE, overall: { ...HOME_IDLE.overall, move: 0 }, leagues: HOME_IDLE.leagues.map((l) => ({ ...l, move: 0 })) };
  const markup = html(<Home data={held} />);
  expect(markup.split('class="rank-held"').length - 1).toBe(held.leagues.length + 1);
  expect(markup).not.toContain("rank-up");
});

test("each of the week's series rows opens its Series page (spec/12-pages.md:88; UI-122)", () => {
  const markup = html(<Home data={HOME_IDLE} />);
  for (const s of HOME_IDLE.series.rows) expect(markup).toContain(`href="/series/${s.id}"`);
});

test("every league's rank is a place, 2nd and 14th (Craig, 1 Jan 2027; UI-075)", () => {
  const out = page(HOME_IDLE);
  expectInOrder(out, ["Overall", "48,211th", "United Kingdom", "1,402nd", "Pub League", "2nd", "Flol Discord", "14th"]);
});

test("Overall's tier opens the Ranks rule, and the C carries its hover's line (spec/12, Words)", () => {
  for (const data of [HOME_IDLE, HOME_LIVE]) {
    const out = html(<Home data={data} />);
    expect(out).toMatch(/href="\/help#ranks"[^>]*>Emerald I</);
    expect(hovers(out)).toContainEqual(["C", `Scores ×${CAPTAIN_MULTIPLIER} this week, rounded down`]);
  }
});

test("Home's lineup wears shirts on tiles of the team's colour, never photos or Card view's cards (What binds 3 and 12)", () => {
  const markup = html(<Home data={HOME_IDLE} />);
  expect(markup.match(/class="shirt-tile shirt-tile--slot/g)).toHaveLength(HOME_IDLE.lineup.length);
  expect(markup).not.toContain("player-photo");
});
