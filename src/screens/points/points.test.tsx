// @vitest-environment node
import { expect, test } from "vitest";
import { VIEW_KEYS } from "../../parts";
import { PATHS } from "../../paths";
import { expectInOrder, html, htmlAt, plain, text } from "../../testing/render";
import { blockedStorage, chosenView, keptStorage, stubStorage } from "../../testing/storage";
import { HIT_POINTS } from "../../fixtures/competition";
import { MY_WEEK3 } from "../../fixtures/week3";
import { LATEST_WEEK, POINTS_FIXTURE, POINTS_WEEKS } from "./fixtures";
import { weekOf } from "./index";
import type { PointsSeries } from "./types";
import { PointsPage } from "./PointsPage";
import { hitLine, WORDS } from "./words";

// The made-up Week 3 at its own moment, Saturday, T1 v DK live: the page as it opens, on the Captain's week
// (approved/points/1440.png draws the same layout on a final week).
const PICTURE = <PointsPage data={POINTS_FIXTURE} />;

test("the page holds its head, the seven slots, the Captain's week, the bench, then Your week, the week's series and Leagues, in the picture's order", () => {
  expectInOrder(text(PICTURE), [
    "PointsBaron Steal FC",
    "Overall Emerald I 48,211 6,904",
    "≈6 pts to Diamond IV≈5 pts clear of Emerald II",
    "‹Split 1 Week 3›",
    "Average 74",
    "94",
    "Not final",
    "Highest › 121",
    "Live",
    "T1 v DK, game 2",
    "Watch ›",
    "TopHLE Zeus14",
    "JungleGEN Canyon14",
    "MidCT1 Faker25",
    "BotGEN Ruler14",
    "SupportHLE Delight9",
    "Flex · TopDK Siwoo8",
    "CoachT1 kkOma10",
    "T1 Faker MidCCaptainFull card ›17 × 1.525Captains averaged 19",
    "Bench",
    "1 · MidKT BddDidn't play—",
    "2 · JungleKT Cuzz9",
    "Your weekPtsOwned",
    "StarsT1 Faker2546%GEN Canyon1429%HLE Zeus1431%",
    "FlopDK Siwoo812%",
    "KillersGEN Chovy2241%T1 Peyz1633%T1 Keria747%",
    "Week 3 seriesWedT12–1HLE",
    "SatGEN2–1 Not finalHLE",
    "T11–0 LiveDK",
    "SunKRX8:00amBRO",
    "BFX10:30amDNS",
    "LeaguesAll leagues ›",
    "United Kingdom 1,402 233",
    "T1 supporters 3,118 510",
    "Pub League 2 1",
    "Flol Discord 14 2",
  ]);
});

test("the page shows no hangul, no manager's own name, no Rift, no view switch, no side column and no link to Perfect game", () => {
  const out = html(PICTURE);
  expect(plain(out)).not.toMatch(/[\u3131-\uD79D]/);
  expect(plain(out)).not.toMatch(/Rift view|Card view/);
  for (const gone of ["rift-map", "view-toggle", "page-frame__side", "page-frame--stick", "/perfect-game", 'role="dialog"']) expect(out).not.toContain(gone);
});

