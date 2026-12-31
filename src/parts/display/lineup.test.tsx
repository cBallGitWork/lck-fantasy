// @vitest-environment node
// The new look's lineup parts (docs/design/approved/home/): the shirt tile, the Captain's C, a player's name and
// news, the starter slot, the bench row, the warning bar, and a crest on its disc.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import lck from "../../../data/lck/teams.json";
import lec from "../../../data/lec/teams.json";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, text } from "../../testing/render";
import { themeVars } from "../../theme/tokens";
import { BenchRow, CaptainMark, Crest, NewsStrip, PlayerName, SHIRT_CUT, ShirtTile, StarterSlot, takesDarkLine, WarningBar, WarningTriangle } from "..";

const css = (part: string) => cssFile(import.meta.dirname, `${part}.css`);
const px = (token: string) => themeVars().find(([name]) => name === token)?.[1];
/** A role's icon as a page hands it over. */
const icon = (role: string) => <svg role="img" aria-label={role} />;
const NEWS = { flag: "Not starting", note: "Wed" };

describe("the shirt tile", () => {
  test("is the team's shirt on a tile of the team's colour, unseen by a screen reader, with what it is given over it", () => {
    const out = html(
      <ShirtTile team="T1" size="slot">
        <b>over</b>
      </ShirtTile>,
    );
    expect(out).toMatch(/<span class="shirt-tile shirt-tile--slot" style="background:#E2012D"><span class="shirt-tile__shirt"><svg [^>]*aria-hidden="true">.*<\/svg><img class="shirt-tile__picture" src="[^"]*T1[^"]*\.svg" alt=""\/><\/span><b>over<\/b><\/span>$/);
    expect(html(<ShirtTile team="T1" size="row" />)).toContain('class="shirt-tile shirt-tile--row"');
    expect(html(<ShirtTile team="T1" size="face" />)).toContain('class="shirt-tile shirt-tile--face"');
    expect(html(<ShirtTile team="T1" size="row" big />)).toContain('class="shirt-tile shirt-tile--row shirt-tile--big"');
  });

  test("a team with no shirt drawn keeps its tile, with no broken picture", () => {
    expect(html(<ShirtTile team="XYZ" size="row" />)).not.toContain("<img");
  });

  test("a near-white tile takes the dark line round its shirt, as DK's in the LCK; no other tile does", () => {
    const dark = ({ teams }: { teams: { code: string; colour: string }[] }) => teams.filter(({ colour }) => takesDarkLine(colour)).map(({ code }) => code);
    expect(dark(lck)).toEqual(["DK"]);
    expect(dark(lec)).toEqual([]);
    expect(html(<ShirtTile team="DK" size="row" />)).toContain('class="shirt-tile shirt-tile--row shirt-tile--dark" style="background:#F5F5F5"');
    expect(html(<ShirtTile team="G2" size="row" />)).toContain('class="shirt-tile shirt-tile--row" style="background:#17171C"');
  });

  test("the line is white over a hair of the keyline, all keyline on a near-white tile, and grows with the shirt", () => {
    const sheet = css("ShirtTile");
    expect(cssRule(sheet, ".shirt-tile__line")).toContain("stroke: var(--shirt-line);");
    expect(cssRule(sheet, ".shirt-tile__line")).toMatch(/var\(--m-shirt-line\)\).*2 \* var\(--share-shirt-line\)\) \* 100cqw/);
    expect(sheet).toMatch(/\.shirt-tile__line,\n\.shirt-tile__hair \{[^}]*stroke: var\(--keyline\);/);
    expect(cssRule(sheet, ".shirt-tile--dark .shirt-tile__line")).toContain("stroke: var(--keyline);");
    expect(px("--shirt-line")).toBe("#FFFFFF");
    const out = html(<ShirtTile team="T1" size="row" />);
    expectInOrder(out, ['class="shirt-tile__line"', 'class="shirt-tile__hair"', 'class="shirt-tile__picture"']);
  });

  test("the line costs no filter: a Transfers list draws it round fifty shirts at once", () => {
    expect(css("ShirtTile")).not.toMatch(/filter:|drop-shadow/);
  });

  test("the line is cut to the shirts: every one, in both leagues, is drawn on the same cut", () => {
    const cut = SHIRT_CUT.split(" Z").slice(0, 3).map((part) => `${part.trim()} Z`);
    for (const [region, { teams }] of Object.entries({ lck, lec })) {
      for (const { code } of teams) {
        const shirt = readFileSync(join(import.meta.dirname, "../../../data", region, "shirts", `${code}.svg`), "utf8");
        for (const part of cut) expect(shirt, code).toContain(`d="${part}"`);
      }
    }
  });

  test("a starter's tile is 164 high and 70 wide on a phone; the small one is 52 by 46, and 56 on a phone", () => {
    const sheet = css("ShirtTile");
    expect(cssRule(sheet, ".shirt-tile--slot")).toContain("height: var(--m-slot-tile)");
    expect(cssRule(sheet, ".shirt-tile--row")).toMatch(/width: var\(--m-row-tile\);\s*height: var\(--m-row-shirt\);/);
    const phone = sheet.slice(sheet.indexOf("@media (max-width: 600px)"));
    expect(phone).toMatch(/\.shirt-tile--slot \{[^}]*width: var\(--m-slot-tile-phone\);/);
    expect(phone).toMatch(/\.shirt-tile--row \{[^}]*width: var\(--m-row-tile-phone\);/);
    expect(["--m-slot-tile", "--m-slot-tile-phone", "--m-row-tile", "--m-row-shirt", "--m-row-tile-phone"].map(px)).toEqual(["164px", "70px", "52px", "46px", "56px"]);
  });
});

