// @vitest-environment node
import { describe, expect, test } from "vitest";
import { SPEC_TIER_CUTOFFS } from "../../../convex/leagues/leagues.fixture";
import { SPEC_COACH_TABLE, SPEC_PLAYER_TABLE } from "../../../convex/scoring/scoring.fixture";
import { BUFFS, COMPETITION_TITLE } from "../../fixtures/week3";
import { ACCOUNT_MENU } from "../../parts/frame/TopBar";
import { MINUS, RIOT_NOTICE } from "../../parts";
import { helpGo, PATHS, pathTo, PRICES_RULE, RULES_HASH } from "../../paths";
import { ROLE_NAME } from "../../rift";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, htmlAt, plain } from "../../testing/render";
import { coachRows, playerRows, STAR, tierRows, tiersUp, type HelpData } from "./facts";
import { GUIDE } from "./guide/words";
import { HelpPage, viewOf } from "./HelpPage";
import { HELP_DATA } from "./index";
import { FIRST_RULE, RULES } from "./rules/words";
import { COACH_STAT, coachLine, pageTitle, playerLine, playerStat } from "./words";

const DATA: HelpData = { ...HELP_DATA, zone: "UTC" };
const page = (hash: string, data = DATA) => html(<HelpPage hash={hash} data={data} />);
/** The open rule's title, as the page draws it. */
/** The picker's tab and the line it shows as chosen. */
const picked = (out: string) => [out.match(/<span class="help__pick-tab">([^<]+)</)?.[1], out.match(/<option value="[\w-]+" selected="">([^<]+)</)?.[1]];
const CSS = cssFile(import.meta.dirname, "help.css");
const openRule = (out: string) => out.match(/<details id="([\w-]+)" class="help__rule" open="">/g)?.map((m) => m.match(/id="([\w-]+)"/)?.[1]);

