// @vitest-environment node
import { describe, expect, test } from "vitest";
import { firstClick, mToWon, VIEW_KEYS } from "../../parts";
import { PATHS, transfersSelling } from "../../paths";
import { BUFFS } from "../../fixtures/week3";
import { cssFile, cssRule } from "../../testing/css";
import { expectDeadlinePart, expectInOrder, html, htmlAt, text } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import { keptStorage, stubStorage } from "../../testing/storage";
import { Buffs } from "./Buffs";
import { PICTURE_PLAN, REMAKE, SOLD_PLAN, TRANSFERS_PICTURE } from "./fixtures";
import { lineupIds } from "./lineup";
import { confirmTransfers } from "./confirm";
import { NO_FILTERS } from "./list";
import { add, EMPTY_PLAN, remove, type Note, type SquadPlayer } from "./plan";
import { PlayerList } from "./PlayerList";
import { Starters } from "./Squad";
import { TransferCard } from "./TransferCard";
import { TransfersPage } from "./TransfersPage";
import { WORDS } from "./words";

const named = (name: string) => [...TRANSFERS_PICTURE.squad, ...TRANSFERS_PICTURE.players].find((p) => p.name === name)!;
const css = cssFile(import.meta.dirname, "transfers.css");
/** The shared key `×`, `↺` and `+` stand on. */
const quietKey = cssFile(import.meta.dirname, "../../parts/controls/QuietKey.css");
/** One part of the page's markup, from a class to the next. */
const between = (page: string, from: string, to: string) => page.slice(page.indexOf(from), page.indexOf(to, page.indexOf(from)));

