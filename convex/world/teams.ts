// A competition's teams by code (picks and prices name a team by its code) matched to their stored
// rows, through the Oracle's Elixir id data/<region>/teams.json gives each code and the row keeps.
import type { Id } from "../_generated/dataModel";
import { v } from "convex/values";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import lecRosters from "../../data/lec/rosters-2027.json";
import lckTeams from "../../data/lck/teams.json";
import lecTeams from "../../data/lec/teams.json";

/** Each competition's teams by code, with the Oracle's Elixir id their stored row keeps. */
const TEAMS_BY_COMPETITION: Record<string, readonly { code: string; name: string; oeId: string; pastOeIds?: string[]; coaches?: Record<string, string> }[]> = {
  LCK: lckTeams.teams,
  LEC: [...lecTeams.teams, ...lecTeams.pastTeams],
};

/** Each Oracle's Elixir team id the competition's teams have had, this year's and earlier years', to its code. */
export function codesByOeId(competition: string): Map<string, string> {
  return new Map(teamsOf(competition).flatMap(({ code, oeId, pastOeIds = [] }) => [oeId, ...pastOeIds].map((id) => [id, code] as const)));
}

/** A stored team's code by its Oracle's Elixir id, whichever region it plays in; undefined for a team the data no longer has. */
export const teamCodeOf = (oeId: string): string | undefined => Object.keys(TEAMS_BY_COMPETITION).map((competition) => codesByOeId(competition).get(oeId)).find((code) => code !== undefined);

/** A competition's teams in data: each code with its Oracle's Elixir id. */
function teamsOf(competition: string) {
  const known = TEAMS_BY_COMPETITION[competition];
  if (known === undefined) throw new Error(`No ${competition} teams in data: a team code needs its Oracle's Elixir id.`);
  return known;
}

/** A team's head coach in a season, by its code; undefined where the data names none yet. */
export const headCoachOf = (competition: string, year: number, code: string): string | undefined =>
  teamsOf(competition).find((team) => team.code === code)?.coaches?.[year];

/** Each competition's players' nationalities, by handle: the LEC's alone, as only its players show a flag (spec/16, Flags). */
const NATIONALITIES: Record<string, ReadonlyMap<string, string>> = {
  LEC: new Map(lecRosters.players.map(({ handle, nationality }) => [handle, nationality])),
};

/** A player's nationality, by the handle his competition's roster gives him; undefined where the data has none. */
export const nationalityOf = (competition: string, handle: string): string | undefined => NATIONALITIES[competition]?.get(handle);

/** Whether a competition's players show a flag, so each needs a nationality. */
export const showsFlags = (competition: string): boolean => competition in NATIONALITIES;

/** Stores each of a competition's `codes` not stored yet, so its teams can be picked as favourites before
 *  any of its games is loaded (#893). One stored already is left: its games name it. */
export async function storeTeams(ctx: MutationCtx, competition: string, codes: readonly string[]): Promise<void> {
  const known = teamsOf(competition);
  for (const code of codes) {
    const team = known.find((one) => one.code === code);
    if (team === undefined) throw new Error(`${code} isn't one of the ${competition}'s teams in data.`);
    if ((await rowOf(ctx, team.oeId)) === null) await ctx.db.insert("teams", { name: team.name, oeId: team.oeId });
  }
}

/** `storeTeams` for the season load (convex/admin/simLoad.ts). */
export const loadTeams = internalMutation({
  args: { competition: v.string(), codes: v.array(v.string()) },
  handler: async (ctx, { competition, codes }): Promise<null> => {
    await storeTeams(ctx, competition, codes);
    return null;
  },
});

const rowOf = (ctx: QueryCtx, oeId: string) => ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", oeId)).unique();

/** A team's stored rows: its current Oracle's Elixir id's first, then each past id's. */
async function storedRows(ctx: QueryCtx, { oeId, pastOeIds = [] }: { oeId: string; pastOeIds?: string[] }): Promise<Id<"teams">[]> {
  const rows = await Promise.all([oeId, ...pastOeIds].map((id) => rowOf(ctx, id)));
  return rows.flatMap((row) => (row === null ? [] : [row._id]));
}

/** Each of `codes`' stored row, its current id's where stored; a code with none is said so. */
export async function teamRowsOf(ctx: QueryCtx, competition: string, codes: readonly string[]): Promise<Map<string, Id<"teams">>> {
  const known = teamsOf(competition);
  const rows = new Map<string, Id<"teams">>();
  for (const code of codes) {
    const team = known.find((one) => one.code === code);
    const row = team === undefined ? undefined : (await storedRows(ctx, team))[0];
    if (row === undefined) throw new Error(`${competition}'s ${code} has no stored team: load its games first.`);
    rows.set(code, row);
  }
  return rows;
}

/** Every stored team of the competition's, its code by its row: a row under a past id has its team's
 *  code too, so a renamed team's games still score (#577). A team not yet stored has none. */
export async function teamCodesOf(ctx: QueryCtx, competition: string): Promise<Map<Id<"teams">, string>> {
  const codes = new Map<Id<"teams">, string>();
  for (const team of teamsOf(competition)) {
    for (const row of await storedRows(ctx, team)) codes.set(row, team.code);
  }
  return codes;
}
