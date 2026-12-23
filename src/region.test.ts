import { describe, expect, test } from "vitest";
import { SEASON } from "./fixtures/week3";
import { REGION, regionOf, SEASON_DATA as season } from "../shared/region";

describe("the region's names come from its data (#374)", () => {
  test("the region's address and the season label are the LCK's season file's", () => {
    expect(SEASON).toEqual(`${season.competition.name} ${season.year}`);
    expect(REGION).toEqual({ name: "LCK", address: "/lck", season: "LCK 2027", timeZone: "Asia/Seoul", currency: "₩" });
  });

  test("another region's data gives its own names, zone and money, with no new code", () => {
    expect(regionOf({ competition: { name: "LEC", timeZone: "Europe/Berlin", currency: "€" }, year: 2027 })).toEqual({
      name: "LEC",
      address: "/lec",
      season: "LEC 2027",
      timeZone: "Europe/Berlin",
      currency: "€",
    });
  });
});