describe("a player bought (approved/transfers/, What binds 1 to 6)", () => {
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} />);
  const page = html(<TransfersPage {...TRANSFERS_PICTURE} />);

  test("the head: the page's name, the week, a link to Price changes (spec/12-pages.md:160; TR-070), then the deadline and its countdown", () => {
    expectInOrder(out, ["Transfers", "Week 4", "Price changes ›", "Deadline Wed 7:45am", "3d 19h 35m"]);
    expect(page).toMatch(new RegExp(`href="${PATHS.priceChanges}"[^>]*>Price changes`));
    expect(page).toContain("deadline-head--wide");
  });

  test("no Rift and no view switch (Craig, 24 Dec 2026), and no hangul", () => {
    expect(page).not.toMatch(/class="rift|view-toggle/);
    expect(out).not.toMatch(/Rift view|List view|Card view/);
    expect(out).not.toMatch(/[\uac00-\ud7a3]/);
  });

  test("the money over the squad: Bank, Free transfers and Cost, all ink", () => {
    expectInOrder(out, ["Bank₩5.5m", "Free transfers0", "Cost−6 pts", "Top"]);
    expect(between(page, "transfers__money", "transfers__slots")).not.toMatch(/rise|fall|transfers__money-over/);
  });

  test("the seven starters by slot, then the bench's two in order; each its role, team and name, both of the week's series, its price and ×", () => {
    expectInOrder(out, [
      "TopHLE ZeusWed v DKSat v NS₩14.0m",
      "JungleGEN Canyon",
      "MidT1 Faker",
      "BotGEN Ruler",
      "SupportHLE Delight",
      "Flex · TopNS KingenThu v DNSSat v HLE₩6.5m",
      "CoachT1 kkOma",
      "Bench",
      "1 · MidKT BddWed v T1Fri v DK₩5.0m",
      "2 · JungleKT Cuzz",
      "Players",
    ]);
    expect(page.match(/class="starter-slot /g)).toHaveLength(9);
    expect(page.match(/starter-slot--bench/g)).toHaveLength(2);
    expect(page).toContain('aria-label="Sell Zeus"');
  });

  test("the bought player's slot carries the ink bar, the only one that does, and nothing on it is green", () => {
    expect(page.match(/starter-slot--marked/g)).toHaveLength(1);
    expect(page).toMatch(/starter-slot--marked[^>]*>(?:(?!class="starter-slot ).)*Kingen/);
    expect(between(page, "transfers__slots", "transfers__players")).not.toMatch(/class="(rise|fall)/);
  });

  test("the list at the right: its name, the search, the roles in words, Sort and Team, then rows by role, each with price, points, owned, both opponents and +", () => {
    expectInOrder(out, ["Players", "All roles", "Top", "Jungle", "Mid", "Bot", "Support", "Coach", "SortPoints", "TeamAll", "Top", "KT PerfecT₩7.0m27 pts3% ownedv T1, DK", "Jungle", "Mid", "GEN Chovy"]);
    expect(page).toContain('placeholder="Search a player"');
    expect(page).toMatch(/class="transfers__note" role="status"><\/p>/);
  });

  test("your own players are left out of the list, and nothing there carries a price arrow", () => {
    expect(page).not.toContain('aria-label="Buy Kingen"');
    expect(page).not.toContain('aria-label="Buy Zeus"');
    expect(between(page, "transfers__players", "transfers__under")).not.toMatch(/class="(rise|fall)"/);
  });

  test("the card under the squad shows the player just bought: his price and its last move, ranks among his role, the six figures two to a row, last and next three, × Sell and Full card", () => {
    expectInOrder(between(out, "KRX Joker", "Your transfers"), [
      "NS Kingen",
      "Top",
      "₩6.5m",
      "₩0.1m",
      "Among 10 tops",
      "Season points246th",
      "Owned3%5th",
      "Kills per game2.3",
      "Gold lead at 155 of 13",
      "Deaths per game1.4",
      "Solo kills6",
      "Assists per game2.5",
      "First blood1",
      "Last 3 series",
      "BRO4",
      "DK2",
      "KRX6",
      "Next 3 series",
      "DNSThu",
      "HLESat",
      "KRXWed",
      "Sell",
      "Full card ›",
    ]);
    expect(out).not.toContain("› ›");
    expect(out).not.toMatch(/Form\b/);
  });

  test("Your transfers beside the card: the swap with each team and price, and its hit", () => {
    expectInOrder(out, ["Sell", "Full card ›", "Your transfers", "DK Siwoo₩11.5m→NS Kingen₩6.5m−6 pts", "Confirmed · Week 4"]);
  });

  test("Confirmed · Week 4 under it: newest first, each player with his team, when, the cost and what it is for, Undo on the newest only", () => {
    expectInOrder(out, ["Confirmed · Week 4", "GEN Kiin→HLE Zeus", "Tue 9:10pm", "−6 pts · 1 extra transfer", "Undo", "T1 Peyz→GEN Ruler", "NS Lehends→HLE Delight", "Mon 6:02pm", "No cost"]);
    expect(out.match(/Undo/g)).toHaveLength(1);
  });

  test("the save bar at the foot: how many transfers wait, Review and confirm, and Reset set apart", () => {
    expectInOrder(out, ["Buffs", "1 transfer", "Review and confirm ›", "Reset"]);
    expect(page).toContain('class="save-bar__aside" style="width:var(--m-pick-card)"');
    expect(page).not.toMatch(/<button[^>]*disabled=""[^>]*>Review and confirm/);
    expect(page).not.toContain("transfers__reset--idle");
  });

  test("the page ends with no sponsor's slot, and every list row's player has his team's bar", () => {
    expect(out).not.toContain("Sponsor");
    expect(between(page, "transfers__list", "transfers__under").match(/team-bar/g)!.length).toBeGreaterThanOrEqual(TRANSFERS_PICTURE.players.length - 1);
  });
});

describe("a player just sold (approved/transfers/1440.png, What binds 3)", () => {
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={SOLD_PLAN} />);
  const page = html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={SOLD_PLAN} />);

  test("his slot is dashed: the slot's name, what it takes, who left, then ↺ and +; the list is Replacing him and opens on his role", () => {
    expectInOrder(out, ["Flex", "Any role", "DK Siwoo", "Coach"]);
    expect(page.match(/empty-slot--sold/g)).toHaveLength(1);
    expect(page).toContain('aria-label="Buy a Top"');
    expect(page).toContain('aria-label="Restore Siwoo"');
    expectInOrder(out, ["Replacing DK Siwoo", "All roles"]);
    expect(page).toMatch(/aria-pressed="true"[^>]*>(<svg.*?<\/svg>)?Top</);
    expect(page).not.toContain('aria-label="Buy Chovy"');
  });

  test("the bank has his price back, the draft is Siwoo → —, and Review and confirm is off with 1 player to buy", () => {
    expectInOrder(out, ["Bank₩12.0m", "Free transfers0", "Cost0"]);
    expectInOrder(out, ["Your transfers", "DK Siwoo₩11.5m→—", "1 player to buy", "Review and confirm ›"]);
    expect(page).toMatch(/<button[^>]*disabled=""[^>]*>Review and confirm/);
  });

  test("before any tap the card shows the player just sold, with Put back, and no slot or row is framed", () => {
    expectInOrder(between(out, "BFX Clear", "Your transfers"), ["DK Siwoo", "₩11.5m", "Put back", "Full card ›"]);
    expect(page).not.toMatch(/starter-slot--tapped|transfers__row--shown/);
  });

  test("a sold bench player's row says its order, takes any role, and offers him back", () => {
    const bench = { sold: { bench1: null }, replacing: "bench1" as const };
    const sold = html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={bench} />);
    expect(sold).toMatch(/starter-slot--bench[^"]* empty-slot--sold" role="group" aria-label="Bench 1, Any role, empty"/);
    expectInOrder(text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={bench} />), ["Bench", "1", "Any role", "KT Bdd", "2 · JungleKT Cuzz"]);
    expect(sold).toContain('aria-label="Restore Bdd"');
  });

  test("a sold starter's slot takes his role", () => {
    const top = { sold: { top: null }, replacing: "top" as const };
    expectInOrder(text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={top} />), ["Bank", "Top", "Top", "HLE Zeus", "Jungle"]);
  });
});

describe("a tap shows a player's card (What binds 6; Controls)", () => {
  const draw = () => TransfersPage({ ...TRANSFERS_PICTURE, initialPlan: SOLD_PLAN });
  const after = (...steps: Step[]) => html(<Stepped draw={draw} steps={steps} />);
  const tapRow: Step = (page) => given(page, PlayerList).onShow(named("PerfecT"));
  const tapSlot: Step = (page) => given(page, Starters).onShow({ slot: "mid", empty: false, player: named("Faker") as SquadPlayer });
  const card = (page: string) => between(page, 'class="transfers__card"', "transfers__stack");

  test("a list row tapped is framed and pressed, and his card has + Buy (1440-sold.png)", () => {
    const page = after(tapRow);
    expect(page).toMatch(/transfers__row transfers__row--shown"><button[^>]*aria-pressed="true"[^>]*>(?:(?!<\/button>).)*PerfecT/);
    expect(card(page)).toMatch(/PerfecT.*<\/svg> Buy</s);
    expect(page.match(/transfers__row--shown/g)).toHaveLength(1);
  });

  test("a slot tapped is framed, and his card has × Sell", () => {
    const page = after(tapSlot);
    expect(page).toMatch(/starter-slot--tapped[^>]*>(?:(?!class="starter-slot ).)*Faker/);
    expect(card(page)).toMatch(/Faker.*<\/svg> Sell</s);
  });

  test("tapped again he is let go: nothing is framed", () => {
    expect(after(tapRow, tapRow)).not.toMatch(/starter-slot--tapped|transfers__row--shown/);
  });

  test("the card's key acts on him: + Buy fills the empty slot, and the card then offers × Sell", () => {
    const tapDuDu: Step = (drawn) => given(drawn, PlayerList).onShow(named("DuDu"));
    const page = after(tapDuDu, (drawn) => given(drawn, TransferCard).onKey());
    expect(page).toContain('aria-label="Sell DuDu"');
    expect(card(page)).toMatch(/DuDu.*<\/svg> Sell</s);
  });

  test("on a phone the card is not drawn: a tapped player has the foot's one row, with the card's key, in the save bar's place, and a second tap gives the bar back", () => {
    const page = after(tapRow);
    expect(between(page, "save-bar__over", "save-bar__row")).toMatch(/PerfecT.*<\/svg> Buy</s);
    expect(cssRule(css.slice(css.indexOf("@media (max-width: 600px)")), ".transfers__card")).toContain("display: none;");
    expect(page).toContain("save-bar__row--yields");
    for (const bare of [after(tapRow, tapRow), html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={SOLD_PLAN} />)]) expect(bare).not.toMatch(/save-bar__over|save-bar__row--yields/);
  });
});

describe("four of one role fit (the Rift's tiles ran off the page)", () => {
  // Zeus at Top, Kingen in the Flex, and two more tops on the bench.
  const squad = TRANSFERS_PICTURE.squad.map((p) => (p.slot === "bench1" ? { ...named("PerfecT"), slot: p.slot } : p.slot === "bench2" ? { ...named("DuDu"), slot: p.slot } : p.slot === "flex" ? { ...named("Kingen"), slot: p.slot } : p));
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} squad={squad} initialPlan={EMPTY_PLAN} />);

  test("each stands in his own slot, one a slot: Top, the Flex and both bench rows", () => {
    expectInOrder(out, ["TopHLE Zeus", "Flex · TopNS Kingen", "1 · TopKT PerfecT", "2 · TopDNS DuDu"]);
  });

  test("the slots are a fixed five and two across and the bench two, whoever holds them, and each column can shrink", () => {
    expect(cssRule(css, ".transfers__roles-row")).toContain("grid-template-columns: repeat(5, minmax(0, 1fr));");
    expect(cssRule(css.slice(css.lastIndexOf(".transfers__apart {\n  flex")), ".transfers__apart")).toContain("grid-template-columns: repeat(2, minmax(0, 1fr));");
    expect(cssRule(css.slice(css.indexOf("@media (max-width: 1240px)")), ".transfers__slots")).toContain("grid-template-columns: repeat(5, minmax(0, 1fr)) var(--s-4) repeat(2, minmax(0, 1fr));");
    expect(cssRule(css, ".transfers__bench-rows")).toContain("grid-template-columns: repeat(2, minmax(0, 1fr));");
  });
});

test("with 1 free, a buy made while an earlier slot is still empty shows no −6, as Cost says 0", () => {
  const plan = { sold: { top: null, flex: named("Kingen") }, replacing: "top" as const };
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} rules={{ ...TRANSFERS_PICTURE.rules, freeTransfers: 1 }} initialPlan={plan} />);
  expect(out).toContain("Cost0");
  const yours = out.slice(out.indexOf(WORDS.yourTransfers), out.indexOf("Confirmed"));
  expectInOrder(yours, ["HLE Zeus₩14.0m→—", "DK Siwoo₩11.5m→NS Kingen₩6.5m"]);
  expect(yours).not.toContain("−6");
});

