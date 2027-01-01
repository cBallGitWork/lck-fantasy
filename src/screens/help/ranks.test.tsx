// @vitest-environment node
import { describe, expect, test } from "vitest";
import { SHARES_ALONE, SPEC_TIER_CUTOFFS } from "../../../convex/leagues/leagues.fixture";
import { TIER_CUTOFFS } from "../../../shared/region";
import { expectInOrder, html, plain } from "../../testing/render";
import { tierRows, tiersUp, type HelpData } from "./facts";
import { HelpPage } from "./HelpPage";
import { HELP_DATA } from "./index";

const DATA: HelpData = { ...HELP_DATA, zone: "UTC", now: 0 };
const page = (data = DATA) => html(<HelpPage hash="ranks" data={data} />);

describe("Ranks holds the tier cut-offs (spec/08)", () => {
  const out = page();
  const crests = out.match(/<ol class="help__tiers">.*?<\/ol>/)?.[0] ?? "";
  const divisions = out.match(/<table class="help__figures help__figures--tiers">.*?<\/table>/)?.[0] ?? "";
  const UP = ["Iron", "Bronze", "Silver", "Gold", "Platinum", "Emerald", "Diamond", "Master", "Grandmaster", "Challenger"];

  test("the data's rows are best first; Ranks draws them Iron to Challenger", () => {
    expect(tierRows(SPEC_TIER_CUTOFFS).map((r) => r.tier)).toEqual(["challenger", "grandmaster", "master", "diamond", "emerald", "platinum", "gold", "silver", "bronze", "iron"]);
    expect(tiersUp(SPEC_TIER_CUTOFFS).map((r) => r.tier)).toEqual(UP.map((name) => name.toLowerCase()));
  });

  test("the ten crests stand Iron to Challenger, each over its name and where it starts", () => {
    expect(crests.match(/<svg class="tier-crest tier-ink--\w+ help__crest"/g)).toHaveLength(10);
    expectInOrder(plain(crests), ["Iron", "Everyone", "Bronze", "Top 96%", "Gold", "Top 58%", "Diamond", "Top 4.4%", "Master", "Top 0.7%", "Grandmaster", "Top 0.06%", "Challenger", "Top 0.02%"]);
    expectInOrder(plain(crests), UP);
  });

  test("the tiers with divisions have a row each, IV to I; the three with none aren't in it", () => {
    expectInOrder(plain(divisions), ["Top % of everyone", "IV", "III", "II", "I", "Diamond", "4.4", "3.3", "2.4", "1.5", "Iron", "100", "99", "98", "97"]);
    expect(plain(divisions)).not.toMatch(/Master|Challenger/);
  });

  test("above the table, the places the top three tiers hold however few play, read from the 2027 cut-offs (spec/08:110-111)", () => {
    expect(TIER_CUTOFFS.slice(0, 3).map((c) => c.atLeast)).toEqual([1, 3, 5]);
    expectInOrder(plain(out), ["However few play, 1st is Challenger, 2nd and 3rd are at least Grandmaster and 4th and 5th are at least Master.", "Top % of everyone"]);
  });

  test("the places move with atLeast in the data, and the line goes when no cut-off has one", () => {
    const tuned = SPEC_TIER_CUTOFFS.map((c) => (c.tier === "grandmaster" ? { ...c, atLeast: 2 } : c.tier === "master" ? { ...c, atLeast: 8 } : c));
    expect(plain(page({ ...DATA, tiers: tuned }))).toContain("However few play, 1st is Challenger, 2nd is at least Grandmaster and 3rd to 8th are at least Master.");
    const none = plain(page({ ...DATA, tiers: SHARES_ALONE }));
    expect(none).not.toContain("However few play");
    expect(none).toContain("Top % of everyone");
  });
});
