// @vitest-environment node
import { newCaptains } from "./lineup";
import { describe, expect, test } from "vitest";
import { ALREADY_UNLIMITED, firstClick, mToWon, SideOver, VIEW_KEYS } from "../../parts";
import { PATHS, transfersSelling } from "../../paths";
import { BUFFS, REMAKE } from "../../fixtures/week3";
import { cssFile, cssRule } from "../../testing/css";
import { expectDeadlinePart, expectInOrder, html, htmlAt, plain, text } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import { keptStorage, stubStorage } from "../../testing/storage";
import { Buffs } from "./Buffs";
import { FIVE_PLAN, LIMITLESS, PICTURE_PLAN, SOLD_PLAN, THREE_PLAN, TRANSFERS_PICTURE } from "./fixtures";
import { captainMoves, lineupIds } from "./lineup";
import { confirmTransfers } from "./confirm";
import { listRows, NO_FILTERS } from "./list";
import { add, EMPTY_PLAN, moves, remove, type Plan, type SquadPlayer } from "./plan";
import { PlayerList } from "./PlayerList";
import { Squad } from "./Squad";
import { Foot } from "./Foot";
import { JustDone } from "./JustDone";
import { TransferCard } from "./TransferCard";
import { TransfersPage } from "./TransfersPage";
import { WORDS } from "./words";

const named = (name: string) => [...TRANSFERS_PICTURE.squad, ...TRANSFERS_PICTURE.players].find((p) => p.name === name)!;
const css = cssFile(import.meta.dirname, "transfers.css");
/** The shared key `×`, `↺` and `+` stand on. */
const roleStrip = cssFile(import.meta.dirname, "../../rift/RoleStrip.css");
const table = cssFile(import.meta.dirname, "../../rift/PlayerTable.css");
const pickerKey = cssFile(import.meta.dirname, "../../parts/controls/PickerKey.css");
const quietKey = cssFile(import.meta.dirname, "../../parts/controls/QuietKey.css");
/** One part of the page's markup, from a class to the next; both must be on it, so a renamed class can't leave a check with nothing to read. */
const between = (page: string, from: string, to: string) => {
  const start = page.indexOf(from);
  const end = page.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error(`The page has no ${start < 0 ? from : to}`);
  return page.slice(start, end);
};

