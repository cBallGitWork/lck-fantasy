import { expect, test, vi } from "vitest";
import lckTeams from "../data/lck/teams.json";
import rosters from "../data/lck/rosters-2027.json";
import { coachLegalNameOf, coachLegalNamesOf, legalNameOf, legalNamesOf } from "./legalNames";

test("a player's legal name is Leaguepedia's romanised one, family name first, by his handle in any case (spec/12, Header)", () => {
  expect(legalNameOf("Faker")).toBe("Lee Sang-hyeok");
  expect(legalNameOf("faker")).toBe("Lee Sang-hyeok");
  expect(legalNameOf("Hwichan")).toBeUndefined();
});

test("every name is for a rostered player, so none goes to a handle off the rosters", () => {
  const handles = new Set(rosters.players.map((player) => player.handle.toLowerCase()));
  for (const handle of legalNamesOf("lck").keys()) expect(handles).toContain(handle);
});

test("a head coach's legal name is his own, kept apart from the players' (spec/12, Header)", () => {
  expect(coachLegalNameOf("Roach")).toBe("Kim Kang-hee");
  expect(coachLegalNameOf("roach")).toBe("Kim Kang-hee");
  expect(coachLegalNameOf("Faker")).toBeUndefined();
  expect(legalNameOf("Roach")).toBeUndefined();
});

test("every coach's name is for the rosters' year's head coach of a team", () => {
  const coaches = new Set(lckTeams.teams.map((team) => team.coaches["2027"].toLowerCase()));
  for (const handle of coachLegalNamesOf("lck").keys()) expect(coaches).toContain(handle);
});

test("a legal name is the player's own region's: the LEC has no file, so no LEC player takes an LCK player's", async () => {
  expect(legalNamesOf("lec").size).toBe(0);
  expect(coachLegalNamesOf("lec").size).toBe(0);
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
