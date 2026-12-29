// @vitest-environment node
import { describe, expect, test } from "vitest";
import { SHARES_ALONE, SPEC_TIER_CUTOFFS } from "../../../convex/leagues/leagues.fixture";
import { TIER_CUTOFFS } from "../../../shared/region";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, html, plain } from "../../testing/render";
import { tierRows, tiersUp, type HelpData } from "./facts";
import { HelpPage } from "./HelpPage";
import { HELP_DATA } from "./index";

const DATA: HelpData = { ...HELP_DATA, zone: "UTC" };
const page = (data = DATA) => html(<HelpPage hash="ranks" data={data} />);
const CSS = cssFile(import.meta.dirname, "help.css");

describe("Ranks holds the tier cut-offs (spec/08)", () => {
  const out = page();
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

  test("above the table, the places the top three tiers hold however few play, read from the 2027 cut-offs (spec/08:110-111)", () => {
    expect(TIER_CUTOFFS.slice(0, 3).map((c) => c.atLeast)).toEqual([1, 3, 5]);
    expectInOrder(plain(out), ["Even if few managers play, 1st is Challenger, 2nd and 3rd are at least Grandmaster and 4th and 5th are at least Master.", "Top % of everyone"]);
  });

  test("the places move with atLeast in the data, and the line goes when no cut-off has one", () => {
    const tuned = SPEC_TIER_CUTOFFS.map((c) => (c.tier === "grandmaster" ? { ...c, atLeast: 2 } : c.tier === "master" ? { ...c, atLeast: 8 } : c));
    expect(plain(page({ ...DATA, tiers: tuned }))).toContain("Even if few managers play, 1st is Challenger, 2nd is at least Grandmaster and 3rd to 8th are at least Master.");
    const none = plain(page({ ...DATA, tiers: SHARES_ALONE }));
    expect(none).not.toContain("Even if few managers play");
    expect(none).toContain("Top % of everyone");
  });
});
