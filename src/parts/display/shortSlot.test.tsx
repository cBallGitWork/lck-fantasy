// @vitest-environment node
// The new look's parts from Pick Team (docs/design/approved/pick-team/): the short starter slot and its states, the
// swap mark, Captain as a state, the short player card, the phone's row for a tapped player, the save bar, and the
// week's series a column a day.
import { describe, expect, test } from "vitest";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, noop, press, text } from "../../testing/render";
import { themeVars } from "../../theme/tokens";
import { CaptainState, CardFigureRow, CardHeadline, FootPlayer, SaveBar, SeriesMirror, ShortCard, StarterSlot, SwapIcon, SwapMark } from "..";

const css = (part: string) => cssFile(import.meta.dirname, `${part}.css`);
const px = (token: string) => themeVars().find(([name]) => name === token)?.[1];
const icon = <svg aria-hidden="true" />;
const SERIES = [
  { day: "Wed", opponent: "KT" },
  { day: "Sat", opponent: "GEN" },
];
const faker = { icon, role: "Mid", team: "T1", name: "Faker", series: SERIES, figures: { form: "11.0", price: "₩18.5m" } };

describe("the short starter slot", () => {
  test("reads role, team and name, each series, then Form and price on one line, his team's bar beside its code over his name, with no crest of his own", () => {
    const out = html(<StarterSlot {...faker} short captain />);
    expect(text(<StarterSlot {...faker} short captain />)).toBe("MidCT1 FakerWed v KTSat v GENForm 11.0 ₩18.5m");
    expect(out).toContain('<div class="starter-slot starter-slot--short">');
    expect(out).toContain('<span class="captain-mark captain-mark--short starter-slot__mark" role="img" aria-label="Captain">C</span>');
    expect(out).not.toContain('alt="T1 crest"');
    expect(out).toContain('<div class="starter-slot__figures"><span>Form <b>11.0</b></span> <b>₩18.5m</b></div>');
    // Without `short` and `figures` the slot is Home's, untouched.
    const plain = html(<StarterSlot icon={icon} role="Mid" team="T1" name="Faker" series={SERIES} />);
    expect(plain).toContain('<div class="starter-slot">');
    expect(plain).not.toMatch(/starter-slot__figures|alt="T1 crest"/);
  });

  test("is shorter than Home's: the tile 120 high, the role's line 40, a series' line 28, Form and price's 32", () => {
    expect([px("--m-slot-tile-short"), px("--m-slot-role-short"), px("--m-slot-series-short"), px("--m-slot-figures")]).toEqual(["120px", "40px", "28px", "32px"]);
    expect(cssRule(css("StarterSlot"), ".starter-slot--short .starter-slot__tile")).toContain("height: var(--m-slot-tile-short);");
    expect(cssRule(css("StarterSlot"), ".starter-slot__figures")).toContain("white-space: nowrap;");
  });

  test("with onSelect it is a key, pressed while tapped, chosen by a click", () => {
    let taps = 0;
    const slot = <StarterSlot {...faker} short state="tapped" onSelect={() => taps++} />;
    expect(html(slot)).toContain('class="starter-slot starter-slot--short starter-slot--tapped starter-slot--key" role="button" tabindex="0" aria-pressed="true"');
    expect(html(<StarterSlot {...faker} short state="lowered" onSelect={noop} />)).toContain('aria-pressed="false"');
    expect(html(<StarterSlot {...faker} short />)).not.toContain('role="button"');
    (StarterSlot({ ...faker, short: true, onSelect: () => taps++ }).props as { onClick: () => void }).onClick();
    expect(taps).toBe(1);
  });

  test("a frame means tapped or can swap: the tapped slot has it and stays in line with the rest, one he can swap with carries the swap mark too, and the rest are lowered with no frame", () => {
    const sheet = css("StarterSlot");
    const framed = cssRule(sheet, ".starter-slot--tapped,\n.starter-slot--swap");
    expect(framed).toContain("0 0 0 var(--m-rule-bold) var(--frame)");
    expect(framed).toContain("var(--keyline)");
    expect(sheet).not.toContain("translateY(calc(-1 * var(--m-slot-rise)))");
    expect(html(<StarterSlot {...faker} short state="swap" />)).toContain('<span class="swap-mark starter-slot__swap" role="img" aria-label="Can swap">');
    for (const state of ["tapped", "lowered", undefined] as const) expect(html(<StarterSlot {...faker} short state={state} />)).not.toContain("swap-mark");
    // Lowered: the tile fades towards the wash at the theme's strength, the words quieter; his news stays over the fade.
    const lowered = cssRule(sheet, ".starter-slot--lowered .starter-slot__tile::after");
    expect(lowered).toContain("background: var(--wash);");
    expect(lowered).toContain("opacity: calc(1 - var(--opacity-lowered));");
    expect(px("--opacity-lowered")).toBe("0.78");
    expect(cssRule(sheet, ".starter-slot--lowered")).toContain("color: var(--off-ink);");
    expect(cssRule(sheet, ".starter-slot--lowered")).not.toContain("box-shadow");
    expect(cssRule(sheet, ".starter-slot--lowered .starter-slot__strip")).toContain("z-index: 1;");
  });

  test("on the bench it is laid on its side: his order first, the role, his team's bar with no crest, and Form over price", () => {
    const row = <StarterSlot {...faker} short benchOrder={1} />;
    expect(text(row)).toBe("1 · MidT1 FakerWed v KTSat v GENForm 11.0 ₩18.5m");
    const out = html(row);
    expect(out).toContain('class="starter-slot starter-slot--short starter-slot--bench"');
    expect(out).toContain('<b class="starter-slot__order">1</b>');
    expect(out).not.toContain('alt="T1 crest"');
    const bench = cssRule(css("StarterSlot"), ".starter-slot--bench");
    expect(bench).toContain("height: var(--m-slot-bench);");
    expect(bench).toContain('"role tile who figures"');
    expect(px("--m-slot-bench")).toBe("64px");
  });

  test("on a phone it is a short row: the shirt first, the role's icon, three lines, and Form over price at the right; the frame is drawn inside the row", () => {
    const [, phone = ""] = css("StarterSlot").split("/* The phone's short player rows");
    const row = cssRule(phone, ".starter-slot--short");
    expect(row).toContain('"tile icon role role"');
    expect(row).toContain('"tile icon who figures"');
    expect(row).toContain('"tile icon series figures"');
    expect(row).toContain("min-height: var(--m-slot-row-short);");
    expect(px("--m-slot-row-short")).toBe("57px");
    expect(cssRule(phone, ".starter-slot--tapped")).toContain("transform: none;");
    expect(cssRule(phone, ".starter-slot--tapped::after,\n  .starter-slot--swap::after")).toContain("border: var(--m-rule-bold) solid var(--frame);");
  });
});

