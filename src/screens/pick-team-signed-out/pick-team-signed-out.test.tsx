// @vitest-environment node
import type { MouseEvent } from "react";
import { describe, expect, test, vi } from "vitest";
import { budgetProblems } from "../../../convex/squads/budget";
import { pickKey, squadProblems, type Squad } from "../../../convex/squads/squad";
import { COUNTRIES } from "../../../shared/countries";
import { PATHS } from "../../paths";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, htmlAt, noop, plain, text } from "../../testing/render";
import { given, Stepped } from "../../testing/steps";
import { NAME_MAX, PART_SQUAD, PLAYERS, RULES, WEEK } from "./fixtures";
import { MADE_UP } from "./index";
import { FrontDoor, YourTeam, type FrontDoorProps } from "./FrontDoor";
import { PlayerList } from "./PlayerList";
import { add, autoFilled, bankOf, captainOf, EMPTY_SQUAD, holders, leftToPick, pricesOf, mostFromATeam, pickOf, removeAt, saveBlock, type GuestPlayer } from "./pick";
import { EmptyRow, HeldRow, SQUAD_SLOTS } from "../../rift";
import { formatWon, NO_SIGN_IN, OutlinedKey } from "../../parts";
import { canSaveTeam, continueSignIn, firstSignUpStep, SignUpStepOne, SignUpStepTwo, type SignUpAnswers } from "./SignUp";
import { joinedCheer, SIGN_IN_NOT_OPEN, WORDS } from "./words";

const props: FrontDoorProps = { ...MADE_UP, countries: COUNTRIES, country: "United Kingdom", initialSquad: EMPTY_SQUAD };

const player = (name: string): GuestPlayer => PLAYERS.find((p) => p.name === name)!;

