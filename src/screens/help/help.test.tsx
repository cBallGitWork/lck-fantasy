// @vitest-environment node
import { describe, expect, test } from "vitest";
import { SPEC_TIER_CUTOFFS } from "../../../convex/leagues/leagues.fixture";
import { SPEC_COACH_TABLE, SPEC_PLAYER_TABLE } from "../../../convex/scoring/scoring.fixture";
import { BUFFS } from "../../fixtures/week3";
import { ACCOUNT_MENU } from "../../parts/frame/TopBar";
import { MINUS, RIOT_NOTICE } from "../../parts";
import { helpGo, PATHS, pathTo, PRICES_RULE, RULES_HASH } from "../../paths";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, htmlAt, plain } from "../../testing/render";
import { coachRows, playerRows, tierRows, type HelpData } from "./facts";
import { GUIDE } from "./guide/words";
import { HelpPage, viewOf } from "./HelpPage";
import { HELP_DATA } from "./index";
import { FIRST_RULE, RULES } from "./rules/words";
import { coachLine, playerLine, RULES_MENU_TITLE } from "./words";

const DATA: HelpData = { ...HELP_DATA, zone: "UTC" };
const page = (hash: string, data = DATA) => html(<HelpPage hash={hash} data={data} />);
/** The open rule's title, as the page draws it. */
const openRule = (out: string) => out.match(/<details id="([\w-]+)" class="help__rule" open="">/g)?.map((m) => m.match(/id="([\w-]+)"/)?.[1]);

