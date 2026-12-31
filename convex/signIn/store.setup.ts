// Save team's test world (store.ts): data/lck's 2027 season, T1, and Save team as a signed-in account
// sends it, with the squad and picks the weekly saves' world (squads/weekStore.setup.ts) starts from.
// Its name's two dots keep it out of the deployment. A test file using it mocks convex/world/teams
// with the made-up LEC, as store.test.ts does.
import { convexTest } from "convex-test";
import { WON_PER_M } from "../../shared/money";
import { MS_PER_DAY } from "../../shared/time";
import { api, internal } from "../_generated/api";
import schema from "../schema";
import type { Pick, Squad } from "../squads/squad";
import { modules, signedInAs } from "../test.setup";
import type { SeasonFile } from "../world/season";
import { LCK, MADE_UP_2027 } from "../world/season.fixture";
import { storeTeam } from "../world/teams.fixture";

/** Save team's calls, each public, as the front door makes them. */
export const store = {
  saveNewTeam: api.signIn.store.saveNewTeam,
  hasTeam: api.signIn.store.hasTeam,
  myTeam: api.signIn.store.myTeam,
  myTeamName: api.signIn.store.myTeamName,
  saveSecondTeam: api.signIn.store.saveSecondTeam,
  playsAnotherRegion: api.signIn.store.playsAnotherRegion,
};
export const ACCOUNT = "craig";
/** The Terms version these tests agree to: a made-up one, never the live version. */
export const AGREED_VERSION = "2026-11-18";

const at = (ms: number) => new Date(ms).toISOString();
export const player = (id: string, teamId: string, role: Pick["role"]): Pick => ({ id, teamId, role });

export const zeus = player("Zeus", "HLE", "top");
export const oner = player("Oner", "T1", "jungle");
export const faker = player("Faker", "T1", "mid");
export const ruler = player("Ruler", "GEN", "bot");
export const delight = player("Delight", "HLE", "support");
export const clozer = player("Clozer", "BRO", "mid");
export const kt = player("KT", "KT", "coach");
export const clear = player("Clear", "BFX", "top");
export const hype = player("Hype", "KRX", "bot");
// Picks outside SQUAD.
export const scout = player("Scout", "NS", "mid");
export const kingen = player("Kingen", "NS", "top");
export const diable = player("Diable", "BFX", "bot");
export const kellin = player("Kellin", "BFX", "support");

/** data/lck's 2027 season on the made-up prices, with gameweek 1's deadline gone and 2 and 3 to
 *  come, and `later` prices from gameweek 2. */
export function season(later: SeasonFile["prices"][number]["picks"] = [], deadlinesFrom = Date.now() - MS_PER_DAY): SeasonFile {
  return {
    ...MADE_UP_2027,
    gameweeks: [1, 2, 3].map((number) => ({ number, split: 1, deadline: at(deadlinesFrom + (number - 1) * 7 * MS_PER_DAY), state: "toCome" as const })),
    prices: [MADE_UP_2027.prices[0]!,...(later.length > 0 ? [{ fromGameweek: 2, picks: later }] : [])],
  };
}

/** The knockouts' lift to the budget: ₩110m against the regular ₩100m (spec/10, Knockouts). */
export const KNOCKOUT_RAISE = 10 * WON_PER_M;

/** `data` with every gameweek in a knockout stage: three from one team, not two, and the budget raised (spec/10, Knockouts). */
export function inKnockouts(data: SeasonFile): SeasonFile {
  const budget = data.settings.budget === null ? null : data.settings.budget + KNOCKOUT_RAISE;
  const stage = { name: "Playoffs", split: 1, teamCap: 3, budget, unlimitedTransfers: false };
  return { ...data, stages: [stage], gameweeks: data.gameweeks.map((gameweek) => ({ ...gameweek, split: stage.split, stage: stage.name })) };
}

// Zeus 14, Oner 14, Faker 18.5, Ruler 16, Delight 10, Clozer 5, KT 5.5, Clear 5.5, Hype 5.5: ₩94m of 100,
// a bank of 6. Faker, the priciest starter, is Captain.
export const SQUAD: Squad = {
  starters: [
    { slot: "top", pick: zeus },
    { slot: "jungle", pick: oner },
    { slot: "mid", pick: faker },
    { slot: "bot", pick: ruler },
    { slot: "support", pick: delight },
    { slot: "flex", pick: clozer },
    { slot: "coach", pick: kt },
  ],
  bench: [clear, hype],
};

/** The squad with T1's coach for KT's: three from T1, legal only in the knockouts. */
export const THREE_FROM_T1: Squad = {
  ...SQUAD,
  starters: SQUAD.starters.map((s) => (s.slot === "coach" ? { ...s, pick: player("T1", "T1", "coach") } : s)),
};

export async function world(data = season()) {
  const t = convexTest(schema, modules);
  const seasonId = await t.mutation(internal.world.season.loadSeason, { data });
  const t1 = await t.run((ctx) => storeTeam(ctx, "T1"));
  /** The world as `account` sees it, signed in: Save team reads the account from the sign-in. */
  const as = (account = ACCOUNT) => signedInAs(t, account);
  const save = ({ account, ...fields }: Partial<{ squad: Squad; teamName: string; favouriteTeam: string; country: string; account: string; invite: string; competition: string; year: number }> = {}) =>
    as(account).mutation(store.saveNewTeam, {
      ...LCK,
      squad: SQUAD,
      teamName: "Baron Steal FC",
      favouriteTeam: t1,
      country: "United Kingdom",
      agreedVersion: AGREED_VERSION,
      ...fields,
    });
  const hasTeam = (season = LCK, account = ACCOUNT) => as(account).query(store.hasTeam, season);
  return { t, t1, seasonId, as, save, hasTeam };
}

/** Every manager, entry and pick stored. */
export const stored = (t: ReturnType<typeof convexTest>) =>
  t.run(async (ctx) => ({
    managers: await ctx.db.query("managers").collect(),
    entries: await ctx.db.query("entries").collect(),
    picks: await ctx.db.query("picks").collect(),
  }));