test("over the budget the bank is red on the flat chip (spec/12)", () => {
  const page = html(<TransfersPage {...TRANSFERS_PICTURE} rules={{ ...TRANSFERS_PICTURE.rules, bank: mToWon(-6) }} />);
  expect(page).toMatch(/class="num transfers__money-over">−₩1\.0m/);
  expect(cssRule(css, ".transfers__money dd.transfers__money-over")).toMatch(/background: var\(--chip\);\s*color: var\(--down\);/);
});

describe("the confirm sheet (approved/transfers/1440-confirm.png)", () => {
  test("Out and In, one row a transfer with each team and price, then free transfers used, cost and bank, the deadline, Back and Confirm", () => {
    const plan = { sold: { flex: named("Kingen"), bench1: named("Hype") }, replacing: null };
    const out = text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={plan} reviewing />);
    expectInOrder(out.slice(out.indexOf("Confirm your transfers")), [
      "Confirm your transfers",
      "Out",
      "In",
      "DK Siwoo ₩11.5m",
      "→",
      "NS Kingen ₩6.5m",
      "KT Bdd ₩5.0m",
      "→",
      "KRX Hype ₩5.5m",
      "Free transfers used0",
      "Cost−12 pts",
      "Bank₩0.5m → ₩5.0m",
      "Deadline Wed 7:45am",
      "Back",
      "Confirm",
    ]);
  });

  test("its Bank goes from the bank before the round to the bank after it: a ₩9.0m player sold for an ₩8.0m one adds ₩1.0m", () => {
    const squad = TRANSFERS_PICTURE.squad.map((p) => (p.slot === "flex" ? { ...p, priceWon: mToWon(9) } : p));
    const plan = { sold: { flex: { ...named("Kingen"), priceWon: mToWon(8) } }, replacing: null };
    const out = text(<TransfersPage {...TRANSFERS_PICTURE} squad={squad} initialPlan={plan} reviewing />);
    expect(out).toContain("Bank₩0.5m → ₩1.5m");
  });

  test("its deadline is the Deadline part, and it stands off the page", () => {
    const out = html(<TransfersPage {...TRANSFERS_PICTURE} reviewing />);
    expectDeadlinePart(out.slice(out.indexOf("transfers__sheet-deadline")), "Wed 7:45am");
    expect(out).toContain("modal__box--strong");
  });
});