/** A seeded random in [0, 1), so a test's Auto-fill is the same each run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    return state / 2 ** 31;
  };
}

describe("a new visitor lands on the front door (spec/09, Picking as a guest)", () => {
  const css = cssFile(import.meta.dirname, "pick-team-signed-out.css");
  const roleStrip = cssFile(import.meta.dirname, "../../rift/RoleStrip.css");

  test("the money row's Picked, Budget and Team cap are big figures with a thin rule between, no boxed tiles (What binds 4)", () => {
    expect(html(<FrontDoor {...props} />).match(/class="pick-team-signed-out__figure[ "]/g)).toHaveLength(3);
    const figure = cssRule(css, ".pick-team-signed-out__figure");
    expect(figure).toContain("border-right: var(--m-rule) solid var(--rule);");
    expect(figure).not.toMatch(/background|box-shadow|border:|border-(top|bottom|left)/);
    expect(cssRule(css, ".pick-team-signed-out__figure b")).toContain("font-size: clamp(var(--size-head), calc((100cqw - var(--m-squad-close)) * 999), var(--size-mark));");
    expect(cssRule(css, ".pick-team-signed-out__money")).not.toMatch(/background|box-shadow/);
  });

  test("the empty squad, in the picture's order: the head, 0 of 9, the whole budget, Auto-fill and Save team off, seven empty starters, the bench, the list on All roles", () => {
    const out = text(<FrontDoor {...props} />);
    expectInOrder(out, [
      "Stats",
      "LCK",
      "Log in ›",
      "Pick your squad",
      "LCK Cup Week 4",
      "Deadline Wed 20 Jan 7:45am",
      "Your team",
      "Picked 0 / 9",
      "Budget ₩100.0m",
      "Team cap 0 / 2",
      "Auto-fill",
      "Save team",
      ...["Top", "Jungle", "Mid", "Bot", "Support", "Flex", "Any role", "Coach"],
      "Bench",
      "1Any role",
      "2Any role",
      "Players",
      ...["All roles", "Top", "Jungle", "Mid", "Bot", "Support", "Coach"],
      "Sort",
      "Team",
      "GEN Chovy",
    ]);
    expect(out).not.toContain("Reset");
    expect(out).not.toContain("Pick Team");
    expect(html(<FrontDoor {...props} />)).toMatch(/disabled="">Save team/);
  });

  // spec/09, Picking as a guest (Craig, 30 Nov 2026): the favourite team first, from a row of crests.
  describe("Your team, asked first (What binds 13)", () => {
    const strip = (markup: string) => markup.slice(markup.indexOf("pick-team-signed-out__fav"), markup.indexOf("pick-team-signed-out__money"));
    const choose = (code: string) => (drawn: Parameters<typeof given>[0]) => given(drawn, YourTeam).onChoose(code);

    test("before a pick it leads the left column: the region's ten crests with their codes, none chosen", () => {
      const markup = html(<FrontDoor {...props} />);
      expect(markup.indexOf("pick-team-signed-out__fav")).toBeGreaterThan(markup.indexOf("pick-team-signed-out__stage"));
      expect(strip(markup).match(/aria-pressed="false"/g)).toHaveLength(10);
      expect(strip(markup)).not.toContain('aria-pressed="true"');
      expect(plain(strip(markup))).toContain("GEN");
      const phone = css.slice(css.indexOf("@media (max-width: 600px)"));
      expect(cssRule(phone, ".pick-team-signed-out__teams")).toContain("grid-template-columns: repeat(5, minmax(0, 1fr));");
    });

    test("a tapped crest is the one chosen, the browser keeps it, and sign-up starts on it", () => {
      const kept: string[] = [];
      const page = { ...props, onFavourite: (team: string) => void kept.push(team), initialStep: 2 as const };
      const markup = html(<Stepped draw={() => FrontDoor(page)} steps={[choose("T1"), choose("GEN")]} />);
      expect(strip(markup).match(/pick-team-signed-out__team--on" aria-pressed="true"/g)).toHaveLength(1);
      expect(kept).toEqual(["T1", "GEN"]);
      expect(markup).toMatch(/pick-team-signed-out__sign-up-team--on" aria-pressed="true" aria-label="[^"]*" title="[^"]*" style="[^"]*">.*?GEN</);
    });

    test("one kept before comes back chosen; one no longer offered doesn't", () => {
      expect(strip(html(<FrontDoor {...props} initialFavourite="KT" />))).toContain('aria-pressed="true"');
      expect(strip(html(<FrontDoor {...props} initialFavourite="gone" />))).not.toContain('aria-pressed="true"');
    });

    test("the answers this tab kept are back in the sheet: the name and the tick", () => {
      const markup = html(<FrontDoor {...props} initialFavourite="T1" initialStep={2} initialAnswers={{ teamName: "Baron Steal FC", country: "United Kingdom", ticked: true }} />);
      expect(markup).toContain('value="Baron Steal FC"');
      expect(markup).toMatch(/type="checkbox"[^>]*checked=""/);
    });

    test("it goes with the first pick, as the part-way picture, and the choice still stands at sign-up", () => {
      const markup = html(<FrontDoor {...props} initialSquad={PART_SQUAD} initialFavourite="T1" initialStep={2} />);
      expect(markup).not.toContain("pick-team-signed-out__fav");
      expect(markup).toMatch(/pick-team-signed-out__sign-up-team--on" aria-pressed="true" aria-label="[^"]*" title="[^"]*" style="[^"]*">.*?T1</);
    });
  });

  test("the backdrop is the head's full height on a desk and the window's full width on a phone (What binds 3 and 15)", () => {
    const backdrop = ".pick-team-signed-out__due .pick-team-signed-out__backdrop";
    expect(cssRule(css, ".pick-team-signed-out__due")).toContain("align-self: stretch;");
    expect(cssRule(css, backdrop)).toContain("height: calc(100% + 2 * var(--s-4));");
    expect(cssRule(css.slice(css.indexOf("@media (max-width: 600px)")), backdrop)).toContain("width: calc(100% + 2 * var(--s-4));");
  });

  test("no Rift and no view switch: the squad is Transfers' list, seven rows in role order and the bench's two under its strip (What binds 1 and 6)", () => {
    const markup = html(<FrontDoor {...props} initialSquad={PART_SQUAD} />);
    expect(markup).not.toMatch(/class="rift|Rift view|List view|view-toggle/);
    const [starters, bench] = markup.slice(markup.indexOf('class="squad-table__list"'), markup.indexOf("pick-team-signed-out__side")).split("squad-table__bench");
    expect(starters!.match(/class="squad-table__row/g)).toHaveLength(7);
    expect(bench!.match(/class="squad-table__row/g)).toHaveLength(2);
    expectInOrder(plain(starters!), ["Top", "Jungle", "Mid", "Bot", "Support", "Flex", "Coach"]);
    expect(markup).not.toContain("starter-slot");
  });

  test("the head carries the deadline's day and time and its countdown, on the backdrop, and no hangul (What binds 3)", () => {
    const markup = html(<FrontDoor {...props} />);
    const head = markup.slice(markup.indexOf('<header class="pick-team-signed-out__head"'), markup.indexOf("</header>"));
    expect(head).toContain('class="backdrop pick-team-signed-out__backdrop"');
    expectInOrder(plain(head), ["Pick your squad", "LCK Cup Week 4", "Deadline", "Wed 20 Jan 7:45am", WEEK.deadline.countdown]);
    expect(WEEK.deadline.countdown).toMatch(/^(\d+d )?\d+h \d+m$/);
    expect(markup.match(/[가-힣]/)).toBeNull();
    // With no countdown to show, as once the season's last deadline has passed, the day and time stand alone.
    const late = html(<FrontDoor {...props} deadline={{ local: "Wed 20 Jan 7:45am" }} />);
    expect(late).toContain("Wed 20 Jan 7:45am");
    expect(late).not.toContain("deadline-due__count");
  });

  test("an empty row is one key: its role, + on the dashed place; the Flex and the bench take Any role (What binds 8)", () => {
    const markup = html(<FrontDoor {...props} />);
    expect(markup).toContain('<button type="button" class="squad-table__cells key-bare" aria-pressed="false" aria-label="Jungle, empty"');
    expect(markup).toContain('aria-label="Flex, Any role, empty"');
    expect(markup).toContain('aria-label="Bench 1, Any role, empty"');
    expect(markup.match(/class="squad-table__takes">Any role</g)).toHaveLength(3);
    expect(markup.match(/squad-table__row--empty/g)).toHaveLength(9);
  });

  test("the part-picked picture: Reset beside Auto-fill, the team at the cap with its bar and crest, each pick's price, points, series and ×", () => {
    const page = <FrontDoor {...props} initialSquad={PART_SQUAD} />;
    const out = text(page);
    expectInOrder(out, ["Picked 4 / 9", "Budget ₩44.5m", "Team cap T1 2 / 2", "Reset", "Auto-fill", "Save team", "Top", "HLE Zeus", "20/01 v DK", "23/01 v NS", "₩14.0m", "44 pts", "Jungle", "T1 Faker", "GEN Ruler", "T1 kkOma", "₩7.0m"]);
    const markup = html(page);
    expect(markup).toMatch(/pick-team-signed-out__cap-team"><i class="team-bar[^>]*><\/i><span class="pick-team-signed-out__cap-crest"><img class="crest" [^>]*alt="T1 crest"/);
    const squad = markup.slice(0, markup.indexOf('class="pick-team-signed-out__side"'));
    expect(squad.match(/<button type="button" class="quiet-key quiet-box quiet-key--row" aria-label="Remove [^"]+"/g)).toHaveLength(4);
    expect(markup).toContain('aria-label="Remove Zeus"');
  });

  /** The list's rows, each player's own markup by his name. */
  const rowsOf = (markup: string) => new Map(markup.slice(markup.indexOf('class="player-table ')).match(/<li class="player-table__row.*?<\/li>/gs)!.map((row) => [row.match(/aria-label="(?:Pick|Remove) ([^"]+)"/)![1]!, row]));

  test("the picked stay in the list in their place, greyed, with × for +, as Transfers' (Craig, 31 Dec 2026)", () => {
    const rows = rowsOf(html(<FrontDoor {...props} initialSquad={PART_SQUAD} />));
    expect([...rows.keys()].filter((name) => rows.get(name)!.includes("player-table__row--yours")).sort()).toEqual(["Faker", "Ruler", "Zeus", "kkOma"]);
    for (const [name, row] of rows) expect(row, name).toContain(`aria-label="${row.includes("--yours") ? "Remove" : "Pick"} ${name}"`);
    // In the order the list has them with nobody picked.
    expect([...rows.keys()]).toEqual([...rowsOf(html(<FrontDoor {...props} />)).keys()]);
  });

  test("× in the list empties his place, as × in the squad does, whichever of the nine he is", () => {
    const nine = autoFilled(PART_SQUAD, PLAYERS, props.rules, () => 0);
    const kept: Squad[] = [];
    const draw = (onSquad?: (squad: Squad) => void) => FrontDoor({ ...props, initialSquad: nine, onSquad });
    for (const slot of SQUAD_SLOTS) {
      const him = holders(nine, PLAYERS)[slot]!;
      const page = html(<Stepped draw={() => draw((squad) => kept.push(squad))} steps={[(drawn) => given(drawn, PlayerList).onRemove(him)]} />);
      expect(kept.at(-1), slot).toEqual(removeAt(nine, slot));
      expect(plain(page)).toContain("Picked 8 / 9");
      expect(rowsOf(page).get(him.name)).toContain(`aria-label="Pick ${him.name}"`);
    }
  });

  test("a tapped empty slot is in play: framed, and the list shows its role, until the list is put on another (What binds 9)", () => {
    const tap = (role: string) => (drawn: Parameters<typeof given>[0]) => given(drawn, EmptyRow, (row) => row.slot === role).onSelect!();
    const inPlay = (markup: string) => markup.match(/squad-table__row--shown"><button[^>]*aria-label="([^"]+)"/g) ?? [];
    const page = { ...props, initialSquad: PART_SQUAD };
    expect(inPlay(html(<Stepped draw={() => FrontDoor(page)} steps={[]} />))).toEqual([]);
    const jungle = html(<Stepped draw={() => FrontDoor(page)} steps={[tap("jng")]} />);
    expect(inPlay(jungle)).toHaveLength(1);
    expect(jungle).toContain('aria-pressed="true" aria-label="Jungle, empty"');
    expect(jungle).toMatch(/role-strip__cell role-strip__cell--on" aria-pressed="true"><svg.*?<\/svg>Jungle</);
    expect(plain(jungle)).toContain("GEN Canyon");
    expect(plain(jungle)).not.toContain("GEN Chovy");
    // The Flex and a bench place take any role, so the list goes to All roles.
    const flex = html(<Stepped draw={() => FrontDoor(page)} steps={[tap("jng"), tap("flex")]} />);
    expect(flex).toContain('aria-pressed="true" aria-label="Flex, Any role, empty"');
    expect(flex).toMatch(/role-strip__cell--on" aria-pressed="true">All roles</);
    // The list put on another role leaves no slot in play.
    const toMid = (drawn: Parameters<typeof given>[0]) => {
      const list = given(drawn, PlayerList);
      list.onFilters({ ...list.filters, role: "mid" });
    };
    expect(inPlay(html(<Stepped draw={() => FrontDoor(page)} steps={[tap("jng"), toMid]} />))).toEqual([]);
    // The part-picked picture opens with the Jungle's in play.
    expect(inPlay(html(<FrontDoor {...page} initialInPlay="jng" />))).toHaveLength(1);
  });

  test("a pick fills his slot and × empties it again", () => {
    const page = { ...props, initialSquad: PART_SQUAD };
    const pick = (drawn: Parameters<typeof given>[0]) => given(drawn, PlayerList).onPick(player("Canyon"));
    const picked = html(<Stepped draw={() => FrontDoor(page)} steps={[pick]} />);
    expectInOrder(plain(picked), ["Picked 5 / 9", "GEN Canyon"]);
    expect(picked).toContain('aria-label="Remove Canyon"');
    expect(plain(picked)).toContain("Canyon added");
    const remove = (drawn: Parameters<typeof given>[0]) =>
      given(drawn, HeldRow, (row) => row.player.name === "Canyon").onRemove();
    const removed = html(<Stepped draw={() => FrontDoor(page)} steps={[pick, remove]} />);
    expect(plain(removed)).toContain("Picked 4 / 9");
    expect(removed).toContain('aria-label="Jungle, empty"');
  });

  test("a refused pick says why in yellow on the row it was pressed on, in no passing message, until the squad changes", () => {
    const page = { ...props, initialSquad: PART_SQUAD };
    const pick = (name: string) => (drawn: Parameters<typeof given>[0]) => given(drawn, PlayerList).onPick(player(name));
    const refused = html(<Stepped draw={() => FrontDoor(page)} steps={[pick("Keria")]} />);
    expect(refused).toMatch(/aria-label="Pick Keria".*?<\/button><p class="warning on-plate player-table__warned" role="alert">/);
    expect(plain(refused).match(/Max 2 from T1/g)).toHaveLength(1);
    expect(plain(html(<Stepped draw={() => FrontDoor(page)} steps={[pick("Keria"), pick("Canyon")]} />))).not.toContain("Max 2 from T1");
  });

  test("the list is Transfers' table (What binds 10 and 11): Players, the search and Team, the roles, heads that sort, then a row a player under his role", () => {
    const all = html(<FrontDoor {...props} />);
    const side = all.slice(all.indexOf('<div class="pick-team-signed-out__side"'), all.indexOf("</section>", all.indexOf("pick-team-signed-out__side")));
    expectInOrder(side, [">Players<", 'placeholder="Search a player"', "role-strip", "player-table__tools", "player-table__heads", "player-table__rows"]);
    expectInOrder(plain(side), ["Player", "Week 4", "Price", "Points", "Owned", "Top", "Mid", "GEN Chovy ₩17.5m 61 pts", "41% owned 21/01 v BRO · 23/01 v T1"]);
    expect(side.match(/class="player-table__row"/g)).toHaveLength(PLAYERS.length);
    expect(side.match(/class="player-table__role"/g)).toHaveLength(6);
    expect(side).toContain('<button type="button" class="quiet-key quiet-box quiet-key--row" aria-label="Pick Chovy"');
    expect(html(<FrontDoor {...props} initialInPlay="jng" />)).not.toContain('player-table__role"');
  });

  test("a head sorts the list by its column; no head is Form (Craig, 27 Dec 2026)", () => {
    const toOwned = (drawn: Parameters<typeof given>[0]) => {
      const list = given(drawn, PlayerList);
      list.onFilters({ ...list.filters, sort: "owned", role: "mid" });
    };
    const markup = html(<Stepped draw={() => FrontDoor(props)} steps={[toOwned]} />);
    expect(markup).toContain('class="player-table__head key-bare player-table__head--on" aria-pressed="true">Owned<');
    expect(markup).not.toMatch(/>Form</);
    const byOwned = PLAYERS.filter((p) => p.role === "mid").sort((a, b) => b.ownedPct! - a.ownedPct!);
    expect([...markup.matchAll(/aria-label="Pick ([^"]+)"/g)].slice(0, 2).map(([, name]) => name)).toEqual(byOwned.slice(0, 2).map((p) => p.name));
  });

  test("the list has nearly half the page, and its rows scroll beside the squad so the two columns end level", () => {
    expect(cssRule(css, ".pick-team-signed-out__side")).toContain("width: max(46%, calc(100% - var(--s-5) - var(--m-transfers-stage)));");
    const table = cssFile(import.meta.dirname, "../../rift/PlayerTable.css");
    expect(cssRule(table, ".player-table > .player-table__rows")).toMatch(/height: 0;\s*min-height: 100%;\s*overflow-y: auto;/);
  });

  test("a row brought into view, as back from a card's Buy on a phone, stands clear of the pinned Save team bar, as the squad's rows do (#1286)", () => {
    const table = cssFile(import.meta.dirname, "../../rift/PlayerTable.css");
    const squadRow = cssRule(cssFile(import.meta.dirname, "../../rift/SquadTable.css"), ".squad-table__row");
    const margin = /scroll-margin-bottom: calc\(var\(--m-save-bar\) \+ var\(--m-target-phone\) \+ var\(--s-4\)\);/;
    expect(squadRow).toMatch(margin);
    expect(cssRule(table, ".player-table__row")).toMatch(margin);
  });

  test("no row is greyed, a full team's players included (What binds 11)", () => {
    const markup = html(<FrontDoor {...props} initialSquad={PART_SQUAD} />);
    const keria = markup.slice(markup.indexOf(">Keria<") - 400, markup.indexOf('aria-label="Pick Keria"') + 40);
    expect(keria).toContain('aria-label="Pick Keria"');
    expect(keria).not.toMatch(/disabled|key-off|--off|--full/);
  });

  test("Save team, the page's one filled key, stands over the squad beside Auto-fill, with no save bar; off without a reason, as Picked says how many are left (What binds 12)", () => {
    const markup = html(<FrontDoor {...props} initialSquad={PART_SQUAD} />);
    expect(markup).not.toContain('class="save-bar');
    expect(markup.match(/main-action__key/g)).toHaveLength(1);
    const keys = markup.slice(markup.indexOf('class="pick-team-signed-out__keys"'), markup.indexOf('class="squad-table__list"'));
    expect(keys).toMatch(/disabled="">Save team/);
    expect(plain(keys)).not.toContain("to pick");
  });

  test("on a phone the keys are 44 high side by side, and the list follows the bench with a chip an icon over its name (What binds 16 and 17)", () => {
    const phone = css.slice(css.indexOf("@media (max-width: 600px)"));
    expect(cssRule(phone, ".pick-team-signed-out__keys")).toContain("grid-auto-columns: minmax(0, 1fr);");
    const stripPhone = roleStrip.slice(roleStrip.indexOf("@media (max-width: 600px)"));
    expect(cssRule(stripPhone, ".role-strip .role-strip__cell")).toContain("flex-direction: column;");
    expect(cssRule(stripPhone, ".role-strip__cell > svg")).toContain("display: block;");
    expect(cssRule(roleStrip, ".role-strip__cell > svg")).toContain("display: none;");
    const markup = html(<FrontDoor {...props} />);
    expect(markup.indexOf("pick-team-signed-out__side")).toBeGreaterThan(markup.indexOf("squad-table__bench"));
    expect(markup.match(/role-strip__cell[^>]*><svg/g)).toHaveLength(6);
  });

  test("the front door is at /create-team, with the visitor's top bar", async () => {
    const out = await htmlAt(PATHS.createTeam);
    expect(out).toContain('data-screen="pick-team-signed-out"');
    expect(out).toContain(">Log in ›<");
    expect(out).not.toContain(">Transfers<");
  });
});

describe("picking", () => {
  test("a pick goes to his role's slot, then the Flex, then the bench", () => {
    let squad = EMPTY_SQUAD;
    for (const name of ["Chovy", "Faker", "ShowMaker"]) {
      const done = add(squad, player(name), RULES.squad);
      if ("refused" in done) throw new Error(done.refused);
      squad = done.squad;
    }
    expect(squad.starters.map((s) => [s.slot, s.pick.id])).toEqual([["mid", "Chovy"], ["flex", "Faker"]]);
    expect(squad.bench.map((p) => p.id)).toEqual(["ShowMaker"]);
  });

  test("past the team cap the pick is refused, saying why", () => {
    expect(add(PART_SQUAD, player("Keria"), RULES.squad)).toEqual({ refused: "Max 2 from T1" });
  });

  test("one coach only", () => {
    expect(add(PART_SQUAD, player("Ryu"), RULES.squad)).toEqual({ refused: "One coach only. Remove yours first" });
  });

  test("× empties a place; Reset empties them all", () => {
    expect(leftToPick(removeAt(PART_SQUAD, "top"), RULES.squad)).toBe(6);
    expect(leftToPick(EMPTY_SQUAD, RULES.squad)).toBe(9);
  });
});

// The testers, 31 Dec 2026: one tap on Reset lost the whole squad.
test("Reset leaves Undo in its place, which brings the squad back; another pick after it takes Undo away", () => {
  const page = { ...props, initialSquad: PART_SQUAD };
  const key = (name: string) => (drawn: Parameters<typeof given>[0]) => given(drawn, OutlinedKey, (k) => k.children === name).onClick!({} as MouseEvent);
  const after = (...steps: ReturnType<typeof key>[]) => plain(html(<Stepped draw={() => FrontDoor(page)} steps={steps} />));
  const cleared = after(key(WORDS.reset));
  expectInOrder(cleared, ["Picked 0 / 9", "Undo", "Auto-fill"]);
  expect(cleared).not.toContain("Reset");
  const back = after(key(WORDS.reset), key(WORDS.undo));
  expectInOrder(back, ["Picked 4 / 9", "Reset", "Auto-fill"]);
  expect(back).not.toContain("Undo");
  expect(after(key(WORDS.reset), key(WORDS.autoFill))).not.toContain("Undo");
});

describe("Auto-fill (spec/09)", () => {
  test("fills the empty places with a valid squad under budget, keeping the guest's picks", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const squad = autoFilled(PART_SQUAD, PLAYERS, RULES, seeded(seed));
      expect(squadProblems(squad, RULES.squad)).toEqual([]);
      expect(budgetProblems(squad, pricesOf(PLAYERS), RULES.budget)).toEqual([]);
      expect(squad.starters).toEqual(expect.arrayContaining(PART_SQUAD.starters));
      expect(saveBlock(squad, PLAYERS, RULES)).toBeUndefined();
    }
  });

  test("off once all nine are picked", () => {
    const full = autoFilled(EMPTY_SQUAD, PLAYERS, RULES, seeded(7));
    expect(html(<FrontDoor {...props} initialSquad={full} />)).toMatch(/disabled="">Auto-fill/);
  });

  // spec/09, Picking as a guest (Craig, 23 Dec 2026).
  describe("when no legal squad fits the money left", () => {
    const spent = RULES.budget! - bankOf(PART_SQUAD, PLAYERS, RULES.budget)!;
    const broke = { ...RULES, budget: spent };

    test("the squad comes back as it was", () => {
      expect(autoFilled(PART_SQUAD, PLAYERS, broke, seeded(1))).toEqual(PART_SQUAD);
    });

    test("pressing it leaves the page as it was, and says nothing", () => {
      const page = { ...props, rules: broke, initialSquad: PART_SQUAD };
      const press = (drawn: Parameters<typeof given>[0]) => given(drawn, OutlinedKey, (key) => key.children === WORDS.autoFill).onClick!({} as MouseEvent);
      const before = html(<Stepped draw={() => FrontDoor(page)} steps={[]} />);
      expect(before).toContain(formatWon(0));
      expect(html(<Stepped draw={() => FrontDoor(page)} steps={[press]} />)).toBe(before);
    });

    test("any other fault is still thrown: a pick with no price", () => {
      const unlisted = PLAYERS.filter((p) => p.name !== "Zeus");
      expect(PART_SQUAD.starters.some(({ pick }) => pick.id === "Zeus")).toBe(true);
      expect(() => autoFilled(PART_SQUAD, unlisted, RULES, seeded(1))).toThrow("No current price for player:Zeus");
    });
  });
});

describe("the Save team bar (spec/09, Signing up)", () => {
  test("says how many are left, or by how much it is over at today's prices", () => {
    expect(saveBlock(PART_SQUAD, PLAYERS, RULES)).toBe("5 to pick");
    // Zeus moves to T1, which has two in the squad, with 5 places still empty (Craig, 23 Dec 2026).
    const moved = { ...PART_SQUAD, starters: PART_SQUAD.starters.map((s) => (s.pick.id === "Zeus" ? { ...s, pick: { ...s.pick, teamId: "T1" } } : s)) };
    expect(saveBlock(moved, PLAYERS, RULES)).toBe("Max 2 from T1");
    const full = autoFilled(EMPTY_SQUAD, PLAYERS, RULES, seeded(3));
    const left = bankOf(full, PLAYERS, RULES.budget)!;
    // Since the pick, a deadline put the bank and 0.3m more on his top.
    const top = holders(full, PLAYERS).top!;
    const dearer = PLAYERS.map((p) => (p === top ? { ...p, priceWon: p.priceWon + left + 300_000 } : p));
    expect(saveBlock(full, dearer, RULES)).toBe("₩0.3m over");
  });

  test("the Team cap figure names the team at the most", () => {
    expect(mostFromATeam(EMPTY_SQUAD)).toEqual({ team: null, most: 0 });
    expect(mostFromATeam(PART_SQUAD)).toEqual({ team: "T1", most: 2 });
    expect(text(<FrontDoor {...props} initialSquad={PART_SQUAD} />)).toContain("Team cap T1 2 / 2");
  });
});

describe("what the playtest asked for (Craig, 1 Jan 2027)", () => {
  test("a league's link names the league and how many are in it under the head; no link, no strip", () => {
    expectInOrder(text(<FrontDoor {...props} joining={{ name: "Office Rift", size: 8 }} />), ["Pick your squad", "Joining", "Office Rift", "8 managers", "Picked"]);
    expect(text(<FrontDoor {...props} joining={{ name: "Office Rift", size: 1 }} />)).toMatch(/1 manager(?!s)/);
    expect(text(<FrontDoor {...props} joining={null} />)).not.toContain("Joining");
  });

  test("the dearest starter picked so far is the Captain; with no starter there is none", () => {
    expect(captainOf(PART_SQUAD, PLAYERS)).toBe(pickKey(pickOf(player("Faker"))));
    expect(captainOf(EMPTY_SQUAD, PLAYERS)).toBeUndefined();
    expectInOrder(text(<FrontDoor {...props} initialSquad={PART_SQUAD} />), ["Faker", "Captain", "Ruler"]);
    expect(text(<FrontDoor {...props} />)).not.toContain("Captain");
  });
});

describe("the sign-up sheets", () => {
  const ANSWERS: SignUpAnswers = { teamName: "Baron Steal FC", favouriteTeam: null, country: "United Kingdom", ticked: false };
  const step2 = (answers = ANSWERS) =>
    html(<SignUpStepTwo answers={answers} onChange={noop} teams={MADE_UP.favouriteTeams} countries={COUNTRIES} nameMax={NAME_MAX} deadline={WEEK.deadline} onBack={noop} onSave={noop} onClose={noop} />);

  test("step 1 offers Google and Discord, and stores no password", () => {
    expectInOrder(text(<SignUpStepOne onContinue={async () => null} onClose={noop} />), [
      "Save your team",
      "1 of 2",
      "Continue with Google",
      "Continue with Discord",
      "No password is stored.",
    ]);
  });

  test("step 2 asks name, team and country, says when they lock, and holds Save team until a name, a team and the tick", () => {
    expectInOrder(step2(), [
      "Your team",
      "2 of 2",
      'value="Baron Steal FC"',
      "Team name",
      "14/20",
      "Favourite team",
      'aria-pressed="false"',
      "Country",
      'value="United Kingdom" selected',
      // spec/09-onboarding.md:31, in the Glossary's week (AC-023).
      "Both lock when your first week starts:",
      "Wed 20 Jan 7:45am</span>.",
      "I&#x27;m 16 or over and accept the",
      'href="/terms"',
      'href="/privacy"',
      "Pick a favourite team",
      "Back",
      "Save team",
    ]);
    expect(step2()).toMatch(/disabled="">Save team/);
    expect(step2({ ...ANSWERS, favouriteTeam: "T1", ticked: true })).not.toMatch(/disabled="">Save team/);
  });

  test("the head takes the chosen team's colour, its words in the ink that reads on it, and has no block with none chosen", () => {
    const headOf = (team: string | null) => step2({ ...ANSWERS, favouriteTeam: team });
    expect(headOf("T1")).toContain('class="pick-team-signed-out__sign-up-head" style="background:#E2012D;color:#FFFFFF"');
    expect(headOf("DK")).toContain('class="pick-team-signed-out__sign-up-head" style="background:#F5F5F5;color:#1B1730"');
    expect(headOf("T1")).toContain("pick-team-signed-out__sign-up-slat");
    expect(headOf(null)).not.toContain("pick-team-signed-out__sign-up-slat");
  });

  test("the nine just picked stand on steps 1 and 2, each with his team, place and name; a part-picked squad shows none", () => {
    const full = autoFilled(EMPTY_SQUAD, PLAYERS, RULES, () => 0.5);
    for (const initialStep of [1, 2] as const) {
      const markup = html(<FrontDoor {...props} initialSquad={full} initialStep={initialStep} />);
      expect(markup.match(/pick-team-signed-out__sign-up-pick/g)).toHaveLength(9);
      expect([...markup.matchAll(/pick-team-signed-out__sign-up-place">(\w+)</g)].map(([, place]) => place)).toEqual(["Top", "Jungle", "Mid", "Bot", "Support", "Flex", "Coach", "Bench", "Bench"]);
    }
    expect(html(<FrontDoor {...props} initialSquad={PART_SQUAD} initialStep={1} />)).not.toContain("pick-team-signed-out__sign-up-pick");
  });

  test("spaces alone are no name; a team, a country and the tick are needed too", () => {
    const ready = { ...ANSWERS, favouriteTeam: "T1" as const, ticked: true };
    expect(canSaveTeam(ready)).toBe(true);
    expect(canSaveTeam({ ...ready, teamName: "   " })).toBe(false);
    expect(canSaveTeam({ ...ready, teamName: "​​" })).toBe(false); // AC-804
    expect(canSaveTeam({ ...ready, favouriteTeam: null })).toBe(false);
    expect(canSaveTeam({ ...ready, country: "" })).toBe(false);
    expect(canSaveTeam({ ...ready, ticked: false })).toBe(false);
  });

  // Craig, 2 Dec 2026: until the four keys are set, Continue says sign-in isn't open yet and the squad stays kept.
  describe("Continue with Google or Discord", () => {
    const { signal: open } = new AbortController();
    const signIn = (open: string[] | undefined, fails = false) => {
      const went: string[] = [];
      const go = async (provider: string) => {
        went.push(provider);
        if (fails) throw new Error("the provider said no");
      };
      return { went, signIn: { ...NO_SIGN_IN, open, signIn: go } };
    };

    test("with no keys set, it signs in nowhere and says sign-in isn't open yet", async () => {
      const { went, signIn: none } = signIn([]);
      expect(await continueSignIn("Google", none, open)).toBe("Sign-in isn't open yet.");
      expect(await continueSignIn("Discord", none, open)).toBe(SIGN_IN_NOT_OPEN);
      expect(went).toEqual([]);
    });

    test("an open provider leaves to sign in with it; the other still isn't open", async () => {
      const { went, signIn: google } = signIn(["google"]);
      expect(await continueSignIn("Google", google, open)).toBeNull();
      expect(await continueSignIn("Discord", google, open)).toBe(SIGN_IN_NOT_OPEN);
      expect(went).toEqual(["google"]);
    });

    test("a sign-in that fails says so, never silently", async () => {
      const error = vi.spyOn(console, "error").mockImplementation(noop);
      const { went, signIn: failing } = signIn(["discord"], true);
      expect(await continueSignIn("Discord", failing, open)).toBe("Couldn't log in. Try again.");
      expect(went).toEqual(["discord"]);
      expect(error).toHaveBeenCalledOnce();
      error.mockRestore();
    });

    test("pressed before the page knows which are open, it tries, rather than say none is", async () => {
      const { went, signIn: reading } = signIn(undefined);
      expect(await continueSignIn("Google", reading, open)).toBeNull();
      expect(went).toEqual(["google"]);
    });

    test("one that fails after its sheet is closed says nothing", async () => {
      const error = vi.spyOn(console, "error").mockImplementation(noop);
      expect(await continueSignIn("Google", signIn(["google"], true).signIn, AbortSignal.abort())).toBeNull();
      error.mockRestore();
    });
  });

  // spec/09, Signing in again: a browser stays signed in, so its Save team skips choosing a sign-in.
  test("Save team opens on step 1 signed out, and on step 2 signed in", () => {
    expect(firstSignUpStep(false)).toBe(1);
    expect(firstSignUpStep(true)).toBe(2);
  });

  test("Save team cheers the new team by its name", () => {
    expect(joinedCheer("  Baron Steal FC ")).toBe("Baron Steal FC is in. 화이팅!");
  });
});