describe("Help: the guide, one page at a time (spec/12, Help; approved/help/)", () => {
  test("the head is Help at the left and the competition at the right on the backdrop, with no hangul on any page", () => {
    const out = page("");
    expect(out).toContain(`<h1 class="help__title">Help</h1><p class="help__comp">${COMPETITION_TITLE}</p>`);
    expect(out).toContain('class="backdrop help__backdrop"');
    for (const hash of [...GUIDE.map((g) => g.id), ...RULES.flatMap((g) => g.items.map((i) => i.id))]) expect(plain(page(hash))).not.toMatch(/[\u3131-\uD79D]/);
  });

  test("the tabs are the shared part's display capitals, the chosen one marked, with nothing of Help's own over them (What binds 2)", () => {
    expect(page("")).toMatch(/<div class="tabs tabs--display" role="tablist"[^>]*>.*?aria-selected="true"[^>]*>Help<\/button>.*?aria-selected="false"[^>]*>Rules<\/button>/);
    expect(page(RULES_HASH)).toMatch(/aria-selected="true"[^>]*>Rules<\/button><\/div><div class="help__bar-rest"><nav class="help__jump"/);
    expect(CSS).not.toMatch(/\.tabs/);
  });

  test("opens on Flol in 60 seconds: the tabs, the intro across both columns, the six facts, then Next alone", () => {
    const out = plain(page(""));
    expectInOrder(out, ["Help", "Help", "Rules", "Flol is a free fantasy game", "You start by building a squad", "Flol in 60 seconds", "Squad", "9", "Starters", "7", "Bench", "2", "Budget", "₩100.0m", "Captain", "×1.5", "Buffs", `${BUFFS.length}`, "How a week works ›", "Help menu"]);
    expect(out.replace("‹ Back", "")).not.toContain("‹ ");
  });

  test("each guide page opens from its hash, without the intro, a step's title led by its number, with Back and Next", () => {
    for (const [i, item] of GUIDE.entries()) {
      const out = plain(page(item.id));
      expect(out).toContain(pageTitle(item));
      if (i > 0) expect(out).not.toContain("Flol is a free fantasy game");
      const back = GUIDE[i - 1];
      const next = GUIDE[i + 1];
      if (back) expect(out).toContain(`‹ ${pageTitle(back)}`);
      if (next) expect(out).toContain(`${pageTitle(next)} ›`);
    }
    expect(plain(page("points-scored"))).toContain("Step 4: Understand how points are scored");
  });

  test("the top bar marks Rules on the Rules tab, and nothing on the guide (Craig, 24 Dec 2026)", () => {
    const marked = /aria-current="page"[^>]*>Rules/;
    expect(page(RULES_HASH).split("</nav>")[0]).toMatch(marked);
    expect(page("scoring").split("</nav>")[0]).toMatch(marked);
    expect(page("").split("</nav>")[0]).not.toMatch(marked);
  });

  test("the Help menu lists the eleven pages, the seven steps numbered, the open one in bold ink with no bar", () => {
    const out = page("points-scored");
    expect(out.match(/class="help__menu-line[ "]/g)).toHaveLength(11);
    expectInOrder(plain(out), ["Help menu", "Flol in 60 seconds", "How a week works", "1Build your squad", "4Understand how points are scored", "7Join leagues", "Your weekly checklist", "Flol glossary"]);
    expect(out).toMatch(/class="help__menu-line help__menu-line--on"[^>]*aria-current="page"[^>]*>.*Understand how points are scored/);
    const on = cssRule(CSS, ".help__menu-line--on");
    expect(on).toContain("color: var(--ink);");
    expect(on).not.toMatch(/box-shadow|background|border/);
    expect(cssRule(CSS, ".help__menu-line")).toContain("color: var(--off-ink);");
  });

  test("at a guide page's address only its own menu line is the page you are on: no other line, Back, Next or link to a rule", async () => {
    const out = await htmlAt(pathTo(helpGo("points-scored")));
    const panel = out.slice(out.indexOf('role="tabpanel"'), out.indexOf("<footer"));
    expect(panel.match(/aria-current="page"/g)).toHaveLength(1);
    expect(panel).toMatch(/class="help__menu-line help__menu-line--on[^>]*aria-current="page"[^>]*href="\/help#points-scored"/);
  });

  test("step 4 links the full scoring table in Rules", () => {
    expect(page("points-scored")).toContain(`href="${pathTo(helpGo("scoring"))}"`);
  });

  test("Flol in 60 seconds: each fact's figure is in the lit column; Starters carries the seven slots' icons over their names, Captain the gold C", () => {
    const facts = page("").match(/<dl class="help__facts help__facts--lit">.*?<\/dl>/)?.[0] ?? "";
    expect(facts.match(/<dd class="help__fact-figure num">/g)).toHaveLength(6);
    const starters = facts.slice(facts.indexOf("Starters"), facts.indexOf("Bench"));
    expect(starters.match(/<svg class="role-icon role-icon--solid help__slot-icon"/g)).toHaveLength(7);
    expectInOrder(plain(starters), Object.values(ROLE_NAME));
    const captain = facts.slice(facts.indexOf("Captain"), facts.indexOf("Buffs"));
    expect(captain).toContain('<span class="captain-mark captain-mark--fact help__captain" aria-hidden="true">C</span>his points count');
    expect(facts.match(/captain-mark/g)).toHaveLength(2);
    const figure = cssRule(CSS, ".help__fact > .help__fact-figure");
    expect(figure).toContain("background: var(--lit);");
    expect(figure).toContain("color: var(--lit-ink);");
  });

  test("the picker names the tab and the page on Help, the open rule's group on Rules, and lists the pages or the groups", () => {
    expect(picked(page(""))).toEqual(["Help", "Flol in 60 seconds"]);
    expect(picked(page("points-scored"))).toEqual(["Help", "Understand how points are scored"]);
    expect(page("").match(/<option /g)).toHaveLength(GUIDE.length);
    expect(picked(page(RULES_HASH))).toEqual(["Rules", "Selecting your squad"]);
    expect(picked(page(PRICES_RULE))).toEqual(["Rules", "Transfers"]);
    expect([...page(RULES_HASH).matchAll(/<option value="([\w-]+)"/g)].map((m) => m[1])).toEqual(RULES.map((g) => g.items[0]?.id));
  });

  test("the picker is the narrow window's alone and stays at the top as the page scrolls; a rule a link opens lands clear of it", () => {
    expect(cssRule(CSS, ".help__pick")).toContain("display: none;");
    const narrow = CSS.slice(CSS.indexOf("@media (max-width: 1000px)"), CSS.indexOf("@media (max-width: 600px)"));
    expect(cssRule(narrow, ".help__pick")).toContain("position: sticky;");
    expect(cssRule(narrow, ".help__jump")).toContain("display: none;");
    expect(cssRule(narrow, ".help__rule")).toContain("scroll-margin-top:");
  });
});

