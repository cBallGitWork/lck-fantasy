// @vitest-environment node
// A two-region manager's profile top (spec/16, Profile and following; approved/regions/profile-top.html).
import { describe, expect, test } from "vitest";
import type { Id } from "../../../convex/_generated/dataModel";
import type { StandingsRow } from "../../../convex/leagues/standings";
import type { TablePage } from "../../../convex/leagues/tablePage";
import type { ManagerRegion } from "../../../convex/profile/regions";
import { TIER_CUTOFFS } from "../../../shared/region";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { expectInOrder, html, text } from "../../testing/render";
import { PROFILE } from "./fixtures";
import { halvesOf, openedElsewhere, otherOveralls } from "./regions";
import { Profile } from ".";

const SITE = [
  { key: "lck", name: "LCK", address: "/lck", season: { competition: "LCK", year: 2027 }, tierCutoffs: TIER_CUTOFFS },
  { key: "lec", name: "LEC", address: "/lec", season: { competition: "LEC", year: 2027 }, tierCutoffs: TIER_CUTOFFS },
] as const;
const IN_LCK = { site: SITE, shown: "lck" };

const team = (competition: string, entry: string, name: string, favouriteTeam: string): ManagerRegion => ({
  competition, year: 2027, entry: entry as Id<"entries">, team: name, favouriteTeam, overall: `${competition}-overall` as Id<"leagues">,
});
const LCK_TEAM = team("LCK", "k1", "Chovy Was Right There", "GEN");
const LEC_TEAM = team("LEC", "e1", "Caps Lock On", "G2");

const row = (entry: string, rank: number): StandingsRow => ({ entry: entry as Id<"entries">, rank, total: 100, mine: false, move: -3, teamName: entry, manager: null, country: "GB", week: 0, hasTier: true, chase: null });
const LEC_TABLE: TablePage = { league: { kind: "overall" }, week: 3, rows: [row("e1", 2)], size: 100, runs: [] };
const tableOf = (league: string) => (league === "LEC-overall" ? LEC_TABLE : undefined);

describe("the halves", () => {
  test("a half for each region played: the one shown first with its own Overall, the other read from its own table, with its address", () => {
    const halves = halvesOf([LEC_TEAM, LCK_TEAM], PROFILE.manager.overall, tableOf, IN_LCK)!;
    expect(halves[0]).toEqual({ key: "lck", name: "LCK", team: "Chovy Was Right There", favouriteTeam: "GEN", overall: PROFILE.manager.overall });
    expect(halves[1]).toMatchObject({ key: "lec", name: "LEC", team: "Caps Lock On", favouriteTeam: "G2", overall: { rank: 2, move: -3 }, href: "/lec/manager/e1" });
    // 2nd of 100 is the top 2%: the LEC's own cut-offs give its tier, never Unranked.
    expect(halves[1]!.overall.tier.tier).not.toBe("unranked");
  });

  test("the region shown leads, whichever the site lists first (F75)", () => {
    const names = (shown: string) => halvesOf([LCK_TEAM, LEC_TEAM], PROFILE.manager.overall, tableOf, { site: SITE, shown })!.map(({ name }) => name);
    expect(names("lec")).toEqual(["LEC", "LCK"]);
    expect(names("lck")).toEqual(["LCK", "LEC"]);
  });

  test("one region played, or a region this site doesn't open, has no halves: the top is as it was", () => {
    expect(halvesOf([LCK_TEAM], PROFILE.manager.overall, tableOf, IN_LCK)).toBeUndefined();
    expect(halvesOf([LCK_TEAM, LEC_TEAM], PROFILE.manager.overall, tableOf, { site: [SITE[0]], shown: "lck" })).toBeUndefined();
  });

  test("the other region's Overall is read on its own season; the region shown's is already the profile's", () => {
    expect(otherOveralls([LCK_TEAM, LEC_TEAM], IN_LCK)).toEqual([{ id: "LEC-overall", season: { competition: "LEC", year: 2027 }, entry: "e1" }]);
    expect(otherOveralls(undefined, IN_LCK)).toEqual([]);
  });

  test("from the LCK, an LEC-only manager opens on their LEC team; one who plays nowhere this site opens has none", () => {
    expect(openedElsewhere([LEC_TEAM], IN_LCK)).toBe("/lec/manager/e1");
    expect(openedElsewhere([LEC_TEAM], { site: [SITE[0]], shown: "lck" })).toBeUndefined();
    expect(openedElsewhere([], IN_LCK)).toBeUndefined();
  });
});

describe("the top", () => {
  const halves = halvesOf([LCK_TEAM, LEC_TEAM], PROFILE.manager.overall, tableOf, IN_LCK)!;
  const page = <Profile data={{ ...PROFILE, manager: { ...PROFILE.manager, regions: halves } }} account={SAMPLE_MANAGER.team} />;

  test("its halves stand for the Overall line: each region, its team and its tier and rank", () => {
    expectInOrder(text(page), ["Chovy Was Right There", "LCK", "Chovy Was Right There", "Overall", "Diamond III", "21,804", "LEC ›", "Caps Lock On", "Overall", "2", "Week 3"]);
  });

  test("the region shown is the current half; the other opens the manager's page in its region", () => {
    const out = html(page);
    expect(out).toMatch(/<nav class="profile__regions" aria-label="Regions">/);
    expect(out).toMatch(/class="profile__region profile__region--on" aria-current="page"><span class="profile__region-name">LCK</);
    expect(out).toContain('<a href="/lec/manager/e1" class="profile__region">');
    expect(out).toContain('alt="G2 crest"');
  });

  test("one region keeps its one Overall line", () => {
    expect(html(<Profile data={PROFILE} account={SAMPLE_MANAGER.team} />)).not.toContain("profile__regions");
  });
});