describe("Help: the guide, one page at a time (spec/12, Help)", () => {
  test("opens on Flol in 60 seconds, the intro above it and Next under it", () => {
    const out = plain(page(""));
    expectInOrder(out, ["Help", "도움말", "Help", "Rules", "Flol is a free fantasy game", "Flol in 60 seconds", "Squad", "9", "Starters", "7", "Bench", "2", "Budget", "₩100.0m", "Captain", "×1.5", "Buffs", `${BUFFS.length}`, "How a week works ›"]);
    expect(out).not.toContain("‹ ");
  });

  test("each guide page opens from its hash, without the intro, with Back and Next", () => {
    for (const [i, item] of GUIDE.entries()) {
      const out = plain(page(item.id));
      expect(out).toContain(item.title);
      if (i > 0) expect(out).not.toContain("Flol is a free fantasy game");
      const back = GUIDE[i - 1];
      const next = GUIDE[i + 1];
      if (back) expect(out).toContain(`‹ ${back.title}`);
      if (next) expect(out).toContain(`${next.title} ›`);
    }
  });

  test("the top bar marks Rules on the Rules tab, and nothing on the guide (Craig, 24 Dec 2026)", () => {
    const marked = /aria-current="page"[^>]*>Rules/;
    expect(page(RULES_HASH).split("</nav>")[0]).toMatch(marked);
    expect(page("scoring").split("</nav>")[0]).toMatch(marked);
    expect(page("").split("</nav>")[0]).not.toMatch(marked);
  });

  test("the Help menu lists every page, the seven steps numbered, the open one marked", () => {
    const out = page("points-scored");
    expectInOrder(plain(out), ["Help menu", "Flol in 60 seconds", "How a week works", "1Build your squad", "4Understand how points are scored", "7Join leagues", "Your weekly checklist", "Flol glossary"]);
    expect(out).toMatch(/help__menu-line--on"[^>]*>.*Understand how points are scored/);
  });

  test("step 4 links the full scoring table in Rules", () => {
    expect(page("points-scored")).toContain(`href="${pathTo(helpGo("scoring"))}"`);
  });

  test("Flol in 60 seconds: each fact's note is grey at the table's size, never 12 (approved/help/1440.png)", () => {
    const table = page("").match(/<table class="help__table help__facts">.*?<\/table>/)?.[0] ?? "";
    expect(table.match(/<td class="help__note">/g)).toHaveLength(6);
    expect(table).not.toContain("quiet");
    const note = cssRule(cssFile(import.meta.dirname, "help.css"), ".help__note");
    expect(note).toContain("color: var(--quiet);");
    expect(note).not.toContain("font-size");
  });
});

describe("Rules: every rule in groups that open and close", () => {
  test("lists the groups in order, with only Squad size open", () => {
    const out = page(RULES_HASH);
    expectInOrder(plain(out), RULES.map((g) => g.group));
    expect(openRule(out)).toEqual([FIRST_RULE]);
  });

  test("the Rules menu is the side column's first child, held at its top as the page scrolls (approved/help/help.html, aside)", () => {
    expect(page(RULES_HASH)).toContain(`<aside class="help__side"><section class="side-section"><h2 class="side-section__title">${RULES_MENU_TITLE}</h2>`);
    const side = cssRule(cssFile(import.meta.dirname, "help.css"), ".help__side");
    expect(side).toContain("position: sticky;");
    expect(side).toContain("align-self: start;");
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

  test("/help#prices lands on Player prices, open, explained in words with one example and a link to Price changes", async () => {
    const out = await htmlAt(pathTo(helpGo(PRICES_RULE)));
    expect(out).toContain('data-screen="help"');
    expect(openRule(out)).toEqual([PRICES_RULE]);
    expectInOrder(plain(out), ["Player prices", "Prices change once a week, at the deadline.", "Say a huge number of people bought Faker", "Price changes ›"]);
    expect(out).toContain(`href="${PATHS.priceChanges}"`);
  });

  test("Player prices: ₩0.1m to ₩0.3m a week, transfers named before form, in the rule and its example (spec/02-prices-and-budget.md:85-86; UI-401)", () => {
    const out = plain(page(PRICES_RULE));
    expectInOrder(out, ["The more who do, the bigger the change: ₩0.1m to ₩0.3m", "his form does", "by ₩0.1m to ₩0.3m", "Say a huge number of people bought Faker", "he scored 22", "went up ₩0.3m, from ₩15.0m to ₩15.3m"]);
    expect(out).not.toContain("₩0.5m");
  });

  test("Transfer rules: 3 free in a split's second week, and every knockout stage, Road to MSI as well as the playoffs, like any other week (spec/03, Free transfers and Knockouts; UI-402)", () => {
    const out = plain(page("transfers"));
    expectInOrder(out, ["Transfer rules", "Its second week", "3 free transfers", "Road to MSI and playoffs", "The same as any other week"]);
  });

  test("a buy-back is free only before the confirm; after it, Undo is the free way back (spec/03, Undoing a transfer; TR-080, TR-081)", () => {
    const out = plain(page("undo"));
    expectInOrder(out, ["buying him back before you confirm costs nothing", "buying him back is a new transfer", "To get him back for free, use Undo"]);
    expect(out).not.toContain("before the deadline costs nothing");
  });

  test("Split 2 is a new pick from an empty squad; Flol fixes only the old team of someone who saves none (spec/03, Between the splits)", () => {
    const out = plain(page("between-splits"));
    expectInOrder(out, ["In Split 2 you pick your team again", "empty squad", "If you don't save a new team", "you keep your Split 1 team", "at no points cost"]);
  });

  test("the listed position is for squad places; kills and deaths go by the one played (spec/01, Roles; spec/05, The player table)", () => {
    expect(plain(page("positions"))).toContain("In your squad, a player counts as the position his team lists him in");
    expect(plain(page("scoring"))).toContain("Kills and deaths score by the position a player plays in that game");
  });

  test("a game over before the gold reading gives the winners the point (spec/05, The player table)", () => {
    expect(plain(page("scoring"))).toContain("If a game ends before the gold lead is checked, everyone on the winning team gets the point for it.");
  });

  test("Ties gives every step in order (spec/08, Tables)", () => {
    expectInOrder(plain(page("ties")), ["fewer transfers", "unlimited don't count", "Captains scored more", "lower team value", "team made first"]);
  });

  test("the Captain rule shows C and works ×1.5 rounding towards zero", () => {
    const out = page("captain");
    expect(out).toContain('aria-label="Captain"');
    expect(plain(out)).toContain(`so 9 becomes 13 and ${MINUS}3 becomes ${MINUS}4`);
    expect(plain(out)).toContain("There's no vice-captain.");
  });

  test("the buffs are the season's three, with no Coach Diff or Limitless anywhere", () => {
    const out = plain(page("buffs"));
    expectInOrder(out, ["Bench Boost", "Double Captain", "both score ×2", "Remake", "Free, unlimited transfers this week", "Play Bench Boost and Double Captain on Pick Team", "Play Remake on Transfers"]);
    for (const hash of [...GUIDE.map((g) => g.id), RULES_HASH]) {
      expect(plain(page(hash))).not.toMatch(/Coach Diff|Limitless/);
    }
  });
});

describe("Scoring's tables are the scoring's own data (spec/05)", () => {
  const out = plain(page("scoring"));

  test("every players' line that is on, with its points and cap", () => {
    const rows = playerRows(SPEC_PLAYER_TABLE);
    expect(rows).toHaveLength(10);
    expectInOrder(out, rows.map((row) => playerLine(row)));
    expectInOrder(out, ["Every 3 kills, or every 2 for a Top or Support", "+1", "+3", "Every 5 assists", "+1", "+3", "Every 3 deaths, or every 4 for a Support", `${MINUS}1`, `${MINUS}3`, "More gold at 15 minutes", "A penta kill", "+2"]);
    expect(out).toContain("their best 2 games count");
  });

  test("the coach's game lines, then the series won and lost", () => {
    const coach = plain(page("coach-scoring"));
    const { game, series } = coachRows(SPEC_COACH_TABLE, DATA.series);
    expectInOrder(coach, [...game, ...series].map((row) => coachLine(row.line, SPEC_COACH_TABLE.quickWin.underMinutes)));
    expectInOrder(coach, ["Wins in under 25 minutes", "+1", "In the series, the team", "Wins", "+3", "Loses", `${MINUS}1`]);
  });

  test("a line turned off leaves the table, and a new value shows at once", () => {
    const player = { ...SPEC_PLAYER_TABLE, steal: { ...SPEC_PLAYER_TABLE.steal, on: false }, assists: { ...SPEC_PLAYER_TABLE.assists, per: 4 } };
    const tuned = plain(page("scoring", { ...DATA, player }));
    expect(tuned).not.toContain("Each monster stolen");
    expect(tuned).toContain("Every 4 assists");
  });
});

describe("Ranks holds the tier cut-offs (spec/08)", () => {
  test("each tier, best first, with its divisions' top %", () => {
    const out = plain(page("ranks"));
    expect(tierRows(SPEC_TIER_CUTOFFS).map((r) => r.tier)).toEqual(["challenger", "grandmaster", "master", "diamond", "emerald", "platinum", "gold", "silver", "bronze", "iron"]);
    expectInOrder(out, ["Top % of everyone", "I", "II", "III", "IV", "Challenger", "0.02", "—", "Master", "0.7", "Diamond", "1.5", "2.4", "3.3", "4.4", "Iron", "97", "98", "99", "100"]);
  });

  test("each tier's crest sits beside its name (approved/help/1440-ranks.png)", () => {
    expectInOrder(page("ranks"), ['<span class="tier-tag"><svg class="tier-crest tier-ink--challenger"', "Challenger</span>", 'class="tier-crest tier-ink--iron"', "Iron</span>"]);
  });
});

test("Deadlines lists the split's weeks from the season's data", () => {
  expectInOrder(plain(page("deadlines")), ["Week 1", "Wed 30 Dec 7:45amWeek 2", "Week 4", "Wed 20 Jan 7:45am"]);
});

describe("Help is reached from every page's foot and the team-name menu", () => {
  test("the foot is Riot's notice, then its links: Help, Privacy and Terms", async () => {
    const out = await htmlAt(PATHS.stats);
    const foot = out.slice(out.indexOf("<footer"));
    expectInOrder(foot, [RIOT_NOTICE.slice(0, 20), `href="${PATHS.help}"`, ">Help<", `href="${PATHS.privacy}"`, `href="${PATHS.terms}"`]);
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