describe("Rules: every rule in groups that open and close", () => {
  test("lists the groups in order, with only Squad size open", () => {
    const out = page(RULES_HASH);
    expectInOrder(plain(out), RULES.map((g) => g.group));
    expect(openRule(out)).toEqual([FIRST_RULE]);
  });

  test("Rules' seven groups are links on the tabs' line, each to its group's first rule; Help's tab has none and Rules no side menu", () => {
    const out = page(RULES_HASH);
    const jump = out.match(/<nav class="help__jump".*?<\/nav>/)?.[0] ?? "";
    expect(plain(jump)).toBe(RULES.map((g) => g.group).join(""));
    expect(RULES.map((g) => g.group)).toEqual(["Selecting your squad", "Managing your squad", "Transfers", "Buffs", "Deadlines", "Scoring", "Leagues"]);
    for (const { items } of RULES) expect(jump).toContain(`href="${pathTo(helpGo(items[0]?.id))}"`);
    expect(out).not.toContain("help__menu");
    expect(page("")).not.toContain("help__jump");
  });

  test("covers Squad, Transfers, Captain, Scoring, Buffs, Prices, Leagues and Ranks", () => {
    const titles = RULES.flatMap((g) => g.items.map((i) => i.title));
    for (const title of ["Squad size", "Transfer rules", "Captain", "How players score", "The buffs", "Player prices", "Leagues you're in", "Ranks"]) expect(titles).toContain(title);
  });

  test("each rule's hash opens Rules with that rule open, and only it", () => {
    for (const item of RULES.flatMap((g) => g.items)) {
      const view = viewOf(item.id);
      expect(view).toEqual({ tab: "Rules", open: item.id });
      expect(openRule(page(item.id))).toEqual([item.id]);
    }
  });

  test("no guide page or rule names form (Craig, 27 Dec 2026)", () => {
    for (const id of ["", ...GUIDE.map((item) => item.id), ...RULES.flatMap((g) => g.items.map((item) => item.id))]) expect(plain(page(id))).not.toMatch(/\bform\b/i);
  });

  test("/help#prices lands on Player prices, open, explained in words with one example and a link to Price changes", async () => {
    const out = await htmlAt(pathTo(helpGo(PRICES_RULE)));
    expect(out).toContain('data-screen="help"');
    expect(openRule(out)).toEqual([PRICES_RULE]);
    expectInOrder(plain(out), ["Player prices", "Prices change once a week, at the deadline.", `Say a huge number of people bought ${STAR.name}`, "Price changes ›"]);
    expect(out).toContain('his price went up <span class="rise help__rise">₩0.3m</span>, from');
    expect(out).toContain(`href="${PATHS.priceChanges}"`);
  });

  test("Player prices: ₩0.1m to ₩0.3m a week, transfers named before recent points, in the rule and its example (spec/02-prices-and-budget.md:85-86; UI-401)", () => {
    const out = plain(page(PRICES_RULE));
    expectInOrder(out, ["The more who do, the bigger the change: ₩0.1m to ₩0.3m", "his recent points do", "by ₩0.1m to ₩0.3m", `Say a huge number of people bought ${STAR.name}`, "he scored 22", "went up ₩0.3m, from ₩20.0m to ₩20.3m"]);
    expect(out).not.toContain("₩0.5m");
  });

  test("Transfer rules: 3 free in a split's second week, and the knockouts like any other week (spec/03, Free transfers and Knockouts; UI-402)", () => {
    const out = plain(page("transfers"));
    expectInOrder(out, ["Transfer rules", "Its second week", "3 free transfers", "Play-In and the playoffs", "The same as any other week"]);
    expect(out).not.toContain("nlimited, never cost");
  });

  test("a buy-back is free only before the confirm; after it, Undo is the free way back (spec/03, Undoing a transfer; TR-080, TR-081)", () => {
    const out = plain(page("undo"));
    expectInOrder(out, ["buying him back before you confirm costs nothing", "buying him back is a new transfer", "To get him back for free, use Undo"]);
    expect(out).not.toContain("before the deadline costs nothing");
  });

  test("the next split is a new pick from an empty squad, and a week with no team scores zero (spec/03, Between the splits)", () => {
    const out = plain(page("between-splits"));
    expectInOrder(out, ["locked until 2 weeks before the next split's first deadline", "In the next split you pick your team again", "Your old team is wiped", "empty squad", "If you don't save a new team", "you score zero that week", "free and unlimited"]);
    expect(out).not.toContain("keep your");
  });

  test("the listed position is for squad places; kills and deaths go by the one played (spec/01, Roles; spec/05, The player table)", () => {
    expect(plain(page("positions"))).toContain("In your squad, a player counts as the position his team lists him in");
    expect(plain(page("scoring"))).toContain("Kills and deaths score by the position a player plays in that game");
  });

  test("a game over before the gold reading gives the winners the point (spec/05, The player table)", () => {
    expect(plain(page("scoring"))).toContain("If a game ends before the gold lead is checked, everyone on the winning team gets the point for it.");
  });

  test("Legend and Rise come from Split 1 and play in Split 2, the LCK Cup left out as a closed test (spec/08, Legend and Rise; #1083)", () => {
    expect(plain(page("tables"))).toContain("In Split 2, Overall is cut in two. The top half from Split 1 go into Legend and the rest into Rise, and everyone keeps their points. If you join in Split 2, you start in Rise.");
    expect(plain(page("glossary"))).toContain("The top and bottom halves of Overall in Split 2.");
  });

  test("Ties gives every step in order (spec/08, Tables)", () => {
    expectInOrder(plain(page("ties")), ["fewer transfers", "unlimited don't count", "Captains scored more", "lower team value", "team made first"]);
  });

  test("the Captain rule shows C and works ×1.5 rounding towards zero", () => {
    const out = page("captain");
    expect(out).toContain('<span class="captain-mark captain-mark--fact help__captain" role="img" aria-label="Captain">C</span>Each week');
    expect(plain(out)).toContain(`so 9 becomes 13 and ${MINUS}3 becomes ${MINUS}4`);
    expect(plain(out)).toContain("There's no vice-captain.");
  });

  test("the buffs are the season's two, with no Bench Boost, Coach Diff or Limitless anywhere", () => {
    const out = plain(page("buffs"));
    expectInOrder(out, ["Double Captain", "both score ×2", "Remake", "Free, unlimited transfers this week", "Play Double Captain on Pick Team", "Play Remake on Transfers"]);
    for (const hash of [...GUIDE.map((g) => g.id), RULES_HASH]) {
      expect(plain(page(hash))).not.toMatch(/Bench Boost|Coach Diff|Limitless/);
    }
  });
});