describe("just after a deadline, while next week loads (spec/03, After a deadline; TR-420)", () => {
  test("the locked line in the save bar, and Review and confirm off even with transfers made", () => {
    const out = text(<TransfersPage {...TRANSFERS_PICTURE} shut={{ why: WORDS.loading, until: null }} />);
    expectInOrder(out, ["Buffs", WORDS.loading, "Review and confirm ›"]);
    expect(html(<TransfersPage {...TRANSFERS_PICTURE} shut={{ why: WORDS.loading, until: null }} />)).toMatch(/<button[^>]*disabled=""[^>]*>Review and confirm/);
  });
});

describe("before any change", () => {
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={EMPTY_PLAN} />);
  const page = html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={EMPTY_PLAN} />);

  test("no cost, the bank as it stands, no card and no Your transfers yet, Review and confirm off with No changes, and Reset grey", () => {
    expectInOrder(out, ["Bank₩0.5m", "Free transfers0", "Cost0", "Players", "Confirmed · Week 4", "No changes", "Review and confirm ›", "Reset"]);
    expect(page).toMatch(/<button[^>]*disabled=""[^>]*>Review and confirm/);
    expect(page).not.toContain('class="transfers__card"');
    expect(out).not.toContain(WORDS.yourTransfers);
    expect(page).toContain("transfers__reset--idle");
  });

  test("the list shows every player under All roles, coaches included", () => {
    expect(page).toMatch(/aria-pressed="true"[^>]*>(<svg.*?<\/svg>)?All roles/);
    for (const p of TRANSFERS_PICTURE.players) expect(page).toContain(`aria-label="Buy ${p.name}"`);
  });

  test("with no confirm made and no buff given, nothing stands under the squad", () => {
    expect(html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={EMPTY_PLAN} confirms={[]} buffs={undefined} />)).not.toContain("transfers__under");
  });
});