/** A player's row in the list. */
const listRow = (page: string, name: string) => {
  const row = page.slice(page.indexOf('class="player-table ')).match(/<li class="player-table__row.*?<\/li>/gs)!.find((li) => li.includes(`>${name}<`));
  if (!row) throw new Error(`${name} is not in the list`);
  return row;
};

describe("a player bought (approved/transfers/, What binds 1 to 6 and 14)", () => {
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} />);
  const page = html(<TransfersPage {...TRANSFERS_PICTURE} />);

  test("the head: the page's name, the week, a link to Price changes (spec/12-pages.md:160; TR-070), then the deadline and its countdown", () => {
    expectInOrder(out, ["Transfers", "Week 4", "Price changes ›", "Deadline Wed 20 Jan 7:45am", "3d 19h 35m"]);
    expect(page).toMatch(new RegExp(`href="${PATHS.priceChanges}"[^>]*>Price changes`));
    expect(page).toContain("deadline-head--wide");
  });

  test("no Rift and no view switch (Craig, 24 Dec 2026), and no hangul", () => {
    expect(page).not.toMatch(/class="rift|view-toggle/);
    expect(out).not.toMatch(/Rift view|List view|Card view/);
    expect(out).not.toMatch(/[\uac00-\ud7a3]/);
  });

  test("the money over the squad: Budget, Free transfers and Cost to confirm, all ink, then the buffs", () => {
    expectInOrder(out, ["Budget₩5.5m", "Free transfers0", "Cost to confirm−6 pts", "Buffs", "Remake", "Top"]);
    expect(between(page, "transfers__money", "transfers__squad")).not.toMatch(/rise|fall|transfers__over/);
  });

  test("the seven starters by slot, then the bench's two in order; under the columns' heads, in the player list's order: each its role, team and name, the week's series by day, price, season points, and ×", () => {
    expectInOrder(out, [
      "Week 4PricePoints",
      "TopHLE Zeus20/01 v DK · 23/01 v NS₩14.0m44 pts",
      "JungleGEN Canyon",
      "MidT1 Faker",
      "BotGEN Ruler",
      "SupportHLE Delight",
      "Flex · TopNS KingenBuying for Siwoo21/01 v DNS · 23/01 v HLE₩6.5m24 pts",
      "CoachT1 kkOma",
      "Bench",
      "1 · MidKT Bdd20/01 v T1 · 22/01 v DK₩5.0m22 pts",
      "2 · JungleKT Cuzz",
      "Players",
    ]);
    expect(page.match(/id="transfers-[a-z0-9]+" class="squad-table__row/g)).toHaveLength(9);
    expect(page).toContain('aria-label="Sell Zeus"');
  });

  test("the bought player's row says Buying, and who he is for; no other does, and nothing in the squad is green", () => {
    expect(page.match(/class="squad-table__chip"/g)).toHaveLength(1);
    expect(page.match(/squad-table__row--fresh/g)).toHaveLength(1);
    expect(between(page, "squad-table__row--fresh", "transfers-coach")).toContain("Kingen");
    expect(page).toMatch(/class="squad-table__chip">Buying for Siwoo/);
    expect(between(page, 'class="squad-table transfers__squad"', "transfers__side")).not.toMatch(/class="(rise|fall)/);
  });

  test("the list at the right: its name, the search, the roles in words, Sort and Team, the columns' heads, then rows by role, each with price, points, owned, both opponents and +; no form (Craig, 27 Dec 2026)", () => {
    expectInOrder(out, ["Players", "All roles", "Top", "Jungle", "Mid", "Bot", "Support", "Coach", "SortPoints", "TeamAll", "PlayerWeek 4PricePointsOwned", "Top", "KT PerfecT ₩7.0m 27 pts 3% owned 20/01 v T1 · 22/01 v DK", "Jungle", "Mid", "GEN Chovy"]);
    expect(page).toContain('placeholder="Search a player"');
  });

  test("your own players stay in the list with × for +, the one just bought too, and nothing there carries a price arrow", () => {
    for (const name of ["Kingen", "Zeus"]) {
      expect(page).not.toContain(`aria-label="Buy ${name}"`);
      expect(listRow(page, name)).toContain(`aria-label="Sell ${name}"`);
    }
    expect(between(page, 'class="player-table ', "transfers__under")).not.toMatch(/class="(rise|fall)"/);
  });

  test("no card is open before a tap; the player just bought, tapped, has his price and its last move with nothing paid yet, his owned and next 3, the week after's past a dot", () => {
    expect(page).not.toContain('class="transfers__card"');
    const tapped = html(<Stepped draw={() => TransfersPage(TRANSFERS_PICTURE)} steps={[(drawn) => given(drawn, Squad).onShow({ slot: "flex", empty: false, player: named("Kingen") })]} />);
    const card = between(tapped, 'class="transfers__card"', "squad-table__bench");
    expect(card.replace(/<[^>]*>/g, "").replace(/\s+/g, " ")).toMatch(/Price₩6\.5m.*₩0\.1m.*Owned3%Next 3DNS, HLE · KRX.*Full card ›.*Sell/);
    expect(out).not.toMatch(/› ›|Among|Season points|Last 3|Gold lead/);
  });

  test("the foot lists the swap under Not confirmed, its key says to review it, and Reset is set apart (What binds 6)", () => {
    expectInOrder(out, ["Confirmed", "Review 1 transfer ›", "Not confirmed", "OutDK Siwoo₩11.5mInNS Kingen₩6.5m", "Reset"]);
    expect(page).not.toMatch(/<button[^>]*disabled=""[^>]*>Review 1 transfer/);
    expect(page).not.toContain("transfers__reset--idle");
  });

  test("Confirmed is shut on its band, which says the week's transfers and cost; in it, newest first, each player with his team, when, the cost and what it is for, Undo on the newest only", () => {
    expectInOrder(out, ["Confirmed 3 transfers · −6 pts", "GEN Kiin→HLE Zeus", "Tue 19 Jan 9:10pm", "−6 pts · 1 extra transfer", "Undo", "T1 Peyz→GEN Ruler", "NS Lehends→HLE Delight", "Mon 18 Jan 6:02pm", "No cost"]);
    expect(page).toMatch(/class="fold__key key-bare" aria-expanded="false" aria-controls="([^"]+)".*<div id="\1" hidden="">/s);
    expect(out.match(/Undo/g)).toHaveLength(1);
  });

  test("the page ends with no sponsor's slot, and every list row's player has his team's bar", () => {
    expect(out).not.toContain("Sponsor");
    expect(between(page, "squad-table__list", "transfers__under").match(/team-bar/g)!.length).toBeGreaterThanOrEqual(TRANSFERS_PICTURE.players.length - 1);
  });
});

describe("a player just sold (approved/transfers/1440-sold.png, What binds 3, 9 and 10)", () => {
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={SOLD_PLAN} />);
  const page = html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={SOLD_PLAN} />);

  test("his row is dashed: his place, who is going, Selling, then Put back; the list is Replacing him, his own figures first, on All roles as he was the Flex", () => {
    expectInOrder(out, ["Flex · Top", "DK Siwoo", "Selling", "Put back", "Coach"]);
    expect(page.match(/squad-table__row--sold/g)).toHaveLength(1);
    expect(page).toContain('aria-label="Buy a player"');
    expect(page).toContain('aria-label="Put back Siwoo"');
    expectInOrder(out, ["Replacing", "DK SiwooNot starting 20/01₩11.5m27 pts 12% owned", "Put back", "All roles"]);
    expect(page).toMatch(/aria-pressed="true"[^>]*>(<svg.*?<\/svg>)?All roles</);
  });

  test("the bank has his price back, and the foot says he is going for nobody yet: its key and Choose both lead to the list", () => {
    expectInOrder(out, ["Budget₩12.0m", "Free transfers0", "Cost to confirm0"]);
    expectInOrder(out, ["Choose a player ›", "Not confirmed", "OutDK Siwoo₩11.5mInChoose", "Reset"]);
    expect(out).not.toMatch(/Review \d/);
  });

  test("with no free transfer left the next buy's cost is said before it is made; with one, or in an unlimited week, it is not", () => {
    expect(out).toContain("No free transfers left. The next buy costs −6 pts");
    for (const rules of [{ freeTransfers: 1 }, { unlimited: true }]) {
      expect(text(<TransfersPage {...TRANSFERS_PICTURE} rules={{ ...TRANSFERS_PICTURE.rules, ...rules }} initialPlan={SOLD_PLAN} />)).not.toContain("The next buy costs");
    }
  });

  test("a player over the team cap says so on his row before he is tried, and one dearer than the bank carries the triangle; no row says either while nobody is sold", () => {
    expect(page).toMatch(/PerfecT(?:(?!<\/li>).)*warning--small(?:(?!<\/li>).)*Max 2 from KT/s);
    const poor = html(<TransfersPage {...TRANSFERS_PICTURE} rules={{ ...TRANSFERS_PICTURE.rules, bank: mToWon(-5.2) }} initialPlan={SOLD_PLAN} />);
    expect(poor).toMatch(/Kingen(?:(?!<\/li>).)*warning--figure(?:(?!<\/li>).)*₩6\.5m/s);
    expect(poor).not.toMatch(/DuDu(?:(?!<\/li>).)*warning--figure/s);
    expect(html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={EMPTY_PLAN} />)).not.toMatch(/class="warning[ "]/);
  });

  test("his row is framed as the one being filled; no other is, and no card is open", () => {
    expect(page).toMatch(/id="transfers-flex" class="squad-table__row squad-table__row--sold squad-table__row--shown"/);
    expect(page.match(/squad-table__row--shown/g)).toHaveLength(1);
    expect(page).not.toContain('class="transfers__card"');
  });

  test("a sold bench player's row says its order and offers him back", () => {
    const bench = { sold: { bench1: null }, replacing: "bench1" as const };
    const sold = html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={bench} />);
    expect(sold).toMatch(/id="transfers-bench1" class="squad-table__row squad-table__row--sold/);
    expectInOrder(text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={bench} />), ["Bench", "1 · Mid", "KT Bdd", "Selling", "Put back", "2 · JungleKT Cuzz"]);
    expect(sold).toContain('aria-label="Put back Bdd"');
  });

  test("the key names a role only where the squad needs it, the coach's too, and counts them once two are open", () => {
    const key = (sold: Plan["sold"], replacing: Plan["replacing"]) => text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={{ sold, replacing }} />);
    expect(key({ bot: null }, "bot")).toContain("Choose a Bot ›");
    // Siwoo in the Flex is a Top, so anyone may come in for Zeus.
    expect(key({ top: null }, "top")).toContain("Choose a player ›");
    // Zeus went for a Mid, so with Siwoo gone too it has to be a Top.
    expect(key({ top: named("Chovy"), flex: null }, "flex")).toContain("Choose a Top ›");
    expect(key({ coach: null }, "coach")).toContain("Choose a Coach ›");
    expect(key({ bench1: null }, "bench1")).toContain("Choose a player ›");
    expect(key({ top: null, mid: null }, "mid")).toContain("Choose 2 players ›");
  });
});