describe("Scoring's tables are the scoring's own data (spec/05)", () => {
  const out = plain(page("scoring"));

  test("every players' line that is on, with its points and cap", () => {
    const rows = playerRows(SPEC_PLAYER_TABLE);
    expect(rows).toHaveLength(10);
    expectInOrder(out, rows.map((row) => playerLine(row)));
    expectInOrder(out, ["In a game", "Cap per game", "Points", "Kills", "Every 3 kills, or every 2 for a Top or Support", "+3", "+1", "Assists", "Every 5 assists", "+3", "+1", "Deaths", "Every 3 deaths, or every 4 for a Support", `${MINUS}3`, `${MINUS}1`, "Gold lead at 15", "More gold at 15 minutes", "Pentas", "A penta kill", "+2"]);
    expect(out).toContain("their best 2 games count");
  });

  test("a stat's name leads its row, one name on every page (What binds 11)", () => {
    expect(playerRows(SPEC_PLAYER_TABLE).map(playerStat).sort()).toEqual(["Assists", "Deathless", "Deaths", "First blood", "Gold lead at 15", "Kills", "Pentas", "Quadras", "Solo kills", "Steals"]);
    const { game, series } = coachRows(SPEC_COACH_TABLE, DATA.series);
    expect([...game, ...series].map((row) => COACH_STAT[row.line])).toEqual(["First tower", "Most drakes", "Most barons", "Most elders", "Quick win", "Wins", "Loses"]);
  });

  test("Points is the last column: a +1 quiet, any other value large in the display face", () => {
    const table = page("scoring");
    expect(table).toContain(`<td class="help__n help__cap num">+3</td><td class="help__n help__pts num">+1</td>`);
    expect(table).toContain(`<td class="help__n help__cap num">${MINUS}3</td><td class="help__n help__pts num help__pts--odd">${MINUS}1</td>`);
    expect(cssRule(CSS, ".help__table td.help__pts")).toContain("color: var(--off-ink);");
    expect(cssRule(CSS, ".help__table td.help__pts--odd")).toContain("font-family: var(--font-display);");
  });

  test("the coach's game lines, then the series won and lost", () => {
    const coach = plain(page("coach-scoring"));
    const { game, series } = coachRows(SPEC_COACH_TABLE, DATA.series);
    expectInOrder(coach, [...game, ...series].map((row) => coachLine(row.line, SPEC_COACH_TABLE.quickWin.underMinutes)));
    expectInOrder(coach, ["First tower", "Takes the first tower", "+1", "Quick win", "Wins in under 25 minutes", "+1", "In the series, the team", "Wins", "+3", "Loses", `${MINUS}1`]);
  });

  test("a line turned off leaves the table, and a new value shows at once", () => {
    const player = { ...SPEC_PLAYER_TABLE, steal: { ...SPEC_PLAYER_TABLE.steal, on: false }, assists: { ...SPEC_PLAYER_TABLE.assists, per: 4 } };
    const tuned = plain(page("scoring", { ...DATA, player }));
    expect(tuned).not.toContain("Each monster stolen");
    expect(tuned).toContain("Every 4 assists");
  });
});

