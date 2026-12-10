// The signed-out pick to sign-up path (spec/09): a guest picks, Auto-fills, keeps the squad in the
// browser, comes back, and Save team makes the entry on the server, in its three leagues.
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { SeasonFile } from "../convex/world/season";
import { MADE_UP_2027 } from "../convex/world/season.fixture";
import { lckOeId } from "../convex/world/teams.fixture";
import schema from "../convex/schema";
import { modules } from "../convex/test.setup";
import { PLAYERS, RULES } from "../src/screens/pick-team-signed-out/fixtures";
import { keepGuestSquad, readGuestSquad } from "../src/screens/pick-team-signed-out/guestSquad";
import { add, autoFilled, EMPTY_SQUAD, guestPlayerOf, saveBlock } from "../src/screens/pick-team-signed-out/pick";
import { savedOrRefused } from "../src/screens/pick-team-signed-out/save";
import { keptStorage } from "../src/testing/storage";
import { MS_PER_DAY } from "../shared/time";

const LCK = { competition: "LCK", year: 2027 };

/** data/lck's 2027 season on the screens' made-up prices, its next deadline a day off. */
const season: SeasonFile = {
  ...MADE_UP_2027,
  gameweeks: [{ number: 1, split: 1, deadline: new Date(Date.now() + MS_PER_DAY).toISOString(), state: "toCome" }],
};

test("pick as a guest, Auto-fill, come back, Save team: the squad becomes the entry", async () => {
  // Picks Faker, then Auto-fills the rest.
  const faker = PLAYERS.find((p) => p.name === "Faker")!;
  const picked = add(EMPTY_SQUAD, faker, RULES.squad);
  if ("refused" in picked) throw new Error(picked.refused);
  const squad = autoFilled(picked.squad, PLAYERS, RULES, () => 0.5);
  expect(saveBlock(squad, PLAYERS, RULES)).toBeUndefined();

  // Closes the tab; tomorrow the squad is still in this browser, not entered.
  const browser = keptStorage() as Storage;
  keepGuestSquad(browser, "LCK-2027", squad);
  const back = readGuestSquad(browser, "LCK-2027");
  expect(back).toEqual({ kept: "squad", squad });

  // Save team: signs in, names the team, and the server takes it.
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, { data: season });
  const t1 = await t.run((ctx) => ctx.db.insert("teams", { name: "T1", oeId: lckOeId("T1") }));
  const guest = t.withIdentity({ subject: "guest|session" });
  const saved = await guest.mutation(api.signIn.store.saveNewTeam, {
    ...LCK,
    squad: back.kept === "squad" ? back.squad : EMPTY_SQUAD,
    teamName: "Baron Steal FC",
    favouriteTeam: t1,
    country: "United Kingdom",
    agreedVersion: "test",
  });
  expect(saved.firstGameweek).toBe(1);
  expect((await guest.query(internal.leagues.store.leaguesOf, { entry: saved.entry })).map((l) => l.kind)).toEqual(["overall", "country", "team"]);
  expect(await guest.query(api.signIn.store.hasTeam, LCK)).toBe(true);
});

// Craig, 10 Dec 2026: the front door reads players, prices, teams and the deadline from the server, and Save team calls saveNewTeam.
test("on the server's players: Auto-fill, Save team saves, a second Save is refused and said, and Log in finds the team", async () => {
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, { data: season });
  await t.run((ctx) => ctx.db.insert("teams", { name: "T1", oeId: lckOeId("T1") }));
  const read = await t.query(api.signIn.frontDoor.frontDoor, LCK);
  if (read === null) throw new Error("The front door has nothing to pick for.");
  const players = read.picks.map(guestPlayerOf);
  const squad = autoFilled(EMPTY_SQUAD, players, read.rules, () => 0.5);
  expect(saveBlock(squad, players, read.rules)).toBeUndefined();

  const guest = t.withIdentity({ subject: "guest|session" });
  const [t1] = read.teams;
  const save = () =>
    savedOrRefused(
      () => guest.mutation(api.signIn.store.saveNewTeam, { ...LCK, squad, teamName: "Baron Steal FC", favouriteTeam: t1!.id, country: "United Kingdom", agreedVersion: "test" }),
      "Europe/London",
    );
  expect(await save()).toEqual({ saved: true });
  expect(await save()).toEqual({ refused: "Not saved. This account already has a team." });
  // Back from Log in, the account has its team, so the front door takes it to Pick Team.
  expect(await guest.query(api.signIn.store.hasTeam, LCK)).toBe(true);
});
