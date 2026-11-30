// A competition's teams by code (picks and prices name a team by its code) matched to their stored
// rows, through the Oracle's Elixir id data/<region>/teams.json gives each code and the row keeps.
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import lckTeams from "../../data/lck/teams.json";

/** Each competition's teams by code, with the Oracle's Elixir id their stored row keeps. */
const TEAMS_BY_COMPETITION: Record<string, readonly { code: string; oeId: string; pastOeIds?: string[] }[]> = { LCK: lckTeams.teams };

/** Each Oracle's Elixir team id the competition's teams have had, this year's and earlier years', to its code. */
export function codesByOeId(competition: string): Map<string, string> {
  return new Map(teamsOf(competition).flatMap(({ code, oeId, pastOeIds = [] }) => [oeId, ...pastOeIds].map((id) => [id, code] as const)));
}

/** A competition's teams in data: each code with its Oracle's Elixir id. */
export function teamsOf(competition: string) {
  const known = TEAMS_BY_COMPETITION[competition];
  if (known === undefined) throw new Error(`No ${competition} teams in data: a team code needs its Oracle's Elixir id.`);
  return known;
}

const rowOf = (ctx: QueryCtx, oeId: string) => ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", oeId)).unique();

/** Each of `codes`' stored row; a code with none is said so. */
export async function teamRowsOf(ctx: QueryCtx, competition: string, codes: readonly string[]): Promise<Map<string, Id<"teams">>> {
  const known = teamsOf(competition);
  const rows = new Map<string, Id<"teams">>();
  for (const code of codes) {
    const oeId = known.find((team) => team.code === code)?.oeId;
    const row = oeId === undefined ? null : await rowOf(ctx, oeId);
    if (row === null) throw new Error(`${competition}'s ${code} has no stored team: load its games first.`);
    rows.set(code, row._id);
  }
  return rows;
}

/** Every stored team of the competition's, its code by its row; a team not yet stored has none. */
export async function teamCodesOf(ctx: QueryCtx, competition: string): Promise<Map<Id<"teams">, string>> {
  const codes = new Map<Id<"teams">, string>();
  for (const { code, oeId } of teamsOf(competition)) {
    const row = await rowOf(ctx, oeId);
    if (row !== null) codes.set(row._id, code);
  }
  return codes;
}