describe("a tap shows a player's card (What binds 14; Controls)", () => {
  const draw = () => TransfersPage({ ...TRANSFERS_PICTURE, initialPlan: SOLD_PLAN });
  const after = (...steps: Step[]) => html(<Stepped draw={draw} steps={steps} />);
  const tapRow: Step = (page) => given(page, PlayerList).onShow(named("PerfecT"));
  const tapSlot: Step = (page) => given(page, Squad).onShow({ slot: "mid", empty: false, player: named("Faker") as SquadPlayer });
  /** The one card open, and no more than one. */
  const card = (page: string) => {
    expect(page.match(/class="transfers__card"/g)).toHaveLength(1);
    return between(page, 'class="transfers__card"', "</section>");
  };

  test("a list row tapped is framed and his card opens under it, with + Buy", () => {
    const page = after(tapRow);
    expect(page).toMatch(/player-table__row player-table__row--shown"><button[^>]*aria-expanded="true"[^>]*>(?:(?!<\/button>).)*PerfecT(?:(?!<\/li>).)*class="transfers__card"/);
    expect(card(page)).toMatch(/aria-label="KT PerfecT".*<\/svg> Buy</s);
  });

  test("one of yours says what he sells for, what he cost and his price now, half his rise kept (spec/02, Selling); a player to buy says his price alone", () => {
    const words = (page: string) => card(page).replace(/<[^>]*>/g, "");
    expect(words(after(tapSlot))).toMatch(/Sells for₩18\.5mPaid₩18\.2mPrice now₩18\.8m/);
    expect(words(after(tapRow))).toMatch(/Price₩7\.0m/);
    expect(words(after(tapRow))).not.toMatch(/Sells for|Paid|Price now/);
  });

  test("on a phone the foot says what one of yours sells for and cost, and nothing of a player to buy", () => {
    const foot = (page: string) => between(page, "save-bar__over", "save-bar__row").replace(/<[^>]*>/g, "");
    expect(foot(after(tapSlot))).toContain("Sells ₩18.5mPaid ₩18.2m");
    expect(foot(after(tapRow))).not.toMatch(/Sells|Paid/);
  });

  test("one of yours tapped is framed and his card opens under his row, with × Sell", () => {
    const page = after(tapSlot);
    expect(page).toMatch(/id="transfers-mid" class="squad-table__row squad-table__row--shown">(?:(?!<\/li>).)*Faker(?:(?!<\/li>).)*class="transfers__card"/);
    expect(card(page)).toMatch(/aria-label="T1 Faker".*Sells for.*Paid.*Price now.*Owned.*<\/svg> Sell</s);
    expect(card(page)).not.toContain("Form");
  });

  test("tapped again his card shuts: no row is framed but the one being filled", () => {
    for (const twice of [after(tapRow, tapRow), after(tapSlot, tapSlot)]) {
      expect(twice).not.toContain('class="transfers__card"');
      expect(twice.match(/squad-table__row--shown/g)).toHaveLength(1);
    }
  });

  test("the card's key acts on him and shuts it: + Buy fills the empty slot", () => {
    const tapDuDu: Step = (drawn) => given(drawn, PlayerList).onShow(named("DuDu"));
    const page = after(tapDuDu, (drawn) => given(given(drawn, PlayerList).cardOf(named("DuDu")), TransferCard).onKey());
    expect(page).toContain('aria-label="Sell DuDu"');
    expect(page).not.toContain('class="transfers__card"');
  });

  test("arriving from a player card's Buy, his row is open in the list", () => {
    const arriving = { ...TRANSFERS_PICTURE, initialPlan: EMPTY_PLAN, picked: named("PerfecT").id };
    expect(card(html(<TransfersPage {...arriving} />))).toContain('aria-label="KT PerfecT"');
    let open: boolean[] = [];
    html(<Stepped draw={() => { const drawn = TransfersPage(arriving); open = [...open, given(drawn, SideOver).open]; return drawn; }} steps={[(drawn) => given(drawn, SideOver).onClose()]} />);
    expect([open[0], open.at(-1)]).toEqual([true, false]);
  });

  test("on a phone the card is not drawn: a tapped player has the foot's one row, with the card's key, in the save bar's place, and a second tap gives the bar back", () => {
    const page = after(tapRow);
    expect(between(page, "save-bar__over", "save-bar__row ")).toMatch(/PerfecT.*<\/svg> Buy</s);
    expect(cssRule(css.slice(css.indexOf("@media (max-width: 600px)")), ".transfers__card")).toContain("display: none;");
    expect(page).toContain("save-bar__row--yields");
    for (const bare of [after(tapRow, tapRow), html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={SOLD_PLAN} />)]) expect(bare).not.toMatch(/save-bar__over|save-bar__row--yields/);
  });
});

test("Reset with someone sold puts the list back on All roles, as Put back does (What binds 11)", () => {
  const role = (steps: Step[]) => {
    let last: string | null | undefined;
    html(<Stepped draw={() => { const drawn = TransfersPage({ ...TRANSFERS_PICTURE, initialPlan: EMPTY_PLAN }); last = given(drawn, PlayerList).filters.role; return drawn; }} steps={steps} />);
    return last;
  };
  const sell: Step = (drawn) => given(drawn, Squad).onSell("jng");
  const reset: Step = (drawn) => given(given(drawn, Foot).reset, "button").onClick!({} as never);
  expect(role([sell])).toBe("jng");
  expect(role([sell, reset])).toBeNull();
});

