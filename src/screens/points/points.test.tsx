// @vitest-environment node
import { expect, test } from "vitest";
import { PATHS } from "../../paths";
import { keepView } from "../../rift";
import { expectInOrder, html, htmlAt, plain, text } from "../../testing/render";
import { blockedStorage, chosenView, keptStorage, stubStorage } from "../../testing/storage";
import { HIT_POINTS, MANAGER } from "../../fixtures/competition";
import { POINTS_FIXTURE } from "./fixtures";
import type { PointsData, PointsSeries } from "./types";
import { PointsPage } from "./PointsPage";
import { hitLine } from "./words";

// The made-up Week 3 at its own moment, Saturday, T1 v DK live, in Slots view: the page as it opens, on the Captain's
// week (approved/points/1440-slots.png draws the same layout on a final week). Rift view is pointsRift.test.tsx.
const PICTURE = <PointsPage view="slots" data={POINTS_FIXTURE} />;

test("the page holds its head, the seven slots, the Captain's week, the bench, then Your week, the week's series and Leagues, in the picture's order", () => {
  expectInOrder(text(PICTURE), [
    "PointsBaron Steal FC",
    "Rift viewSlots view",
    "Overall Emerald I 48,211 6,904",
    "≈6 pts to Diamond IV≈5 pts clear of Emerald II",
    "‹Split 1 Week 3›",
    "Average 74",
    "94",
    "Not final",
    "Highest › 110",
    "Perfect score 114",
    "Live",
    "T1 v DK, game 2",
    "Watch ›",
    "TopHLE Zeus14v T1, GEN",
    "JungleGEN Canyon14v ",
    "MidCT1 Faker25 Livev HLE, DK",
    "BotGEN Ruler14v ",
    "SupportHLE Delight9v T1, GEN",
    "Flex · TopDK Siwoo8 Livev ",
    "CoachT1 kkOma10 Livev HLE, DK",
    "T1 Faker MidCCaptainFull card ›17 × 1.525Captains averaged 19",
    "Bench",
    "1 · MidKT BddDidn't play—",
    "2 · JungleKT Cuzz9v ",
    "Your week",
    "StarsPtsOwnedT1 Faker2546%GEN Canyon1429%HLE Zeus1431%",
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

test("the page shows no hangul, no manager's own name, no Rift, no side column and no link off Perfect score", () => {
  const out = html(PICTURE);
  expect(plain(out)).not.toMatch(/[\u3131-\uD79D]/);
  expect(plain(out)).toContain(MANAGER.team);
  expect(plain(out)).not.toContain(MANAGER.name);
  for (const gone of ["rift-map", "page-frame__side", "page-frame--stick", 'role="dialog"']) expect(out).not.toContain(gone);
});

test("Overall is in the head, on one line with its tier's crest, the only tier crest on the page, and is not among Leagues", () => {
  const out = html(PICTURE);
  expect(out.match(/class="tier-crest /g)).toHaveLength(1);
  expect(out.split('class="points__work"')[0]).toContain("overall-line");
  expect(plain(out.split('class="points__columns"')[1]!)).not.toContain("Overall");
  // Each league's row is Points' own, 58 high, as nothing here stretches a row (What binds 10).
  expect(out.match(/class="list-row points__league"/g)).toHaveLength(POINTS_FIXTURE.leagues.length);
});

test("the Captain's slot alone is lifted and framed before any tap, and nobody is lowered; a tap frames that player and shows his week", () => {
  const out = html(PICTURE);
  expect(out.match(/starter-slot--tapped/g)).toHaveLength(1);
  // Shown on a desk, but his row is closed until a tap: a screen reader hears that it isn't open, and no slot reads as pressed.
  expect(out).toMatch(/starter-slot--tapped[^"]*"[^>]*aria-expanded="false"[^>]*>.*?Faker/);
  expect(out.split('class="points__work"')[1]).not.toContain("aria-pressed");
  expect(out).not.toContain("starter-slot--lowered");
  expect(out).not.toContain("starter-slot--swap");
  const zeus = html(<PointsPage view="slots" data={POINTS_FIXTURE} open="Zeus" />);
  expect(zeus.match(/starter-slot--tapped/g)).toHaveLength(1);
  expect(plain(zeus.split("points__card--desk")[1]!)).toContain(">HLE Zeus TopFull card ›14Wed");
});

test("a phone's rows arrive closed, each ending in its arrow; a tapped row is open with his week under it, the desk's still under the lineup", () => {
  const closed = html(PICTURE);
  expect(closed.match(/starter-slot--closed/g)).toHaveLength(9);
  // The tenth is the account menu's.
  expect(closed.match(/aria-expanded="false"/g)).toHaveLength(10);
  expect(closed).not.toContain('aria-expanded="true"');
  expect(closed).not.toContain("starter-slot--open");
  expect(closed).not.toContain("points__card--phone");
  expect(closed.match(/class="starter-slot__arrow"/g)).toHaveLength(9);
  const open = html(<PointsPage view="slots" data={POINTS_FIXTURE} open="Faker" />);
  expect(open.match(/starter-slot--open/g)).toHaveLength(1);
  expect(open).toMatch(/starter-slot--open[^"]*"[^>]*aria-expanded="true"[^>]*>.*?Faker/);
  expect(open.match(/aria-expanded="true"/g)).toHaveLength(1);
  expect(open.match(/points__card--phone/g)).toHaveLength(1);
  expect(open.match(/points__card--desk/g)).toHaveLength(1);
  // Under his own row, before the next slot: the Captain's line, each series, then Full card across the foot.
  expectInOrder(plain(open.split("points__card--phone")[1]!.split("points__card--desk")[0]!), ["CCaptain17 × 1.5Captains averaged 19", "Wedv HLE", "Satv DK", "Full card", "Bot"]);
});

test("a counted game is in full ink and a dropped one quiet; nothing is boxed and no result is green or red; rank moves keep their green and red", () => {
  const out = html(PICTURE);
  expect(out.match(/points__game--dropped/g)).toHaveLength(1);
  // A won game is a solid square, a lost one an outline (What binds 23).
  expect(out.match(/class="points__game-result points__game-result--won"/g)).toHaveLength(3);
  expect(out.match(/class="points__game-result"/g)).toHaveLength(1);
  for (const gone of ["result-chip", "rift-card", "counted"]) expect(out).not.toContain(gone);
  expect(out.match(/rank-up/g)).toHaveLength(4);
  expect(out.match(/rank-down/g)).toHaveLength(1);
});

test("Your week: each group's word and mark on a strip over its rows, Pts and Owned said once, every player his team's bar, no dot", () => {
  const panel = html(<PointsPage view="slots" data={POINTS_FIXTURE} />).split("Your week")[1]!.split("Week 3 series")[0]!;
  // Each mark is one ink on the quiet square: green and red are a rise and a fall, and nothing else (What binds 8).
  expect(panel.match(/fact-mark--(\w+)/g)).toEqual(["fact-mark--star", "fact-mark--quiet", "fact-mark--flop", "fact-mark--quiet", "fact-mark--killer", "fact-mark--quiet"]);
  expect(panel.match(/class="team-bar/g)).toHaveLength(7);
  expect(panel.match(/class="strip points__pick-strip"/g)).toHaveLength(3);
  expect(panel.match(/points__small/g)).toHaveLength(2);
  expect(panel).not.toContain('aria-label="Your player"');
});

test("the Captain's × 1.5 shows once, by his total in his week; no slot shows it, and nothing shows an auto-sub line", () => {
  const out = text(PICTURE);
  expect(out.match(/×/g)).toHaveLength(1);
  expect(out.match(/Captains averaged/g)).toHaveLength(1);
  expect(out).not.toMatch(/Subbed in/);
  // Another player's week shows his total alone.
  const zeus = text(<PointsPage view="slots" data={POINTS_FIXTURE} open="Zeus" />);
  expect(zeus).not.toMatch(/×|Captains averaged/);
});

test("a slot's figure is the week's total, with a series still to come that opponent too; under it, all his week's opponents (Craig, 24 Dec 2026)", () => {
  expect(html(PICTURE)).not.toContain("starter-slot__series");
  const zeus = POINTS_FIXTURE.starters[0]!;
  const coming: PointsSeries = { id: "w3-sun-9", day: "Sun", opponent: "GEN", state: "next", local: "8:00am" };
  const data = { ...POINTS_FIXTURE, starters: POINTS_FIXTURE.starters.map((p) => (p === zeus ? { ...zeus, series: [...zeus.series, coming] } : p)) };
  const out = text(<PointsPage view="slots" data={data} />);
  expectInOrder(out, ["TopHLE Zeus14, v GENv T1, GEN, GEN", "JungleGEN Canyon14v "]);
  // Faker's live series is under way: his total and Live (What binds 25).
  expect(out).toContain("MidCT1 Faker25 Livev HLE, DKBot");
  expect(out.match(/, v /g)).toHaveLength(1);
  // His week gives the series to come its time and a dash, never a result it doesn't have, and no games.
  expectInOrder(text(<PointsPage view="slots" data={data} open="Zeus" />).split("Full card ›")[1]!, ["Sunv GEN ›8:00am—", "Bench"]);
});

test("a slot with no opponents: a dash where his team has no series this week, Didn't play once the week is over", () => {
  const zeusWith = (change: Partial<PointsData["starters"][number]>) =>
    text(<PointsPage view="slots" data={{ ...POINTS_FIXTURE, starters: POINTS_FIXTURE.starters.map((p, i) => (i === 0 ? { ...p, points: undefined, series: [], ...change } : p)) }} />);
  expect(zeusWith({ satOut: false })).toContain("TopHLE Zeus——Jungle");
  expect(zeusWith({ satOut: true })).toContain("TopHLE ZeusDidn't play—Jungle");
});

test("Live shows in the head, by a live player's total, on the week's live series and game, and in the week's series", () => {
  const out = text(PICTURE);
  // The top bar's Live item, the head, three live slots, then the series, its game and the week's series.
  expect(out.match(/Live/g)).toHaveLength(8);
  expectInOrder(out, ["Live", "T1 v DK, game 2", "Satv DK ›Live 1–0", "G2LiveSylas 14:20", "T11–0 LiveDK"]);
  expect(out).not.toMatch(/game \d live/);
});

test("each series in a player's week opens its Series page, its whole head the link: day, the opponent's crest, `v HLE ›`, then its result in plain words", () => {
  const out = html(PICTURE);
  expect(out).toMatch(/<a [^>]*class="points__series-head"[^>]*href="\/series\/w3-wed-1"|<a [^>]*href="\/series\/w3-wed-1"[^>]*class="points__series-head"/);
  expect(out).toContain('href="/series/w3-sat-2"');
  expect(out).toContain('alt="HLE crest"');
  expectInOrder(text(PICTURE), ["Wedv HLE › W 2–112", "Satv DK ›Live 1–05"]);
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
  expect(html(<PointsPage view="slots" data={POINTS_FIXTURE} />)).toContain('<b class="num">≈6</b> pts to');
  const atChallenger = { ...POINTS_FIXTURE, tierGaps: { promote: null, demote } };
  expect(text(<PointsPage view="slots" data={atChallenger} />)).toContain("Emerald I 48,211 6,904≈5 pts clear of Emerald II‹");
  const atIron = { ...POINTS_FIXTURE, tierGaps: { promote, demote: null } };
  expect(text(<PointsPage view="slots" data={atIron} />)).toContain("Emerald I 48,211 6,904≈6 pts to Diamond IV‹");
  const unranked = { ...POINTS_FIXTURE, tierGaps: { promote: null, demote: null } };
  expect(html(<PointsPage view="slots" data={unranked} />)).not.toContain("points__gaps");
});

test("a week with a points hit says what it took under the total, the count its points over the season's a transfer; a week with none shows nothing (Craig, 24 Dec 2026)", () => {
  const withHit = (transfers: number) => text(<PointsPage view="slots" data={{ ...POINTS_FIXTURE, hit: { points: transfers * HIT_POINTS, transfers } }} />);
  expectInOrder(withHit(1), ["94", `−${HIT_POINTS} pts · 1 extra transfer`, "Highest"]);
  expect(withHit(1)).not.toContain("extra transfers");
  expectInOrder(withHit(2), ["94", `−${2 * HIT_POINTS} pts · 2 extra transfers`, "Highest"]);
  expect(text(PICTURE)).not.toMatch(/extra transfer|− ?\d+ pts/);
  expect(hitLine(6, 1)).toBe("−6 pts · 1 extra transfer");
  expect(hitLine(12, 2)).toBe("−12 pts · 2 extra transfers");
});

test("a week where Bench Boost was played reads right: the bench's points count, so they are in full ink on the row and in his week", () => {
  const boosted = { ...POINTS_FIXTURE, bench: POINTS_FIXTURE.bench.map((p) => ({ ...p, counts: true })) };
  const out = html(<PointsPage view="slots" data={boosted} open="Cuzz" />);
  expect(out).not.toContain("points__off");
  // Only the games his best ones left out stay quiet; with no Bench Boost every game of his is. His week is drawn
  // twice, under his row for a phone and under the lineup for a desk.
  const cuzz = POINTS_FIXTURE.bench.find((p) => p.name === "Cuzz")!;
  const games = cuzz.series.flatMap((one) => (one.state === "next" ? [] : one.games));
  const leftOut = games.filter((g) => !g.counted).length;
  expect(leftOut).toBeLessThan(games.length);
  expect(out.match(/points__game--dropped/g) ?? []).toHaveLength(2 * leftOut);
  const plainWeek = html(<PointsPage view="slots" data={POINTS_FIXTURE} open="Cuzz" />);
  expect(plainWeek.match(/points__game--dropped/g)).toHaveLength(2 * games.length);
  expect(plainWeek).toContain("points__off");
});

test("the first visit opens on Rift view, then on the view last chosen, the one choice Pick Team shares (spec/12)", async () => {
  const rift = await htmlAt(PATHS.points);
  expect(chosenView(rift)).toBe("Rift view");
  const storage = keptStorage();
  stubStorage(storage);
  keepView("slots", storage);
  expect(chosenView(await htmlAt(PATHS.points))).toBe("Slots view");
  stubStorage(blockedStorage);
  expect(await htmlAt(PATHS.points)).toBe(rift);
});

test("the Captain's week shows the picture: his shirt's tile, team, name, crest and role, Captain as a state, Full card, the working once by his 25, then a series a column over its games", () => {
  const out = html(PICTURE).split("points__card--desk")[1]!;
  expect(out).toContain("shirt-tile--head");
  expect(out).toContain('alt="T1 crest"');
  expect(out).toContain("captain-state");
  expect(out.match(/class="points__series"/g)).toHaveLength(2);
  expectInOrder(plain(out), [
    "T1 Faker MidCCaptainFull card ›17 × 1.525Captains averaged 19",
    "Wedv HLE › W 2–112",
    "GameK D AScoredPts",
    "G1WAzir 6/1/9Gold lead · Solo5",
    "G2LTaliyah 2/4/5Gold lead · First blood2",
    "G3WGalio 4/0/14Gold lead · First blood · Solo · Deathless7",
    "Satv DK ›Live 1–05",
    "G1WOrianna 5/2/8Gold lead · First blood4",
    "G2LiveSylas 14:201/0/2Solo1",
    "Bench",
  ]);
});

test("a held league rank is RankMove's grey —, never ▲ 0", () => {
  const held = { ...POINTS_FIXTURE, overall: { ...POINTS_FIXTURE.overall!, move: 0 }, leagues: POINTS_FIXTURE.leagues.map((l) => ({ ...l, move: 0 })) };
  const markup = html(<PointsPage view="slots" data={held} />);
  expect(markup.split('class="rank-held"').length - 1).toBe(held.leagues.length + 1);
  expect(markup).not.toMatch(/rank-(up|down)/);
});