describe("once Siwoo → Kingen is confirmed (#215)", () => {
  const { squad, players, rules, confirms } = TRANSFERS_PICTURE;
  const after = confirmTransfers(squad, players, rules, [{ out: named("Siwoo").id, in: named("Kingen").id }], lineupIds(squad, PICTURE_PLAN));
  const confirm = { id: "c3", at: "2027-01-19T22:00:00Z", local: "Tue 10:00pm", moves: after.moves, hit: after.hit };
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} squad={after.squad} rules={after.rules} confirms={[confirm, ...confirms]} initialPlan={EMPTY_PLAN} />);

  test("the squad has Kingen, the bank is the new one, and nothing is left to review", () => {
    expectInOrder(out, ["Bank₩5.5m", "Free transfers0", "Cost0", "Flex · TopNS Kingen", "No changes"]);
    expect(out).not.toContain("DK Siwoo₩");
  });

  test("the swap heads Confirmed · Week 4 with each player's team, its cost and the only Undo", () => {
    expectInOrder(out, ["Confirmed · Week 4", "DK Siwoo→NS Kingen", "Tue 10:00pm", "−6 pts · 1 extra transfer", "Undo", "GEN Kiin→HLE Zeus", "T1 Peyz→GEN Ruler"]);
    expect(out.match(/Undo/g)).toHaveLength(1);
  });
});