describe("the Captain's C", () => {
  test("is said Captain to a screen reader, and left unread where words beside it say so", () => {
    expect(html(<CaptainMark size="tile" />)).toBe('<span class="captain-mark captain-mark--tile" role="img" aria-label="Captain">C</span>');
    expect(html(<CaptainMark size="series" unread />)).toBe('<span class="captain-mark captain-mark--series" aria-hidden="true">C</span>');
  });

  test("is round and gold in every size: 40 on a tile, 24 on a phone's, 22 before a fact, 18 in the week's series", () => {
    const sheet = css("CaptainMark");
    expect(cssRule(sheet, ".captain-mark")).toMatch(/border-radius: 50%;\s*background: var\(--captain\);\s*color: var\(--captain-ink\);/);
    for (const [size, measure] of [["tile", "mark-tile"], ["fact", "mark-fact"], ["series", "mark-series"]] as const) {
      expect(cssRule(sheet, `.captain-mark--${size}`)).toContain(`width: var(--m-${measure});`);
    }
    expect(sheet.slice(sheet.indexOf("@media (max-width: 600px)"))).toContain("width: var(--m-mark-slot-phone);");
    expect(["--m-mark-tile", "--m-mark-slot-phone", "--m-mark-fact", "--m-mark-series"].map(px)).toEqual(["40px", "24px", "22px", "18px"]);
  });
});

test("a player's name is his team's bar, the team's code, then his name in the display face, never bare", () => {
  const out = html(<PlayerName team="T1" name="Faker" />);
  expect(text(<PlayerName team="T1" name="Faker" />)).toBe("T1 Faker");
  expect(out).toBe(
    '<span class="player-name"><i class="team-bar team-bar--wide" style="background:#E2012D" aria-hidden="true"></i><span class="player-name__team">T1</span> <span class="player-name__name">Faker</span></span>',
  );
  expect(cssRule(css("PlayerName"), ".player-name__name")).toContain("font-family: var(--font-display);");
  expect(cssRule(css("TeamBar"), ".team-bar")).toContain("var(--bar-edge)");
});

test("a player's news is the triangle, the flag and its note, yellow on the dark plate and never a yellow block", () => {
  const out = html(<NewsStrip news={NEWS} />);
  expect(text(<NewsStrip news={NEWS} />)).toBe("Not starting Wed");
  expect(out).toMatch(/^<span class="news-strip"><svg class="warning-triangle"[^>]*aria-hidden="true">/);
  const strip = cssRule(css("NewsStrip"), ".news-strip");
  expect(strip).toContain("background: var(--plate);");
  expect(strip).toMatch(/[^-]color: var\(--warn\);/);
  expect(strip).not.toContain("background: var(--warn)");
});

