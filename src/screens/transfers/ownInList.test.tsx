// @vitest-environment node
// Your own players in the player list (approved/transfers/, What binds 10; Craig, 31 Dec 2026): greyed in their place, and × sells as his × in the squad does.
import { describe, expect, test } from "vitest";
import { mToWon } from "../../parts";
import { html, plain } from "../../testing/render";
import { mine, named } from "../../testing/plans";
import { given, Stepped, type Step } from "../../testing/steps";
import { cssFile, cssRule } from "../../testing/css";
import { LIMITLESS_PLAN, PICTURE_PLAN, SOLD_PLAN, TRANSFERS_PICTURE } from "./fixtures";
import { Foot } from "./Foot";
import { EMPTY_PLAN, remove, type Plan } from "./plan";
import { PlayerList } from "./PlayerList";
import { Squad } from "./Squad";
import { TransferCard } from "./TransferCard";
import { TransfersPage, type TransfersPageProps } from "./TransfersPage";
import { PlayerTable, type SquadSlot } from "../../rift";
import { WORDS } from "./words";

const page = (more: Partial<TransfersPageProps> = {}) => ({ ...TRANSFERS_PICTURE, ...more });
/** The page after steps, and the plan its list last had. */
function after(props: TransfersPageProps, ...steps: Step[]) {
  let plan: Plan = EMPTY_PLAN;
  const markup = html(
    <Stepped
      draw={() => {
        const drawn = TransfersPage(props);
        plan = given(drawn, PlayerList).plan;
        return drawn;
      }}
      steps={steps}
    />,
  );
  return { markup, plan };
}
/** The list's own table, as the page draws it. */
const tableOf = (drawn: Parameters<Step>[0]) => given(PlayerList(given(drawn, PlayerList)), PlayerTable<ReturnType<typeof named>>);
const crossInList = (name: string): Step => (drawn) => tableOf(drawn).yours.onRemove(named(name));
const crossInSquad = (slot: SquadSlot): Step => (drawn) => given(drawn, Squad).onSell(slot);
/** His row in the list, or none. */
const rowOf = (markup: string, name: string) => markup.slice(markup.indexOf('class="player-table ')).match(/<li class="player-table__row.*?<\/li>/gs)!.find((li) => li.includes(`>${name}<`));

describe("× in the list is his × in the squad: the same plan, and the same page", () => {
  const nine = TRANSFERS_PICTURE.squad.map((p) => p.slot);
  const same = (props: TransfersPageProps, name: string, slot: SquadSlot) => {
    const [fromList, fromSquad] = [after(props, crossInList(name)), after(props, crossInSquad(slot))];
    expect(fromList.plan).toEqual(fromSquad.plan);
    expect(fromList.markup).toBe(fromSquad.markup);
    return fromList;
  };

  test.each(nine)("nothing open: %s goes, and the list replaces him", (slot) => {
    const { name } = TRANSFERS_PICTURE.squad.find((p) => p.slot === slot)!;
    const { plan, markup } = same(page({ initialPlan: EMPTY_PLAN }), name, slot);
    expect(plan).toEqual({ sold: { [slot]: null }, replacing: slot });
    // Over the list with Put back, and not in it as well.
    expect(rowOf(markup, name)).toBeUndefined();
  });

  test.each(nine.filter((slot) => slot !== "flex"))("one place open already: %s goes too, and both are to fill", (slot) => {
    const { name } = TRANSFERS_PICTURE.squad.find((p) => p.slot === slot)!;
    const { plan, markup } = same(page({ initialPlan: SOLD_PLAN }), name, slot);
    expect(plan).toEqual({ sold: { flex: null, [slot]: null }, replacing: slot });
    expect(plain(markup)).toContain("Choose 2 players ›");
  });

  test("a player bought and not confirmed goes out again, and his place is open to another; the foot's undo is the one that puts back who he was for", () => {
    const { plan } = same(page({ initialPlan: PICTURE_PLAN }), "Kingen", "flex");
    expect(plan).toEqual({ sold: { flex: null }, replacing: "flex" });
    expect(after(page({ initialPlan: PICTURE_PLAN }), (drawn) => given(drawn, Foot).onDrop("flex")).plan.sold).toEqual({});
  });

  test("in a week with Limitless or Remake on, he goes the same way and nothing costs", () => {
    const limitless = { ...TRANSFERS_PICTURE.rules, unlimited: true, bank: null, teamCap: Infinity };
    expect(same(page({ rules: limitless, initialPlan: LIMITLESS_PLAN }), "Oner", "bench2").plan.sold.bench2).toBeNull();
    const remake = same(page({ rules: { ...TRANSFERS_PICTURE.rules, unlimited: true }, initialPlan: EMPTY_PLAN }), "Faker", "mid");
    expect(plain(remake.markup)).not.toContain("The next buy costs");
  });

  test("shut while next week loads, his × is there as it is in the squad, and Review and confirm stays off", () => {
    const { markup } = same(page({ initialPlan: EMPTY_PLAN, shut: { why: WORDS.loading, until: null } }), "Faker", "mid");
    expect(plain(markup)).toContain(WORDS.loading);
  });

  test("a squad over the team cap can sell its way back under it", () => {
    const squad = TRANSFERS_PICTURE.squad.map((p) => (p.name === "Bdd" ? { ...p, team: "T1" } : p));
    expect(same(page({ squad, initialPlan: EMPTY_PLAN }), "Bdd", "bench1").plan.sold).toEqual({ bench1: null });
  });
});

describe("his row", () => {
  test("no warning is ever on it: a full team's, a price past the bank's, or a refused step's", () => {
    // Bdd out: another T1 or GEN player can't come in, and nobody can be paid for.
    const plan = remove(TRANSFERS_PICTURE.squad, EMPTY_PLAN, "bench1").plan;
    const { markup } = after(page({ initialPlan: plan, rules: { ...TRANSFERS_PICTURE.rules, bank: mToWon(-20) } }), (drawn) => {
      const list = given(drawn, PlayerList);
      list.onFilters({ ...list.filters, role: null });
    });
    expect(rowOf(markup, "Oner")).toMatch(/warning--small.*Max 2 from T1/s);
    expect(rowOf(markup, "Oner")).toContain("warning--figure");
    for (const { name } of TRANSFERS_PICTURE.squad.filter((p) => p.slot !== "bench1")) expect(rowOf(markup, name), name).not.toMatch(/warning--figure|player-table__warned/);
  });

  test("tapped, his card opens there alone, with what he sells for and × Sell; tapped in the squad, there alone", () => {
    const tap: Step = (drawn) => given(drawn, PlayerList).onShow(named("Faker"));
    const inList = after(page({ initialPlan: EMPTY_PLAN }), tap).markup;
    expect(inList.match(/class="transfers__card"/g)).toHaveLength(1);
    expect(plain(rowOf(inList, "Faker")!)).toMatch(/Sells for₩18\.5mPaid₩18\.2mPrice now₩18\.8m.*Sell/);
    const inSquad = after(page({ initialPlan: EMPTY_PLAN }), tap, (drawn) => given(drawn, Squad).onShow({ slot: "mid", empty: false, player: mine("Faker") })).markup;
    expect(inSquad.match(/class="transfers__card"/g)).toHaveLength(1);
    expect(rowOf(inSquad, "Faker")).not.toContain("transfers__card");
    expect(after(page({ initialPlan: EMPTY_PLAN }), tap, tap).markup).not.toContain('class="transfers__card"');
  });

  test("his card's key there sells him too", () => {
    const { plan } = after(page({ initialPlan: EMPTY_PLAN }), (drawn) => given(given(drawn, PlayerList).cardOf(named("Faker")), TransferCard).onKey());
    expect(plan.sold).toEqual({ mid: null });
  });

  test("the list shut with him tapped in it leaves him tapped in the squad", () => {
    const { markup } = after(page({ initialPlan: EMPTY_PLAN }), (drawn) => given(drawn, PlayerList).onShow(named("Faker")), (drawn) => given(drawn, PlayerList).onClose());
    expect(markup).toMatch(/id="transfers-mid" class="squad-table__row squad-table__row--shown"/);
  });

  test("greyed by its words and its shirt; his ×, his card and his news keep their strength", () => {
    const table = cssFile(import.meta.dirname, "../../rift/PlayerTable.css");
    // `--off-on-bar` reads at 4.5:1 on the ground and on a tapped row's tint, in both regions (src/theme/theme.test.ts).
    expect(cssRule(table, ".player-table__row--yours > .player-table__who")).toContain("color: var(--off-on-bar);");
    expect(cssRule(table, ".player-table__row--yours .shirt-tile::after")).toMatch(/background: var\(--wash\);\s*opacity: calc\(1 - var\(--opacity-lowered\)\);/);
  });
});