test("each empty place in the foot has the icon of the role only it can take, and `+` where any will do, however many are empty (What binds 6)", () => {
  const plate = (page: string, name: string) => page.match(/<li class="transfers__swap.*?<\/li>/gs)!.find((li) => li.includes(`>${name}<`))!;
  const page = html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={{ sold: { coach: null, flex: null }, replacing: "flex" }} />);
  const mark = (name: string) => plate(page, name).match(/transfers__swap-shirt--none">(.*?)<\/span>/s)![1];
  expect(mark("kkOma")).toContain("role-icon");
  expect(mark("Siwoo")).not.toContain("role-icon");
});

describe("four of one role fit (the Rift's tiles ran off the page)", () => {
  // Zeus at Top, Kingen in the Flex, and two more tops on the bench.
  const squad = TRANSFERS_PICTURE.squad.map((p) => (p.slot === "bench1" ? { ...named("PerfecT"), slot: p.slot } : p.slot === "bench2" ? { ...named("DuDu"), slot: p.slot } : p.slot === "flex" ? { ...named("Kingen"), slot: p.slot } : p));
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} squad={squad} initialPlan={EMPTY_PLAN} />);

  test("each stands in his own slot, one a slot: Top, the Flex and both bench rows", () => {
    expectInOrder(out, ["TopHLE Zeus", "Flex · TopNS Kingen", "1 · TopKT PerfecT", "2 · TopDNS DuDu"]);
  });
});

test("with 1 free, a buy made while another slot is still empty costs nothing yet, and the next one is said to", () => {
  const plan = { sold: { top: null, flex: named("Kingen") }, replacing: "top" as const };
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} rules={{ ...TRANSFERS_PICTURE.rules, freeTransfers: 1 }} initialPlan={plan} />);
  expectInOrder(out, ["Cost to confirm0", "The next buy costs −6 pts", "Choose a player ›", "OutHLE Zeus₩14.0mInChoose", "OutDK Siwoo₩11.5mInNS Kingen₩6.5m"]);
});

test("past three swaps the foot's band counts them, with the money, and opens on them (What binds 6)", () => {
  const plan = { sold: { top: null, jng: null, mid: null, bot: null }, replacing: "bot" as const };
  const page = html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={plan} />);
  expect(page).toMatch(/<div id="([^"]+)" hidden="" class="transfers__tray">.*aria-expanded="false" aria-controls="\1"/s);
  expectInOrder(text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={plan} />), ["Not confirmed · 4", "Budget", "Choose 4 players ›"]);
  expect(page).not.toContain("save-bar__waiting");
});

test("over the budget the bank is red on the flat chip (spec/12), and by how much stands beside the key, which is off, and in the list", () => {
  const over = { ...TRANSFERS_PICTURE, rules: { ...TRANSFERS_PICTURE.rules, bank: mToWon(-6) } };
  const page = html(<TransfersPage {...over} />);
  expect(page).toMatch(/class="num bank-figure--over">−₩1\.0m/);
  expect(cssRule(cssFile(import.meta.dirname, "../../parts/display/BankFigure.css"), ".bank-figure--over")).toMatch(/background: var\(--chip\);\s*color: var\(--down\);/);
  expect(page).toMatch(/save-bar__count"><p class="warning" role="alert">.*?Over budget by ₩1\.0m/s);
  expect(page).toMatch(/<button[^>]*disabled=""[^>]*>Review 1 transfer/);
  expect(text(<TransfersPage {...over} />).match(/Over budget by ₩1\.0m/g)).toHaveLength(2);
});

describe("the confirm window (approved/transfers/1440-confirm.png; What binds 16)", () => {
  test("the region, the week and its deadline, each transfer Out and In with his role and price, then the cost, free transfers and budget, Back and Confirm", () => {
    const plan = { sold: { flex: named("Kingen"), bench1: named("Hype") }, replacing: null };
    const out = text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={plan} reviewing />);
    expectInOrder(out.slice(out.indexOf("Confirm your transfers")), [
      "Confirm your transfers",
      "LCK",
      "Week 4",
      "Deadline Wed 20 Jan 7:45am",
      "Out",
      "Flex",
      "DK Siwoo₩11.5m",
      "→",
      "In",
      "Top",
      "NS Kingen₩6.5m",
      "Out",
      "KT Bdd₩5.0m",
      "→",
      "In",
      "KRX Hype₩5.5m",
      "Cost−12 pts2 extra transfers",
      "Free transfers0",
      "Budget₩5.0mwas ₩0.5m",
      "Back",
      "Confirm 2 transfers",
    ]);
  });

  test("transfers stand in the lineup's order, whatever order they were made in, and four or more are a slim row each under one Out and In", () => {
    const sheet = (plan: Plan) => html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={plan} reviewing />).split("Confirm your transfers").at(-1)!;
    const three = sheet(THREE_PLAN);
    expectInOrder(three, ["Faker", "ShowMaker", "Delight", "Pollu", "Siwoo", "Kingen"]);
    expect(three).not.toContain("transfers__trades--slim");
    expect(sheet(FIVE_PLAN)).toMatch(/transfers__trade-heads.*transfers__trades--slim/s);
  });

  test("free transfers go from what you have to what is left", () => {
    const rules = { ...TRANSFERS_PICTURE.rules, freeTransfers: 2 };
    expect(text(<TransfersPage {...TRANSFERS_PICTURE} rules={rules} initialPlan={THREE_PLAN} reviewing />)).toContain("Cost−6 pts1 extra transferFree transfers2 → 0");
  });

  test("its Budget goes from the bank before the round to the bank after it: a ₩9.0m player sold for an ₩8.0m one adds ₩1.0m", () => {
    const squad = TRANSFERS_PICTURE.squad.map((p) => (p.slot === "flex" ? { ...p, priceWon: mToWon(9) } : p));
    const plan = { sold: { flex: { ...named("Kingen"), priceWon: mToWon(8) } }, replacing: null };
    const out = text(<TransfersPage {...TRANSFERS_PICTURE} squad={squad} initialPlan={plan} reviewing />);
    expect(out).toContain("Budget₩1.5mwas ₩0.5m");
  });

  test("a Captain sold: it says whose C goes to whom, and nothing where he is kept (spec/04)", () => {
    const { squad, players } = TRANSFERS_PICTURE;
    const captain = squad.find((p) => p.mark)!;
    const other = players.find((p) => p.role === captain.role && !squad.some((own) => own.id === p.id))!;
    const sheet = (sold: Plan["sold"]) => text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={{ sold, replacing: null }} reviewing />);
    const [next] = captainMoves(squad, { sold: { [captain.slot]: other }, replacing: null });
    expect(sheet({ [captain.slot]: other })).toMatch(new RegExp(`Captain${next!.from.team} ?${next!.from.name}→${next!.to.team} ?${next!.to.name}`));
    expect(sheet({ flex: named("Kingen") }).split("Confirm your transfers").at(-1)).not.toContain("Captain");
  });

  test("a Captain sold: it says who wears the C now, and nothing where he is kept (spec/04)", () => {
    const { squad, players } = TRANSFERS_PICTURE;
    const captain = squad.find((p) => p.mark)!;
    const other = players.find((p) => p.role === captain.role && !squad.some((own) => own.id === p.id))!;
    const sheet = (sold: Plan["sold"]) => text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={{ sold, replacing: null }} reviewing />);
    const [next] = newCaptains(squad, { sold: { [captain.slot]: other }, replacing: null });
    expect(sheet({ [captain.slot]: other })).toMatch(new RegExp(`New Captain${next!.team} ?${next!.name}`));
    expect(sheet({ flex: named("Kingen") })).not.toContain("New Captain");
  });

  test("its deadline is the Deadline part, and it stands off the page", () => {
    const out = html(<TransfersPage {...TRANSFERS_PICTURE} reviewing />);
    expectDeadlinePart(out.slice(out.indexOf("transfers__sheet-deadline")), "Wed 20 Jan 7:45am");
    expect(out).toContain("modal__box--banded");
  });
});

