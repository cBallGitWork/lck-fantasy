// @vitest-environment node
// The new look's rows (docs/design/approved/home/): a row with a big figure, a ruled list row, the week's series
// mirrored about its time, and the Overall line.
import { describe, expect, test } from "vitest";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, text } from "../../testing/render";
import { themeVars } from "../../theme/tokens";
import { FigureRow, ListRow, OverallLine, ResultSquare, SeriesMirror, seriesSaid, starterSaid, TeamLine, type MirrorSeries, type MirrorStarter } from "..";

const css = (part: string) => cssFile(import.meta.dirname, `${part}.css`);
const px = (token: string) => themeVars().find(([name]) => name === token)?.[1];

test("a figure row is its label, then its big figure, on a row 50 high with a rule under", () => {
  expect(html(<FigureRow label="Free transfers" figure={0} />)).toBe('<div class="figure-row"><span>Free transfers</span> <b class="figure-row__figure">0</b></div>');
  const sheet = css("FigureRow");
  expect(cssRule(sheet, ".figure-row")).toMatch(/height: var\(--m-figure-row\);\s*border-bottom: var\(--m-rule\) solid var\(--rule\);/);
  expect(cssRule(sheet, ".figure-row__figure")).toContain("font-size: var(--size-mark);");
  expect(px("--m-figure-row")).toBe("50px");
});

describe("a list row", () => {
  test("is a name, its figure, and the move up or down on its chip, said in words", () => {
    const up = <ListRow name="United Kingdom" figure="1,402" move={233} />;
    expect(text(up)).toBe("United Kingdom 1,402 233");
    expect(html(up)).toBe(
      '<div class="list-row"><span class="list-row__name">United Kingdom</span> <b class="list-row__figure">1,402</b> <span class="list-row__move"><span class="rank-up" role="img" aria-label="up 233">233</span></span></div>',
    );
    expect(html(<ListRow name="Flol Discord" figure="14" move={-2} />)).toContain('<span class="rank-down" role="img" aria-label="down 2">2</span>');
  });

  test("a rank that held, or has no move yet, shows a dash, never a zero", () => {
    for (const move of [0, null]) expect(html(<ListRow name="Pub League" figure="2" move={move} />)).toContain('<span class="rank-held">—</span>');
  });

  test("a thin rule parts it from the row above, and nothing boxes it", () => {
    const sheet = css("ListRow");
    expect(cssRule(sheet, ".list-row + .list-row")).toContain("border-top: var(--m-rule) solid var(--rule);");
    expect(cssRule(sheet, ".list-row")).not.toContain("border");
  });
});

test("a team's last five are the same squares, smaller (Standings)", () => {
  expect(html(<ResultSquare won small />)).toBe('<span class="result-square result-square--won result-square--small">W</span>');
  expect(html(<ResultSquare won={false} />)).toBe('<span class="result-square">L</span>');
  expect(cssRule(css("ResultSquare"), ".result-square--small")).toMatch(/max-width: var\(--m-result-small\);\s*height: var\(--m-result-small\);/);
});

