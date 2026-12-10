// spec/09-onboarding.md (Signing up): "Country is picked from a fixed list, so one country is one
// league" (Craig, 8 Dec 2026), and "Where the visitor is comes from the browser's time zone, not its
// language. Example: a Korean speaker in London gets United Kingdom" (Craig, 9 Dec 2026).
import { describe, expect, test } from "vitest";
import { COUNTRIES, countryOfZone, isCountry } from "./countries";

describe("countries", () => {
  test("the list is fixed, one name for each country, with Korea and the UK named as their leagues are", () => {
    expect(new Set(COUNTRIES).size).toBe(COUNTRIES.length);
    for (const name of ["South Korea", "United Kingdom", "United States", "Vietnam", "Türkiye"]) expect(isCountry(name)).toBe(true);
    expect(isCountry("UK")).toBe(false);
    expect(isCountry("Narnia")).toBe(false);
  });

  test("where the visitor is comes from the time zone: London is United Kingdom, Seoul South Korea", () => {
    expect(countryOfZone("Europe/London")).toBe("United Kingdom");
    expect(countryOfZone("Asia/Seoul")).toBe("South Korea");
    expect(countryOfZone("America/New_York")).toBe("United States");
  });

  test("a zone in no country leaves it to choose", () => {
    expect(countryOfZone("UTC")).toBe("");
    expect(countryOfZone("Not/AZone")).toBe("");
    expect(countryOfZone(undefined)).toBe("");
  });
});