describe("Ranks holds the tier cut-offs (spec/08)", () => {
  const out = page("ranks");
  const wide = out.match(/<table class="help__tiers">.*?<\/table>/)?.[0] ?? "";
  const rows = out.match(/<table class="help__tier-rows">.*?<\/table>/)?.[0] ?? "";
  const UP = ["Iron", "Bronze", "Silver", "Gold", "Platinum", "Emerald", "Diamond", "Master", "Grandmaster", "Challenger"];

  test("the data's rows are best first; Ranks draws them Iron to Challenger", () => {
    expect(tierRows(SPEC_TIER_CUTOFFS).map((r) => r.tier)).toEqual(["challenger", "grandmaster", "master", "diamond", "emerald", "platinum", "gold", "silver", "bronze", "iron"]);
    expect(tiersUp(SPEC_TIER_CUTOFFS).map((r) => r.tier)).toEqual(UP.map((name) => name.toLowerCase()));
  });

  test("on a desk the ten crests stand in one row, each over its name and a bar of its colour, then a row a division with a dash where a tier has no such step", () => {
    expect(wide.match(/<svg class="tier-crest tier-ink--\w+ help__crest"/g)).toHaveLength(10);
    expectInOrder(wide, ['class="tier-crest tier-ink--iron help__crest"', "<b>Iron</b>", '<i class="help__tier-bar tier-ink--iron">', 'class="tier-crest tier-ink--challenger help__crest"', "<b>Challenger</b>", '<i class="help__tier-bar tier-ink--challenger">']);
    expectInOrder(plain(wide), ["Top % of everyone", ...UP, "I", "97", "1.5", "0.7", "0.02", "II", "98", "2.4", "—", "—", "—", "III", "99", "3.3", "IV", "100", "4.4"]);
  });

  test("on a narrow window a tier is a row, Iron first: its colour bar, crest, name and four figures", () => {
    expectInOrder(plain(rows), ["Top % of everyone", "I", "II", "III", "IV", "Iron", "97", "98", "99", "100", "Diamond", "1.5", "2.4", "3.3", "4.4", "Master", "0.7", "—", "Challenger", "0.02", "—", "—", "—"]);
    expectInOrder(rows, ['<td class="help__tier-bar tier-ink--iron">', 'class="tier-crest tier-ink--iron help__crest"', '<th class="help__tier-name">Iron</th>']);
    expect(cssRule(CSS, ".help__tier-rows")).toContain("display: none;");
  });
});