test("confirms on different days list newest first, whatever order they come in, the latest with the only Undo", () => {
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} confirms={[...TRANSFERS_PICTURE.confirms].reverse()} />);
  expectInOrder(out, ["Confirmed · Week 4", "GEN Kiin→HLE Zeus", "Tue 9:10pm", "−6 pts · 1 extra transfer", "Undo", "T1 Peyz→GEN Ruler", "NS Lehends→HLE Delight", "Mon 6:02pm", "No cost"]);
  expect(out.match(/Undo/g)).toHaveLength(1);
});

test("a confirm that took two hits says so in the plural", () => {
  const [latest] = TRANSFERS_PICTURE.confirms;
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} confirms={[{ ...latest!, hit: 2 * TRANSFERS_PICTURE.rules.hitPoints }]} />);
  expect(out).toContain("−12 pts · 2 extra transfers");
});

describe("what the last step did, at the list's top", () => {
  const { squad, players, rules } = TRANSFERS_PICTURE;
  const list = (note: Note) =>
    html(<PlayerList {...TRANSFERS_PICTURE} plan={EMPTY_PLAN} filters={NO_FILTERS} note={note} tapped={null} onFilters={() => {}} onShow={() => {}} onBuy={() => {}} />);
  const note = (page: string) => page.slice(page.indexOf("transfers__note"), page.indexOf("</p>", page.indexOf("transfers__note")));

  test("a refused buy carries the warning triangle before its words (plate.md, States)", () => {
    const refused = note(list(add(squad, EMPTY_PLAN, players[0]!, rules)));
    expect(refused).toMatch(/warn-mark.*Sell a player first/);
  });

  test("a buy made has no triangle", () => {
    const made = note(list(add(squad, remove(squad, EMPTY_PLAN, "flex").plan, named("Kingen"), rules)));
    expect(made).toContain("Kingen added");
    expect(made).not.toContain("warn-mark");
  });
});

