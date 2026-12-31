import { expect, test, vi } from "vitest";
import rosters from "../data/lck/rosters-2027.json";
import { legalNameOf, legalNamesOf } from "./legalNames";

test("a player's legal name is Leaguepedia's romanised one, family name first, by his handle in any case (spec/12, Header)", () => {
  expect(legalNameOf("Faker")).toBe("Lee Sang-hyeok");
  expect(legalNameOf("faker")).toBe("Lee Sang-hyeok");
  expect(legalNameOf("Hwichan")).toBeUndefined();
});

test("every name is for a rostered player, so none goes to a handle off the rosters", () => {
  const handles = new Set(rosters.players.map((player) => player.handle.toLowerCase()));
  for (const handle of legalNamesOf("lck").keys()) expect(handles).toContain(handle);
});

test("a legal name is the player's own region's: the LEC has no file, so no LEC player takes an LCK player's", async () => {
  expect(legalNamesOf("lec").size).toBe(0);
  vi.resetModules();
  vi.stubGlobal("location", { pathname: "/lec/stats" });
  vi.stubGlobal("__FLOL_REGIONS__", "lec");
  try {
    expect((await import("./legalNames")).legalNameOf("Faker")).toBeUndefined();
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
});
