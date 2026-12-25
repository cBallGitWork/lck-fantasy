// @vitest-environment node
import type { ReactElement } from "react";
import { describe, expect, test, vi } from "vitest";
import { budgetProblems } from "../../../convex/squads/budget";
import { squadProblems } from "../../../convex/squads/squad";
import { COUNTRIES } from "../../fixtures/managers";
import { PATHS } from "../../paths";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, htmlAt, noop, plain, text } from "../../testing/render";
import { given, Stepped } from "../../testing/steps";
import { NAME_MAX, PART_SQUAD, PLAYERS, RULES, WEEK } from "./fixtures";
import { MADE_UP } from "./index";
import { FrontDoor, YourTeam, type FrontDoorProps } from "./FrontDoor";
import { listed, PlayerList } from "./PlayerList";
import { add, autoFilled, bankOf, countryFrom, EMPTY_SQUAD, holders, leftToPick, pricesOf, mostFromATeam, removeAt, saveBlock, unpicked, type GuestPlayer } from "./pick";
import { EmptySlot, formatWon, NO_SIGN_IN, OutlinedKey, StarterSlot } from "../../parts";
import { themeVars } from "../../theme/tokens";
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

  test("the money row's Picked, Budget and Team cap are big figures with a thin rule between, no boxed tiles (What binds 4)", () => {
    expect(html(<FrontDoor {...props} />).match(/class="pick-team-signed-out__figure[ "]/g)).toHaveLength(3);
    const figure = cssRule(css, ".pick-team-signed-out__figure");
    expect(figure).toContain("border-right: var(--m-rule) solid var(--rule);");
    expect(figure).not.toMatch(/background|box-shadow|border:|border-(top|bottom|left)/);
    expect(cssRule(css, ".pick-team-signed-out__figure b")).toContain("font-size: var(--size-mark);");
    expect(cssRule(css, ".pick-team-signed-out__money")).not.toMatch(/background|box-shadow/);
  });

  test("the empty squad, in the picture's order: the head, 0 of 9, the whole budget, Auto-fill alone, seven empty starters, the bench, the list on All roles, then Save team off with 9 to pick", () => {
    const out = text(<FrontDoor {...props} />);
    expectInOrder(out, [
      "Stats",
      "LCK",
      "Log in ›",
      "Pick your squad",
      "Split 1 Week 4",
      "Deadline Wed 7:45am",
      "Your team",
      "Picked 0 / 9",
      "Budget ₩100.0m",
      "Team cap 0 / 2",
      "Auto-fill",
      ...["Top", "Jungle", "Mid", "Bot", "Support", "Flex", "Any role", "Coach"],
      "Bench",
      "1Any role",
      "2Any role",
      "Players",
      ...["All roles", "Top", "Jungle", "Mid", "Bot", "Support", "Coach"],
      "Sort",
      "Team",
      "GEN Chovy",
      "9 to pick",
      "Save team",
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
      expect(markup).toContain('<option value="GEN" selected="">');
    });

    test("one kept before comes back chosen; one no longer offered doesn't", () => {
      expect(strip(html(<FrontDoor {...props} initialFavourite="KT" />))).toContain('aria-pressed="true"');
      expect(strip(html(<FrontDoor {...props} initialFavourite="gone" />))).not.toContain('aria-pressed="true"');
    });

    test("it goes with the first pick, as the part-way picture, and the choice still stands at sign-up", () => {
      const markup = html(<FrontDoor {...props} initialSquad={PART_SQUAD} initialFavourite="T1" initialStep={2} />);
      expect(markup).not.toContain("pick-team-signed-out__fav");
      expect(markup).toContain('<option value="T1" selected="">');
    });
  });

  test("the backdrop is the head's full height on a desk and the window's full width on a phone (What binds 3 and 15)", () => {
    const backdrop = ".pick-team-signed-out__due .pick-team-signed-out__backdrop";
    expect(cssRule(css, ".pick-team-signed-out__due")).toContain("align-self: stretch;");
    expect(cssRule(css, backdrop)).toContain("height: calc(100% + 2 * var(--s-4));");
    expect(cssRule(css.slice(css.indexOf("@media (max-width: 600px)")), backdrop)).toContain("width: calc(100% + 2 * var(--s-4));");
  });

  test("no Rift and no view switch: the starters are one row of seven slots, Flex and Coach after a gap, and the bench two thin rows (What binds 1 and 6)", () => {
    const markup = html(<FrontDoor {...props} initialSquad={PART_SQUAD} />);
    expect(markup).not.toMatch(/class="rift|Rift view|List view|view-toggle/);
    const starters = markup.slice(markup.indexOf("pick-team-signed-out__slots"), markup.indexOf("pick-team-signed-out__bench"));
    expect(starters.match(/class="starter-slot /g)).toHaveLength(7);
    const bench = markup.slice(markup.indexOf("pick-team-signed-out__bench-rows"), markup.indexOf("pick-team-signed-out__side"));
    expect(bench.match(/class="starter-slot [^"]*starter-slot--bench/g)).toHaveLength(2);
    expect(cssRule(css, ".pick-team-signed-out__slots")).toContain("grid-template-columns: repeat(5, minmax(0, 1fr)) var(--s-4) repeat(2, minmax(0, 1fr));");
    expect(cssRule(css, ".pick-team-signed-out__slots > :nth-child(6)")).toContain("grid-column: 7;");
  });

  test("the head carries the deadline's day and time and its countdown, on the backdrop, and no hangul (What binds 3)", () => {
    const markup = html(<FrontDoor {...props} />);
    const head = markup.slice(markup.indexOf('<header class="pick-team-signed-out__head"'), markup.indexOf("</header>"));
    expect(head).toContain('class="backdrop pick-team-signed-out__backdrop"');
    expectInOrder(plain(head), ["Pick your squad", "Split 1 Week 4", "Deadline", "Wed 7:45am", WEEK.deadline.countdown]);
    expect(WEEK.deadline.countdown).toMatch(/^(\d+d )?\d+h \d+m$/);
    expect(markup.match(/[가-힣]/)).toBeNull();
    // With no countdown to show, as once the season's last deadline has passed, the day and time stand alone.
    const late = html(<FrontDoor {...props} deadline={{ local: "Wed 7:45am" }} />);
    expect(late).toContain("Wed 7:45am");
    expect(late).not.toContain("pick-team-signed-out__count");
  });

  test("an empty slot is one key: its role, the dashed place and what it takes; the Flex and the bench take Any role (What binds 8)", () => {
    const markup = html(<FrontDoor {...props} />);
    expect(markup).toContain('role="button" tabindex="0" aria-pressed="false" aria-label="Jungle, empty"');
    expect(markup).toContain('aria-label="Flex, Any role, empty"');
    expect(markup).toContain('aria-label="Bench 1, Any role, empty"');
    expect(markup.match(/class="empty-slot__takes">Any role</g)).toHaveLength(3);
    expect(markup.match(/class="starter-slot [^"]*empty-slot/g)).toHaveLength(9);
  });

  test("the part-picked picture: Reset beside Auto-fill, the team at the cap with its bar and crest, each pick's series, price and ×, 5 to pick, the picked not in the list", () => {
    const page = <FrontDoor {...props} initialSquad={PART_SQUAD} />;
    const out = text(page);
    expectInOrder(out, ["Picked 4 / 9", "Budget ₩44.5m", "Team cap T1 2 / 2", "Reset", "Auto-fill", "Top", "HLE Zeus", "Wed v DK", "Sat v NS", "₩14.0m", "Jungle", "T1 Faker", "GEN Ruler", "T1 kkOma", "₩7.0m", "5 to pick"]);
    const markup = html(page);
    expect(markup).toMatch(/pick-team-signed-out__cap-team"><i class="team-bar[^>]*><\/i><span class="pick-team-signed-out__cap-crest"><img class="crest" [^>]*alt="T1 crest"/);
    expect(markup.match(/<button type="button" class="quiet-key quiet-key--slot" aria-label="Remove [^"]+"/g)).toHaveLength(4);
    expect(markup).toContain('aria-label="Remove Zeus"');
    expect(listed(unpicked(PART_SQUAD, PLAYERS), { role: null, search: "", team: null, sort: "points" }).map((p) => p.name)).not.toContain("Faker");
  });

  test("a tapped empty slot is in play: framed, and the list shows its role, until the list is put on another (What binds 9)", () => {
    const tap = (role: string) => (drawn: Parameters<typeof given>[0]) => given(drawn, EmptySlot, (slot) => slot.role === role).onSelect!();
    const inPlay = (markup: string) => markup.match(/starter-slot--tapped[^>]*aria-label="([^"]+)"/g) ?? [];
    const page = { ...props, initialSquad: PART_SQUAD };
    expect(inPlay(html(<Stepped draw={() => FrontDoor(page)} steps={[]} />))).toEqual([]);
    const jungle = html(<Stepped draw={() => FrontDoor(page)} steps={[tap("Jungle")]} />);
    expect(inPlay(jungle)).toHaveLength(1);
    expect(jungle).toContain('starter-slot--tapped" role="button" tabindex="0" aria-pressed="true" aria-label="Jungle, empty"');
    expect(jungle).toMatch(/pick-team-signed-out__chip pick-team-signed-out__chip--on" aria-pressed="true">.*?<span>Jungle</);
    expect(plain(jungle)).toContain("GEN Canyon");
    expect(plain(jungle)).not.toContain("GEN Chovy");
    // The Flex and a bench place take any role, so the list goes to All roles.
    const flex = html(<Stepped draw={() => FrontDoor(page)} steps={[tap("Jungle"), tap("Flex")]} />);
    expect(flex).toContain('aria-pressed="true" aria-label="Flex, Any role, empty"');
    expect(flex).toMatch(/pick-team-signed-out__chip--on" aria-pressed="true"><span>All roles</);
    // The list put on another role leaves no slot in play.
    const toMid = (drawn: Parameters<typeof given>[0]) => {
      const list = given(drawn, PlayerList);
      list.onFilters({ ...list.filters, role: "mid" });
    };
    expect(inPlay(html(<Stepped draw={() => FrontDoor(page)} steps={[tap("Jungle"), toMid]} />))).toEqual([]);
    // The part-picked picture opens with the Jungle's in play.
    expect(inPlay(html(<FrontDoor {...page} initialInPlay="jng" />))).toHaveLength(1);
  });

  test("a pick fills his slot and × empties it again", () => {
    const page = { ...props, initialSquad: PART_SQUAD };
    const pick = (drawn: Parameters<typeof given>[0]) => given(drawn, PlayerList).onPick(player("Canyon"));
    const picked = html(<Stepped draw={() => FrontDoor(page)} steps={[pick]} />);
    expectInOrder(plain(picked), ["Picked 5 / 9", "GEN Canyon", "4 to pick"]);
    expect(picked).toContain('aria-label="Remove Canyon"');
    expect(plain(picked)).toContain("Canyon added");
    const remove = (drawn: Parameters<typeof given>[0]) =>
      (given(drawn, StarterSlot, (slot) => slot.name === "Canyon").action as ReactElement<{ onClick: () => void }>).props.onClick();
    const removed = html(<Stepped draw={() => FrontDoor(page)} steps={[pick, remove]} />);
    expectInOrder(plain(removed), ["Picked 4 / 9", "5 to pick"]);
    expect(removed).toContain('aria-label="Jungle, empty"');
  });

  test("the list (What binds 10 and 11): Players and the search, the role chips, Sort and Team on one line, then two-line rows that lead with a role icon on All roles only", () => {
    const all = html(<FrontDoor {...props} />);
    const side = all.slice(all.indexOf('<aside class="pick-team-signed-out__side"'), all.indexOf("</aside>"));
    expectInOrder(side, ["pick-team-signed-out__list-head", ">Players<", 'placeholder="Search a player"', "pick-team-signed-out__roles", "pick-team-signed-out__tools", "pick-team-signed-out__rows"]);
    expectInOrder(plain(side), ["Sort", "Points", "Team", "All", "GEN Chovy ₩17.5m 61 pts 41% owned v BRO, T1"]);
    expect(side).not.toContain("<th");
    expect(side.match(/pick-team-signed-out__row pick-team-signed-out__row--icon/g)?.length).toBe(PLAYERS.length);
    expect(side).toContain('<button type="button" class="quiet-key quiet-key--row" aria-label="Pick Chovy"');
    const jungle = html(<FrontDoor {...props} initialInPlay="jng" />);
    expect(jungle).not.toContain("pick-team-signed-out__row--icon");
    // A row is 54 high, and beside the squad the rows scroll in the column's own height, so the two columns end level.
    expect(cssRule(css, ".pick-team-signed-out__row")).toContain("height: var(--m-door-row);");
    expect(themeVars().find(([name]) => name === "--m-door-row")?.[1]).toBe("54px");
    const rows = cssRule(css, ".pick-team-signed-out__rows");
    expect(rows).toContain("flex: 1 1 0;");
    expect(rows).toContain("overflow-y: auto;");
  });

  test("no row is greyed, a full team's players included (What binds 11)", () => {
    const markup = html(<FrontDoor {...props} initialSquad={PART_SQUAD} />);
    const keria = markup.slice(markup.indexOf(">Keria<") - 400, markup.indexOf('aria-label="Pick Keria"') + 40);
    expect(keria).toContain('aria-label="Pick Keria"');
    expect(keria).not.toMatch(/disabled|key-off|--off|--full/);
  });

  test("the save bar is pinned to the window's foot: how many are left, then Save team, the page's one filled key (What binds 12)", () => {
    const markup = html(<FrontDoor {...props} initialSquad={PART_SQUAD} />);
    expect(markup).toMatch(/<div class="save-bar"><div class="save-bar__row" role="group" aria-label="Save"><span class="save-bar__count">5 to pick<\/span><span class="save-bar__key">/);
    expect(markup.match(/main-action__key/g)).toHaveLength(1);
    expect(markup.indexOf("save-bar")).toBeGreaterThan(markup.indexOf("pick-team-signed-out__rows"));
  });

  test("on a phone the keys are 44 high side by side, the slots are rows with the bench past a strong rule, and the list follows the bench with a chip an icon over its name (What binds 16 and 17)", () => {
    const phone = css.slice(css.indexOf("@media (max-width: 600px)"));
    expect(cssRule(phone, ".pick-team-signed-out__keys")).toContain("grid-auto-columns: minmax(0, 1fr);");
    expect(cssRule(phone, ".pick-team-signed-out__slots > :nth-child(6)")).toContain("margin-top: var(--s-2);");
    expect(cssRule(phone, ".pick-team-signed-out__bench")).toContain("border-top: var(--m-rule-heavy) solid var(--ink);");
    expect(cssRule(phone, ".pick-team-signed-out__chip")).toContain("flex-direction: column;");
    expect(cssRule(phone, ".pick-team-signed-out__chip-icon")).toContain("display: block;");
    expect(cssRule(css, ".pick-team-signed-out__chip-icon")).toContain("display: none;");
    const markup = html(<FrontDoor {...props} />);
    expect(markup.indexOf("pick-team-signed-out__side")).toBeGreaterThan(markup.indexOf("pick-team-signed-out__bench-rows"));
    expect(markup.match(/pick-team-signed-out__chip-icon/g)).toHaveLength(6);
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
      const press = (drawn: Parameters<typeof given>[0]) => given(drawn, OutlinedKey, (key) => key.children === WORDS.autoFill).onClick!();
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

describe("the sign-up sheets", () => {
  const ANSWERS: SignUpAnswers = { teamName: "Baron Steal FC", favouriteTeam: null, country: "United Kingdom", ticked: false };
  const step2 = (answers = ANSWERS) =>
    html(<SignUpStepTwo answers={answers} onChange={noop} teams={MADE_UP.favouriteTeams} countries={COUNTRIES} nameMax={NAME_MAX} deadline={WEEK.deadline} onBack={noop} onSave={noop} onClose={noop} />);

  test("step 1 offers Google and Discord, and stores no password", () => {
    expectInOrder(text(<SignUpStepOne onContinue={noop} onClose={noop} />), [
      "Save your team",
      "1 of 2",
      "GContinue with Google",
      "DContinue with Discord",
      "No password is stored.",
    ]);
  });

  test("step 2 asks name, team and country, says when they lock, and holds Save team until a name, a team and the tick", () => {
    expectInOrder(step2(), [
      "Your team",
      "2 of 2",
      "Team name",
      'value="Baron Steal FC"',
      "14/20",
      "Favourite team",
      "Choose a team",
      "Country",
      'value="United Kingdom" selected',
      // spec/09-onboarding.md:31, in the Glossary's week (AC-023).
      "Both lock when your first week starts:",
      "Wed 7:45am</span>.",
      "I&#x27;m 16 or over and accept the",
      'href="/terms"',
      'href="/privacy"',
      "Back",
      "Save team",
    ]);
    expect(step2()).toMatch(/disabled="">Save team/);
    expect(step2({ ...ANSWERS, favouriteTeam: "T1", ticked: true })).not.toMatch(/disabled="">Save team/);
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
    const signIn = (open: string[], fails = false) => {
      const went: string[] = [];
      const go = async (provider: string) => {
        went.push(provider);
        if (fails) throw new Error("the provider said no");
      };
      return { went, signIn: { ...NO_SIGN_IN, open, signIn: go } };
    };

    test("with no keys set, it signs in nowhere and says sign-in isn't open yet, the squad kept", async () => {
      const { went, signIn: none } = signIn([]);
      expect(await continueSignIn("Google", none)).toBe("Sign-in isn't open yet. Your squad is kept in this browser.");
      expect(await continueSignIn("Discord", none)).toBe(SIGN_IN_NOT_OPEN);
      expect(went).toEqual([]);
    });

    test("an open provider leaves to sign in with it; the other still isn't open", async () => {
      const { went, signIn: google } = signIn(["google"]);
      expect(await continueSignIn("Google", google)).toBeNull();
      expect(await continueSignIn("Discord", google)).toBe(SIGN_IN_NOT_OPEN);
      expect(went).toEqual(["google"]);
    });

    test("a sign-in that fails says so, never silently, the squad kept", async () => {
      const error = vi.spyOn(console, "error").mockImplementation(noop);
      const { went, signIn: failing } = signIn(["discord"], true);
      expect(await continueSignIn("Discord", failing)).toBe("Couldn't sign in. Try again. Your squad is kept in this browser.");
      expect(went).toEqual(["discord"]);
      expect(error).toHaveBeenCalledOnce();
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

  test("country is filled in from where the visitor is, when it is offered", () => {
    expect(countryFrom("en-GB", COUNTRIES)).toBe("United Kingdom");
    expect(countryFrom("ko", COUNTRIES)).toBe("South Korea");
    expect(countryFrom("pt-BR", COUNTRIES)).toBe("");
    expect(countryFrom(undefined, COUNTRIES)).toBe("");
  });
});
