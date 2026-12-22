// Test-only: a made-up LEC's teams beside the LCK's data, until the LEC's teams are data (#376). A
// test swaps it in for teams.ts with
//   vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
// Its name's two dots keep it out of the deployment.
import lckTeams from "../../data/lck/teams.json";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type * as teams from "./teams";

/** The made-up LEC's teams by code, with the Oracle's Elixir id a test's stored row keeps. */
export const MADE_UP_LEC = [
  { code: "G2", oeId: "oe-g2" },
  { code: "FNC", oeId: "oe-fnc" },
] as const;

/** A real LCK team's Oracle's Elixir id, for a test's stored row, by its code. */
export const lckOeId = (code: string) => lckTeams.teams.find((team) => team.code === code)!.oeId;

/** A team stored under its Oracle's Elixir id, found by its code among the LCK's teams and the made-up LEC's. */
export const storeTeam = (ctx: MutationCtx, code: string, name = code): Promise<Id<"teams">> =>
  ctx.db.insert("teams", { name, oeId: [...lckTeams.teams, ...MADE_UP_LEC].find((team) => team.code === code)!.oeId });

/** teams.ts with the made-up LEC's codes read beside the LCK's. */
export function withMadeUpLec(real: typeof teams): typeof teams {
  return {
    ...real,
    async teamCodesOf(ctx: QueryCtx, competition: string) {
      if (competition !== "LEC") return real.teamCodesOf(ctx, competition);
      const codes = new Map<Id<"teams">, string>();
      for (const { code, oeId } of MADE_UP_LEC) {
        const row = await ctx.db.query("teams").withIndex("by_oeId", (q) => q.eq("oeId", oeId)).unique();
        if (row !== null) codes.set(row._id, code);
      }
      return codes;
    },
  };
}
