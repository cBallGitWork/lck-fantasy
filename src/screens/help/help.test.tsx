// @vitest-environment node
import { describe, expect, test } from "vitest";
import { SPEC_COACH_TABLE, SPEC_PLAYER_TABLE } from "../../../convex/scoring/scoring.fixture";
import { BUFFS, CAPTAIN_MULTIPLIER, COMPETITION_TITLE, NOW } from "../../fixtures/week3";
import { ACCOUNT_MENU } from "../../parts/frame/TopBar";
import { COPY, MINUS, RIOT_NOTICE } from "../../parts";
import { helpGo, PATHS, pathTo, PRICES_RULE, RULES_HASH } from "../../paths";
import { ROLE_NAME } from "../../rift";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, htmlAt, plain } from "../../testing/render";
import { CAPTAIN_PICK, coachRows, deadlinesAhead, playerRows, STAR, type HelpData } from "./facts";
import { GUIDE } from "./guide/words";
import { HelpPage, viewOf } from "./HelpPage";
import { HELP_DATA } from "./index";
import { sectionAt } from "./inView";
import { MOVED, RULES } from "./rules/words";
import { COACH_STAT, coachLine, pageTitle, playerLine, playerStat } from "./words";

const DATA: HelpData = { ...HELP_DATA, zone: "UTC", now: Date.parse(NOW) };
const page = (hash: string, data = DATA) => html(<HelpPage hash={hash} data={data} />);
/** The line the picker shows as chosen. */
const picked = (out: string) => out.match(/<option value="[\w-]+" selected="">([^<]+)</)?.[1];
const RULE_LIST = RULES.flatMap(({ columns }) => columns.flat());
const PLACES = [...RULES.map(({ id }) => id), ...RULE_LIST.map(({ id }) => id)];
const CSS = cssFile(import.meta.dirname, "help.css");
const RULES_PAGE = page(RULES_HASH);
/** One rule's words, from its name to the end of it. */
const rule = (id: string, data = DATA) => plain(page(RULES_HASH, data).match(new RegExp(`<article id="${id}".*?</article>`))?.[0] ?? "");
/** One section's, its rule shown and its rules. */
const section = (id: string, data = DATA) => page(RULES_HASH, data).match(new RegExp(`<section id="${id}".*?</section>(?=<section id|</div>)`))?.[0] ?? "";