describe("just after a deadline, while next week loads (spec/03, After a deadline; TR-420)", () => {
  test("the locked line in the foot, and the key off even with transfers made", () => {
    const out = text(<TransfersPage {...TRANSFERS_PICTURE} shut={{ why: WORDS.loading, until: null }} />);
    expectInOrder(out, ["Confirmed", WORDS.loading, "Review 1 transfer ›"]);
    expect(html(<TransfersPage {...TRANSFERS_PICTURE} shut={{ why: WORDS.loading, until: null }} />)).toMatch(/<button[^>]*disabled=""[^>]*>Review 1 transfer/);
  });
});

describe("before any change", () => {
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={EMPTY_PLAN} />);
  const page = html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={EMPTY_PLAN} />);

  test("no cost, the bank as it stands, no card, Review and confirm off, Reset grey, and the foot leads to what the week has confirmed (What binds 7)", () => {
    expectInOrder(out, ["Budget₩0.5m", "Free transfers0", "Cost to confirm0", "Players", "Confirmed", "Confirmed · 3 transfers · −6 pts", "Review and confirm ›", "Reset"]);
    expect(page).toMatch(/<button[^>]*disabled=""[^>]*>Review and confirm/);
    expect(page).not.toContain('class="transfers__card"');
    expect(out).not.toContain(WORDS.notConfirmed);
    expect(page).toContain("transfers__reset--idle");
  });

  test("the list shows every player under All roles, coaches included, your own nine greyed with × for + (Craig, 31 Dec 2026)", () => {
    expect(page).toMatch(/aria-pressed="true"[^>]*>(<svg.*?<\/svg>)?All roles/);
    const yours = new Set(TRANSFERS_PICTURE.squad.map((p) => p.id));
    for (const p of TRANSFERS_PICTURE.players) {
      const row = listRow(page, p.name);
      expect(row.includes("player-table__row--yours"), p.name).toBe(yours.has(p.id));
      expect(row, p.name).toContain(`aria-label="${yours.has(p.id) ? "Sell" : "Buy"} ${p.name}"`);
    }
  });

  test("with no confirm made, nothing stands under the squad, and the foot says No changes", () => {
    expect(text(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={EMPTY_PLAN} confirms={[]} />)).toMatch(/No changesReview and confirm ›/);
    expect(html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={EMPTY_PLAN} confirms={[]} />)).not.toContain("transfers__under");
  });
});

describe("once Siwoo → Kingen is confirmed (#215)", () => {
  const { squad, players, rules, confirms } = TRANSFERS_PICTURE;
  const after = confirmTransfers(squad, players, rules, [{ out: named("Siwoo").id, in: named("Kingen").id }], lineupIds(squad, PICTURE_PLAN));
  test("Siwoo is no longer yours in the list, his news with him, to be bought back as a new transfer (spec/03)", () => {
    const listedOf = (of: SquadPlayer[]) => listRows(of, EMPTY_PLAN, players, NO_FILTERS).find((p) => p.name === "Siwoo");
    const inList = (of: SquadPlayer[]) => listRow(html(<TransfersPage {...TRANSFERS_PICTURE} squad={of} initialPlan={EMPTY_PLAN} />), "Siwoo");
    expect(inList(squad)).toContain('aria-label="Sell Siwoo"');
    expect(inList(after.squad)).toContain('aria-label="Buy Siwoo"');
    const siwoo = listedOf(after.squad)!;
    expect(siwoo.news).toEqual(named("Siwoo").news);
    expect(add(after.squad, remove(after.squad, EMPTY_PLAN, "flex").plan, siwoo, after.rules).refused).toBeFalsy();
  });
  const confirm = { id: "c3", at: "2027-01-19T22:00:00Z", local: "Tue 10:00pm", moves: after.moves, hit: after.hit };
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} squad={after.squad} rules={after.rules} confirms={[confirm, ...confirms]} initialPlan={EMPTY_PLAN} />);

  test("the squad has Kingen, the bank is the new one, and nothing is left to review", () => {
    expectInOrder(out, ["Budget₩5.5m", "Free transfers0", "Cost to confirm0", "Flex · TopNS Kingen", "Confirmed · 4 transfers"]);
    expect(out).not.toContain("DK Siwoo₩");
  });

  test("the swap heads Confirmed with each player's team, its cost and the only Undo", () => {
    expectInOrder(out, ["Confirmed 4 transfers · −12 pts", "DK Siwoo→NS Kingen", "Tue 10:00pm", "−6 pts · 1 extra transfer", "Undo", "GEN Kiin→HLE Zeus", "T1 Peyz→GEN Ruler"]);
    expect(out.match(/Undo/g)).toHaveLength(1);
  });
});

test("confirms on different days list newest first, whatever order they come in, the latest with the only Undo", () => {
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} confirms={[...TRANSFERS_PICTURE.confirms].reverse()} />);
  expectInOrder(out, ["Confirmed", "GEN Kiin→HLE Zeus", "Tue 19 Jan 9:10pm", "−6 pts · 1 extra transfer", "Undo", "T1 Peyz→GEN Ruler", "NS Lehends→HLE Delight", "Mon 18 Jan 6:02pm", "No cost"]);
  expect(out.match(/Undo/g)).toHaveLength(1);
});

test("a confirm that took two hits says so in the plural", () => {
  const [latest] = TRANSFERS_PICTURE.confirms;
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} confirms={[{ ...latest!, hit: 2 * TRANSFERS_PICTURE.rules.hitPoints }]} />);
  expect(out).toContain("−12 pts · 2 extra transfers");
});