test("Deadlines lists the split's weeks from the season's data, each a date and a time with no day", () => {
  const out = plain(page("deadlines"));
  expectInOrder(out, ["Week", "Deadline", "Week 1", "30 Dec 7:45amWeek 2", "Week 4", "20 Jan 7:45am"]);
  expect(out).not.toMatch(/(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d/);
});

describe("Help is reached from every page's foot and the team-name menu", () => {
  test("the foot is Riot's notice, then its links: Help, Privacy and Terms", async () => {
    const out = await htmlAt(PATHS.stats);
    const foot = out.slice(out.indexOf("<footer"));
    expectInOrder(foot, [RIOT_NOTICE.slice(0, 20), `href="${PATHS.help}"`, ">Help<", `href="${PATHS.privacy}"`, `href="${PATHS.terms}"`]);
  });

  test("on Help the foot's Help link is the page you are on, at a guide page and at a rule alike, and takes the rule; on another page none is (What binds 15)", async () => {
    const footOf = async (path: string) => (await htmlAt(path)).match(/<footer.*<\/footer>/)?.[0] ?? "";
    for (const path of [PATHS.help, pathTo(helpGo("weeks")), pathTo(helpGo(PRICES_RULE))]) {
      const foot = await footOf(path);
      expect(foot.match(/aria-current="page"/g), path).toHaveLength(1);
      expect(foot, path).toMatch(/<a [^>]*aria-current="page"[^>]*>Help<\/a>/);
    }
    expect(await footOf(PATHS.stats)).not.toContain("aria-current");
    expect(cssRule(cssFile(import.meta.dirname, "../../parts/frame/PageFrame.css"), '.page-frame__foot-link[aria-current="page"]')).toContain("box-shadow: inset 0 calc(var(--m-rule-bold) * -1) 0 var(--ink);");
  });

  test("the team-name ▾ menu holds Settings and Help", () => {
    expect(ACCOUNT_MENU.map((item) => [item.label, "go" in item && item.go.to])).toEqual([
      ["Settings", PATHS.settings],
      ["Help", PATHS.help],
    ]);
  });

  test("Price changes' How prices move › opens /help#prices", async () => {
    expect(await htmlAt(PATHS.priceChanges)).toContain(`href="${pathTo(helpGo(PRICES_RULE))}"`);
  });
});