describe("Help: the guide, one page at a time (spec/12, Help; approved/help/)", () => {
  test("the head is the top bar's Rules on Rules and Help on the guide, at the left and the competition at the right on the backdrop, with no hangul on any page", () => {
    const out = page("");
    expect(out).toContain(`<h1 class="help__title">Help</h1><p class="help__comp display-face">${COMPETITION_TITLE}</p>`);
    expect(RULES_PAGE).toContain('<h1 class="help__title">Rules</h1>');
    expect(out).toContain('class="backdrop help__backdrop"');
    for (const hash of [...GUIDE.map((g) => g.id), RULES_HASH]) expect(plain(page(hash))).not.toMatch(/[\u3131-\uD79D]/);
  });

  test("the tabs are the shared part's display capitals, the chosen one marked, with nothing of Help's own over them (What binds 2)", () => {
    expect(page("")).toMatch(/<div class="tabs tabs--display" role="tablist"[^>]*>.*?aria-selected="false"[^>]*>Rules<\/button>.*?aria-selected="true"[^>]*>How to play<\/button>/);
    expect(RULES_PAGE).toMatch(/aria-selected="true"[^>]*>Rules<\/button>.*?aria-selected="false"[^>]*>How to play<\/button>/);
    expect(CSS).not.toMatch(/\.tabs/);
  });

  test("opens on Flol in 60 seconds: the tabs, the intro across both columns, the six facts, then Next alone", () => {
    const out = plain(page(""));
    expectInOrder(out, ["Help", "Rules", "How to play", "Flol is a free fantasy game", "You start by building a squad", "Flol in 60 seconds", "Squad", "9", "8 real LCK players and a coach", "Starters", "7", "Bench", "2", "Budget", "₩100.0m", "Captain", "×1.5", "Buffs", `${BUFFS.length}`, "How a week works ›", "Help menu"]);
    expect(out.replace("‹ Back", "")).not.toContain("‹ ");
  });

  test("the squad is 8 players and a coach wherever the guide counts it, as Rules has it (fireteam, F7)", () => {
    const glossary = plain(page("glossary"));
    expect(glossary).toContain("Your 8 players and a coach.");
    for (const { id } of GUIDE) expect(plain(page(id))).not.toMatch(/\b9 (real |LCK )*players/);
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

  test("the picker names the page on How to play, the section in view on Rules, and lists the pages or the sections", () => {
    expect(picked(page(""))).toBe("Flol in 60 seconds");
    expect(picked(page("points-scored"))).toBe("Understand how points are scored");
    expect(page("").match(/<option /g)).toHaveLength(GUIDE.length);
    expect(picked(RULES_PAGE)).toBe("Your squad");
    expect([...RULES_PAGE.matchAll(/<option value="([\w-]+)"/g)].map((m) => m[1])).toEqual(RULES.map(({ id }) => id));
  });

  test("the picker is the narrow window's alone and stays at the top as the page scrolls; a rule a link opens lands clear of it", () => {
    expect(cssRule(CSS, ".help__pick")).toContain("display: none;");
    const narrow = CSS.slice(CSS.indexOf("@media (max-width: 1000px)"), CSS.indexOf("@media (max-width: 600px)"));
    expect(cssRule(narrow, ".help__pick")).toContain("position: sticky;");
    expect(cssRule(narrow, ".help__side")).toContain("display: none;");
    expect(narrow).toMatch(/\.help__group,\s*\.help__rule \{\s*scroll-margin-top: calc\(var\(--m-target-phone\)/);
  });
});

describe("Rules: every rule, open, in eight sections", () => {
  test("the sections are in order, each rule under its own, none folded away", () => {
    expect(RULES.map(({ title }) => title)).toEqual(["Your squad", "Captain and bench", "Transfers", "Buffs", "Playoffs and splits", "Scoring", "Deadlines", "Leagues and ranks"]);
    for (const { id, title, columns } of RULES) expectInOrder(plain(section(id)), [title, ...columns.flat().map((one) => one.title)]);
    expect(RULES_PAGE).not.toContain("<details");
  });

  test("the list beside them links every section, and the rules of the one in view alone", () => {
    const side = RULES_PAGE.match(/<nav class="help__side".*?<\/nav>/)?.[0] ?? "";
    const [first, ...rest] = RULES;
    expectInOrder(plain(side), [first!.title, ...first!.columns.flat().map(({ title }) => title), ...rest.map(({ title }) => title)]);
    for (const { id } of RULES) expect(side).toContain(`href="${pathTo(helpGo(id))}"`);
    expect(side.match(/help__side-section--on/g)).toHaveLength(1);
    expect(side).not.toContain(pathTo(helpGo(PRICES_RULE)));
    expect(page("")).not.toContain("help__side");
  });

  test("the section in view is the last whose top has passed the reading line, and the page's last at its end", () => {
    const tops = [{ id: "squad", top: -400 }, { id: "captain", top: 90 }, { id: "transfers", top: 700 }];
    expect(sectionAt(tops, 100, false)).toBe("captain");
    expect(sectionAt(tops, 50, false)).toBe("squad");
    expect(sectionAt([{ id: "squad", top: 260 }], 100, false)).toBe("squad");
    expect(sectionAt(tops, 100, true)).toBe("transfers");
  });

  test("every place on the page has one address, and a rule's link lands on it", () => {
    expect(new Set(PLACES).size).toBe(PLACES.length);
    for (const id of PLACES) {
      expect(viewOf(id)).toEqual({ tab: "Rules", at: id });
      expect(RULES_PAGE.split(` id="${id}"`), id).toHaveLength(2);
    }
    expect(GUIDE.filter(({ id }) => PLACES.includes(id))).toEqual([]);
  });

  test("an address the page had before still lands on its rule", () => {
    const before = ["squad-size", "positions", "budget", "per-team", "starters", "flex", "coach", "captain", "auto-subs", "transfers", "undo", "between-splits", "prices", "buffs", "deadlines", "scoring", "coach-scoring", "live", "leagues", "tables", "private", "ties", "ranks"];
    for (const id of before) expect(viewOf(id)).toEqual({ tab: "Rules", at: MOVED[id] ?? id });
    for (const at of Object.values(MOVED)) expect(PLACES).toContain(at);
  });

  test("each rule's name has a mark that copies its link, named for the rule", () => {
    for (const { title } of RULE_LIST) expect(RULES_PAGE).toContain(`aria-label="${COPY.link}: ${title.replace("'", "&#x27;")}"`);
    expect(RULES_PAGE.match(/class="help__copy"/g)).toHaveLength(RULE_LIST.length);
  });

  test("no guide page or rule names form (Craig, 27 Dec 2026)", () => {
    for (const id of ["", ...GUIDE.map((item) => item.id), RULES_HASH]) expect(plain(page(id))).not.toMatch(/\bform\b/i);
  });

  test("Player prices: ₩0.1m to ₩0.3m a week, transfers named before recent scores, one example, and a link to Price changes (spec/02-prices-and-budget.md:85-86; UI-401)", async () => {
    const out = rule(PRICES_RULE);
    expectInOrder(out, ["Player prices", "Player and coach prices move once a week, at the deadline.", "Lots of buyers push a price up", "his recent scores do", "₩0.1m to ₩0.3m", `Everyone wants ${STAR.name} in Week 2`, "he goes up ₩0.3m, from ₩20.0m to ₩20.3m", "Price changes ›"]);
    expect(out).not.toContain("₩0.5m");
    expect(await htmlAt(pathTo(helpGo(PRICES_RULE)))).toContain(`href="${PATHS.priceChanges}"`);
  });

  test("Selling shows a rise halved and a fall in full (spec/02, Selling)", () => {
    expectInOrder(rule("selling"), ["half of any rise, rounded down to ₩0.1m", `${STAR.name}, bought at ₩20.0m`, "₩0.3m", "₩20.3m", "₩20.1m", "₩0.3m", "₩19.7m", "₩19.7m"]);
  });

  test("Transfers: unlimited before Week 1, 3 in the second week, 1 after, up to 3 carried, −6 an extra (spec/03)", () => {
    expectInOrder(plain(section("transfers")), ["Before Week 1", "Unlimited", "Week 2", "3 free", "Every week after", "1 free", "carry over", "Up to 3", "Each extra", `${MINUS}6 pts`]);
  });

  test("the knockouts: a bigger budget and one more from a team, the rest like any other week (spec/10, Knockouts; UI-402)", () => {
    expectInOrder(plain(section("playoffs")), ["Normal weeks", "Play-In and the playoffs", "Budget", "₩100m", "₩110m", "From one team", "2", "3", "Free transfers", "1 a week", "The same", "Buffs", "The same"]);
  });

  test("a buy-back is free only before the confirm; after it, Undo is the free way back (spec/03, Undoing a transfer; TR-080, TR-081)", () => {
    expectInOrder(rule("undo"), ["Before you confirm, putting a player back costs nothing", "After that, buying him back is a new transfer, so use Undo"]);
  });

  test("the next split is a new pick from an empty squad, and a week with no team scores zero (spec/03, Between the splits)", () => {
    expectInOrder(rule("between-splits"), ["free and unlimited, 2 weeks before the next split's first deadline", "an empty squad", "you score zero for the week"]);
  });

  test("the listed role is for squad places; kills and deaths go by the one played (spec/01, Roles; spec/05, The player table)", () => {
    expect(rule("positions")).toContain("A player keeps the role his team lists him in");
    expect(rule("player-scoring")).toContain("Kills and deaths go by the role he plays in that game");
  });

  test("a game over before the gold reading gives the winners the point (spec/05, The player table)", () => {
    expect(rule("player-scoring")).toContain("If a game ends before the gold lead is checked, everyone on the winning team gets the point.");
  });

  test("Legend and Rise come from Split 1 and play in Split 2, the LCK Cup left out as a closed test (spec/08, Legend and Rise; #1083)", () => {
    expect(rule("tables")).toContain("In Split 2, Overall is cut in two: the top half from Split 1 go into Legend, the rest into Rise. Everyone keeps their points. Join in Split 2 and you start in Rise.");
    expect(plain(page("glossary"))).toContain("The top and bottom halves of Overall in Split 2.");
  });

  test("Same points gives every step in order (spec/08, Tables)", () => {
    expectInOrder(rule("ties"), ["Fewer transfers made, leaving out weeks when they were unlimited", "More points from Captains", "Lower team value", "Team made first"]);
  });

  test("the Captain: 10 is 15, and 20 each under Double Captain; a half is dropped towards zero (spec/05, The Captain)", () => {
    expectInOrder(plain(section("captain-and-bench")), [`${CAPTAIN_PICK.team} ${CAPTAIN_PICK.name}`, `10 × ${CAPTAIN_MULTIPLIER} = 15`, "Double Captain", "10 × 2 = 20"]);
    expectInOrder(rule("captain"), ["Never the coach", `13.5 counts as 13, and ${MINUS}4.5 as ${MINUS}4`, "There's no vice-captain."]);
  });

  test("the bench: a place nobody fits scores nothing (spec/04, Auto-subs)", () => {
    expectInOrder(rule("auto-subs"), ["If nobody on the bench fits, or they didn't play either, that place scores nothing", "Top", "Didn't play", "Bench 1", "Support: no gap", "Bench 2", "Top: comes on"]);
  });

  test("the series example: his best two of three count, against another team", () => {
    const out = plain(section("scoring"));
    expectInOrder(out, [`${STAR.team} ${STAR.name}`, `v ${CAPTAIN_PICK.team}`, "2–1", "G1", "7", "G2", "5", "G3", "2", "Dropped", "12", "His best two games in a series count"]);
    expect(CAPTAIN_PICK.team).not.toBe(STAR.team);
  });

  test("the buffs are the season's two, with no Bench Boost, Coach Diff or Limitless anywhere", () => {
    expectInOrder(plain(section("buffs")), ["Double Captain", "both score ×2", "Pick Team", "Until the deadline", "Remake", "Free, unlimited transfers this week", "Transfers", "You keep the new squad"]);
    for (const hash of [...GUIDE.map((g) => g.id), RULES_HASH]) expect(plain(page(hash))).not.toMatch(/Bench Boost|Coach Diff|Limitless/);
  });
});

describe("Scoring's tables are the scoring's own data (spec/05)", () => {
  const players = rule("player-scoring");

  test("every players' line that is on, what takes points last, with its points and the most it gives", () => {
    const rows = playerRows(SPEC_PLAYER_TABLE);
    expect(rows).toHaveLength(10);
    for (const row of rows) expect(players).toContain(`${playerStat(row)}${playerLine(row)}`);
    expectInOrder(players, ["Kills", "Every 3; every 2 for a Top or Support", "Up to +3", "+1", "Assists", "Every 5", "Up to +3", "+1", "Gold lead at 15 (GD15)", "at 15 minutes", "+1", "Pentas", "It replaces the quadra", "+2", "Deaths", "Every 3; every 4 for a Support", `Down to ${MINUS}3`, `${MINUS}1`]);
  });

  test("a stat's name leads its row, one name on every page (What binds 11)", () => {
    expect(playerRows(SPEC_PLAYER_TABLE).map(playerStat).sort()).toEqual(["Assists", "Deathless", "Deaths", "First blood", "Gold lead at 15 (GD15)", "Kills", "Pentas", "Quadras", "Solo kills", "Steals"]);
    const { game, series } = coachRows(SPEC_COACH_TABLE, DATA.series);
    expect([...game, ...series].map((row) => COACH_STAT[row.line])).toEqual(["First tower", "Most drakes", "Most barons", "Most elders", "Quick win", "Wins the series", "Loses the series"]);
  });

  test("a line's mark is the one Series draws, or its letter", () => {
    const out = section("scoring");
    expect(out.match(/class="line-mark__square"/g)).toHaveLength(17);
    for (const letter of ["K", "D", "A", "W", "L"]) expect(out).toContain(`<span class="line-mark__square"><span aria-hidden="true">${letter}</span></span>`);
  });

  test("the coach's game lines, then the series won and lost", () => {
    const { game, series } = coachRows(SPEC_COACH_TABLE, DATA.series);
    const coach = rule("coach-scoring");
    expectInOrder(coach, [...game, ...series].map((row) => COACH_STAT[row.line] + coachLine(row.line, SPEC_COACH_TABLE.quickWin.underMinutes)));
    expectInOrder(coach, ["First tower", "+1", "Wins in under 25 minutes", "+1", "Wins the series", "+3", "Loses the series", `${MINUS}1`]);
  });

  test("a line turned off leaves the table, and a new value shows at once", () => {
    const player = { ...SPEC_PLAYER_TABLE, steal: { ...SPEC_PLAYER_TABLE.steal, on: false }, assists: { ...SPEC_PLAYER_TABLE.assists, per: 4 } };
    const tuned = rule("player-scoring", { ...DATA, player });
    expect(tuned).not.toContain("Each big monster stolen");
    expect(tuned).toContain("AssistsEvery 4");
  });
});

test("Deadlines shows the weeks still to come, each a day, its date and a time, and every week once none is", () => {
  const out = plain(section("deadlines"));
  expectInOrder(out, ["Your time", "Week 4", "Wed 20 Jan", "7:45am"]);
  expect(out).not.toContain("Week 3");
  expect(deadlinesAhead({ deadlines: DATA.deadlines, now: Date.parse("2028-01-01") })).toEqual(DATA.deadlines);
  expect(deadlinesAhead({ deadlines: undefined, now: 0 })).toBeUndefined();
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

  test("the team-name ▾ menu holds Settings and Help for everyone", () => {
    expect(ACCOUNT_MENU.map((item) => [item.label, "go" in item && item.go.to])).toEqual([
      ["Settings", PATHS.settings],
      ["Help", PATHS.help],
    ]);
  });

  test("Price changes' How prices move › opens /help#prices", async () => {
    expect(await htmlAt(PATHS.priceChanges)).toContain(`href="${pathTo(helpGo(PRICES_RULE))}"`);
  });
});

test("the topic picker that stays on screen in a narrow window is under the top bar's open menu", () => {
  const layer = (rule: string) => Number(/z-index: (\d+)/.exec(rule)![1]);
  const narrow = CSS.slice(CSS.indexOf("@media (max-width: 1000px)"));
  const menu = cssFile(import.meta.dirname, "../../parts/controls/Menu.css");
  expect(layer(cssRule(narrow, ".help__pick"))).toBeLessThan(layer(cssRule(menu, ".menu__list")));
});