describe("each step says what it did where it was pressed (What binds 8 and 12)", () => {
  const draw = () => TransfersPage({ ...TRANSFERS_PICTURE, initialPlan: SOLD_PLAN });
  const after = (...steps: Step[]) => html(<Stepped draw={draw} steps={steps} />);
  const buy = (name: string): Step => (page) => given(page, PlayerList).onBuy(named(name));
  const alerts = (page: string) => [...page.matchAll(/role="alert">.*?<span>(.*?)<\/span>/gs)].map((m) => m[1]);

  test("a refused + says why in full on his own row, and nobody is bought", () => {
    const page = after(buy("PerfecT"));
    expect(page).toMatch(/PerfecT(?:(?!<\/li>).)*role="alert"(?:(?!<\/li>).)*Max 2 from KT/s);
    expect(page).toContain("squad-table__row--sold");
  });

  test("the warning goes with the next step", () => {
    expect(alerts(after(buy("PerfecT"), buy("Kingen")))).not.toContain("Max 2 from KT");
  });

  test("with nobody sold, a + says to sell first", () => {
    expect(alerts(after((page) => given(page, Squad).onBack("flex"), buy("Kingen")))).toEqual(["Sell a player first"]);
  });

  test("a refused Put back says why on his slot", () => {
    // Siwoo out, his Flex empty, and two more of DK in for Zeus and Canyon: he would be the third.
    const plan: Plan = { sold: { flex: null, top: { ...named("PerfecT"), team: "DK" }, jng: named("Lucid") }, replacing: "flex" };
    const page = html(<Stepped draw={() => TransfersPage({ ...TRANSFERS_PICTURE, initialPlan: plan })} steps={[(drawn) => given(drawn, Squad).onBack("flex")]} />);
    expect(between(page, 'id="transfers-flex"', 'id="transfers-coach"')).toMatch(/role="alert".*Max 2 from DK/s);
  });

  test("Choose, and an empty slot, put that slot in play: the list turns to its role", () => {
    const plan: Plan = { sold: { top: null, mid: null }, replacing: "mid" };
    const open = (step: Step) => html(<Stepped draw={() => TransfersPage({ ...TRANSFERS_PICTURE, initialPlan: plan })} steps={[step]} />);
    for (const page of [open((drawn) => given(drawn, Foot).onChoose("top")), open((drawn) => given(drawn, Squad).onFill("top"))]) {
      expect(page).toMatch(/aria-pressed="true"[^>]*>(<svg.*?<\/svg>)?Top</);
      expect(between(page, "transfers__leaving", "transfers__put-back")).toContain("Zeus");
    }
  });

  const foot = (page: string) => plain(between(page, '"save-bar', "transfers__reset"));

  test("a swap's own undo in the foot puts back who went, in one step, and leaves the others waiting (What binds 6)", () => {
    const plan: Plan = { sold: { flex: named("Kingen"), jng: named("Lucid") }, replacing: null };
    const draw = () => TransfersPage({ ...TRANSFERS_PICTURE, initialPlan: plan });
    const before = html(<Stepped draw={draw} steps={[]} />);
    expect(before).toContain('aria-label="Put back Siwoo"');
    expectInOrder(foot(before), ["Review 2 transfers ›", "Siwoo", "Kingen", "Canyon", "Lucid"]);
    const left = html(<Stepped draw={draw} steps={[(drawn) => given(drawn, Foot).onDrop("flex")]} />);
    expectInOrder(foot(left), ["Review 1 transfer ›", "Canyon", "Lucid"]);
    expect(foot(left)).not.toMatch(/Siwoo|Kingen/);
    expect(between(left, 'id="transfers-flex"', 'id="transfers-coach"')).toContain("Siwoo");
  });

  test("a swap undone that the rules refuse stays as it was, and says why on his row", () => {
    // Siwoo out for Kingen, and two more of DK in: back, he would be the third.
    const plan: Plan = { sold: { flex: named("Kingen"), top: { ...named("PerfecT"), team: "DK" }, jng: named("Lucid") }, replacing: null };
    const page = html(<Stepped draw={() => TransfersPage({ ...TRANSFERS_PICTURE, initialPlan: plan })} steps={[(drawn) => given(drawn, Foot).onDrop("flex")]} />);
    expect(foot(page)).toContain("Review 3 transfers ›");
    expect(between(page, 'id="transfers-flex"', 'id="transfers-coach"')).toMatch(/Kingen.*role="alert".*Max 2 from DK/s);
  });

  test("undoing a swap leaves the slot being filled where it was; the list turns when the role the squad needs there changes", () => {
    const undone = (plan: Plan, slot: "jng" | "flex") => html(<Stepped draw={() => TransfersPage({ ...TRANSFERS_PICTURE, initialPlan: plan })} steps={[(drawn) => given(drawn, Foot).onDrop(slot)]} />);
    const role = (page: string) => page.match(/aria-pressed="true"[^>]*>(?:<svg.*?<\/svg>)?(Top|Jungle|Mid|Bot|Support|All roles)</)?.[1];
    // Lucid in for Canyon; Ruler and Delight both sold, and Delight's place the one being filled.
    const kept = undone({ sold: { jng: named("Lucid"), bot: null, sup: null }, replacing: "sup" }, "jng");
    expect(between(kept, "transfers__leaving", "transfers__put-back")).toContain("Delight");
    expect(role(kept)).toBe("Support");
    // Zeus out, and a Mid in for Siwoo: only a Top will do, until Siwoo is back and any player will.
    const plan: Plan = { sold: { flex: named("Chovy"), top: null }, replacing: "top" };
    expect(foot(html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={plan} />))).toContain("Choose a Top ›");
    expect(foot(undone(plan, "flex"))).toContain("Choose a player ›");
  });

  test("the list turns to the role needed when an undo changes it and the slot being filled stays (What binds 11)", () => {
    // The squad's only Mid and only Top are sold, and a Top is in for the Mid: Zeus's place needs a Mid, until Faker is back.
    const squad = TRANSFERS_PICTURE.squad.map((p) => (p.slot === "flex" || p.slot === "bench1" ? { ...p, role: "jng" as const } : p));
    const plan: Plan = { sold: { mid: named("Kingen"), top: null }, replacing: "top" };
    const draw = () => TransfersPage({ ...TRANSFERS_PICTURE, squad, initialPlan: plan });
    const role = (page: string) => page.match(/aria-pressed="true"[^>]*>(?:<svg.*?<\/svg>)?(Top|Jungle|Mid|Bot|Support|All roles)</)?.[1];
    expect(role(html(<Stepped draw={draw} steps={[]} />))).toBe("Mid");
    expect(role(html(<Stepped draw={draw} steps={[(drawn) => given(drawn, Foot).onDrop("mid")]} />))).toBe("Top");
  });

  test("three swaps over the budget stand over the row, where each has room for its names", () => {
    const three: Plan["sold"] = { flex: named("Kingen"), jng: named("Lucid"), top: named("DuDu") };
    const at = (bank: number) => html(<TransfersPage {...TRANSFERS_PICTURE} rules={{ ...TRANSFERS_PICTURE.rules, bank: mToWon(bank) }} initialPlan={{ sold: three, replacing: null }} />);
    expect(at(0)).not.toContain("transfers__tray");
    expect(at(-60)).toContain("transfers__tray");
  });

  test("a deal in two halves: the one still to buy says what is left for him, and with two to buy, or over the budget, nobody says it", () => {
    const at = (sold: Plan["sold"], bank = 0) => foot(html(<TransfersPage {...TRANSFERS_PICTURE} rules={{ ...TRANSFERS_PICTURE.rules, bank: mToWon(bank) }} initialPlan={{ sold, replacing: "mid" }} />));
    // Canyon (₩15.5m) out for Lucid (₩9.0m), then Faker (₩18.5m) sold: ₩25.0m for the Mid.
    expect(at({ jng: named("Lucid"), mid: null })).toMatch(/Choose\s*Up to ₩25\.0m/);
    expect(at({ jng: null, mid: null })).not.toContain("Up to");
    const over = at({ flex: named("Chovy"), mid: null }, -13);
    expect(over).not.toContain("Up to");
    expectInOrder(over, ["Over budget by ₩0.5m", "Choose a player ›"]);
  });

  test("each side of a swap has his role, so a Support in for a Top reads as one", () => {
    const page = html(<TransfersPage {...TRANSFERS_PICTURE} initialPlan={{ sold: { flex: named("Lehends") }, replacing: null }} />);
    expect(between(page, '"transfers__swap"', "</li>")).toMatch(/Out<.*aria-label="Top".*Siwoo.*In<.*aria-label="Support".*Lehends/s);
  });

  const kingenIn = { title: WORDS.confirmed, moves: moves(TRANSFERS_PICTURE.squad, PICTURE_PLAN), cost: "−6 pts · 1 extra transfer" };
  const justConfirmed = () => TransfersPage({ ...TRANSFERS_PICTURE, initialPlan: EMPTY_PLAN, justDone: kingenIn });

  test("a confirm says so over the money, with the swap, its cost and Undo, and the foot goes until it is closed or a step is taken", () => {
    const page = html(<Stepped draw={justConfirmed} steps={[]} />);
    expectInOrder(plain(between(page, '"transfers__done"', "transfers__money")), ["Transfers confirmed", "−6 pts · 1 extra transfer", "DK Siwoo", "→", "NS Kingen", "Undo"]);
    expect(page).not.toContain('class="save-bar');
    const next: Step[] = [(drawn) => given(drawn, JustDone).onClose(), (drawn) => given(drawn, Squad).onSell("top")];
    for (const step of next) {
      const left = html(<Stepped draw={justConfirmed} steps={[step]} />);
      expect(left).not.toContain('"transfers__done"');
      expect(left).toContain('class="save-bar');
    }
  });

  test("the deadline passing takes it away: next week starts clean", () => {
    const late = () => TransfersPage({ ...TRANSFERS_PICTURE, justDone: kingenIn, now: () => Date.parse(TRANSFERS_PICTURE.deadline.at) + 1 });
    expect(html(<Stepped draw={late} steps={[]} />)).not.toContain('"transfers__done"');
  });
});