describe("the list", () => {
  const list = (role: (typeof NO_FILTERS)["role"]) =>
    html(<PlayerList {...TRANSFERS_PICTURE} plan={EMPTY_PLAN} filters={{ ...NO_FILTERS, role }} note={null} tapped={null} onFilters={() => {}} onShow={() => {}} onBuy={() => {}} />);

  test("under All roles each role heads its own rows; with one role chosen there is no head", () => {
    expect(list(NO_FILTERS.role).match(/transfers__group-role/g)).toHaveLength(6);
    expect(list("mid")).not.toContain("transfers__group-role");
  });

  test("on a phone the search and the role filter stay under the window's top while the list scrolls; on a desk only the note sticks", () => {
    const phone = css.slice(css.indexOf("@media (max-width: 600px)"));
    expect(cssRule(phone, ".transfers__pin")).toMatch(/position: sticky;\s*top: 0;/);
    expect(cssRule(css, ".transfers__pin")).toContain("display: contents;");
    expect(cssRule(css, ".transfers__note")).toContain("position: sticky;");
    expect(list("mid")).toMatch(/transfers__pin">.*transfers__search.*transfers__roles.*<\/div><div class="transfers__tools"/s);
  });

  test("on a desk the rows scroll beside the squad, so the band under both stays in reach; from one column down they run with the page", () => {
    const rows = ".transfers__players > .transfers__rows";
    expect(cssRule(css, rows)).toMatch(/min-height: 0;[\s\S]*overflow-y: auto;/);
    expect(css.slice(css.indexOf("@media (max-width: 1240px)"))).toContain(`${rows} {\n    max-height: none;\n    overflow-y: visible;`);
    expect(list("mid")).toMatch(/transfers__tools".*class="transfers__rows">.*transfers__list/s);
  });

  test("on a desk no key is drawn under 24, so none needs a grown hit area: ×, ↺ and + are a row wide, a role's cell and a row's own key 44 high or more", () => {
    expect(cssRule(quietKey, ".quiet-key")).toMatch(/width: var\(--m-quiet-key\);\s*height: var\(--m-quiet-key\);/);
    expect(cssRule(css, ".transfers__role")).toContain("height: var(--m-target-phone);");
    expect(cssRule(css, ".transfers__row")).toContain("height: var(--m-transfers-row);");
    expect(cssRule(css, ".transfers__who")).toContain("height: 100%;");
    expect(html(<TransfersPage {...TRANSFERS_PICTURE} />)).not.toMatch(/transfers__[a-z-]+ hit-target/);
  });

  test("a phone's keys are 44 each way: ×, ↺ and + on a slot, + on a row, a role's cell, Sort and Team", () => {
    const phone = css.slice(css.indexOf("@media (max-width: 600px)"));
    expect(cssRule(quietKey.slice(quietKey.indexOf("@media (max-width: 600px)")), ".quiet-key,\n  .quiet-key--slot")).toMatch(/width: var\(--m-target-phone\);\s*height: var\(--m-target-phone\);/);
    expect(cssRule(phone, ".transfers__roles")).toContain("repeat(6, minmax(var(--m-target-phone), 1fr))");
    expect(cssRule(css, ".transfers__tool")).toContain("height: var(--m-target-phone);");
  });
});

describe("the words read on the ground (plate, Colour)", () => {
  const rule = (file: string, selector: string) => cssRule(cssFile(import.meta.dirname, file), selector);

  test("a row's name is a bare key in --ink, never a key's default dark", () => {
    expect(html(<TransfersPage {...TRANSFERS_PICTURE} />)).toMatch(/<button type="button" class="transfers__who key-bare"/);
    expect(rule("../../theme/base.css", ".key-bare")).toContain("color: var(--ink);");
  });

  test("Search a player is --ink on --ground, its placeholder --quiet", () => {
    const search = cssRule(css, ".transfers__search");
    expect(search).toContain("color: var(--ink);");
    expect(search).toContain("background: var(--ground) fixed;");
    expect(rule("../../theme/base.css", `input[type="search"]::placeholder`)).toContain("color: var(--quiet);");
  });

  test("×, + and ↺ are ink on the quiet key", () => {
    expect(cssRule(quietKey, ".quiet-key")).toMatch(/background: var\(--bar\);[\s\S]*color: var\(--ink\);/);
  });
});

describe("the buffs (spec/06; What binds 16 and 17)", () => {
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} />);

  test("Remake is the page's one buff, a row with its state and Play; none of Pick Team's is here, nor Limitless yet", () => {
    expectInOrder(out, ["Buffs", "Remake", "Available", "Play"]);
    for (const buff of [...BUFFS.filter((name) => name !== REMAKE.name), "Limitless"]) expect(out).not.toContain(buff);
  });

  test("Play asks first: what it does, what the week's cost becomes, that it can't be undone, then Back and Play", () => {
    const asked = text(<TransfersPage {...TRANSFERS_PICTURE} asking={REMAKE.name} />);
    expectInOrder(asked, ["Play Remake?", "Free, unlimited transfers this week", "Week 4 cost−6 pts → 0", "You can't undo this", "Back", "Play"]);
    expect(out).not.toContain("Play Remake?");
  });

  test("with no hit confirmed this week the sheet names no cost", () => {
    const free = TRANSFERS_PICTURE.confirms.map((c) => ({ ...c, hit: 0 }));
    expect(text(<TransfersPage {...TRANSFERS_PICTURE} confirms={free} asking={REMAKE.name} />)).not.toContain("Week 4 cost");
  });

  test("the sheet's Play plays it by name", () => {
    const played: string[] = [];
    const draw = () => TransfersPage({ ...TRANSFERS_PICTURE, asking: REMAKE.name, onPlayBuff: async (name) => (played.push(name), { saved: true }) });
    html(<Stepped draw={draw} steps={[(page) => given(page, Buffs).onPlay(REMAKE.name)]} />);
    expect(played).toEqual([REMAKE.name]);
  });

  test("played, it is on for the week with no way back; in a week already unlimited it is greyed, and says why", () => {
    const on = text(<TransfersPage {...TRANSFERS_PICTURE} buffs={[{ ...REMAKE, state: { kind: "on" } }]} />);
    expectInOrder(on, ["Remake", "On this week"]);
    expect(on.slice(on.indexOf("Buffs"))).not.toMatch(/Cancel|Play/);
    const off = text(<TransfersPage {...TRANSFERS_PICTURE} buffs={[{ ...REMAKE, state: { kind: "unavailable", why: WORDS.alreadyUnlimited } }]} />);
    expect(off).toContain(WORDS.alreadyUnlimited);
    expect(off.slice(off.indexOf("Buffs"), off.indexOf("Review"))).not.toContain("Play");
  });

  test("a page given no buffs draws none", () => {
    expect(text(<TransfersPage {...TRANSFERS_PICTURE} buffs={undefined} />)).not.toContain("Buffs");
  });

  test("the made-up week opens the sheet, and Remake played, from their dev states", async () => {
    expect(await htmlAt(`${PATHS.transfers}?state=ask-remake`)).toContain("Play Remake?");
    const played = await htmlAt(`${PATHS.transfers}?state=remake`);
    expect(played).toContain("On this week");
    expect(played).toMatch(/Free transfers<\/dt><dd class="num">Unlimited/);
  });
});