test("the warning triangle is yellow with a dark mark, unread, and 28 in the warning bar's box", () => {
  expect(html(<WarningTriangle />)).toMatch(/^<svg class="warning-triangle" viewBox="0 0 24 24" aria-hidden="true">/);
  expect(html(<WarningTriangle size="sign" />)).toContain('class="warning-triangle warning-triangle--sign"');
  const sheet = css("WarningTriangle");
  expect(cssRule(sheet, ".warning-triangle__field")).toContain("fill: var(--warn);");
  expect(cssRule(sheet, ".warning-triangle")).toContain("stroke: var(--warn-ink);");
  expect(cssRule(sheet, ".warning-triangle--sign")).toContain("width: var(--m-warning-sign);");
  expect(px("--m-warning-sign")).toBe("28px");
});

describe("a starter's slot", () => {
  const faker = <StarterSlot icon={icon("Mid")} role="Mid" team="T1" name="Faker" captain series={[{ day: "Wed", opponent: "KT" }, { day: "Sun", opponent: "GEN" }]} />;
  const siwoo = <StarterSlot icon={icon("Flex")} role="Flex · Top" team="DK" name="Siwoo" news={NEWS} series={[{ day: "Wed", opponent: "HLE" }]} />;

  test("reads top to bottom: role icon and role, the shirt tile, the team's bar with the code over the name, a line for each series", () => {
    expectInOrder(html(faker), [
      '<span class="starter-slot__icon"><svg role="img" aria-label="Mid">',
      '<span class="starter-slot__role-name">Mid</span>',
      'class="shirt-tile shirt-tile--slot starter-slot__tile"',
      '<i class="team-bar team-bar--wide"',
      '<span class="starter-slot__team">T1</span>',
      '<span class="starter-slot__name">Faker</span>',
      '<span class="starter-slot__day">Wed</span> <span class="starter-slot__versus">v</span> <img class="crest" src="',
      'alt="KT crest"',
      '<span class="starter-slot__opponent">KT</span>',
      '<span class="starter-slot__day">Sun</span>',
      '<span class="starter-slot__opponent">GEN</span>',
    ]);
    expect(html(faker).match(/<li>/g)).toHaveLength(2);
    expect(text(siwoo)).toContain("Flex · Top");
  });

  test("the Captain's tile carries the gold C, and no other starter's does", () => {
    expect(html(faker)).toMatch(/shirt-tile--slot starter-slot__tile"[^>]*><span class="shirt-tile__shirt"><svg.*?<\/svg><img[^>]*><\/span><span class="captain-mark captain-mark--tile starter-slot__mark" role="img" aria-label="Captain">C<\/span><\/span>/);
    expect(html(siwoo)).not.toContain("captain-mark");
  });

  test("a starter with news carries it across his tile's foot and, for a phone, as a tag; one without carries neither", () => {
    const out = html(siwoo);
    expect(out).toMatch(/starter-slot__tile"[^>]*><span class="shirt-tile__shirt"><svg.*?<\/svg><img[^>]*><\/span><span class="news-strip starter-slot__strip">/);
    expect(out).toContain('</span></span><span class="news-strip starter-slot__tag">');
    expect(out.match(/Not starting/g)).toHaveLength(2);
    expect(html(faker)).not.toContain("news-strip");
  });

  test("each width shows the news once: the tag is off on a desk and the strip off on a phone, so a screen reader hears one", () => {
    const sheet = css("StarterSlot");
    const [desk = "", phone = ""] = sheet.split("@media (max-width: 600px)");
    expect(cssRule(desk, ".starter-slot .starter-slot__tag")).toContain("display: none;");
    expect(desk).not.toMatch(/\.starter-slot__strip \{[^}]*display: none/);
    expect(phone).toMatch(/\.starter-slot \.starter-slot__strip \{\s*display: none;/);
    expect(phone).toMatch(/\.starter-slot \.starter-slot__tag \{\s*display: flex;/);
  });

  test("on a phone it is a row 78 high, the tile first, and no frame goes round it on a desk", () => {
    const sheet = css("StarterSlot");
    const [desk = "", phone = ""] = sheet.split("@media (max-width: 600px)");
    expect(phone).toMatch(/\.starter-slot \{[^}]*grid-template-areas:\s*"tile icon role"\s*"tile icon who"\s*"tile icon series";[^}]*height: var\(--m-slot-phone\);/);
    expect(px("--m-slot-phone")).toBe("78px");
    expect(cssRule(desk, ".starter-slot")).not.toMatch(/border(-top|-right|-bottom)?:/);
  });
});

test("a bench row is his number, role icon and role, the small shirt tile, then his team and name", () => {
  const row = <BenchRow order={1} icon={icon("Mid")} role="Mid" team="KT" name="Bdd" />;
  expect(text(row)).toBe("1 Mid KT Bdd");
  expectInOrder(html(row), [
    '<b class="bench-row__order">1</b>',
    '<span class="bench-row__icon"><svg role="img" aria-label="Mid">',
    '<span class="bench-row__role-name">Mid</span>',
    'class="shirt-tile shirt-tile--row"',
    '<span class="player-name">',
  ]);
});

describe("the warning bar", () => {
  const bar = <WarningBar team="DK" name="Siwoo" news={NEWS} go={{ to: "/pick-team" }} />;

  test("is a link: the triangle's box, his shirt tile, his team and name, his news, then its note and the arrow", () => {
    const out = html(bar);
    expect(out).toMatch(/<a class="warning-bar" href="\/pick-team">.*<\/a>$/);
    expectInOrder(out, [
      '<span class="warning-bar__sign"><svg class="warning-triangle warning-triangle--sign"',
      'class="shirt-tile shirt-tile--row shirt-tile--dark warning-bar__tile"',
      '<span class="player-name warning-bar__player">',
      '<span class="warning-bar__flag">Not starting</span>',
      '<span class="warning-bar__note">Wed</span>',
      '<span class="warning-bar__go" aria-hidden="true">›</span>',
    ]);
    expect(text(bar)).toBe("DK Siwoo Not starting Wed›");
  });

  test("is the dark plate with its news yellow, and gives a team's bar a pale edge", () => {
    const sheet = css("WarningBar");
    const plate = cssRule(sheet, ".warning-bar");
    expect(plate).toContain("background: var(--plate);");
    expect(plate).toContain("--bar-edge: var(--keyline-pale);");
    expect(sheet).toMatch(/\.warning-bar__flag,\s*\.warning-bar__note,\s*\.warning-bar__go \{\s*color: var\(--warn\);/);
    expect(sheet).not.toContain("background: var(--warn)");
  });

  test("on a phone the player stands over his news and its note, in two lines", () => {
    const phone = css("WarningBar").split("@media (max-width: 600px)")[1] ?? "";
    expect(phone).toMatch(/\.warning-bar__player \{\s*grid-row: 1;/);
    expect(phone).toMatch(/\.warning-bar__flag \{\s*grid-row: 2;/);
    expect(phone).toMatch(/\.warning-bar__note \{\s*grid-row: 2;/);
  });
});

describe("a crest on its disc", () => {
  const marked = [...lck.teams, ...lec.teams].filter((team) => team.crestOnDisc).map((team) => team.code);

  test("the data marks DK in the LCK and MKOI in the LEC; KC's own bright edge is enough (Craig, 31 Dec 2026)", () => {
    expect(marked).toEqual(["DK", "MKOI"]);
  });

  test("a marked team's crest sits on the pale disc at its measure, and no other team's does", () => {
    expect(html(<Crest team="DK" size="crestCell" />)).toMatch(
      /^<span class="crest-disc" style="width:var\(--m-crest-cell\);height:var\(--m-crest-cell\)"><img class="crest crest--on-disc" src="[^"]+" alt="DK crest"\/><\/span>$/,
    );
    for (const { code } of [...lck.teams, ...lec.teams]) {
      expect(html(<Crest team={code} />).includes("crest-disc"), code).toBe(marked.includes(code));
    }
  });

  test("on a dark block G2's crest takes the disc too, and a crest that shows there stays bare (approved/live/, What binds 15)", () => {
    expect(html(<Crest team="G2" />)).not.toContain("crest-disc");
    expect(html(<Crest team="G2" onDark />)).toMatch(/^<span class="crest-disc"[^>]*><img class="crest crest--on-disc" src="[^"]+" alt="G2 crest"\/><\/span>$/);
    expect(html(<Crest team="KC" onDark />)).not.toContain("crest-disc");
    expect(html(<Crest team="T1" onDark />)).not.toContain("crest-disc");
  });

  test("the disc is the disc's colour, round, a little past the crest's box", () => {
    const disc = cssRule(css("Crest"), ".crest-disc::before");
    expect(disc).toContain("background: var(--disc);");
    expect(disc).toContain("border-radius: 50%;");
    expect(disc).toContain("inset: calc(-1 * var(--m-rule-heavy));");
  });
});