test("Overall is in the head, on one line with its tier's crest, the only tier crest on the page, and is not among Leagues", () => {
  const out = html(PICTURE);
  expect(out.match(/class="tier-crest /g)).toHaveLength(1);
  expect(out.split('class="points__work"')[0]).toContain("overall-line");
  expect(plain(out.split('class="points__columns"')[1]!)).not.toContain("Overall");
});

test("the Captain's slot alone is lifted and framed before any tap, and nobody is lowered; a tap frames that player and shows his week", () => {
  const out = html(PICTURE);
  expect(out.match(/starter-slot--tapped/g)).toHaveLength(1);
  expect(out).toMatch(/starter-slot--tapped[^"]*"[^>]*aria-pressed="true"[^>]*>.*?Faker/);
  expect(out).not.toContain("starter-slot--lowered");
  expect(out).not.toContain("starter-slot--swap");
  const zeus = html(<PointsPage data={POINTS_FIXTURE} open="Zeus" />);
  expect(zeus.match(/starter-slot--tapped/g)).toHaveLength(1);
  expect(plain(zeus.split("points__card--desk")[1]!)).toContain(">HLE Zeus TopFull card ›14Wed");
});

test("a phone's rows arrive closed, each ending in its arrow; a tapped row is open with his week under it, the desk's still under the lineup", () => {
  const closed = html(PICTURE);
  expect(closed.match(/starter-slot--closed/g)).toHaveLength(9);
  expect(closed).not.toContain("starter-slot--open");
  expect(closed).not.toContain("points__card--phone");
  expect(closed.match(/class="starter-slot__arrow"/g)).toHaveLength(9);
  const open = html(<PointsPage data={POINTS_FIXTURE} open="Faker" />);
  expect(open.match(/starter-slot--open/g)).toHaveLength(1);
  expect(open.match(/points__card--phone/g)).toHaveLength(1);
  expect(open.match(/points__card--desk/g)).toHaveLength(1);
  // Under his own row, before the next slot: the Captain's line, each series, then Full card across the foot.
  expectInOrder(plain(open.split("points__card--phone")[1]!.split("points__card--desk")[0]!), ["CCaptain17 × 1.5Captains averaged 19", "Wedv HLE", "Satv DK", "Full card", "Bot"]);
});

test("a counted game is in full ink and a dropped one quiet; nothing is boxed and no result is green or red; rank moves keep their green and red", () => {
  const out = html(PICTURE);
  expect(out.match(/points__game--dropped/g)).toHaveLength(1);
  expect(out.match(/class="points__game-result"/g)).toHaveLength(4);
  for (const gone of ["result-chip", "rift-card", "counted"]) expect(out).not.toContain(gone);
  expect(out.match(/rank-up/g)).toHaveLength(4);
  expect(out.match(/rank-down/g)).toHaveLength(1);
});

test("Your week: each group's word and mark on its first row only, a rule over a group's first row alone, every player his team's bar, no dot", () => {
  const panel = html(<PointsPage data={POINTS_FIXTURE} />).split("Your week")[1]!.split("Week 3 series")[0]!;
  expect(panel.match(/fact-mark--(\w+)/g)).toEqual(["fact-mark--star", "fact-mark--flop", "fact-mark--killer"]);
  expect(panel.match(/class="team-bar/g)).toHaveLength(7);
  expect(panel.match(/points__pick--first/g)).toHaveLength(3);
  expect(panel).not.toContain('aria-label="Your player"');
});

test("the Captain's × 1.5 shows once, by his total in his week; no slot shows it, and nothing shows an auto-sub line", () => {
  const out = text(PICTURE);
  expect(out.match(/×/g)).toHaveLength(1);
  expect(out.match(/Captains averaged/g)).toHaveLength(1);
  expect(out).not.toMatch(/Subbed in/);
  // Another player's week shows his total alone.
  const zeus = text(<PointsPage data={POINTS_FIXTURE} open="Zeus" />);
  expect(zeus).not.toMatch(/×|Captains averaged/);
});

test("a slot's figure is the week's total alone, and no slot lists its series; with a series still to come, the total so far and that opponent", () => {
  expect(html(PICTURE)).not.toContain("starter-slot__series");
  const zeus = POINTS_FIXTURE.starters[0]!;
  const coming: PointsSeries = { id: "w3-sun-9", day: "Sun", opponent: "GEN", state: "next", local: "8:00am" };
  const data = { ...POINTS_FIXTURE, starters: POINTS_FIXTURE.starters.map((p) => (p === zeus ? { ...zeus, series: [...zeus.series, coming] } : p)) };
  const out = text(<PointsPage data={data} />);
  expectInOrder(out, ["TopHLE Zeus14, v GEN", "JungleGEN Canyon14Mid"]);
  // Faker's live series is under way: his total alone.
  expect(out).toContain("MidCT1 Faker25Bot");
  expect(out.match(/, v /g)).toHaveLength(1);
  // His week gives the series to come its time and a dash, never a result it doesn't have, and no games.
  expectInOrder(text(<PointsPage data={data} open="Zeus" />).split("Full card ›")[1]!, ["Sunv GEN›8:00am—", "Bench"]);
});

test("Live shows in the head, on the week's live series and game, and in the week's series, never on a slot", () => {
  const out = text(PICTURE);
  // The top bar's Live item, then the four.
  expect(out.match(/Live/g)).toHaveLength(5);
  expectInOrder(out, ["Live", "T1 v DK, game 2", "Satv DK›Live 1–0", "G2LiveSylas 14:20", "T11–0 LiveDK"]);
  expect(out).not.toMatch(/game \d live/);
});

test("each series in a player's week opens its Series page, its whole head the link: day, the opponent's crest, `v HLE ›`, then its result in plain words", () => {
  const out = html(PICTURE);
  expect(out).toMatch(/<a [^>]*class="points__series-head"[^>]*href="\/series\/w3-wed-1"|<a [^>]*href="\/series\/w3-wed-1"[^>]*class="points__series-head"/);
  expect(out).toContain('href="/series/w3-sat-2"');
  expect(out).toContain('alt="HLE crest"');
  expectInOrder(text(PICTURE), ["Wedv HLE› W 2–112", "Satv DK›Live 1–05"]);
});

test("the links go where the README says: Highest (the week's top manager's team for the week, Craig 8 Dec 2026), Watch, Full card, All leagues", () => {
  const out = html(PICTURE);
  expect(out).toContain('href="/manager/marco-ruiz?week=3"');
  expect(out).toContain('href="/live"');
  expect(out).toContain('href="/player/faker?from=points"');
  expect(out).toContain('href="/leagues"');
});

test("both tier gaps under Overall, the number alone bold; nothing above Challenger, nothing below Iron IV, neither while Unranked (spec/08)", () => {
  const { promote, demote } = POINTS_FIXTURE.tierGaps;
  expect(html(<PointsPage data={POINTS_FIXTURE} />)).toContain('<b class="num">≈6</b> pts to');
  const atChallenger = { ...POINTS_FIXTURE, tierGaps: { promote: null, demote } };
  expect(text(<PointsPage data={atChallenger} />)).toContain("Emerald I 48,211 6,904≈5 pts clear of Emerald II‹");
  const atIron = { ...POINTS_FIXTURE, tierGaps: { promote, demote: null } };
  expect(text(<PointsPage data={atIron} />)).toContain("Emerald I 48,211 6,904≈6 pts to Diamond IV‹");
  const unranked = { ...POINTS_FIXTURE, tierGaps: { promote: null, demote: null } };
  expect(html(<PointsPage data={unranked} />)).not.toContain("points__gaps");
});

test("a week with a points hit says what it took under the total, the count its points over the season's a transfer; a week with none shows nothing (Craig, 24 Dec 2026)", () => {
  const withHit = (transfers: number) => text(<PointsPage data={{ ...POINTS_FIXTURE, hit: { points: transfers * HIT_POINTS, transfers } }} />);
  expectInOrder(withHit(1), ["94", `−${HIT_POINTS} pts · 1 extra transfer`, "Highest"]);
  expect(withHit(1)).not.toContain("extra transfers");
  expectInOrder(withHit(2), ["94", `−${2 * HIT_POINTS} pts · 2 extra transfers`, "Highest"]);
  expect(text(PICTURE)).not.toMatch(/extra transfer|− ?\d+ pts/);
  expect(hitLine(6, 1)).toBe("−6 pts · 1 extra transfer");
  expect(hitLine(12, 2)).toBe("−12 pts · 2 extra transfers");
});

test("a week where Bench Boost was played reads right: the bench's points count, so they are in full ink on the row and in his week", () => {
  const boosted = { ...POINTS_FIXTURE, bench: POINTS_FIXTURE.bench.map((p) => ({ ...p, counts: true })) };
  const out = html(<PointsPage data={boosted} open="Cuzz" />);
  expect(out).not.toContain("points__off");
  // Only the games his best ones left out stay quiet; with no Bench Boost every game of his is. His week is drawn
  // twice, under his row for a phone and under the lineup for a desk.
  const cuzz = POINTS_FIXTURE.bench.find((p) => p.name === "Cuzz")!;
  const games = cuzz.series.flatMap((one) => (one.state === "next" ? [] : one.games));
  const leftOut = games.filter((g) => !g.counted).length;
  expect(leftOut).toBeLessThan(games.length);
  expect(out.match(/points__game--dropped/g) ?? []).toHaveLength(2 * leftOut);
  const plainWeek = html(<PointsPage data={POINTS_FIXTURE} open="Cuzz" />);
  expect(plainWeek.match(/points__game--dropped/g)).toHaveLength(2 * games.length);
  expect(plainWeek).toContain("points__off");
});

test("Points keeps no view of its own: a remembered Card view changes nothing here, and Perfect game still opens on it", async () => {
  const rift = await htmlAt(PATHS.points);
  stubStorage(keptStorage({ [VIEW_KEYS.board]: "Card view", [VIEW_KEYS.transfers]: "List view" }));
  expect(await htmlAt(PATHS.points)).toBe(rift);
  expect(chosenView(await htmlAt(PATHS.perfectGame))).toBe("Card view");
  stubStorage(blockedStorage);
  expect(await htmlAt(PATHS.points)).toBe(rift);
});

test("the fixture's total is its starters' points: 94, the Captain's 25 among them, as the shared Week 3 gives them", () => {
  const { starters, total } = POINTS_FIXTURE;
  expect(total).toBe(MY_WEEK3.liveTotal);
  expect(starters.map((p) => p.points)).toEqual([14, 14, 25, 14, 9, 8, 10]);
  expect(Object.fromEntries(starters.map((p) => [p.cardId, p.points]))).toEqual(MY_WEEK3.live);
  const faker = starters.find((p) => p.mark === "C");
  expect(faker?.captain).toEqual({ before: 17, by: 1.5, average: 19 });
});

const week = (n: number) => {
  const data = POINTS_WEEKS.get(n);
  if (!data) throw new Error(`No Week ${n}`);
  return data;
};

test("‹ › are keys by the router: Week 1's ‹ is off, the latest's › is off, each other links its week", () => {
  expect([...POINTS_WEEKS.keys()]).toEqual([1, 2, 3]);
  expect(LATEST_WEEK).toBe(3);
  const head = (n: number) => html(<PointsPage data={week(n)} />).split('class="points__status"')[0] ?? "";
  expect(head(3)).toContain("week-step--wide");
  expect(head(1)).toContain('<button type="button" class="week-arrow key-off" aria-label="Previous week" disabled="">‹</button>');
  expect(head(1)).toContain('href="/points/2"');
  expect(head(2)).toContain('href="/points/1"');
  expect(head(2)).toContain('href="/points/3"');
  expect(head(3)).toContain('href="/points/2"');
  expect(head(3)).toContain('<button type="button" class="week-arrow key-off" aria-label="Next week" disabled="">›</button>');
});

test("a path names its week: /points the latest, /points/2 Week 2, anything else no week", () => {
  expect(weekOf(undefined)).toBe(3);
  expect(weekOf("2")).toBe(2);
  for (const bad of ["0", "4", "02x", "two", ""]) expect(weekOf(bad)).toBeUndefined();
});

// spec/12, Points (Craig, 9 Dec 2026): a week that doesn't exist says so, with a link to the latest.
test("an address for a week that doesn't exist says so, with Week 3 › to the latest", async () => {
  const out = await htmlAt("/points/9");
  expect(plain(out)).toContain(WORDS.noWeek);
  expect(out).toMatch(new RegExp(`<a [^>]*href="${PATHS.points}"[^>]*>Week 3 ›</a>`));
});

test("a final week says Final once, under the total (Craig, 16 Nov 2026): no Not final, no Live, no live game", () => {
  for (const n of [1, 2]) {
    const data = week(n);
    expect(data.final).toBe(true);
    const out = text(<PointsPage data={data} />);
    expect(out).toContain(`Split 1 Week ${n}`);
    expect(out.match(/Final/g)).toHaveLength(1);
    expect(out).not.toMatch(/Not final|· final|Watch/);
    // Only the top bar's Live item.
    expect(out.match(/Live/g)).toHaveLength(1);
  }
});

test("Weeks 1 and 2 add up: each total its starters', the Captain's ×1.5 rounded down; three Stars, the Flop and three Killers, each three by points", () => {
  const w1 = week(1);
  expect(w1.starters.map((p) => p.points)).toEqual([15, 14, 27, 16, 9, 6, 9]);
  expect(w1.total).toBe(96);
  expect(w1.yourWeek.map((p) => `${p.label} ${p.name} ${p.points}`)).toEqual([
    "Star Faker 27",
    "Star Zeus 15",
    "Star Canyon 14",
    "Flop Siwoo 6",
    "Killer Keria 23",
    "Killer Chovy 20",
    "Killer Peyz 18",
  ]);
  const w2 = week(2);
  expect(w2.starters.map((p) => p.points)).toEqual([15, 15, 30, 15, 9, 13, 15]);
  expect(w2.total).toBe(112);
  expect(w2.yourWeek.map((p) => `${p.label} ${p.name} ${p.points}`)).toEqual([
    "Star Faker 30",
    "Star kkOma 15",
    "Star Siwoo 13",
    "Flop Delight 9",
    "Killer Keria 22",
    "Killer Chovy 19",
    "Killer Peyz 18",
  ]);
  // A final week: Weeks 1 and 2 have no lines, so the rows show W or L and points.
  const out = text(<PointsPage data={w2} />).split("Full card ›")[0]!;
  expect(out).toContain("T1 Faker MidCCaptain");
  const coach = text(<PointsPage data={w2} open="kkOma" />).split("T1 kkOma CoachFull card ›")[1]!;
  expectInOrder(coach, ["15", "v DNS› W 2–07", "GameScoredPts", "G1W2", "G2W2", "Series win+3", "v BFX› W 2–18", "G1W2", "G2L0", "G3W3", "Series win+3", "Bench"]);
});

test("the Captain's week shows the picture: his shirt's tile, team, name, crest and role, Captain as a state, Full card, the working once by his 25, then a series a column over its games", () => {
  const out = html(PICTURE).split("points__card--desk")[1]!;
  expect(out).toContain("shirt-tile--head");
  expect(out).toContain('alt="T1 crest"');
  expect(out).toContain("captain-state");
  expect(out.match(/class="points__series"/g)).toHaveLength(2);
  expectInOrder(plain(out), [
    "T1 Faker MidCCaptainFull card ›17 × 1.525Captains averaged 19",
    "Wedv HLE› W 2–112",
    "GameK D AScoredPts",
    "G1WAzir 6/1/9Gold lead · Solo5",
    "G2LTaliyah 2/4/5Gold lead · First blood2",
    "G3WGalio 4/0/14Gold lead · First blood · Solo · Deathless7",
    "Satv DK›Live 1–05",
    "G1WOrianna 5/2/8Gold lead · First blood4",
    "G2LiveSylas 14:201/0/2Solo1",
    "Bench",
  ]);
});

test("a held league rank is RankMove's grey —, never ▲ 0", () => {
  const held = { ...POINTS_FIXTURE, overall: { ...POINTS_FIXTURE.overall!, move: 0 }, leagues: POINTS_FIXTURE.leagues.map((l) => ({ ...l, move: 0 })) };
  const markup = html(<PointsPage data={held} />);
  expect(markup.split('class="rank-held"').length - 1).toBe(held.leagues.length + 1);
  expect(markup).not.toMatch(/rank-(up|down)/);
});