test("a view kept for another page, or from when Transfers had two, changes nothing: the slots, and the kept views left alone (TR-044; Craig, 24 Dec 2026)", async () => {
  const fresh = await htmlAt(PATHS.transfers);
  expect(fresh.match(/class="starter-slot /g)).toHaveLength(9);
  /** Where a browser still holds the view it last chose on Transfers. */
  const oldKey = "flol.transfersView";
  const kept = keptStorage({ [VIEW_KEYS.board]: "Card view", [oldKey]: "List view" });
  stubStorage(kept);
  expect(await htmlAt(PATHS.transfers)).toBe(fresh);
  expect([kept.getItem(VIEW_KEYS.board), kept.getItem(oldKey)]).toEqual(["Card view", "List view"]);
});

test("arriving from a player card's Sell, his slot is sold, whatever slot he stands in", async () => {
  expect(await htmlAt(transfersSelling("faker"))).toContain('aria-label="Restore Faker"');
  expect(await htmlAt(transfersSelling("bdd"))).toContain('aria-label="Restore Bdd"');
  expect(await htmlAt(transfersSelling("nobody"))).not.toContain("empty-slot--sold");
});

test("a double click acts once: its second click is dropped, so × Sell can't turn into + Buy and buy him back; a keyboard press acts", () => {
  let n = 0;
  const click = firstClick(() => n++);
  click({ detail: 1 });
  click({ detail: 2 });
  click({ detail: 3 });
  click({ detail: 0 });
  expect(n).toBe(2);
});