describe("the list", () => {
  const list = (role: (typeof NO_FILTERS)["role"]) =>
    html(<PlayerList {...TRANSFERS_PICTURE} plan={EMPTY_PLAN} filters={{ ...NO_FILTERS, role }} warned={null} bank={0} free={0} cost={0} refusedWhy={() => undefined} tapped={null} cardOf={() => null} onClose={() => {}} onBack={() => {}} onFilters={() => {}} onShow={() => {}} onBuy={() => {}} onSell={() => {}} />);

  test("under All roles each role heads its own rows; with one role chosen there is no head", () => {
    expect(list(NO_FILTERS.role).match(/player-table__role"/g)).toHaveLength(6);
    expect(list("mid")).not.toContain('player-table__role"');
  });

  test("a head over each column sorts by it, and the one sorted by is pressed", () => {
    const page = html(<TransfersPage {...TRANSFERS_PICTURE} />);
    const heads = [...page.matchAll(/aria-pressed="(true|false)">(Price|Points|Form|Owned)</g)].map(([, on, head]) => [head, on]);
    expect(heads).toEqual([["Price", "false"], ["Points", "true"], ["Owned", "false"]]);
  });

  test("over the page on a phone, its title, the search and the role filter stay under the window's top while the rows scroll; beside the squad nothing is pinned", () => {
    const phone = table.slice(table.indexOf("@media (max-width: 600px)"));
    expect(cssRule(phone, ".player-table > .player-table__title:first-child")).toMatch(/position: sticky;\s*top: 0;/);
    expect(cssRule(phone, ".player-table__pin")).toMatch(/position: sticky;\s*top: var\(--m-band\);/);
    expect(cssRule(table, ".player-table__pin")).not.toContain("sticky");
    expect(list("mid")).toMatch(/player-table__pin">.*player-table__search.*role-strip.*<\/div><div class="player-table__tools"/s);
  });

  test("on a desk the rows scroll beside the squad, so Confirmed under both stays in reach; from one column down they run with the page", () => {
    const rows = ".player-table > .player-table__rows";
    expect(cssRule(table, rows)).toMatch(/position: relative;[\s\S]*height: 0;\s*min-height: 100%;\s*overflow-y: auto;/);
    expect(table.slice(table.indexOf("@media (max-width: 1240px)"))).toContain(`${rows} {\n    height: auto;\n    overflow-y: visible;`);
    expect(list("mid")).toMatch(/player-table__tools".*class="player-table__rows">.*player-table__list/s);
  });

  test("on a desk no key is drawn under 24, so none needs a grown hit area: × and + are a row wide, a role's cell and a row's own key 44 high or more", () => {
    expect(cssRule(quietKey, ".quiet-key")).toMatch(/width: var\(--m-quiet-key\);\s*height: var\(--m-quiet-key\);/);
    expect(cssRule(roleStrip, ".role-strip__cell")).toContain("height: var(--m-target-phone);");
    expect(table).toMatch(/\n\.player-table__who \{[^}]*min-height: var\(--m-player-row\);/);
    expect(html(<TransfersPage {...TRANSFERS_PICTURE} />)).not.toMatch(/(transfers|player-table)__[a-z-]+ hit-target/);
  });

  test("a phone's keys are 44 each way: × and + on a slot, + on a row, a role's cell, Sort and Team", () => {
    expect(cssRule(quietKey.slice(quietKey.indexOf("@media (max-width: 600px)")), ".quiet-key,\n  .quiet-key--slot")).toMatch(/width: var\(--m-target-phone\);\s*height: var\(--m-target-phone\);/);
    expect(cssRule(roleStrip.slice(roleStrip.indexOf("@media (max-width: 600px)")), ".role-strip")).toContain("repeat(6, minmax(var(--m-target-phone), 1fr))");
    expect(cssRule(pickerKey, ".picker-key")).toContain("height: var(--m-target-phone);");
  });
});

describe("the words read on the ground (plate, Colour)", () => {
  const rule = (file: string, selector: string) => cssRule(cssFile(import.meta.dirname, file), selector);

  test("a row's name is a bare key in --ink, never a key's default dark", () => {
    expect(html(<TransfersPage {...TRANSFERS_PICTURE} />)).toMatch(/<button type="button" class="player-table__who key-bare"/);
    expect(rule("../../theme/base.css", ".key-bare")).toContain("color: var(--ink);");
  });

  test("Search a player is --ink on --ground, its placeholder --quiet", () => {
    const search = cssRule(table, ".player-table__search");
    expect(search).toContain("color: var(--ink);");
    expect(search).toContain("background: var(--ground) fixed;");
    expect(rule("../../theme/base.css", `input[type="search"]::placeholder`)).toContain("color: var(--quiet);");
  });

  test("× and + are ink on the quiet key", () => {
    expect(cssRule(quietKey, ".quiet-key")).toMatch(/background: var\(--bar\);[\s\S]*color: var\(--ink\);/);
  });
});

describe("the buffs (spec/06; What binds 20 and 21)", () => {
  const out = text(<TransfersPage {...TRANSFERS_PICTURE} />);

  test("Remake is the page's one buff, one row that says what it does and Play, before the squad; none of Pick Team's is here, nor Limitless yet", () => {
    expectInOrder(out, ["Buffs", "Remake Unlimited transfers", "Play", "Top"]);
    for (const buff of [...BUFFS.filter((name) => name !== REMAKE.name), "Limitless"]) expect(out).not.toContain(buff);
  });

  test("Play asks first: what it does, what the week's cost becomes, that it can't be undone, then Back and Play", () => {
    const asked = text(<TransfersPage {...TRANSFERS_PICTURE} asking={REMAKE.name} />);
    expectInOrder(asked, ["Play Remake?", "LCK", "Week 4", "Change as many players as you like this week, at no cost. You keep the new squad.", "Week 4 cost−6 pts → 0", "Your only Remake this split. Can't be undone.", "Back", "Play Remake"]);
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
    expect(between(on, "Buffs", "Top")).not.toMatch(/Cancel|Play/);
    const off = text(<TransfersPage {...TRANSFERS_PICTURE} buffs={[{ ...REMAKE, state: { kind: "unavailable", why: ALREADY_UNLIMITED } }]} />);
    expectInOrder(off, ["Remake", "Already unlimited"]);
    expect(between(off, "Buffs", "Top")).not.toContain("Play");
  });

  test("Limitless's sheet: the −6 confirmed before it stays, and the old squad is back next week; with no hit, only the second", () => {
    const both = [REMAKE, LIMITLESS].map((buff) => ({ ...buff, state: { kind: "available" as const } }));
    const asked = text(<TransfersPage {...TRANSFERS_PICTURE} buffs={both} asking={LIMITLESS.name} />);
    expectInOrder(asked, ["Play Limitless?", "no budget, and no limit from one team. Your old squad is back at the next deadline.", "Week 4 cost−6 pts stays", "Your only Limitless this split. Can't be undone.", "Back", "Play Limitless"]);
    const free = text(<TransfersPage {...TRANSFERS_PICTURE} confirms={[]} buffs={both} asking={LIMITLESS.name} />);
    expect(free).not.toContain("Week 4 cost");
    expect(free).toContain("Your old squad is back at the next deadline.");
  });

  test("Limitless on, in the made-up week: over the budget and the cap, Review and confirm is live, the confirms before it have no Undo, and the sheet's Budget is No limit", async () => {
    const on = await htmlAt(`${PATHS.transfers}?state=limitless`);
    expect(on).toMatch(/Budget<\/dt><dd><b class="num">No limit/);
    expect(on).toContain("Review 4 transfers ›");
    expect(on).not.toContain("The next buy costs");
    expect(on).toContain("Confirmed");
    expect(on).not.toContain("transfers__undo");
    expect(await htmlAt(`${PATHS.transfers}?state=limitless-confirm`)).toMatch(/Budget<\/dt><dd class="num">No limit.*Confirm 4 transfers/s);
    // Remake stands alone until it goes live (What binds 20).
    expect(await htmlAt(PATHS.transfers)).not.toContain("Limitless");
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

test("a view kept for another page, or from when Transfers had two, changes nothing: the squad, and the kept views left alone (TR-044; Craig, 24 Dec 2026)", async () => {
  const fresh = await htmlAt(PATHS.transfers);
  expect(fresh.match(/id="transfers-[a-z0-9]+" class="squad-table__row/g)).toHaveLength(9);
  /** Where a browser still holds the view it last chose on Transfers. */
  const oldKey = "flol.transfersView";
  const kept = keptStorage({ [VIEW_KEYS.board]: "Card view", [oldKey]: "List view" });
  stubStorage(kept);
  expect(await htmlAt(PATHS.transfers)).toBe(fresh);
  expect([kept.getItem(VIEW_KEYS.board), kept.getItem(oldKey)]).toEqual(["Card view", "List view"]);
});

test("arriving from a player card's Sell, his slot is sold, whatever slot he stands in", async () => {
  expect(await htmlAt(transfersSelling("faker"))).toContain('aria-label="Put back Faker"');
  expect(await htmlAt(transfersSelling("bdd"))).toContain('aria-label="Put back Bdd"');
  expect(await htmlAt(transfersSelling("nobody"))).not.toContain("squad-table__row--sold");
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