describe("the swap mark and Captain's state", () => {
  test("the swap mark is two arrows in a square of the frame's colour, said Can swap", () => {
    expect(html(<SwapMark />)).toMatch(/^<span class="swap-mark" role="img" aria-label="Can swap"><svg class="swap-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="[^"]+"><\/path><\/svg><\/span>$/);
    const mark = cssRule(css("SwapMark"), ".swap-mark");
    expect(mark).toContain("background: var(--frame);");
    expect(mark).toContain("color: var(--frame-ink);");
    expect(px("--m-swap-mark")).toBe("32px");
  });

  test("the frame is near white on the LCK's dark ground and white in the LEC, its ink each region's keyline", () => {
    expect([px("--frame"), px("--frame-ink"), px("--keyline")]).toEqual(["#F4F5FC", "#1B1730", "#1B1730"]);
  });

  test("Captain as a state is the C, unread, then the word; another word names the second Captain", () => {
    expect(html(<CaptainState />)).toBe('<span class="captain-state"><span class="captain-mark captain-mark--state" aria-hidden="true">C</span>Captain</span>');
    expect(text(<CaptainState word="2nd Captain" />)).toBe("C2nd Captain");
  });
});

describe("the card's headline and rows, shared with the full card", () => {
  test("the full card's headline is the page's h1, his legal name after his role, his crest at the card's size", () => {
    const out = html(<CardHeadline team="T1" name="Faker" role="Mid" price="₩18.5m" full={{ legalName: "Lee Sang-hyeok" }} />);
    expect(out).toContain('<div class="short-card__who short-card__who--full">');
    expect(out).toContain('<h1 class="short-card__name">');
    expect(out).toContain('Mid<span class="short-card__legal">Lee Sang-hyeok</span>');
    expect(out).toContain("width:var(--m-player-card-crest)");
    const short = html(<CardHeadline team="T1" name="Faker" role="Mid" price="₩18.5m" />);
    expect(short).toContain('<h2 class="short-card__name">');
    expect(short).not.toMatch(/short-card__legal|short-card__who--full/);
  });

  test("a row is its label, figure and rank; tall on the full card", () => {
    expect(text(<CardFigureRow label="Form" figure="18.3" rank="2nd" />)).toBe("Form18.32nd");
    expect(html(<CardFigureRow label="Form" figure="18.3" tall />)).toContain("short-card__row--tall");
    expect(html(<CardFigureRow label="Form" figure="18.3" />)).not.toContain("short-card__row--tall");
  });

  test("the swap arrows alone are a drawing a key can hold, unread", () => {
    expect(html(<SwapIcon />)).toMatch(/^<svg class="swap-icon"[^>]*aria-hidden="true"/);
  });
});

describe("the short player card", () => {
  const card = (
    <ShortCard
      team="T1"
      name="Faker"
      role="Mid"
      price="₩18.5m"
      move={{ up: true, amount: "₩0.2m" }}
      among="Among 10 mids"
      rows={[
        { label: "Form", figure: "11.0", rank: "2nd" },
        { label: "Owned", figure: "46%", rank: "1st" },
      ]}
      last={{ label: "Last 3 series", series: [{ opponent: "BFX", points: "10" }, { opponent: "HLE", points: "12" }, { points: "10" }] }}
    >
      <CaptainState />
    </ShortCard>
  );

  test("reads his team and name, role, price and its move, the group once, each figure with its rank, his last series, then the page's row", () => {
    expectInOrder(text(card), ["T1 Faker", "Mid", "₩18.5m", "₩0.2m", "Among 10 mids", "Form11.02nd", "Owned46%1st", "Last 3 series", "v  BFX10", "v  HLE12", "10", "CCaptain"]);
    const out = html(card);
    expect(out).toContain('<section class="short-card" aria-label="T1 Faker">');
    expect(out).toContain('<span class="shirt-tile shirt-tile--card"');
    // A rise is green with ▲ on the chip, said in words; a fall red with ▼.
    expect(out).toContain('<span class="rise short-card__move" role="img" aria-label="up ₩0.2m">₩0.2m</span>');
    expect(html(<ShortCard team="T1" name="Faker" role="Mid" price="₩18.5m" move={{ up: false, amount: "₩0.1m" }} rows={[]} last={{ label: "Last 3 series", series: [] }}>{null}</ShortCard>)).toContain('class="fall short-card__move" role="img" aria-label="down ₩0.1m"');
    // A series whose other side isn't known shows his points alone.
    expect(out.match(/alt="(BFX|HLE) crest"/g)).toHaveLength(2);
    expect(out).toContain('<dd class="short-card__series"><b class="num">10</b></dd>');
  });

  test("with no move, group or news it draws none of them; a long name steps down a size", () => {
    const bare = html(<ShortCard team="MKOI" name="BrokenBlade" role="Top" price="€9.1m" rows={[{ label: "Form", figure: "—" }]} last={{ label: "Last 3 series", series: [{ points: "—" }] }}>{null}</ShortCard>);
    expect(bare).not.toMatch(/short-card__move|short-card__among|news-strip/);
    expect(bare).toContain('class="short-card__name short-card__name--long"');
    expect(html(card)).toContain('<h2 class="short-card__name">');
    expect(html(<ShortCard team="DK" name="Siwoo" role="Top" price="₩11.5m" news={{ flag: "Not starting", note: "Wed" }} rows={[]} last={{ label: "Last 3 series", series: [] }}>{null}</ShortCard>)).toContain('class="news-strip short-card__news"');
  });
});

describe("the phone's foot row and the save bar", () => {
  test("a tapped player's row is his team's bar, the code over his name, then what the page gives it, on the frame's colour", () => {
    const row = <FootPlayer team="T1" name="Faker"><CaptainState /></FootPlayer>;
    expect(text(row)).toBe("T1 FakerCCaptain");
    expect(html(row)).toMatch(/^<div class="foot-player"><span class="foot-player__who"><i class="team-bar team-bar--wide"/);
    const sheet = cssRule(css("FootPlayer"), ".foot-player");
    expect(sheet).toContain("background: var(--frame);");
    expect(sheet).toContain("color: var(--frame-ink);");
    expect(sheet).toContain("min-height: var(--m-foot-row);");
    expect(px("--m-foot-row")).toBe("54px");
    expect(cssRule(css("FootPlayer"), ".foot-player > :is(a, button)")).toContain("min-height: var(--m-target-phone);");
  });

  const frame = (part: string) => cssFile(import.meta.dirname, `../frame/${part}.css`);
  const bar = (over?: boolean) => (
    <SaveBar label="Your changes" count="1 change" apart={<button type="button" aria-label="Reset" onClick={noop} />} over={over ? <i>row</i> : undefined} aside="pickCard">
      <button type="button" aria-label="Save team" onClick={noop} />
    </SaveBar>
  );

  test("the save bar is a named group: the count, the filled key, then the key set apart; pinned to the window's foot, 72 high", () => {
    const out = html(bar());
    // `aside`: the room of the page's column at the right ends the group, on a window with the two side by side.
    expect(out).toMatch(/^<div class="save-bar"><div class="save-bar__row" role="group" aria-label="Your changes"><span class="save-bar__count">1 change<\/span><span class="save-bar__key"><button[^>]*><\/button><\/span><span class="save-bar__apart"><button[^>]*><\/button><\/span><span class="save-bar__aside" style="width:var\(--m-pick-card\)"><\/span><\/div><\/div>$/);
    expect(() => press(bar(), "Save team")).not.toThrow();
    const sheet = frame("SaveBar");
    expect(cssRule(sheet, ".save-bar")).toContain("position: fixed;");
    expect(cssRule(sheet, ".save-bar__row")).toContain("height: var(--m-save-bar);");
    expect(cssRule(sheet, ".save-bar__row")).toContain("border-top: var(--m-rule-heavy) solid var(--ink);");
    expect(cssRule(sheet, ".save-bar__apart")).toContain("border-left: var(--m-rule) solid var(--rule);");
    expect(cssRule(sheet, ".save-bar__key")).toContain("flex: 0 1 var(--m-save-key);");
    expect([px("--m-save-bar"), px("--m-save-key")]).toEqual(["72px", "380px"]);
  });

  test("the foot is one row on a phone: the page's own row stands there in the bar's place, on a phone only", () => {
    expect(html(bar())).not.toContain("save-bar__over");
    expect(html(bar())).toContain('<div class="save-bar__row" role="group"');
    expect(html(bar(true))).toContain('<div class="save-bar__over"><i>row</i></div><div class="save-bar__row save-bar__row--yields" role="group"');
    const [desk = "", phone = ""] = frame("SaveBar").split("@media (max-width: 600px)");
    expect(cssRule(desk, ".save-bar__over")).toContain("display: none;");
    expect(cssRule(desk, ".save-bar__row--yields")).toBe("");
    expect(cssRule(phone, ".save-bar__over")).toContain("display: block;");
    expect(cssRule(phone, ".save-bar__row--yields")).toContain("display: none;");
    expect(cssRule(phone, ".save-bar__key")).toContain("height: var(--m-target-phone);");
    // The column's room is gone where the page stands in one column.
    const [, wrapped = ""] = frame("SaveBar").split("@media (max-width: 1240px)");
    expect(cssRule(wrapped, ".save-bar__aside")).toContain("display: none;");
  });
});

describe("the save bar with changes waiting (approved/transfers/, What binds 6)", () => {
  const css = cssFile(import.meta.dirname, "../frame/SaveBar.css");
  const lists = (props: { waiting?: string; tray?: string; over?: string }) => html(<SaveBar label="Your changes" apart={<i>reset</i>} {...props}><i>key</i></SaveBar>);

  test("they stand in the row between a narrower key and the one set apart, on the band's colour", () => {
    expect(lists({ waiting: "swaps" })).toMatch(/^<div class="save-bar save-bar--lists">.*save-bar__key"><i>key<\/i><\/span><div class="save-bar__waiting">swaps<\/div><span class="save-bar__apart">/);
    expect(cssRule(css, ".save-bar--lists .save-bar__key")).toContain("flex-basis: var(--m-save-key-short);");
    expect(lists({})).not.toContain("save-bar--lists");
  });

  test("a tray is a band over the row, and a phone's row in the bar's place hides both", () => {
    expect(lists({ tray: "swaps" })).toMatch(/<div class="save-bar__tray">swaps<\/div><div class="save-bar__row"/);
    expect(lists({ tray: "swaps", over: "row" })).toMatch(/save-bar__tray save-bar__row--yields">swaps<\/div><div class="save-bar__row save-bar__row--yields"/);
  });
});

describe("the week's series a column a day", () => {
  const WEEK = [
    { id: "w4-wed-1", day: "Wed", local: "8:00am", home: "HLE", away: "DK" },
    { id: "w4-wed-2", day: "Wed", local: "10:30am", home: "T1", away: "KT" },
    { id: "w4-thu-1", day: "Thu", local: "8:00am", home: "GEN", away: "BRO" },
  ];

  test("each day is a column, its name over its rows, every row still its series' link; without `columns` it is Home's list", () => {
    const out = html(<SeriesMirror columns series={WEEK} />);
    expect(out).toContain('<div class="series-mirror series-mirror--columns">');
    expect(out.match(/class="series-mirror__day"/g)).toHaveLength(2);
    expect(out.match(/class="series-mirror__go"/g)).toHaveLength(3);
    expect(text(<SeriesMirror columns series={WEEK} />)).toBe("WedHLE8:00amDKT110:30amKTThuGEN8:00amBRO");
    expect(html(<SeriesMirror series={WEEK} />)).toContain('<div class="series-mirror">');
    const sheet = cssFile(import.meta.dirname, "SeriesMirror.css");
    // As many days across as fit at a column's least width, the rest under them.
    expect(cssRule(sheet, ".series-mirror--columns")).toContain("grid-template-columns: repeat(auto-fit, minmax(var(--m-mirror-column), 1fr));");
    expect(px("--m-mirror-column")).toBe("180px");
    expect(cssRule(sheet, ".series-mirror--columns > .series-mirror__day")).toContain("border-left: var(--m-rule) solid var(--rule);");
    // Rows by day again on a narrow window.
    const [, narrow = ""] = sheet.split("/* A narrow window: rows by day again");
    expect(cssRule(narrow, ".series-mirror--columns")).toContain("flex-direction: column;");
  });
});

describe("what Transfers adds to the slot and the card (approved/transfers/, What binds 2 and 6)", () => {
  test("a slot's key stands after its price, in the figures' place, whatever the page gives it; without one the slot is as it was", () => {
    const priced = html(<StarterSlot {...faker} figures={{ price: "₩18.5m" }} short action={<i>key</i>} />);
    expect(priced).toMatch(/class="starter-slot__figures[^"]*">(?:(?!<\/div>).)*₩18\.5m(?:(?!<\/div>).)*<i>key<\/i>/);
    expect(priced).toContain("starter-slot--acts");
    expect(html(<StarterSlot {...faker} short />)).not.toMatch(/starter-slot--acts/);
  });

  test("a slot with a key is as tall as a sold one on a desk, so a sale moves nothing under it", () => {
    expect(cssRule(css("StarterSlot"), ".starter-slot--acts:not(.starter-slot--bench)")).toContain("min-height: var(--m-slot-empty);");
    expect(cssRule(css("EmptySlot"), ".empty-slot")).toContain("min-height: var(--m-slot-empty);");
  });

  test("a tag stands across his tile's foot, with who he is for, and his season's points by his name", () => {
    const slot = <StarterSlot {...faker} short brief pts="55 pts" tag={<>Buying<i> for Canyon</i></>} />;
    expectInOrder(text(slot), ["Buying for Canyon", "55 pts"]);
    expect(html(<StarterSlot {...faker} short brief />)).not.toMatch(/starter-slot__(going|pts)/);
  });

  test("a brief slot says both series on one line on a desk, with no crest; a phone keeps them by day, each width hiding the other's", () => {
    const slot = <StarterSlot {...faker} short brief series={[{ day: "Wed", opponent: "KT" }, { day: "Sat", opponent: "GEN" }]} />;
    expect(html(slot)).toContain('<p class="starter-slot__against">v <b>KT, GEN</b></p>');
    expect(html(slot)).not.toContain('alt="T1 crest"');
    expect(html(<StarterSlot {...faker} short brief series={[]} />)).not.toContain("starter-slot__against");
    const sheet = css("StarterSlot");
    const byDay = ".starter-slot .starter-slot__against + .starter-slot__series";
    const phone = sheet.slice(sheet.indexOf("@media (max-width: 600px)", sheet.indexOf("/* Transfers'")));
    expect([cssRule(sheet, byDay), cssRule(phone, ".starter-slot .starter-slot__against")]).toEqual([expect.stringContaining("display: none;"), expect.stringContaining("display: none;")]);
    expect(cssRule(phone, byDay)).toContain("display: flex;");
  });
});