describe("the week's series, mirrored", () => {
  const icon = (role: string) => <svg role="img" aria-label={role} />;
  const starter = (team: string, name: string, role: string, more: Partial<MirrorStarter> = {}): MirrorStarter => ({ team, name, role, icon: icon(role), ...more });
  const FAKER = starter("T1", "Faker", "Mid", { captain: true });
  const KKOMA = starter("T1", "kkOma", "Coach");
  const SERIES: MirrorSeries[] = [
    { id: "w4-wed-1", day: "Wed", local: "8:00am", home: "HLE", away: "DK", starters: [starter("HLE", "Zeus", "Top"), starter("DK", "Siwoo", "Top", { news: "Not starting" })] },
    { id: "w4-wed-2", day: "Wed", local: "10:30am", home: "T1", away: "KT", starters: [KKOMA, FAKER] },
    { id: "w4-thu-2", day: "Thu", local: "10:30am", home: "DNS", away: "KRX" },
    { id: "w4-sat-2", day: "Sat", local: "10:30am", home: "DK", away: "KT", starters: [starter("DK", "Siwoo", "Top")] },
    { id: "w4-sun-2", day: "Sun", local: "10:30am", home: "GEN", away: "T1", starters: [FAKER, KKOMA] },
  ];
  const out = html(<SeriesMirror series={SERIES} />);
  const rows = out.split('<div class="series-mirror__row">').slice(1);

  test("each row is code, crest, time, crest, code about its time, and opens its Series page", () => {
    expectInOrder(rows[1] ?? "", [
      '<a class="series-mirror__go" aria-label="T1 v KT, Wed 10:30am" href="/series/w4-wed-2">',
      '<b class="series-mirror__code series-mirror__code--home">T1</b>',
      'alt="T1 crest"',
      "10:30am</span>",
      'alt="KT crest"',
      '<b class="series-mirror__code">KT</b>',
    ]);
    expect(rows).toHaveLength(SERIES.length);
    expect(seriesSaid("T1", "KT", "Wed 10:30am")).toBe("T1 v KT, Wed 10:30am");
  });

  test("a day is named once, on a strip over its rows, which sit together", () => {
    const days = out.split('<div class="series-mirror__day">').slice(1);
    expect(days.map((day) => day.match(/^<div class="strip series-mirror__day-strip caps-label">([^<]*)</)?.[1])).toEqual(["Wed", "Thu", "Sat", "Sun"]);
    expect(days.map((day) => day.split('<div class="series-mirror__row">').length - 1)).toEqual([2, 1, 1, 1]);
  });

  test("Points' list has the same day strips, and the side that lost is quiet", () => {
    const results = html(<SeriesMirror series={SERIES.map((s, i) => (i === 0 ? { ...s, lost: "away" as const } : s))} columns results />);
    expect(results.match(/series-mirror__day-strip/g)).toHaveLength(4);
    expect(results.match(/series-mirror__code--lost">([^<]*)</g)).toEqual([`series-mirror__code--lost">${SERIES[0]!.away}<`]);
  });

  test("Schedule's is a size up: the day's date on its strip, each side's record, and the whole row the link (approved/lck-hub/, What binds 3 and 4)", () => {
    const big = html(<SeriesMirror series={SERIES.map((s) => ({ ...s, day: `${s.day} 20 Jan` }))} big records={{ head: "W–L", of: (team) => (team === "T1" ? "4–1" : "3–3") }} />);
    expect(big).toContain('class="series-mirror series-mirror--big"');
    expect(big).toContain('caps-label">Wed 20 Jan</div>');
    expectInOrder(big.split('<div class="series-mirror__row">')[2] ?? "", ['class="series-mirror__go"', "4–1", ">T1<", "10:30am", ">KT<", "3–3", "</a>"]);
    const sheet = css("SeriesMirror");
    expect(cssRule(sheet, ".series-mirror--big .series-mirror__go")).toContain("grid-column: 1 / -1;");
    // Each side's icons stand on the link's own row, on their own side of it: with no column named they made the page scroll sideways.
    expect(cssRule(sheet, ".series-mirror--big .series-mirror__starters")).toMatch(/grid-row: 1;\s*grid-column: 1;/);
    expect(cssRule(sheet, ".series-mirror--big .series-mirror__starters--away")).toContain("grid-column: 2;");
    expect(out).not.toContain("series-mirror__record");
  });

  test("Live's has no strips: each row its day at the left and its note at the right, over the one link (approved/live/, What binds 16)", () => {
    const dated = html(<SeriesMirror series={SERIES.map((s, i) => ({ ...s, day: `${s.day} 20 Jan`, note: i === 0 ? "Final" : undefined }))} dated />);
    expect(dated).not.toContain("series-mirror__day-strip");
    expect(dated.match(/series-mirror__when">/g)).toHaveLength(SERIES.length);
    expect(dated.match(/series-mirror__when--note">Final</g)).toHaveLength(1);
    expect(dated.match(/class="series-mirror__go"/g)).toHaveLength(SERIES.length);
  });

  test("a series with one of your starters has its time lit, and no other has", () => {
    expect(rows.map((row) => row.includes("series-mirror__time--lit"))).toEqual([true, true, false, true, true]);
  });

  test("a starter stands on his own team's side, said by team, name and role", () => {
    const [home = "", away = ""] = (rows[0] ?? "").split('<a ');
    expect(home).toContain('<span class="series-mirror__starter" role="img" aria-label="HLE Zeus, Top" title="HLE Zeus, Top">');
    expect(away).toContain('aria-label="DK Siwoo, Top, Not starting"');
    expect(home).not.toContain("Siwoo");
    expect(starterSaid("T1", "Faker", ["Mid", "Captain"])).toBe("T1 Faker, Mid, Captain");
  });

  test("the Captain's small C and the warning stand beside the icon, and the warning only on the series it holds for", () => {
    expect(rows[1]).toMatch(/aria-label="T1 Faker, Mid, Captain"[^>]*><span class="series-mirror__icon"><svg[^>]*><\/svg><\/span><span class="captain-mark captain-mark--series" aria-hidden="true">C<\/span><\/span>/);
    expect(rows[0]).toMatch(/aria-label="DK Siwoo, Top, Not starting"[^>]*><span class="series-mirror__icon"><svg[^>]*><\/svg><\/span><svg class="warning-triangle"/);
    expect(rows[3]).toContain('aria-label="DK Siwoo, Top"');
    expect(rows[3]).not.toContain("warning-triangle");
  });

  test("whoever carries a mark stands outermost: first on the home side, last on the away side", () => {
    const names = (side: string) => [...side.matchAll(/aria-label="T1 (\w+),/g)].map((m) => m[1]);
    expect(names((rows[1] ?? "").split("<a ")[0] ?? "")).toEqual(["Faker", "kkOma"]);
    expect(names((rows[4] ?? "").split("</a>")[1] ?? "")).toEqual(["kkOma", "Faker"]);
  });

  test("on a phone the role marks leave the row but are still read out: clipped, never display none", () => {
    const phone = css("SeriesMirror").split("@media (max-width: 600px)")[1] ?? "";
    const starters = phone.match(/\.series-mirror__starters \{([^}]*)\}/)?.[1] ?? "";
    expect(starters).toContain("clip-path: inset(50%);");
    expect(starters).not.toContain("display: none");
  });
});

describe("the Overall line", () => {
  const ranked = <OverallLine standing={{ tier: { tier: "emerald", division: 1 }, rank: 48_211, move: 6_904 }} />;

  test("is the tier's crest, Overall, the tier, the rank and its move", () => {
    expect(text(ranked)).toBe("Overall Emerald I 48,211th 6,904");
    expectInOrder(html(ranked), [
      '<svg class="tier-crest tier-ink--emerald" style="width:var(--m-tier-crest-home)"',
      '<span class="overall-line__label caps-label">Overall</span>',
      "Emerald I",
      '<span class="overall-line__rank">48,211th</span>',
      '<span class="rank-up" role="img" aria-label="up 6,904">6,904</span>',
    ]);
    expect(html(<OverallLine standing={{ tier: { tier: "gold", division: 2 }, rank: 300, move: -12 }} />)).toContain('aria-label="down 12"');
  });

  test("with a split: its name, your rank in it and its move on a second line, and none while Unranked", () => {
    const split = { name: "Split 2", rank: 31_406, move: 2_118 };
    expect(text(<OverallLine standing={{ tier: { tier: "emerald", division: 1 }, rank: 48_211, move: 6_904 }} split={split} />)).toBe("Overall Emerald I 48,211th 6,904 Split 2 31,406th 2,118");
    expect(text(<OverallLine standing={{ tier: { tier: "unranked" }, rank: null, move: null }} split={split} />)).not.toContain("Split 2");
  });

  test("Unranked is the grey ring and its word, with no rank and no move", () => {
    const unranked = html(<OverallLine standing={{ tier: { tier: "unranked" }, rank: null, move: null }} />);
    expect(unranked).toContain('<svg class="tier-crest tier-crest--unranked"');
    expect(unranked).toContain("Unranked");
    expect(unranked).not.toMatch(/overall-line__rank|rank-held|rank-up/);
  });

  test("its crest is drawn large, 106 wide and 50 on a phone, through the tier crest's own measure", () => {
    const sheet = css("OverallLine");
    expect(cssRule(sheet, ".overall-line")).toContain("--m-tier-crest-home: var(--m-overall-crest);");
    expect(sheet.split("@media (max-width: 600px)")[1]).toMatch(/\.overall-line \{\s*--m-tier-crest-home: var\(--m-overall-crest-phone\);/);
    expect([px("--m-overall-crest"), px("--m-overall-crest-phone")]).toEqual(["106px", "50px"]);
  });
});

test("the line under a series' head is the home team's colour then the away team's, half the page each, and nothing to a screen reader", () => {
  expect(html(<TeamLine home="T1" away="HLE" />)).toMatch(/^<div class="team-line" aria-hidden="true"><i style="background:#E2012D"><\/i><i style="background:#F[0-9A-F]{5}"><\/i><\/div>$/);
});
